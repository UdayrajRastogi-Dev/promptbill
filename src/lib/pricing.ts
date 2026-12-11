export type ProviderId =
  | 'openai'
  | 'anthropic'
  | 'google'
  | 'mistral'
  | 'deepseek'
  | 'groq';

export type ModelTierSize = 'flagship' | 'mid-tier' | 'smallest';

export type TaskType =
  | 'chat'
  | 'classification_extraction'
  | 'summarisation'
  | 'code_generation'
  | 'rag_qa'
  | 'agentic_multistep';

export type QualityRequirement =
  | 'must_stay_frontier'
  | 'good_enough'
  | 'cheapest_that_works';

// 1 = basic/fast, 2 = solid mid-tier, 3 = frontier
export type QualityScore = 1 | 2 | 3;

export interface LLMModel {
  id: string;
  name: string;
  provider: ProviderId;
  providerName: string;
  tierSize: ModelTierSize;
  /** USD per 1M input tokens */
  inputPricePer1M: number;
  /** USD per 1M output tokens */
  outputPricePer1M: number;
  /** USD per 1M cached input read tokens (null if caching unsupported) */
  cacheReadPricePer1M: number | null;
  /** Multiplier for cache write (e.g., 1.25 for Anthropic, 1.0 for OpenAI/DeepSeek) */
  cacheWriteMultiplier: number;
  /** Batch API discount ratio (e.g., 0.50 means 50% off; 0 if unsupported) */
  batchDiscountRatio: number;
  /** Task-specific quality score (1-3) backed by MODEL_TIERS.md */
  taskQuality: Record<TaskType, QualityScore>;
  pricingUrl: string;
}

export const MODELS: LLMModel[] = [
  // ================= OPENAI =================
  {
    id: 'openai/gpt-4o',
    name: 'GPT-4o',
    provider: 'openai',
    providerName: 'OpenAI',
    tierSize: 'flagship',
    inputPricePer1M: 2.5,
    outputPricePer1M: 10.0,
    cacheReadPricePer1M: 1.25,
    cacheWriteMultiplier: 1.0,
    batchDiscountRatio: 0.5,
    taskQuality: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multistep: 3,
    },
    pricingUrl: 'https://openai.com/api/pricing/',
  },
  {
    id: 'openai/gpt-4.1-mini',
    name: 'GPT-4.1 Mini',
    provider: 'openai',
    providerName: 'OpenAI',
    tierSize: 'mid-tier',
    inputPricePer1M: 0.4,
    outputPricePer1M: 1.6,
    cacheReadPricePer1M: 0.1,
    cacheWriteMultiplier: 1.0,
    batchDiscountRatio: 0.5,
    taskQuality: {
      chat: 2,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 2,
      rag_qa: 2,
      agentic_multistep: 2,
    },
    pricingUrl: 'https://openai.com/api/pricing/',
  },
  {
    id: 'openai/gpt-4o-mini',
    name: 'GPT-4o Mini',
    provider: 'openai',
    providerName: 'OpenAI',
    tierSize: 'smallest',
    inputPricePer1M: 0.15,
    outputPricePer1M: 0.6,
    cacheReadPricePer1M: 0.075,
    cacheWriteMultiplier: 1.0,
    batchDiscountRatio: 0.5,
    taskQuality: {
      chat: 2,
      classification_extraction: 2,
      summarisation: 2,
      code_generation: 1,
      rag_qa: 2,
      agentic_multistep: 1,
    },
    pricingUrl: 'https://openai.com/api/pricing/',
  },

  // ================= ANTHROPIC =================
  {
    id: 'anthropic/claude-sonnet-4',
    name: 'Claude Sonnet 4',
    provider: 'anthropic',
    providerName: 'Anthropic',
    tierSize: 'flagship',
    inputPricePer1M: 3.0,
    outputPricePer1M: 15.0,
    cacheReadPricePer1M: 0.3,
    cacheWriteMultiplier: 1.25,
    batchDiscountRatio: 0.5,
    taskQuality: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multistep: 3,
    },
    pricingUrl: 'https://www.anthropic.com/pricing',
  },
  {
    id: 'anthropic/claude-3-5-sonnet',
    name: 'Claude 3.5 Sonnet',
    provider: 'anthropic',
    providerName: 'Anthropic',
    tierSize: 'mid-tier',
    inputPricePer1M: 3.0,
    outputPricePer1M: 15.0,
    cacheReadPricePer1M: 0.3,
    cacheWriteMultiplier: 1.25,
    batchDiscountRatio: 0.5,
    taskQuality: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multistep: 2,
    },
    pricingUrl: 'https://www.anthropic.com/pricing',
  },
  {
    id: 'anthropic/claude-3-5-haiku',
    name: 'Claude 3.5 Haiku',
    provider: 'anthropic',
    providerName: 'Anthropic',
    tierSize: 'smallest',
    inputPricePer1M: 0.8,
    outputPricePer1M: 4.0,
    cacheReadPricePer1M: 0.08,
    cacheWriteMultiplier: 1.25,
    batchDiscountRatio: 0.5,
    taskQuality: {
      chat: 2,
      classification_extraction: 2,
      summarisation: 2,
      code_generation: 2,
      rag_qa: 2,
      agentic_multistep: 1,
    },
    pricingUrl: 'https://www.anthropic.com/pricing',
  },

  // ================= GOOGLE GEMINI =================
  {
    id: 'google/gemini-2.5-pro',
    name: 'Gemini 2.5 Pro',
    provider: 'google',
    providerName: 'Google',
    tierSize: 'flagship',
    inputPricePer1M: 1.25,
    outputPricePer1M: 10.0,
    cacheReadPricePer1M: 0.31,
    cacheWriteMultiplier: 1.0,
    batchDiscountRatio: 0.5,
    taskQuality: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multistep: 3,
    },
    pricingUrl: 'https://ai.google.dev/pricing',
  },
  {
    id: 'google/gemini-2.5-flash',
    name: 'Gemini 2.5 Flash',
    provider: 'google',
    providerName: 'Google',
    tierSize: 'mid-tier',
    inputPricePer1M: 0.15,
    outputPricePer1M: 0.6,
    cacheReadPricePer1M: 0.0375,
    cacheWriteMultiplier: 1.0,
    batchDiscountRatio: 0.5,
    taskQuality: {
      chat: 2,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 2,
      rag_qa: 3,
      agentic_multistep: 2,
    },
    pricingUrl: 'https://ai.google.dev/pricing',
  },
  {
    id: 'google/gemini-2.0-flash-lite',
    name: 'Gemini 2.0 Flash-Lite',
    provider: 'google',
    providerName: 'Google',
    tierSize: 'smallest',
    inputPricePer1M: 0.075,
    outputPricePer1M: 0.3,
    cacheReadPricePer1M: null,
    cacheWriteMultiplier: 1.0,
    batchDiscountRatio: 0.5,
    taskQuality: {
      chat: 1,
      classification_extraction: 2,
      summarisation: 2,
      code_generation: 1,
      rag_qa: 2,
      agentic_multistep: 1,
    },
    pricingUrl: 'https://ai.google.dev/pricing',
  },

  // ================= MISTRAL =================
  {
    id: 'mistral/mistral-large',
    name: 'Mistral Large',
    provider: 'mistral',
    providerName: 'Mistral',
    tierSize: 'flagship',
    inputPricePer1M: 2.0,
    outputPricePer1M: 6.0,
    cacheReadPricePer1M: null,
    cacheWriteMultiplier: 1.0,
    batchDiscountRatio: 0.5,
    taskQuality: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 2,
      rag_qa: 3,
      agentic_multistep: 2,
    },
    pricingUrl: 'https://mistral.ai/technology/#pricing',
  },
  {
    id: 'mistral/mistral-small',
    name: 'Mistral Small',
    provider: 'mistral',
    providerName: 'Mistral',
    tierSize: 'mid-tier',
    inputPricePer1M: 0.1,
    outputPricePer1M: 0.3,
    cacheReadPricePer1M: null,
    cacheWriteMultiplier: 1.0,
    batchDiscountRatio: 0.5,
    taskQuality: {
      chat: 2,
      classification_extraction: 2,
      summarisation: 2,
      code_generation: 1,
      rag_qa: 2,
      agentic_multistep: 1,
    },
    pricingUrl: 'https://mistral.ai/technology/#pricing',
  },
  {
    id: 'mistral/ministral-8b',
    name: 'Ministral 8B',
    provider: 'mistral',
    providerName: 'Mistral',
    tierSize: 'smallest',
    inputPricePer1M: 0.1,
    outputPricePer1M: 0.1,
    cacheReadPricePer1M: null,
    cacheWriteMultiplier: 1.0,
    batchDiscountRatio: 0.5,
    taskQuality: {
      chat: 1,
      classification_extraction: 2,
      summarisation: 1,
      code_generation: 1,
      rag_qa: 1,
      agentic_multistep: 1,
    },
    pricingUrl: 'https://mistral.ai/technology/#pricing',
  },

  // ================= DEEPSEEK =================
  {
    id: 'deepseek/deepseek-reasoner',
    name: 'DeepSeek R1 (Reasoner)',
    provider: 'deepseek',
    providerName: 'DeepSeek',
    tierSize: 'flagship',
    inputPricePer1M: 0.55,
    outputPricePer1M: 2.19,
    cacheReadPricePer1M: 0.14,
    cacheWriteMultiplier: 1.0,
    batchDiscountRatio: 0,
    taskQuality: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multistep: 3,
    },
    pricingUrl: 'https://api-docs.deepseek.com/quick_start/pricing',
  },
  {
    id: 'deepseek/deepseek-chat',
    name: 'DeepSeek V3 (Chat)',
    provider: 'deepseek',
    providerName: 'DeepSeek',
    tierSize: 'mid-tier',
    inputPricePer1M: 0.27,
    outputPricePer1M: 1.1,
    cacheReadPricePer1M: 0.07,
    cacheWriteMultiplier: 1.0,
    batchDiscountRatio: 0,
    taskQuality: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 2,
      agentic_multistep: 2,
    },
    pricingUrl: 'https://api-docs.deepseek.com/quick_start/pricing',
  },
  {
    id: 'deepseek/deepseek-v3-lite',
    name: 'DeepSeek V3 (Off-Peak / Lite)',
    provider: 'deepseek',
    providerName: 'DeepSeek',
    tierSize: 'smallest',
    inputPricePer1M: 0.135,
    outputPricePer1M: 0.55,
    cacheReadPricePer1M: 0.035,
    cacheWriteMultiplier: 1.0,
    batchDiscountRatio: 0,
    taskQuality: {
      chat: 2,
      classification_extraction: 2,
      summarisation: 2,
      code_generation: 2,
      rag_qa: 2,
      agentic_multistep: 1,
    },
    pricingUrl: 'https://api-docs.deepseek.com/quick_start/pricing',
  },

  // ================= GROQ (HOSTED OPEN-WEIGHT LLAMA) =================
  {
    id: 'groq/llama-3.3-70b-versatile',
    name: 'Llama 3.3 70B (Groq)',
    provider: 'groq',
    providerName: 'Groq (Llama)',
    tierSize: 'flagship',
    inputPricePer1M: 0.59,
    outputPricePer1M: 0.79,
    cacheReadPricePer1M: null,
    cacheWriteMultiplier: 1.0,
    batchDiscountRatio: 0.5,
    taskQuality: {
      chat: 2,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 2,
      rag_qa: 2,
      agentic_multistep: 2,
    },
    pricingUrl: 'https://groq.com/pricing/',
  },
  {
    id: 'groq/llama-4-scout-17b',
    name: 'Llama 4 Scout 17B (Groq)',
    provider: 'groq',
    providerName: 'Groq (Llama)',
    tierSize: 'mid-tier',
    inputPricePer1M: 0.11,
    outputPricePer1M: 0.34,
    cacheReadPricePer1M: null,
    cacheWriteMultiplier: 1.0,
    batchDiscountRatio: 0.5,
    taskQuality: {
      chat: 2,
      classification_extraction: 2,
      summarisation: 2,
      code_generation: 2,
      rag_qa: 2,
      agentic_multistep: 1,
    },
    pricingUrl: 'https://groq.com/pricing/',
  },
  {
    id: 'groq/llama-3.1-8b-instant',
    name: 'Llama 3.1 8B Instant (Groq)',
    provider: 'groq',
    providerName: 'Groq (Llama)',
    tierSize: 'smallest',
    inputPricePer1M: 0.05,
    outputPricePer1M: 0.08,
    cacheReadPricePer1M: null,
    cacheWriteMultiplier: 1.0,
    batchDiscountRatio: 0.5,
    taskQuality: {
      chat: 1,
      classification_extraction: 2,
      summarisation: 1,
      code_generation: 1,
      rag_qa: 1,
      agentic_multistep: 1,
    },
    pricingUrl: 'https://groq.com/pricing/',
  },
];

export function getModelById(id: string): LLMModel | undefined {
  return MODELS.find((m) => m.id === id);
}