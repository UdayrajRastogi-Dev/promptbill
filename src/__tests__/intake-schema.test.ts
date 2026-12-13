import { describe, it, expect } from 'vitest';
import {
  IntakeRequestSchema,
  MAX_INTAKE_INPUT_LENGTH,
  validateAndNormalizeIntake,
} from '@/lib/intake-schema';

describe('LLM Intake Schema & Validation', () => {
  it('1. accepts valid structured LLM output and preserves inferred field markers', () => {
    const mockLLMOutput = {
      lines: [
        {
          label: 'Customer Support Bot',
          currentModelId: 'openai/gpt-4o',
          requestsPerMonth: 40000,
          avgInputTokens: 2200,
          avgOutputTokens: 350,
          taskType: 'chat',
          qualityRequirement: 'good_enough',
          repeatedPrefixRatio: 0.7,
          batchableRatio: 0.0,
          inferredFields: ['avgInputTokens', 'avgOutputTokens', 'repeatedPrefixRatio'],
        },
        {
          label: 'Nightly Ticket Tagger',
          currentModelId: 'openai/gpt-4o',
          requestsPerMonth: 200000,
          avgInputTokens: 500,
          avgOutputTokens: 40,
          taskType: 'classification_extraction',
          qualityRequirement: 'cheapest_that_works',
          repeatedPrefixRatio: 0.3,
          batchableRatio: 1.0,
          inferredFields: ['avgInputTokens', 'avgOutputTokens'],
        },
      ],
      notes: 'Estimated token lengths from typical support chat and ticket tagging workloads.',
    };

    const result = validateAndNormalizeIntake(mockLLMOutput);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.lines).toHaveLength(2);
      expect(result.lines[0].inferredFields).toContain('repeatedPrefixRatio');
      expect(result.lines[1].batchableRatio).toBe(1.0);
    }
  });

  it('2. rejects hallucinated or unsupported model IDs from LLM output', () => {
    const badModelOutput = {
      lines: [
        {
          label: 'Hallucinated Model Job',
          currentModelId: 'openai/gpt-99-ultra',
          requestsPerMonth: 10000,
          avgInputTokens: 1000,
          avgOutputTokens: 200,
          taskType: 'chat',
          qualityRequirement: 'good_enough',
          repeatedPrefixRatio: 0.5,
          batchableRatio: 0,
          inferredFields: [],
        },
      ],
    };

    const result = validateAndNormalizeIntake(badModelOutput);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain('Unknown or unsupported model ID');
    }
  });

  it('3. rejects out-of-range ratios or negative token counts', () => {
    const outOfRangeOutput = {
      lines: [
        {
          label: 'Invalid Ratio Line',
          currentModelId: 'anthropic/claude-sonnet-4',
          requestsPerMonth: -500,
          avgInputTokens: 1000,
          avgOutputTokens: 200,
          taskType: 'summarisation',
          qualityRequirement: 'good_enough',
          repeatedPrefixRatio: 1.5, // Invalid > 1
          batchableRatio: 0,
          inferredFields: [],
        },
      ],
    };

    const result = validateAndNormalizeIntake(outOfRangeOutput);
    expect(result.success).toBe(false);
  });

  it('4. rejects empty lines array or malformed non-object LLM responses', () => {
    expect(validateAndNormalizeIntake(null).success).toBe(false);
    expect(validateAndNormalizeIntake('plain text response').success).toBe(false);
    expect(validateAndNormalizeIntake({ lines: [] }).success).toBe(false);
  });

  it('5. enforces maximum input character limit for abuse protection', () => {
    const tooLong = 'a'.repeat(MAX_INTAKE_INPUT_LENGTH + 1);
    const parsed = IntakeRequestSchema.safeParse({ description: tooLong });
    expect(parsed.success).toBe(false);
  });
});