import { NextRequest, NextResponse } from 'next/server';
import { MODELS } from '@/lib/pricing';
import {
  IntakeRequestSchema,
  validateAndNormalizeIntake,
} from '@/lib/intake-schema';

export const maxDuration = 60;

// In-memory rate limiter & daily spend cap (single-instance safe; Redis/DB documented for multi-node)
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const MAX_REQUESTS_PER_IP = 10;
const ipHits = new Map<string, number[]>();

const HARD_DAILY_SPEND_CAP_USD = 4.5; // Strictly below the $5.00/day ceiling
const MAX_DAILY_CALLS = 2500;

let dailyTracker = {
  dateKey: new Date().toISOString().slice(0, 10),
  estimatedSpendUsd: 0,
  callCount: 0,
};

function resetDailyTrackerIfNeeded() {
  const today = new Date().toISOString().slice(0, 10);
  if (dailyTracker.dateKey !== today) {
    dailyTracker = {
      dateKey: today,
      estimatedSpendUsd: 0,
      callCount: 0,
    };
  }
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const existing = ipHits.get(ip) ?? [];
  const recent = existing.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= MAX_REQUESTS_PER_IP) {
    ipHits.set(ip, recent);
    return true;
  }
  recent.push(now);
  ipHits.set(ip, recent);
  return false;
}

export const SYSTEM_PROMPT = `You are a structured workload parser for PromptBill, an LLM API cost optimizer.
Convert the user's plain-English description of their LLM usage into a JSON object matching this exact schema:
{
  "lines": [
    {
      "label": "Short name for this workload line",
      "currentModelId": "Must be one of the allowed model IDs below",
      "requestsPerMonth": 50000,
      "avgInputTokens": 1200,
      "avgOutputTokens": 350,
      "taskType": "chat | classification_extraction | summarisation | code_generation | rag_qa | agentic_multistep",
      "qualityRequirement": "must_stay_frontier | good_enough | cheapest_that_works",
      "repeatedPrefixRatio": 0.0,
      "batchableRatio": 0.0,
      "inferredFields": ["list every field name you had to estimate because the user did not explicitly state it"]
    }
  ],
  "notes": "Optional 1-sentence note on assumptions made"
}

Allowed currentModelId values:
${MODELS.map((m) => `- "${m.id}" (${m.name}, ${m.providerName},${m.tierSize})`).join('\n')}

Rules:
1. Split distinct jobs (e.g., a live chat bot + a nightly batch job) into separate objects inside "lines".
2. Map informal model names to the closest allowed ID (e.g., "GPT-4" -> "openai/gpt-4o", "Claude Sonnet" -> "anthropic/claude-sonnet-4", "Gemini Pro" -> "google/gemini-2.5-pro").
3. Estimate realistic token counts if omitted (e.g., short classification: 400 in / 50 out; support chat with long system prompt: 2000 in / 350 out, repeatedPrefixRatio: 0.65; nightly batch job: batchableRatio: 1.0).
4. CRITICAL: Include EVERY estimated/assumed field name in "inferredFields" so the UI can flag them for user review.
5. Output ONLY valid JSON. Do not include markdown fences or extra commentary.`;

function parseJsonResponse(raw: string): unknown {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  return JSON.parse(cleaned);
}

const PER_MODEL_TIMEOUT_MS = 15_000;

async function callLLMWithTimeout(description: string): Promise<unknown> {
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  if (openaiKey) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), PER_MODEL_TIMEOUT_MS);

    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openaiKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          temperature: 0.1,
          max_tokens: 900,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: description },
          ],
        }),
      });

      if (!res.ok) {
        const errText = (await res.text()).slice(0, 300);
        throw new Error(`OpenAI API returned HTTP ${res.status}: ${errText}`);
      }

      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
        usage?: { prompt_tokens?: number; completion_tokens?: number };
      };

      // Record worst-case / actual cost against daily $4.50 safety cap
      const inTokens = data.usage?.prompt_tokens ?? 700;
      const outTokens = data.usage?.completion_tokens ?? 500;
      dailyTracker.estimatedSpendUsd +=
        (inTokens / 1_000_000) * 0.15 + (outTokens / 1_000_000) * 0.6;
      dailyTracker.callCount += 1;

      const text = data.choices?.[0]?.message?.content;
      if (!text) throw new Error('Empty response from OpenAI');
      return parseJsonResponse(text);
    } finally {
      clearTimeout(timeout);
    }
  }

  if (geminiKey) {
    const geminiModels = [
      'gemini-2.5-flash',
      'gemini-2.5-flash-lite',
      'gemini-2.5-pro',
      'gemini-2.0-flash',
    ] as const;
    let res: Response | null = null;
    let usedModel: string = geminiModels[0];
    let lastErrText = '';

    const fetchGeminiModel = (model: string, signal: AbortSignal) =>
      fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal,
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: `${SYSTEM_PROMPT}\n\nUser workload:\n${description}` },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.1,
              maxOutputTokens: 2048,
              responseMimeType: 'application/json',
            },
          }),
        }
      );

    for (let i = 0; i < geminiModels.length; i += 1) {
      const model = geminiModels[i];
      usedModel = model;

      for (let tryIndex = 0; tryIndex < 2; tryIndex += 1) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), PER_MODEL_TIMEOUT_MS);

        try {
          const attempt = await fetchGeminiModel(model, controller.signal);

          if (attempt.ok) {
            res = attempt;
            break;
          }

          console.warn(
            `[api/intake] Gemini model ${model} returned HTTP ${attempt.status} (attempt ${tryIndex + 1})`
          );
          lastErrText = `HTTP ${attempt.status}: ${(await attempt.text()).slice(0, 300)}`;

          if ((attempt.status === 503 || attempt.status === 429) && tryIndex === 0) {
            await new Promise((resolve) => setTimeout(resolve, 1200));
            continue;
          }
          break;
        } catch (attemptErr) {
          console.warn(
            `[api/intake] Gemini model ${model} error (attempt ${tryIndex + 1}):`,
            attemptErr
          );
          lastErrText =
            attemptErr instanceof Error ? attemptErr.message : String(attemptErr);
          break;
        } finally {
          clearTimeout(timeout);
        }
      }

      if (res?.ok) break;

      if (i < geminiModels.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }

    if (!res || !res.ok) {
      throw new Error(`Gemini API (${usedModel}) failed: ${lastErrText}`);
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    dailyTracker.estimatedSpendUsd += 0.0005;
    dailyTracker.callCount += 1;

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error(`Empty response from Gemini (${usedModel})`);
    return parseJsonResponse(text);
  }

  throw new Error('NO_API_KEY_CONFIGURED');
}

export async function POST(req: NextRequest) {
  resetDailyTrackerIfNeeded();

  // 1. Hard daily spend cap check (< $5/day)
  if (
    dailyTracker.estimatedSpendUsd >= HARD_DAILY_SPEND_CAP_USD ||
    dailyTracker.callCount >= MAX_DAILY_CALLS
  ) {
    return NextResponse.json(
      {
        fallbackToManual: true,
        error:
          'Daily AI intake cap reached ($4.50/day safety ceiling). Please fill in or edit your workload manually below.',
      },
      { status: 429 }
    );
  }

  // 2. Per-IP rate limit check
  const forwarded = req.headers.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0].trim() : 'local-dev';
  if (isRateLimited(ip)) {
    return NextResponse.json(
      {
        fallbackToManual: true,
        error:
          'Rate limit reached (10 AI parses/hour per IP). You can still use the manual workload calculator below.',
      },
      { status: 429 }
    );
  }

  // 3. Validate request body & max input length
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { fallbackToManual: true, error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const reqValidation = IntakeRequestSchema.safeParse(body);
  if (!reqValidation.success) {
    return NextResponse.json(
      {
        fallbackToManual: false,
        error: reqValidation.error.issues[0]?.message ?? 'Invalid input.',
      },
      { status: 400 }
    );
  }

  // 4. Call LLM & validate structured output against Zod schema
  try {
    const rawJson = await callLLMWithTimeout(reqValidation.data.description);
    const normalized = validateAndNormalizeIntake(rawJson);

    if (!normalized.success) {
      return NextResponse.json(
        {
          fallbackToManual: true,
          error: `AI output failed schema validation (${normalized.error}). Switched to manual form.`,
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      lines: normalized.lines,
      notes: normalized.notes,
    });
  } catch (err) {
    console.error('[api/intake] LLM fallback:', err);
    const message =
      err instanceof Error && err.message === 'NO_API_KEY_CONFIGURED'
        ? 'AI intake key is not configured on this server. Using manual form mode.'
        : 'AI intake timed out or could not parse your request. Please enter or adjust your workload manually below.';

    return NextResponse.json(
      {
        fallbackToManual: true,
        error: message,
      },
      { status: 503 }
    );
  }
}