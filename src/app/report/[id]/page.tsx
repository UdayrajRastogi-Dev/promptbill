import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { decodeReportId } from '@/lib/report-share';
import { optimizeWorkload } from '@/lib/cost-engine';
import OptimizationReportView from '@/components/OptimizationReportView';
import NeonGlyphs from '@/components/NeonGlyphs';

interface ReportPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: ReportPageProps): Promise<Metadata> {
  const { id } = await params;
  const lines = decodeReportId(id);

  if (!lines) {
    return {
      title: 'Report Not Found — PromptBill by Meterline',
    };
  }

  const report = optimizeWorkload(lines);
  const title = `Save $${report.totalAnnualSavings.toLocaleString()}/yr on LLM API Spend — PromptBill`;
  const description = `Monthly spend reduced from $${report.totalCurrentMonthly.toLocaleString()}/mo to $${report.totalOptimizedMonthly.toLocaleString()}/mo across ${lines.length} workload(s).`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [`/api/og?id=${encodeURIComponent(id)}`],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [`/api/og?id=${encodeURIComponent(id)}`],
    },
  };
}

function ReportLoadingFallback() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading optimization report"
      className="luxury-card rounded-2xl sm:rounded-3xl border-[#D4AF37]/25 p-6 sm:p-8 space-y-8 animate-pulse"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div className="space-y-2.5">
          <div className="h-3.5 w-52 rounded bg-[#D4AF37]/20" />
          <div className="h-7 w-72 rounded bg-white/10" />
        </div>
        <div className="flex gap-2.5">
          <div className="h-9 w-36 rounded-xl bg-white/[0.06]" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className={`h-24 rounded-xl border p-4 ${
              idx === 3
                ? 'border-[#D4AF37]/30 bg-[#D4AF37]/10'
                : 'border-white/[0.08] bg-[#0B0B0E]'
            }`}
          />
        ))}
      </div>

      <div className="h-40 rounded-2xl border border-white/[0.08] bg-[#0B0B0E]" />
    </div>
  );
}

async function ReportContent({ params }: ReportPageProps) {
  const { id } = await params;
  const lines = decodeReportId(id);

  if (!lines) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="max-w-md w-full luxury-card rounded-2xl p-8 text-center space-y-4">
          <h1 className="text-2xl font-bold text-[#F5F5F2]">
            Invalid or Expired Report Link
          </h1>
          <p className="text-sm text-[#A1A1AA]">
            This PromptBill report URL could not be decoded. Run a fresh LLM cost audit in under 30 seconds.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#F3DC8B] via-[#D4AF37] to-[#B8922A] px-5 py-2.5 text-sm font-bold text-[#060608] hover:brightness-110 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            Audit Your LLM Spend
          </Link>
        </div>
      </div>
    );
  }

  const report = optimizeWorkload(lines);

  return (
    <OptimizationReportView
      report={report}
      lines={lines}
      existingReportId={id}
      isSharedView
    />
  );
}

export default function SharedReportPage({ params }: ReportPageProps) {
  return (
    <div className="min-h-screen bg-[#060608] text-[#F5F5F2] relative overflow-x-clip">
      {/* Looping WebGL2 3D Floating Token-Glyph Background */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <NeonGlyphs
          colors={['#F3DC8B', '#D4AF37', '#C48B45', '#38B28B', '#E8C96A']}
          characters="0123456789$%{}[]<>/*+-=#@TOKENLLM"
          cellSize={16}
          depth={12}
          tilt={25}
          turn={0}
          perspective={60}
          sway={0.45}
          density={0.09}
          trails={0.25}
          glow={0.65}
          flicker={0.4}
          scramble={0.45}
          brightness={0.95}
          fade={0.75}
          aberration={0.35}
          mouseInteraction={true}
          burstOnClick={true}
        />
      </div>

      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none bg-[radial-gradient(circle_at_center,transparent_30%,rgba(6,6,8,0.68)_100%)]"
      />

      <nav className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#060608]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#F3DC8B] via-[#D4AF37] to-[#9E7B22] text-[#060608] font-black text-sm">
              PB
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-[#F5F5F2]">
                PromptBill
              </span>
              <span className="ml-2 rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#9A9AA2]">
                Shared Audit
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#9A9AA2]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#38B28B]" />
              Deterministic Report
            </span>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F3DC8B] via-[#D4AF37] to-[#B8922A] px-3.5 py-2 text-xs font-bold text-[#060608] hover:brightness-110 transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Audit Your Own Spend
            </Link>
          </div>
        </div>
      </nav>

      <main className="relative z-10 mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <Suspense fallback={<ReportLoadingFallback />}>
          <ReportContent params={params} />
        </Suspense>
      </main>
    </div>
  );
}
