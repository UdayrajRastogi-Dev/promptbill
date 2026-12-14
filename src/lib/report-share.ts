import type { WorkloadLine } from './cost-engine';
import { getModelById } from './pricing';
import { QUALITY_REQUIREMENTS, TASK_TYPES } from './intake-schema';

interface CompactLine {
  l: string; // label
  m: string; // currentModelId
  r: number; // requestsPerMonth
  i: number; // avgInputTokens
  o: number; // avgOutputTokens
  t: WorkloadLine['taskType'];
  q: WorkloadLine['qualityRequirement'];
  c: number; // repeatedPrefixRatio
  b: number; // batchableRatio
}

function toBase64Url(str: string): string {
  if (typeof window === 'undefined') {
    return Buffer.from(str, 'utf-8').toString('base64url');
  }
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let idx = 0; idx < bytes.length; idx += 1) {
    binary += String.fromCharCode(bytes[idx]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64url: string): string {
  if (typeof window === 'undefined') {
    return Buffer.from(b64url, 'base64url').toString('utf-8');
  }
  const base64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let idx = 0; idx < binary.length; idx += 1) {
    bytes[idx] = binary.charCodeAt(idx);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeReportId(lines: WorkloadLine[]): string {
  const compact: CompactLine[] = lines.slice(0, 10).map((line) => ({
    l: line.label.slice(0, 60),
    m: line.currentModelId,
    r: Math.round(line.requestsPerMonth),
    i: Math.round(line.avgInputTokens),
    o: Math.round(line.avgOutputTokens),
    t: line.taskType,
    q: line.qualityRequirement,
    c: Number(line.repeatedPrefixRatio.toFixed(2)),
    b: Number(line.batchableRatio.toFixed(2)),
  }));

  return `pb_${toBase64Url(JSON.stringify(compact))}`;
}

export const DEMO_WORKLOAD_LINES: WorkloadLine[] = [
  {
    id: 'demo-1',
    label: 'Customer Support Chat',
    currentModelId: 'openai/gpt-4o',
    requestsPerMonth: 45_000,
    avgInputTokens: 2_200,
    avgOutputTokens: 350,
    taskType: 'chat',
    qualityRequirement: 'good_enough',
    repeatedPrefixRatio: 0.7,
    batchableRatio: 0,
  },
  {
    id: 'demo-2',
    label: 'Nightly Ticket Classification',
    currentModelId: 'anthropic/claude-sonnet-4',
    requestsPerMonth: 200_000,
    avgInputTokens: 600,
    avgOutputTokens: 50,
    taskType: 'classification_extraction',
    qualityRequirement: 'cheapest_that_works',
    repeatedPrefixRatio: 0.4,
    batchableRatio: 1.0,
  },
];

export function decodeReportId(id: string): WorkloadLine[] | null {
  if (!id) return null;
  if (id === 'demo') return DEMO_WORKLOAD_LINES;

  const rawToken = id.startsWith('pb_') ? id.slice(3) : id;
  try {
    const jsonStr = fromBase64Url(rawToken);
    const parsed = JSON.parse(jsonStr) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0 || parsed.length > 10) {
      return null;
    }

    const lines: WorkloadLine[] = [];
    for (let idx = 0; idx < parsed.length; idx += 1) {
      const item = parsed[idx] as Partial<CompactLine>;
      if (
        typeof item.l !== 'string' ||
        typeof item.m !== 'string' ||
        !getModelById(item.m) ||
        typeof item.r !== 'number' ||
        typeof item.i !== 'number' ||
        typeof item.o !== 'number' ||
        !item.t ||
        !(TASK_TYPES as readonly string[]).includes(item.t) ||
        !item.q ||
        !(QUALITY_REQUIREMENTS as readonly string[]).includes(item.q)
      ) {
        return null;
      }

      lines.push({
        id: `shared-${idx}`,
        label: item.l || `Workload #${idx + 1}`,
        currentModelId: item.m,
        requestsPerMonth: Math.max(1, item.r),
        avgInputTokens: Math.max(1, item.i),
        avgOutputTokens: Math.max(1, item.o),
        taskType: item.t,
        qualityRequirement: item.q,
        repeatedPrefixRatio: Math.max(0, Math.min(1, Number(item.c) || 0)),
        batchableRatio: Math.max(0, Math.min(1, Number(item.b) || 0)),
      });
    }

    return lines;
  } catch {
    return null;
  }
}