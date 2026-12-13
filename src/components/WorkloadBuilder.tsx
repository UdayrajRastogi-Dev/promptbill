'use client';

import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Calculator,
  RotateCcw,
  BotOff,
  Bot,
} from 'lucide-react';
import {
  MODELS,
  type ProviderId,
  type QualityRequirement,
  type TaskType,
} from '@/lib/pricing';
import {
  optimizeWorkload,
  type OptimizationReport,
  type WorkloadLine,
} from '@/lib/cost-engine';
import {
  MAX_INTAKE_INPUT_LENGTH,
  type InferredFieldKey,
  type ParsedWorkloadLine,
} from '@/lib/intake-schema';

const STORAGE_KEY = 'promptbill_workload_lines_v1';

const PROVIDERS: Array<{ id: ProviderId; name: string }> = [
  { id: 'openai', name: 'OpenAI' },
  { id: 'anthropic', name: 'Anthropic' },
  { id: 'google', name: 'Google (Gemini)' },
  { id: 'mistral', name: 'Mistral' },
  { id: 'deepseek', name: 'DeepSeek' },
  { id: 'groq', name: 'Groq (Llama)' },
];

const TASK_LABELS: Record<TaskType, string> = {
  chat: 'Chat / Assistant',
  classification_extraction: 'Classification / Extraction',
  summarisation: 'Summarisation',
  code_generation: 'Code Generation',
  rag_qa: 'RAG / Q&A',
  agentic_multistep: 'Agentic / Multi-step',
};

const QUALITY_LABELS: Record<QualityRequirement, string> = {
  must_stay_frontier: 'Must stay frontier',
  good_enough: 'Good enough is fine',
  cheapest_that_works: 'Cheapest that works',
};

const SAMPLE_PROMPTS = [
  'We run a support bot on GPT-4o, about 40k chats a month with a long system prompt, and a nightly job that tags 200k tickets.',
  'Coding assistant on Claude Sonnet 4 doing 25k completions/mo (3k input, 800 output tokens) plus a RAG search endpoint handling 120k queries/mo on Gemini 2.5 Pro.',
];

function createDefaultLine(index = 1): ParsedWorkloadLine {
  return {
    id: `line-${Date.now()}-${index}`,
    label: `Workload #${index}`,
    currentModelId: 'openai/gpt-4o',
    requestsPerMonth: 50_000,
    avgInputTokens: 1_500,
    avgOutputTokens: 400,
    taskType: 'chat',
    qualityRequirement: 'good_enough',
    repeatedPrefixRatio: 0.5,
    batchableRatio: 0,
    inferredFields: [],
  };
}

export default function WorkloadBuilder() {
  const [lines, setLines] = useState<ParsedWorkloadLine[]>([createDefaultLine(1)]);
  const [isHydrated, setIsHydrated] = useState(false);

  // Plain-English AI Intake states
  const [aiEnabled, setAiEnabled] = useState(true);
  const [description, setDescription] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [intakeNotice, setIntakeNotice] = useState<{
    type: 'warning' | 'success';
    text: string;
  } | null>(null);
  const [pendingReview, setPendingReview] = useState(false);

  // Calculated Report state (only runs when user explicitly calculates after reviewing)
  const [report, setReport] = useState<OptimizationReport | null>(null);

  // Load persisted form state from localStorage after mount
  useEffect(() => {
    queueMicrotask(() => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as ParsedWorkloadLine[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setLines(parsed);
          }
        }
      } catch {
        // Ignore corrupted localStorage
      } finally {
        setIsHydrated(true);
      }
    });
  }, []);

  // Save form state to localStorage on every change
  useEffect(() => {
    if (!isHydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Ignore storage quota errors
    }
  }, [lines, isHydrated]);

  async function handlePlainEnglishParse() {
    if (!aiEnabled) {
      setIntakeNotice({
        type: 'warning',
        text: 'AI intake is turned off. Edit your workload lines manually below and click Calculate Savings.',
      });
      return;
    }

    if (description.trim().length < 10) {
      setIntakeNotice({
        type: 'warning',
        text: 'Please enter at least 10 characters describing your LLM usage.',
      });
      return;
    }

    setIsParsing(true);
    setIntakeNotice(null);
    setReport(null); // Clear old report so user reviews extracted fields first

    try {
      const res = await fetch('/api/intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description }),
      });

      const data = (await res.json()) as {
        lines?: ParsedWorkloadLine[];
        notes?: string;
        error?: string;
        fallbackToManual?: boolean;
      };

      if (!res.ok || !data.lines) {
        setIntakeNotice({
          type: 'warning',
          text:
            data.error ??
            'Could not auto-extract workload. Please fill in the manual form below.',
        });
        return;
      }

      setLines(data.lines);
      setPendingReview(true);
      setIntakeNotice({
        type: 'success',
        text: `Extracted ${data.lines.length} workload line(s). Fields marked "Inferred" were estimated by AI—please review or edit them below before calculating savings.`,
      });
    } catch {
      setIntakeNotice({
        type: 'warning',
        text: 'Network error reaching AI intake. Switched to manual form mode.',
      });
    } finally {
      setIsParsing(false);
    }
  }

  function updateLine<K extends keyof ParsedWorkloadLine>(
    id: string,
    field: K,
    value: ParsedWorkloadLine[K]
  ) {
    setLines((prev) =>
      prev.map((line) => {
        if (line.id !== id) return line;
        // Remove field from inferredFields once the user manually edits it
        const updatedInferred = line.inferredFields.filter(
          (f) => f !== (field as InferredFieldKey)
        );
        return {
          ...line,
          [field]: value,
          inferredFields: updatedInferred,
        };
      })
    );
  }

  function handleProviderChange(id: string, provider: ProviderId) {
    const firstModel = MODELS.find((m) => m.provider === provider);
    if (firstModel) {
      updateLine(id, 'currentModelId', firstModel.id);
    }
  }

  function addLine() {
    setLines((prev) => [...prev, createDefaultLine(prev.length + 1)]);
  }

  function removeLine(id: string) {
    setLines((prev) => (prev.length > 1 ? prev.filter((l) => l.id !== id) : prev));
  }

  function resetAll() {
    const fresh = [createDefaultLine(1)];
    setLines(fresh);
    setDescription('');
    setReport(null);
    setPendingReview(false);
    setIntakeNotice(null);
    window.localStorage.removeItem(STORAGE_KEY);
  }

  function handleCalculate() {
    setPendingReview(false);
    const cleanLines: WorkloadLine[] = lines.map((l) => ({
      id: l.id,
      label: l.label.trim() || 'Unnamed Workload',
      currentModelId: l.currentModelId,
      requestsPerMonth: Math.max(0, Number(l.requestsPerMonth) || 0),
      avgInputTokens: Math.max(0, Number(l.avgInputTokens) || 0),
      avgOutputTokens: Math.max(0, Number(l.avgOutputTokens) || 0),
      taskType: l.taskType,
      qualityRequirement: l.qualityRequirement,
      repeatedPrefixRatio: Math.max(0, Math.min(1, Number(l.repeatedPrefixRatio) || 0)),
      batchableRatio: Math.max(0, Math.min(1, Number(l.batchableRatio) || 0)),
    }));
    setReport(optimizeWorkload(cleanLines));
  }

  function renderInferredBadge(line: ParsedWorkloadLine, field: InferredFieldKey) {
    if (!line.inferredFields.includes(field)) return null;
    return (
      <span className="ml-2 inline-flex items-center rounded bg-amber-500/20 px-1.5 py-0.5 text-[11px] font-medium text-amber-300 border border-amber-500/30">
        Inferred
      </span>
    );
  }

  return (
    <div className="space-y-8">
      {/* 1. Plain-English AI Intake Box */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-400" />
              Describe your LLM workload in plain English
            </h2>
            <p className="text-sm text-slate-400">
              Skip manual token math—AI extracts your workload lines for you to review before calculating.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setAiEnabled((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              aiEnabled
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-slate-700 bg-slate-800 text-slate-300'
            }`}
          >
            {aiEnabled ? <Bot className="h-4 w-4" /> : <BotOff className="h-4 w-4" />}
            AI Intake: {aiEnabled ? 'ON' : 'OFF (Manual Mode)'}
          </button>
        </div>

        {aiEnabled ? (
          <>
            <textarea
              rows={3}
              maxLength={MAX_INTAKE_INPUT_LENGTH}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder='e.g., "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."'
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3.5 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span>Try example:</span>
                {SAMPLE_PROMPTS.map((sample, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setDescription(sample)}
                    className="rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-slate-300 hover:border-indigo-500/50 hover:text-white transition"
                  >
                    Example #{idx + 1}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-500">
                  {description.length}/{MAX_INTAKE_INPUT_LENGTH}
                </span>
                <button
                  type="button"
                  disabled={isParsing}
                  onClick={handlePlainEnglishParse}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 transition"
                >
                  <Sparkles className="h-4 w-4" />
                  {isParsing ? 'Extracting...' : 'Auto-Fill Workload'}
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-sm text-slate-400">
            AI intake is disabled. Enter or edit your workload lines directly in the manual form below—100% of cost calculations run deterministically without AI.
          </div>
        )}

        {intakeNotice && (
          <div
            role="status"
            className={`mt-4 flex items-start gap-2.5 rounded-xl border p-3.5 text-sm ${
              intakeNotice.type === 'warning'
                ? 'border-amber-500/30 bg-amber-500/10 text-amber-200'
                : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
            }`}
          >
            {intakeNotice.type === 'warning' ? (
              <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400" />
            ) : (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
            )}
            <span>{intakeNotice.text}</span>
          </div>
        )}
      </section>

      {/* 2. Multi-Line Workload Form */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Workload Breakdown ({lines.length} {lines.length === 1 ? 'line' : 'lines'})
            </h2>
            <p className="text-xs text-slate-400">
              Auto-saved in your browser. Changes persist across page reloads.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 transition"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={addLine}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-3 py-1.5 text-xs font-medium text-indigo-300 hover:bg-indigo-500/20 transition"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Workload Line
            </button>
          </div>
        </div>

        {lines.map((line, index) => {
          const selectedModel =
            MODELS.find((m) => m.id === line.currentModelId) ?? MODELS[0];
          const providerModels = MODELS.filter(
            (m) => m.provider === selectedModel.provider
          );

          return (
            <div
              key={line.id}
              className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 shadow-lg space-y-4"
            >
              <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-3 flex-1">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-500/20 text-xs font-bold text-indigo-300">
                    {index + 1}
                  </span>
                  <input
                    type="text"
                    aria-label={`Workload ${index + 1} name`}
                    value={line.label}
                    onChange={(e) => updateLine(line.id, 'label', e.target.value)}
                    className="w-full max-w-sm rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm font-medium text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                {lines.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Remove ${line.label}`}
                    onClick={() => removeLine(line.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-500/10 hover:text-red-400 transition"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {/* Provider */}
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Provider
                  </label>
                  <select
                    value={selectedModel.provider}
                    onChange={(e) =>
                      handleProviderChange(line.id, e.target.value as ProviderId)
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  >
                    {PROVIDERS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Model */}
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Current Model
                    {renderInferredBadge(line, 'currentModelId')}
                  </label>
                  <select
                    value={line.currentModelId}
                    onChange={(e) =>
                      updateLine(line.id, 'currentModelId', e.target.value)
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  >
                    {providerModels.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} (${m.inputPricePer1M}/${m.outputPricePer1M})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Task Type */}
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Task Type
                    {renderInferredBadge(line, 'taskType')}
                  </label>
                  <select
                    value={line.taskType}
                    onChange={(e) =>
                      updateLine(line.id, 'taskType', e.target.value as TaskType)
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  >
                    {Object.entries(TASK_LABELS).map(([val, label]) => (
                      <option key={val} value={val}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Quality Requirement */}
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Quality Requirement
                    {renderInferredBadge(line, 'qualityRequirement')}
                  </label>
                  <select
                    value={line.qualityRequirement}
                    onChange={(e) =>
                      updateLine(
                        line.id,
                        'qualityRequirement',
                        e.target.value as QualityRequirement
                      )
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  >
                    {Object.entries(QUALITY_LABELS).map(([val, label]) => (
                      <option key={val} value={val}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Requests / Month */}
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Requests / Month
                    {renderInferredBadge(line, 'requestsPerMonth')}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={line.requestsPerMonth}
                    onChange={(e) =>
                      updateLine(line.id, 'requestsPerMonth', Number(e.target.value))
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                {/* Avg Input Tokens */}
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Avg Input Tokens
                    {renderInferredBadge(line, 'avgInputTokens')}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={line.avgInputTokens}
                    onChange={(e) =>
                      updateLine(line.id, 'avgInputTokens', Number(e.target.value))
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                {/* Avg Output Tokens */}
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Avg Output Tokens
                    {renderInferredBadge(line, 'avgOutputTokens')}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={line.avgOutputTokens}
                    onChange={(e) =>
                      updateLine(line.id, 'avgOutputTokens', Number(e.target.value))
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                {/* Sliders for Caching & Batch */}
                <div className="space-y-2">
                  <div>
                    <div className="flex justify-between text-xs text-slate-300">
                      <span>
                        Repeated Prefix (Cache)
                        {renderInferredBadge(line, 'repeatedPrefixRatio')}
                      </span>
                      <span className="font-mono text-indigo-300">
                        {Math.round(line.repeatedPrefixRatio * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(line.repeatedPrefixRatio * 100)}
                      onChange={(e) =>
                        updateLine(
                          line.id,
                          'repeatedPrefixRatio',
                          Number(e.target.value) / 100
                        )
                      }
                      className="w-full accent-indigo-500"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-slate-300">
                      <span>
                        Can Wait 24h (Batch)
                        {renderInferredBadge(line, 'batchableRatio')}
                      </span>
                      <span className="font-mono text-indigo-300">
                        {Math.round(line.batchableRatio * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(line.batchableRatio * 100)}
                      onChange={(e) =>
                        updateLine(
                          line.id,
                          'batchableRatio',
                          Number(e.target.value) / 100
                        )
                      }
                      className="w-full accent-indigo-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          {pendingReview && (
            <p className="text-xs text-amber-300">
              Review the highlighted &ldquo;Inferred&rdquo; values above, then click Calculate Savings.
            </p>
          )}
          <button
            type="button"
            onClick={handleCalculate}
            className="ml-auto inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 transition"
          >
            <Calculator className="h-4 w-4" />
            Calculate Savings Report
          </button>
        </div>
      </section>

      {/* 3. Deterministic Cost Preview (Full Charts, Shareable URL & Lead Capture coming on Day 4) */}
      {report && (
        <section className="rounded-2xl border border-emerald-500/30 bg-slate-900/90 p-6 shadow-2xl space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
              <p className="text-xs uppercase tracking-wider text-slate-400">
                Current Monthly Spend
              </p>
              <p className="mt-1 text-2xl font-bold text-white">
                ${report.totalCurrentMonthly.toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
              <p className="text-xs uppercase tracking-wider text-slate-400">
                Optimised Monthly Spend
              </p>
              <p className="mt-1 text-2xl font-bold text-emerald-400">
                ${report.totalOptimizedMonthly.toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <p className="text-xs uppercase tracking-wider text-emerald-300">
                Potential Annual Savings
              </p>
              <p className="mt-1 text-2xl font-bold text-emerald-300">
                ${report.totalAnnualSavings.toLocaleString()}/yr
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {report.lines.map((item) => (
              <div
                key={item.lineId}
                className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-medium text-white">
                  <span>
                    {item.label}: {item.currentModel.name} (${item.currentMonthlyCost}/mo) →{' '}
                    <span className="text-emerald-400">
                      {item.recommendedModel.name} (${item.optimizedMonthlyCost}/mo)
                    </span>
                  </span>
                  <span className="text-emerald-300 font-semibold">
                    Save ${item.monthlySavings}/mo
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">{item.reason}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}