import {
  MODELS,
  getModelById,
  type LLMModel,
  type QualityRequirement,
  type QualityScore,
  type TaskType,
} from './pricing';

export interface WorkloadLine {
  id: string;
  label: string;
  currentModelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  /** 0 to 1 (e.g., 0.6 means 60% of input tokens are a repeated prefix) */
  repeatedPrefixRatio: number;
  /** 0 to 1 (e.g., 0.5 means 50% of requests can wait up to 24 hours) */
  batchableRatio: number;
}

export interface LeverBreakdown {
  downgrade: number;
  caching: number;
  batch: number;
  routing: number;
  committedCapacity: number;
}

export interface ModelOption {
  model: LLMModel;
  estimatedMonthlyCost: number;
  qualityScore: QualityScore;
  tradeOff: string;
}

export interface LineOptimizationResult {
  lineId: string;
  label: string;
  currentModel: LLMModel;
  recommendedModel: LLMModel;
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  levers: LeverBreakdown;
  reason: string;
  topOptions: ModelOption[];
}

export interface OptimizationReport {
  lines: LineOptimizationResult[];
  totalCurrentMonthly: number;
  totalOptimizedMonthly: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  leverTotals: LeverBreakdown;
  /** 'high_savings' (> $1,000/mo), 'already_efficient' (< $50/mo), or 'standard' */
  savingsTier: 'high_savings' | 'already_efficient' | 'standard';
  assumptions: {
    cacheHitRate: number;
    routingEasyShare: number;
    meterlineCommittedDiscount: number;
    leverOrder: string[];
  };
}

export const CACHE_HIT_RATE = 0.95; // 95% reads, 5% writes for repeated prefix
export const ROUTING_EASY_SHARE = 0.3; // 30% easy requests routed to smallest tier
export const METERLINE_COMMITTED_DISCOUNT = 0.2; // Flat 20% off list price

const QUALITY_THRESHOLD: Record<QualityRequirement, QualityScore> = {
  must_stay_frontier: 3,
  good_enough: 2,
  cheapest_that_works: 1,
};

function clamp01(val: number): number {
  return Math.max(0, Math.min(1, val));
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

export function calculateBaseMonthlyCost(
  model: LLMModel,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number
): number {
  const safeRequests = Math.max(0, requestsPerMonth);
  const safeIn = Math.max(0, avgInputTokens);
  const safeOut = Math.max(0, avgOutputTokens);

  const totalInputM = (safeRequests * safeIn) / 1_000_000;
  const totalOutputM = (safeRequests * safeOut) / 1_000_000;

  return totalInputM * model.inputPricePer1M + totalOutputM * model.outputPricePer1M;
}

function describeTradeOff(option: LLMModel, current: LLMModel): string {
  if (option.id === current.id) {
    return 'Current model — zero migration effort.';
  }
  if (option.provider === current.provider) {
    return `Same provider (${option.providerName}) — drop-in API change with lower latency.`;
  }
  if (option.tierSize === 'smallest') {
    return 'Ultra-low cost and fast throughput; validate edge-case accuracy before full cutover.';
  }
  return `Cross-provider switch to ${option.providerName} — strong cost/quality ratio, requires SDK/key setup.`;
}

export function optimizeWorkloadLine(line: WorkloadLine): LineOptimizationResult {
  const currentModel = getModelById(line.currentModelId) ?? MODELS[0];
  const prefixRatio = clamp01(line.repeatedPrefixRatio);
  const batchRatio = clamp01(line.batchableRatio);
  const minQuality = QUALITY_THRESHOLD[line.qualityRequirement];

  // 0. Baseline current monthly cost
  const currentMonthlyCost = calculateBaseMonthlyCost(
    currentModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );

  // Eligible models meeting quality requirement for this task
  const eligibleModels = MODELS.filter(
    (m) => m.taskQuality[line.taskType] >= minQuality
  ).map((m) => ({
    model: m,
    cost: calculateBaseMonthlyCost(
      m,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens
    ),
  }));

  eligibleModels.sort((a, b) => a.cost - b.cost);

  const cheapestEligible = eligibleModels[0] ?? {
    model: currentModel,
    cost: currentMonthlyCost,
  };

  // 1. Lever 1: Model Downgrade
  const shouldDowngrade = cheapestEligible.cost < currentMonthlyCost;
  const recommendedModel = shouldDowngrade ? cheapestEligible.model : currentModel;
  const targetBaseCost = shouldDowngrade ? cheapestEligible.cost : currentMonthlyCost;
  const downgradeSavings = Math.max(0, currentMonthlyCost - targetBaseCost);

  let runningCost = targetBaseCost;

  // 2. Lever 2: Prompt Caching (strictly on recommendedModel, never on replaced model)
  let cachingSavings = 0;
  if (recommendedModel.cacheReadPricePer1M !== null && prefixRatio > 0 && runningCost > 0) {
    const totalInputM =
      (Math.max(0, line.requestsPerMonth) * Math.max(0, line.avgInputTokens)) / 1_000_000;
    const repeatedInputM = totalInputM * prefixRatio;
    const uncachedPrefixCost = repeatedInputM * recommendedModel.inputPricePer1M;

    const writeCost =
      repeatedInputM *
      (1 - CACHE_HIT_RATE) *
      recommendedModel.inputPricePer1M *
      recommendedModel.cacheWriteMultiplier;
    const readCost =
      repeatedInputM * CACHE_HIT_RATE * recommendedModel.cacheReadPricePer1M;

    cachingSavings = Math.max(0, uncachedPrefixCost - (writeCost + readCost));
    cachingSavings = Math.min(cachingSavings, runningCost);
    runningCost -= cachingSavings;
  }

  // 3. Lever 3: Batch Pricing (applied to remaining runningCost after downgrade + caching)
  let batchSavings = 0;
  if (recommendedModel.batchDiscountRatio > 0 && batchRatio > 0 && runningCost > 0) {
    batchSavings = runningCost * batchRatio * recommendedModel.batchDiscountRatio;
    runningCost -= batchSavings;
  }

  // 4. Lever 4: Smart Routing (30% easy traffic to cheapest smallest model, only if not already smallest)
  let routingSavings = 0;
  if (recommendedModel.tierSize !== 'smallest' && runningCost > 0) {
    const smallestCandidates = MODELS.filter((m) => m.tierSize === 'smallest').map((m) => ({
      model: m,
      cost: calculateBaseMonthlyCost(
        m,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens
      ),
    }));
    smallestCandidates.sort((a, b) => a.cost - b.cost);
    const cheapestSmall = smallestCandidates[0];

    if (cheapestSmall) {
      const smallEffectiveCost =
        cheapestSmall.cost * (1 - batchRatio * cheapestSmall.model.batchDiscountRatio);
      const currentEasySlice = runningCost * ROUTING_EASY_SHARE;
      const smallEasySlice = smallEffectiveCost * ROUTING_EASY_SHARE;

      routingSavings = Math.max(0, currentEasySlice - smallEasySlice);
      runningCost -= routingSavings;
    }
  }

  // 5. Lever 5: Meterline Committed Capacity (flat 20% off remaining optimized spend)
  const committedCapacitySavings = runningCost * METERLINE_COMMITTED_DISCOUNT;
  const optimizedMonthlyCost = Math.max(0, runningCost - committedCapacitySavings);
  const monthlySavings = Math.max(0, currentMonthlyCost - optimizedMonthlyCost);

  // Build one-sentence reason
  const reasonParts: string[] = [];
  if (shouldDowngrade) {
    reasonParts.push(
      `Switch from ${currentModel.name} to ${recommendedModel.name} (meets your quality tier for ${line.taskType.replace('_', ' ')})`
    );
  } else {
    reasonParts.push(`Keep ${currentModel.name} as it is already the most cost-effective fit`);
  }
  if (cachingSavings > 0) reasonParts.push('enable prompt caching');
  if (batchSavings > 0) reasonParts.push('move async traffic to Batch API');
  if (routingSavings > 0) reasonParts.push('route 30% easy queries to a small model');
  const reason = `${reasonParts.join(', ')} plus Meterline's 20% committed-use discount.`;

  const topOptions: ModelOption[] = eligibleModels.slice(0, 3).map((item) => ({
    model: item.model,
    estimatedMonthlyCost: round2(item.cost),
    qualityScore: item.model.taskQuality[line.taskType],
    tradeOff: describeTradeOff(item.model, currentModel),
  }));

  return {
    lineId: line.id,
    label: line.label,
    currentModel,
    recommendedModel,
    currentMonthlyCost: round2(currentMonthlyCost),
    optimizedMonthlyCost: round2(optimizedMonthlyCost),
    monthlySavings: round2(monthlySavings),
    annualSavings: round2(monthlySavings * 12),
    levers: {
      downgrade: round2(downgradeSavings),
      caching: round2(cachingSavings),
      batch: round2(batchSavings),
      routing: round2(routingSavings),
      committedCapacity: round2(committedCapacitySavings),
    },
    reason,
    topOptions,
  };
}

export function optimizeWorkload(lines: WorkloadLine[]): OptimizationReport {
  const results = lines.map(optimizeWorkloadLine);

  const totalCurrentMonthly = round2(
    results.reduce((sum, r) => sum + r.currentMonthlyCost, 0)
  );
  const totalOptimizedMonthly = round2(
    results.reduce((sum, r) => sum + r.optimizedMonthlyCost, 0)
  );
  const totalMonthlySavings = round2(Math.max(0, totalCurrentMonthly - totalOptimizedMonthly));
  const totalAnnualSavings = round2(totalMonthlySavings * 12);

  const leverTotals: LeverBreakdown = {
    downgrade: round2(results.reduce((sum, r) => sum + r.levers.downgrade, 0)),
    caching: round2(results.reduce((sum, r) => sum + r.levers.caching, 0)),
    batch: round2(results.reduce((sum, r) => sum + r.levers.batch, 0)),
    routing: round2(results.reduce((sum, r) => sum + r.levers.routing, 0)),
    committedCapacity: round2(
      results.reduce((sum, r) => sum + r.levers.committedCapacity, 0)
    ),
  };

  let savingsTier: OptimizationReport['savingsTier'] = 'standard';
  if (totalMonthlySavings > 1000) {
    savingsTier = 'high_savings';
  } else if (totalMonthlySavings < 50) {
    savingsTier = 'already_efficient';
  }

  return {
    lines: results,
    totalCurrentMonthly,
    totalOptimizedMonthly,
    totalMonthlySavings,
    totalAnnualSavings,
    leverTotals,
    savingsTier,
    assumptions: {
      cacheHitRate: CACHE_HIT_RATE,
      routingEasyShare: ROUTING_EASY_SHARE,
      meterlineCommittedDiscount: METERLINE_COMMITTED_DISCOUNT,
      leverOrder: [
        '1. Model Downgrade (cheapest model meeting task quality tier)',
        '2. Prompt Caching (applied to recommended model only, 95% hit rate)',
        '3. Batch Pricing (applied to remaining cost after downgrade & caching)',
        '4. Smart Routing (30% easy requests routed to smallest tier if not already smallest)',
        '5. Meterline Committed Capacity (flat 20% off final optimized spend)',
      ],
    },
  };
}