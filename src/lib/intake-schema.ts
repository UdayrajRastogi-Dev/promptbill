import { z } from 'zod';
import { getModelById } from './pricing';
import type { WorkloadLine } from './cost-engine';

export const TASK_TYPES = [
  'chat',
  'classification_extraction',
  'summarisation',
  'code_generation',
  'rag_qa',
  'agentic_multistep',
] as const;

export const QUALITY_REQUIREMENTS = [
  'must_stay_frontier',
  'good_enough',
  'cheapest_that_works',
] as const;

export const INFERRED_FIELD_KEYS = [
  'currentModelId',
  'requestsPerMonth',
  'avgInputTokens',
  'avgOutputTokens',
  'taskType',
  'qualityRequirement',
  'repeatedPrefixRatio',
  'batchableRatio',
] as const;

export type InferredFieldKey = (typeof INFERRED_FIELD_KEYS)[number];

export const ExtractedWorkloadLineSchema = z.object({
  label: z.string().min(1).max(80),
  currentModelId: z.string().refine((id) => Boolean(getModelById(id)), {
    message: 'Unknown or unsupported model ID',
  }),
  requestsPerMonth: z.number().int().min(1).max(1_000_000_000),
  avgInputTokens: z.number().int().min(1).max(2_000_000),
  avgOutputTokens: z.number().int().min(1).max(500_000),
  taskType: z.enum(TASK_TYPES),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
  repeatedPrefixRatio: z.number().min(0).max(1),
  batchableRatio: z.number().min(0).max(1),
  inferredFields: z.array(z.enum(INFERRED_FIELD_KEYS)).default([]),
});

export const LLMIntakeResponseSchema = z.object({
  lines: z.array(ExtractedWorkloadLineSchema).min(1).max(10),
  notes: z.string().max(300).optional(),
});

export type ExtractedWorkloadLine = z.infer<typeof ExtractedWorkloadLineSchema>;
export type LLMIntakeResponse = z.infer<typeof LLMIntakeResponseSchema>;

export const MAX_INTAKE_INPUT_LENGTH = 1500;

export const IntakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, 'Please describe your workload in at least 10 characters.')
    .max(
      MAX_INTAKE_INPUT_LENGTH,
      `Description must be ${MAX_INTAKE_INPUT_LENGTH} characters or fewer.`
    ),
});

export interface ParsedWorkloadLine extends WorkloadLine {
  inferredFields: InferredFieldKey[];
}

export function validateAndNormalizeIntake(raw: unknown): {
  success: true;
  lines: ParsedWorkloadLine[];
  notes?: string;
} | {
  success: false;
  error: string;
} {
  const parsed = LLMIntakeResponseSchema.safeParse(raw);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      success: false,
      error: firstIssue
        ? `${firstIssue.path.join('.')}: ${firstIssue.message}`
        : 'Invalid structured output from LLM',
    };
  }

  const lines: ParsedWorkloadLine[] = parsed.data.lines.map((line, index) => ({
    id: `ai-line-${Date.now()}-${index}`,
    label: line.label,
    currentModelId: line.currentModelId,
    requestsPerMonth: line.requestsPerMonth,
    avgInputTokens: line.avgInputTokens,
    avgOutputTokens: line.avgOutputTokens,
    taskType: line.taskType,
    qualityRequirement: line.qualityRequirement,
    repeatedPrefixRatio: line.repeatedPrefixRatio,
    batchableRatio: line.batchableRatio,
    inferredFields: line.inferredFields,
  }));

  return {
    success: true,
    lines,
    notes: parsed.data.notes,
  };
}