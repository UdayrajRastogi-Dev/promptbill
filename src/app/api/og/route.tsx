import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';
import { decodeReportId, DEMO_WORKLOAD_LINES } from '@/lib/report-share';
import { optimizeWorkload } from '@/lib/cost-engine';

export const runtime = 'edge';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id') ?? 'demo';

  const decodedLines = decodeReportId(id) ?? DEMO_WORKLOAD_LINES;
  const report = optimizeWorkload(decodedLines);

  const savingsPct =
    report.totalCurrentMonthly > 0
      ? Math.round((report.totalMonthlySavings / report.totalCurrentMonthly) * 100)
      : 0;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#020617',
          color: '#f8fafc',
          padding: '56px 64px',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Top Badge */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              backgroundColor: 'rgba(99, 102, 241, 0.16)',
              border: '1px solid rgba(99, 102, 241, 0.4)',
              borderRadius: '999px',
              padding: '10px 22px',
              color: '#a5b4fc',
              fontSize: '22px',
              fontWeight: 600,
            }}
          >
            PromptBill by Meterline • LLM Cost Audit
          </div>

          <div
            style={{
              display: 'flex',
              color: '#94a3b8',
              fontSize: '22px',
            }}
          >
            {report.lines.length}{' '}
            {report.lines.length === 1 ? 'Workload Audited' : 'Workloads Audited'}
          </div>
        </div>

        {/* Main Headline & Metrics */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: '34px',
              color: '#cbd5e1',
              fontWeight: 500,
            }}
          >
            Estimated Annual LLM API Savings
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              gap: '24px',
            }}
          >
            <div
              style={{
                display: 'flex',
                fontSize: '86px',
                fontWeight: 800,
                color: '#34d399',
                letterSpacing: '-0.03em',
              }}
            >
              ${report.totalAnnualSavings.toLocaleString()}/yr
            </div>
            <div
              style={{
                display: 'flex',
                backgroundColor: 'rgba(16, 185, 129, 0.16)',
                border: '1px solid rgba(16, 185, 129, 0.4)',
                borderRadius: '14px',
                padding: '8px 18px',
                fontSize: '28px',
                fontWeight: 700,
                color: '#6ee7b7',
              }}
            >
              -{savingsPct}% spend
            </div>
          </div>
        </div>

        {/* Bottom Comparison Strip */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: '#0f172a',
            border: '1px solid #1e293b',
            borderRadius: '20px',
            padding: '24px 32px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ fontSize: '18px', color: '#94a3b8' }}>Current Monthly</span>
            <span style={{ fontSize: '32px', fontWeight: 700, color: '#f8fafc' }}>
              ${report.totalCurrentMonthly.toLocaleString()}/mo
            </span>
          </div>

          <div style={{ display: 'flex', fontSize: '32px', color: '#64748b' }}>→</div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ fontSize: '18px', color: '#94a3b8' }}>Optimised Monthly</span>
            <span style={{ fontSize: '32px', fontWeight: 700, color: '#34d399' }}>
              ${report.totalOptimizedMonthly.toLocaleString()}/mo
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ fontSize: '18px', color: '#94a3b8' }}>Levers Applied</span>
            <span style={{ fontSize: '22px', fontWeight: 600, color: '#e2e8f0' }}>
              Downgrade • Cache • Batch • Route • 20% Off
            </span>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}