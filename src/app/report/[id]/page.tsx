import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { decodeReportId } from '@/lib/report-share';
import { optimizeWorkload } from '@/lib/cost-engine';
import OptimizationReportView from '@/components/OptimizationReportView';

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
      <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center px-4">
        <div className="max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center space-y-4">
          <h1 className="text-2xl font-bold text-white">Invalid or Expired Report Link</h1>
          <p className="text-sm text-slate-400">
            This PromptBill report URL could not be decoded. Run a fresh LLM cost audit in under
            30 seconds.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            Audit Your LLM Spend
          </Link>
        </div>
      </main>
    );
  }

  const report = optimizeWorkload(lines);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white transition"
          >
            <ArrowLeft className="h-4 w-4" />
            Run Your Own LLM Cost Audit
          </Link>

          <span className="text-xs text-slate-500">
            Shared PromptBill Report • Deterministic Calculation
          </span>
        </div>

        <OptimizationReportView
          report={report}
          lines={lines}
          existingReportId={id}
          isSharedView
        />
      </div>
    </main>
  );
}