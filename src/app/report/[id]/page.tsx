import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { decodeReportId } from '@/lib/report-share';
import { optimizeWorkload } from '@/lib/cost-engine';
import OptimizationReportView from '@/components/OptimizationReportView';
import HoloMosaic from '@/components/HoloMosaic';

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

export default async function SharedReportPage({ params }: ReportPageProps) {
  const { id } = await params;
  const lines = decodeReportId(id);

  if (!lines) {
    return (
      <main className="min-h-screen bg-[#060608] text-[#F5F5F2] relative flex items-center justify-center px-4">
        <div className="fixed inset-0 z-0 pointer-events-none">
          <HoloMosaic
            color="#060608"
            metalColor="#e8c96a"
            opacity={0.85}
            spectrum="warm"
            speed={0.35}
          />
        </div>
        <div className="relative z-10 max-w-md luxury-card rounded-2xl p-8 text-center space-y-4">
          <h1 className="text-2xl font-bold text-[#F5F5F2]">
            Invalid or Expired Report Link
          </h1>
          <p className="text-sm text-[#A1A1AA]">
            This PromptBill report URL could not be decoded. Run a fresh LLM cost audit in under 30 seconds.
          </p>
          <Link className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#F3DC8B] via-[#D4AF37] to-[#B8922A] px-5 py-2.5 text-sm font-bold text-[#060608] hover:brightness-110 transition" href="/">
            <ArrowLeft className="h-4 w-4"/>
            Audit Your LLM Spend
          </Link>
        </div>
      </main>
    );
  }

  const report = optimizeWorkload(lines);

  return (
    <div className="min-h-screen bg-[#060608] text-[#F5F5F2] relative overflow-x-clip">
      {/* Looping WebGL2 Luxury Champagne & Obsidian Mosaic Background */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <HoloMosaic
          bands={1.25}
          bevel={0.38}
          color="#060608"
          fade={0.15}
          flipOnClick={true}
          gap={0.07}
          glitter={0.65}
          grain={0.06}
          intensity={1.15}
          intro={true}
          metalColor="#e8c96a"
          mouseInteraction={true}
          mouseRadius={0.25}
          mouseStrength={0.9}
          opacity={0.92}
          ripple={0.55}
          roundness={0.14}
          saturation={0.28}
          scatter={0.32}
          sheen={0.75}
          softness={0.55}
          spectrum="warm"
          speed={0.42}
          swirl={1.0}
          tileSize={1.05}
          tilt={0.35}
        />
      </div>

      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none bg-[radial-gradient(circle_at_center,transparent_30%,rgba(6,6,8,0.68)_100%)]"
      />

      <nav className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#060608]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link className="flex items-center gap-3" href="/">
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
              <ShieldCheck className="h-3.5 w-3.5 text-[#38B28B]"/>
              Deterministic Report
            </span>
            <Link className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F3DC8B] via-[#D4AF37] to-[#B8922A] px-3.5 py-2 text-xs font-bold text-[#060608] hover:brightness-110 transition" href="/">
              <ArrowLeft className="h-3.5 w-3.5"/>
              Audit Your Own Spend
            </Link>
          </div>
        </div>
      </nav>

      <main className="relative z-10 mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <OptimizationReportView
          existingReportId={id}
          isSharedView
          lines={lines}
          report={report}
        />
      </main>
    </div>
  );
}