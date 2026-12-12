import { describe, it, expect } from 'vitest';
import { MODELS, getModelById } from '@/lib/pricing';
import {
  calculateBaseMonthlyCost,
  optimizeWorkload,
  optimizeWorkloadLine,
  type WorkloadLine,
} from '@/lib/cost-engine';

describe('Pricing Catalog & Cost Engine', () => {
  it('1. supports at least 6 providers with flagship, mid-tier, and smallest models', () => {
    const providers = new Set(MODELS.map((m) => m.provider));
    expect(providers.size).toBeGreaterThanOrEqual(6);

    for (const provider of providers) {
      const tiers = new Set(
        MODELS.filter((m) => m.provider === provider).map((m) => m.tierSize)
      );
      expect(tiers.has('flagship')).toBe(true);
      expect(tiers.has('mid-tier')).toBe(true);
      expect(tiers.has('smallest')).toBe(true);
    }
  });

  it('2. calculates exact baseline monthly cost from published token prices', () => {
    const gpt4o = getModelById('openai/gpt-4o')!;
    // 100,000 req * 1,000 in = 100M in ($2.50/1M = $250)
    // 100,000 req * 500 out = 50M out ($10.00/1M = $500)
    // Total = $750
    const cost = calculateBaseMonthlyCost(gpt4o, 100_000, 1_000, 500);
    expect(cost).toBeCloseTo(750, 2);
  });

  it('3. respects quality requirements when recommending a model downgrade', () => {
    const line: WorkloadLine = {
      id: 'line-1',
      label: 'Code Assistant',
      currentModelId: 'anthropic/claude-sonnet-4',
      requestsPerMonth: 50_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 1_000,
      taskType: 'code_generation',
      qualityRequirement: 'must_stay_frontier',
      repeatedPrefixRatio: 0,
      batchableRatio: 0,
    };

    const result = optimizeWorkloadLine(line);
    // Recommended model must have quality score 3 for code_generation
    expect(result.recommendedModel.taskQuality.code_generation).toBe(3);
    expect(result.optimizedMonthlyCost).toBeLessThan(result.currentMonthlyCost);
  });

  it('4. NEVER double-counts levers (sum of all levers equals total savings exactly)', () => {
    const line: WorkloadLine = {
      id: 'line-2',
      label: 'Support Bot + Nightly Jobs',
      currentModelId: 'anthropic/claude-sonnet-4',
      requestsPerMonth: 200_000,
      avgInputTokens: 3_000,
      avgOutputTokens: 500,
      taskType: 'summarisation',
      qualityRequirement: 'good_enough',
      repeatedPrefixRatio: 0.7,
      batchableRatio: 0.5,
    };

    const result = optimizeWorkloadLine(line);
    const sumOfLevers =
      result.levers.downgrade +
      result.levers.caching +
      result.levers.batch +
      result.levers.routing +
      result.levers.committedCapacity;

    // Total savings must equal the sum of individual levers (within rounding tolerance)
    expect(Math.abs(sumOfLevers - result.monthlySavings)).toBeLessThanOrEqual(0.05);
    // Optimized cost can never go negative
    expect(result.optimizedMonthlyCost).toBeGreaterThanOrEqual(0);
    // Caching + batch + routing must not exceed post-downgrade cost
    const postDowngradeCost = result.currentMonthlyCost - result.levers.downgrade;
    expect(
      result.levers.caching + result.levers.batch + result.levers.routing
    ).toBeLessThanOrEqual(postDowngradeCost + 0.05);
  });

  it('5. flags already-efficient setups honestly when monthly savings are under $50', () => {
    const smallLine: WorkloadLine = {
      id: 'line-3',
      label: 'Low-volume Classifier',
      currentModelId: 'groq/llama-3.1-8b-instant',
      requestsPerMonth: 10_000,
      avgInputTokens: 300,
      avgOutputTokens: 50,
      taskType: 'classification_extraction',
      qualityRequirement: 'cheapest_that_works',
      repeatedPrefixRatio: 0.2,
      batchableRatio: 0,
    };

    const report = optimizeWorkload([smallLine]);
    expect(report.savingsTier).toBe('already_efficient');
    expect(report.totalMonthlySavings).toBeLessThan(50);
  });

  it('6. flags high-savings workloads (>$1,000/mo) for Meterline lead capture', () => {
    const bigLine: WorkloadLine = {
      id: 'line-4',
      label: 'High-volume GPT-4o Extraction',
      currentModelId: 'openai/gpt-4o',
      requestsPerMonth: 500_000,
      avgInputTokens: 1_500,
      avgOutputTokens: 400,
      taskType: 'classification_extraction',
      qualityRequirement: 'good_enough',
      repeatedPrefixRatio: 0.5,
      batchableRatio: 0.4,
    };

    const report = optimizeWorkload([bigLine]);
    expect(report.savingsTier).toBe('high_savings');
    expect(report.totalMonthlySavings).toBeGreaterThan(1000);
    expect(report.totalAnnualSavings).toBeCloseTo(report.totalMonthlySavings * 12, 1);
  });
});