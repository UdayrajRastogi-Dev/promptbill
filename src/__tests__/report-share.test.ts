import { describe, it, expect } from 'vitest';
import {
  encodeReportId,
  decodeReportId,
  DEMO_WORKLOAD_LINES,
} from '@/lib/report-share';
import { optimizeWorkload } from '@/lib/cost-engine';

describe('Shareable Report URL Encoding & Decoding', () => {
  it('1. round-trips multi-line workloads deterministically through pb_ slugs', () => {
    const slug = encodeReportId(DEMO_WORKLOAD_LINES);
    expect(slug.startsWith('pb_')).toBe(true);

    const decoded = decodeReportId(slug);
    expect(decoded).not.toBeNull();
    expect(decoded).toHaveLength(DEMO_WORKLOAD_LINES.length);

    const originalReport = optimizeWorkload(DEMO_WORKLOAD_LINES);
    const decodedReport = optimizeWorkload(decoded!);
    expect(decodedReport.totalCurrentMonthly).toBe(originalReport.totalCurrentMonthly);
    expect(decodedReport.totalOptimizedMonthly).toBe(originalReport.totalOptimizedMonthly);
    expect(decodedReport.totalAnnualSavings).toBe(originalReport.totalAnnualSavings);
  });

  it('2. resolves the built-in demo slug cleanly', () => {
    const demo = decodeReportId('demo');
    expect(demo).not.toBeNull();
    expect(demo).toHaveLength(2);
  });

  it('3. safely rejects tampered, malformed, or unknown-model slugs', () => {
    expect(decodeReportId('')).toBeNull();
    expect(decodeReportId('pb_not_valid_base64!!!')).toBeNull();
    const badModelPayload = Buffer.from(
      JSON.stringify([
        {
          l: 'Tampered',
          m: 'fake/nonexistent-model',
          r: 1000,
          i: 500,
          o: 100,
          t: 'chat',
          q: 'good_enough',
          c: 0,
          b: 0,
        },
      ])
    ).toString('base64url');
    expect(decodeReportId(`pb_${badModelPayload}`)).toBeNull();
  });
});
