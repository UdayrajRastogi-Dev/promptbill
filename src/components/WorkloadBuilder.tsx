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
  ArrowRight,
  Loader2,
  MessageSquareText,
  Code2,
} from 'lucide-react';
import {
  MODELS,
  type ProviderId,
  type QualityRequirement,
  type TaskType,
} from '@/lib/pricing';
import {
  calculateBaseMonthlyCost,
  optimizeWorkload,
  type OptimizationReport,
  type WorkloadLine,
} from '@/lib/cost-engine';
import {
  MAX_INTAKE_INPUT_LENGTH,
  type InferredFieldKey,
  type ParsedWorkloadLine,
} from '@/lib/intake-schema';
import OptimizationReportView from '@/components/OptimizationReportView';

const STORAGE_KEY = 'promptbill_workload_lines_v1';

const PROVIDERS: Array<{ id: ProviderId; name: string }> = [
  { id: 'openai', name: 'OpenAI' },
  { id: 'anthropic', name: 'Anthropic' },
  { id: 'google', name: 'Google (Gemini)' },
  { id: 'mistral', name: 'Mistral' },
  { id: 'deepseek', name: 'DeepSeek' },
  { id: 'groq', name: 'Groq (Llama)' },
];

const PROVIDER_DOT_CLASS: Record<ProviderId, string> = {
  openai: 'bg-[#38B28B]',
  anthropic: 'bg-[#D4AF37]',
  google: 'bg-[#A1A1AA]',
  mistral: 'bg-[#C48B45]',
  deepseek: 'bg-[#E8C96A]',
  groq: 'bg-[#8C6D2E]',
};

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

interface ScenarioPreset {
  id: 'support-tagger' | 'coding-rag';
  title: string;
  subtitle: string;
  prompt: string;
  lines: ParsedWorkloadLine[];
}

const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'support-tagger',
    title: 'Support Bot + Nightly Tagger',
    subtitle: '40k GPT-4o chats + 200k batch ticket classifications',
    prompt:
      'We run a support bot on GPT-4o, about 40k chats a month with a long system prompt, and a nightly job that tags 200k tickets.',
    lines: [
      {
        id: 'preset-support-1',
        label: 'Customer Support Bot',
        currentModelId: 'openai/gpt-4o',
        requestsPerMonth: 40_000,
        avgInputTokens: 2_200,
        avgOutputTokens: 350,
        taskType: 'chat',
        qualityRequirement: 'good_enough',
        repeatedPrefixRatio: 0.7,
        batchableRatio: 0,
        inferredFields: [
          'avgInputTokens',
          'avgOutputTokens',
          'qualityRequirement',
          'repeatedPrefixRatio',
        ],
      },
      {
        id: 'preset-support-2',
        label: 'Nightly Ticket Tagger',
        currentModelId: 'openai/gpt-4o',
        requestsPerMonth: 200_000,
        avgInputTokens: 600,
        avgOutputTokens: 60,
        taskType: 'classification_extraction',
        qualityRequirement: 'cheapest_that_works',
        repeatedPrefixRatio: 0.4,
        batchableRatio: 1,
        inferredFields: [
          'currentModelId',
          'avgInputTokens',
          'avgOutputTokens',
          'qualityRequirement',
          'repeatedPrefixRatio',
          'batchableRatio',
        ],
      },
    ],
  },
  {
    id: 'coding-rag',
    title: 'Coding Assistant + RAG Search',
    subtitle: '25k Claude Sonnet 4 completions + 120k Gemini 2.5 Pro queries',
    prompt:
      'Coding assistant on Claude Sonnet 4 doing 25k completions/mo (3k input, 800 output tokens) plus a RAG search endpoint handling 120k queries/mo on Gemini 2.5 Pro.',
    lines: [
      {
        id: 'preset-coding-1',
        label: 'Coding Assistant',
        currentModelId: 'anthropic/claude-sonnet-4',
        requestsPerMonth: 25_000,
        avgInputTokens: 3_000,
        avgOutputTokens: 800,
        taskType: 'code_generation',
        qualityRequirement: 'must_stay_frontier',
        repeatedPrefixRatio: 0.55,
        batchableRatio: 0,
        inferredFields: ['qualityRequirement', 'repeatedPrefixRatio'],
      },
      {
        id: 'preset-coding-2',
        label: 'RAG Search Endpoint',
        currentModelId: 'google/gemini-2.5-pro',
        requestsPerMonth: 120_000,
        avgInputTokens: 2_500,
        avgOutputTokens: 300,
        taskType: 'rag_qa',
        qualityRequirement: 'good_enough',
        repeatedPrefixRatio: 0.6,
        batchableRatio: 0,
        inferredFields: [
          'avgInputTokens',
          'avgOutputTokens',
          'qualityRequirement',
          'repeatedPrefixRatio',
        ],
      },
    ],
  },
];

function createDefaultLine(index = 1, customId?: string): ParsedWorkloadLine {
  return {
    id: customId ?? `line-default-${index}`,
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

function formatUsd(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  if (safe >= 100) {
    return Math.round(safe).toLocaleString();
  }
  return safe.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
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
    setLines((prev) => [
      ...prev,
      createDefaultLine(prev.length + 1, `line-${Date.now()}-${prev.length + 1}`),
    ]);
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

  function handleSelectPreset(preset: ScenarioPreset) {
    setDescription(preset.prompt);
    setLines(
      preset.lines.map((line) => ({
        ...line,
        inferredFields: [...line.inferredFields],
      }))
    );
    setReport(null);
    setPendingReview(true);
    setIntakeNotice({
      type: 'success',
      text: `Auto-filled ${preset.lines.length} workload line(s) from the "${preset.title}" preset. Review the highlighted "Inferred" fields below, then click Calculate Savings Report.`,
    });
  }

  function renderInferredBadge(line: ParsedWorkloadLine, field: InferredFieldKey) {
    if (!line.inferredFields.includes(field)) return null;
    return (
      <span className="ml-2 inline-flex items-center rounded-md border border-[#D4AF37]/35 bg-[#D4AF37]/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#E8C96A]">
        Inferred
      </span>
    );
  }

  const totalBaselineSpend = lines.reduce((sum, line) => {
    const model = MODELS.find((m) => m.id === line.currentModelId) ?? MODELS[0];
    return (
      sum +
      calculateBaseMonthlyCost(
        model,
        Number(line.requestsPerMonth) || 0,
        Number(line.avgInputTokens) || 0,
        Number(line.avgOutputTokens) || 0
      )
    );
  }, 0);

  return (
    <div className="space-y-8">
      {/* 1. Plain-English AI Intake Card */}
      <section className="luxury-card rounded-2xl p-6 sm:p-8 transition-all duration-300 hover:border-[#D4AF37]/30 focus-within:border-[#D4AF37]/55">
        <div className="flex flex-wrap items-start sm:items-center justify-between gap-3 mb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-5 items-center rounded-md border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-2 text-[10px] font-semibold uppercase tracking-widest text-[#E8C96A]">
                Step 01
              </span>
              <h2 className="text-base sm:text-lg font-semibold text-[#F5F5F2] flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#D4AF37] shrink-0" />
                Describe your LLM workload in plain English
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#9A9AA2]">
              Skip manual token math—AI extracts your workload lines for you to review before calculating.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setAiEnabled((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
              aiEnabled
                ? 'border-[#D4AF37]/40 bg-[#D4AF37]/10 text-[#E8C96A]'
                : 'border-white/10 bg-[#16161A] text-[#9A9AA2]'
            }`}
          >
            {aiEnabled ? <Bot className="h-4 w-4" /> : <BotOff className="h-4 w-4" />}
            AI Intake: {aiEnabled ? 'ON' : 'OFF (Manual Mode)'}
          </button>
        </div>

        {aiEnabled ? (
          <div className="space-y-4">
            <div className="relative">
              <textarea
                rows={3}
                maxLength={MAX_INTAKE_INPUT_LENGTH}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder='e.g., "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."'
                className="w-full rounded-xl border border-white/10 bg-[#0B0B0E] p-3.5 pb-9 text-sm text-[#F5F5F2] placeholder-[#63636C] focus:border-[#D4AF37]/70 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/15 transition-all"
              />
              <span className="pointer-events-none absolute bottom-2.5 right-3 rounded-md border border-white/10 bg-[#121216] px-2 py-0.5 text-[11px] font-mono tabular-nums text-[#9A9AA2]">
                {description.length}/{MAX_INTAKE_INPUT_LENGTH}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {SCENARIO_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className="group flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#111115] p-3.5 text-left hover:-translate-y-0.5 hover:border-[#D4AF37]/50 hover:bg-[#16161B] hover:shadow-lg transition-all duration-300"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#D4AF37]/25 bg-[#D4AF37]/10 text-[#E8C96A]">
                      {preset.id === 'support-tagger' ? (
                        <MessageSquareText className="h-4 w-4" />
                      ) : (
                        <Code2 className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#F5F5F2] group-hover:text-[#E8C96A] transition-colors">
                        {preset.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#9A9AA2] truncate">
                        {preset.subtitle}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#63636C] group-hover:text-[#D4AF37] group-hover:translate-x-1 transition-all" />
                </button>
              ))}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={isParsing}
                onClick={handlePlainEnglishParse}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#E8C96A] via-[#D4AF37] to-[#B8922A] px-5 py-2.5 text-sm font-bold text-[#060608] shadow-lg shadow-[#D4AF37]/15 hover:brightness-110 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-[#D4AF37]/20 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none transition-all"
              >
                {isParsing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {isParsing ? 'Extracting Workload...' : 'Auto-Fill Workload'}
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-white/[0.08] bg-[#0B0B0E] p-4 text-sm text-[#9A9AA2]">
            AI intake is disabled. Enter or edit your workload lines directly in the manual form below—100% of cost calculations run deterministically without AI.
          </div>
        )}

        {intakeNotice && (
          <div
            role="status"
            className={`mt-4 flex items-start gap-2.5 rounded-xl border p-3.5 text-sm animate-fade-in-up ${
              intakeNotice.type === 'warning'
                ? 'border-[#D4AF37]/35 bg-[#D4AF37]/10 text-[#F3DC8B]'
                : 'border-[#38B28B]/35 bg-[#38B28B]/10 text-[#F5F5F2]'
            }`}
          >
            {intakeNotice.type === 'warning' ? (
              <AlertTriangle className="h-5 w-5 shrink-0 text-[#D4AF37]" />
            ) : (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#38B28B]" />
            )}
            <span>{intakeNotice.text}</span>
          </div>
        )}
      </section>

      {/* 2. Multi-Line Workload Form */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-5 items-center rounded-md border border-white/10 bg-[#111114] px-2 text-[10px] font-semibold uppercase tracking-widest text-[#9A9AA2]">
                Step 02
              </span>
              <h2 className="text-base sm:text-lg font-semibold text-[#F5F5F2]">
                Workload Breakdown ({lines.length} {lines.length === 1 ? 'line' : 'lines'})
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#9A9AA2]">
              Auto-saved in your browser. Changes persist across page reloads.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#111114] px-3 py-2 text-xs font-medium text-[#9A9AA2] hover:border-white/20 hover:text-[#F5F5F2] active:scale-95 transition-all"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={addLine}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3.5 py-2 text-xs font-semibold text-[#E8C96A] hover:bg-[#D4AF37]/20 hover:border-[#D4AF37]/60 active:scale-95 transition-all"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Workload Line
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {lines.map((line, index) => {
            const selectedModel =
              MODELS.find((m) => m.id === line.currentModelId) ?? MODELS[0];
            const providerModels = MODELS.filter(
              (m) => m.provider === selectedModel.provider
            );
            const currentEstMonthly = calculateBaseMonthlyCost(
              selectedModel,
              Number(line.requestsPerMonth) || 0,
              Number(line.avgInputTokens) || 0,
              Number(line.avgOutputTokens) || 0
            );
            const hasCache = line.repeatedPrefixRatio > 0;
            const hasBatch = line.batchableRatio > 0;

            return (
              <div
                key={line.id}
                className="luxury-card rounded-2xl p-5 sm:p-6 space-y-5 transition-all duration-300 hover:border-white/20 animate-fade-in-up"
              >
                {/* Card Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
                  <div className="flex items-center gap-3 flex-1 min-w-[200px]">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/30 text-xs font-bold text-[#E8C96A] tabular-nums">
                      {index + 1}
                    </span>
                    <input
                      type="text"
                      aria-label={`Workload ${index + 1} name`}
                      value={line.label}
                      onChange={(e) => updateLine(line.id, 'label', e.target.value)}
                      className="w-full max-w-sm min-h-[44px] rounded-xl border border-white/10 bg-[#121216] px-3.5 py-2 text-sm font-medium text-[#F5F5F2] focus:border-[#D4AF37]/65 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/15 transition-all"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 ml-auto">
                    {hasCache && (
                      <span className="inline-flex items-center rounded-full border border-[#38B28B]/30 bg-[#38B28B]/10 px-2.5 py-1 text-[11px] font-semibold text-[#38B28B]">
                        Cache Active
                      </span>
                    )}
                    {hasBatch && (
                      <span className="inline-flex items-center rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-2.5 py-1 text-[11px] font-semibold text-[#E8C96A]">
                        Batch Ready
                      </span>
                    )}

                    <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#0B0B0E] px-3.5 py-2 text-xs">
                      <span
                        className={`h-2 w-2 rounded-full shrink-0 ${PROVIDER_DOT_CLASS[selectedModel.provider]}`}
                      />
                      <span className="text-[#9A9AA2]">Current Est:</span>
                      <span className="font-mono font-semibold text-[#E8C96A] tabular-nums">
                        ${formatUsd(currentEstMonthly)}/mo
                      </span>
                    </div>

                    {lines.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Remove ${line.label}`}
                        onClick={() => removeLine(line.id)}
                        className="rounded-xl border border-transparent p-2.5 text-[#9A9AA2] hover:border-[#C45D5D]/35 hover:bg-[#C45D5D]/10 hover:text-[#E88484] active:scale-95 transition-all"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Dropdowns Row */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {/* Provider */}
                  <div>
                    <label className="block text-xs font-medium text-[#9A9AA2] mb-1.5">
                      Provider
                    </label>
                    <select
                      value={selectedModel.provider}
                      onChange={(e) =>
                        handleProviderChange(line.id, e.target.value as ProviderId)
                      }
                      className="luxury-select w-full min-h-[44px] rounded-xl px-3 py-2 text-sm"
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
                    <label className="block text-xs font-medium text-[#9A9AA2] mb-1.5">
                      Current Model
                      {renderInferredBadge(line, 'currentModelId')}
                    </label>
                    <select
                      value={line.currentModelId}
                      onChange={(e) =>
                        updateLine(line.id, 'currentModelId', e.target.value)
                      }
                      className="luxury-select w-full min-h-[44px] rounded-xl px-3 py-2 text-sm"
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
                    <label className="block text-xs font-medium text-[#9A9AA2] mb-1.5">
                      Task Type
                      {renderInferredBadge(line, 'taskType')}
                    </label>
                    <select
                      value={line.taskType}
                      onChange={(e) =>
                        updateLine(line.id, 'taskType', e.target.value as TaskType)
                      }
                      className="luxury-select w-full min-h-[44px] rounded-xl px-3 py-2 text-sm"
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
                    <label className="block text-xs font-medium text-[#9A9AA2] mb-1.5">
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
                      className="luxury-select w-full min-h-[44px] rounded-xl px-3 py-2 text-sm"
                    >
                      {Object.entries(QUALITY_LABELS).map(([val, label]) => (
                        <option key={val} value={val}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Token Inputs & Sliders Row */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5 items-end">
                  {/* Requests / Month */}
                  <div>
                    <label className="block text-xs font-medium text-[#9A9AA2] mb-1.5">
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
                      className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#121216] px-3 py-2 text-sm font-mono tabular-nums text-[#F5F5F2] focus:border-[#D4AF37]/65 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/15 transition-all"
                    />
                  </div>

                  {/* Avg Input Tokens */}
                  <div>
                    <label className="block text-xs font-medium text-[#9A9AA2] mb-1.5">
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
                      className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#121216] px-3 py-2 text-sm font-mono tabular-nums text-[#F5F5F2] focus:border-[#D4AF37]/65 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/15 transition-all"
                    />
                  </div>

                  {/* Avg Output Tokens */}
                  <div>
                    <label className="block text-xs font-medium text-[#9A9AA2] mb-1.5">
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
                      className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#121216] px-3 py-2 text-sm font-mono tabular-nums text-[#F5F5F2] focus:border-[#D4AF37]/65 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/15 transition-all"
                    />
                  </div>

                  {/* Repeated Prefix Slider */}
                  <div className="rounded-xl border border-white/10 bg-[#121216] px-3 py-2.5 min-h-[44px] flex flex-col justify-center">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#9A9AA2] mb-2">
                      <span className="truncate">
                        Repeated Prefix
                        {renderInferredBadge(line, 'repeatedPrefixRatio')}
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-[#E8C96A] shrink-0">
                        {Math.round(line.repeatedPrefixRatio * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label={`Repeated Prefix (Cache) for ${line.label}`}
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
                    />
                  </div>

                  {/* Can Wait 24h Slider */}
                  <div className="rounded-xl border border-white/10 bg-[#121216] px-3 py-2.5 min-h-[44px] flex flex-col justify-center">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#9A9AA2] mb-2">
                      <span className="truncate">
                        Can Wait 24h (Batch)
                        {renderInferredBadge(line, 'batchableRatio')}
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-[#E8C96A] shrink-0">
                        {Math.round(line.batchableRatio * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label={`Can Wait 24h (Batch) for ${line.label}`}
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
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Floating Glass Sticky Action Dock */}
        <div className="sticky bottom-3 sm:bottom-5 z-20 rounded-2xl border border-[#D4AF37]/25 bg-[#0D0D11]/90 backdrop-blur-2xl px-5 py-4 shadow-[0_20px_50px_rgba(0,0,0,0.9)]">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2 text-xs text-[#9A9AA2]">
                <span>Estimated Baseline Spend:</span>
                <span className="font-mono text-sm sm:text-base font-bold text-[#F5F5F2] tabular-nums">
                  ${formatUsd(totalBaselineSpend)}/mo
                </span>
              </div>
              {pendingReview && (
                <p className="text-xs text-[#E8C96A]">
                  Review the highlighted &ldquo;Inferred&rdquo; values above, then calculate your report.
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleCalculate}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#E8C96A] via-[#D4AF37] to-[#B8922A] px-6 py-3 text-sm font-bold text-[#060608] shadow-lg shadow-[#D4AF37]/15 hover:brightness-110 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-[#D4AF37]/25 active:scale-[0.98] transition-all"
            >
              <Calculator className="h-4 w-4" />
              Calculate Savings Report
            </button>
          </div>
        </div>
      </section>

      {/* 3. Full Results Dashboard, Shareable URL & Lead Capture */}
      {report && <OptimizationReportView report={report} lines={lines} />}
    </div>
  );
}
