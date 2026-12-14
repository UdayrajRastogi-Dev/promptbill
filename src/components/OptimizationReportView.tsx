'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Share2,
  Check,
  ExternalLink,
  Mail,
  TrendingDown,
  ShieldCheck,
  Sparkles,
  Layers,
  Info,
} from 'lucide-react';
import type { OptimizationReport, WorkloadLine } from '@/lib/cost-engine';
import { encodeReportId } from '@/lib/report-share';

interface OptimizationReportViewProps {
  report: OptimizationReport;
  lines: WorkloadLine[];
  existingReportId?: string;
  isSharedView?: boolean;
}

const QUALITY_BADGE: Record<1 | 2 | 3, { label: string; className: string }> = {
  3: {
    label: 'Tier 3 • Frontier',
    className: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
  },
  2: {
    label: 'Tier 2 • Good Enough',
    className: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  },
  1: {
    label: 'Tier 1 • Basic / Fast',
    className: 'bg-slate-700/60 text-slate-300 border-slate-600',
  },
};

export default function OptimizationReportView({
  report,
  lines,
  existingReportId,
  isSharedView = false,
}: OptimizationReportViewProps) {
  const [copied, setCopied] = useState(false);
  const [showAssumptions, setShowAssumptions] = useState(false);

  // Lead Capture states
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [submittingLead, setSubmittingLead] = useState(false);
  const [leadStatus, setLeadStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const reportId = existingReportId ?? encodeReportId(lines);
  const reportPath = `/report/${reportId}`;

  const savingsPercent =
    report.totalCurrentMonthly > 0
      ? Math.round((report.totalMonthlySavings / report.totalCurrentMonthly) * 100)
      : 0;

  const leverItems = [
    {
      key: 'downgrade',
      label: '1. Model Downgrade',
      desc: 'Cheapest model meeting your task quality threshold',
      amount: report.leverTotals.downgrade,
      color: 'bg-indigo-500',
    },
    {
      key: 'caching',
      label: '2. Prompt Caching',
      desc: '95% cache hit rate on repeated system/context prefix',
      amount: report.leverTotals.caching,
      color: 'bg-cyan-500',
    },
    {
      key: 'batch',
      label: '3. Batch API Pricing',
      desc: 'Async 24h traffic shifted to batch discount tier',
      amount: report.leverTotals.batch,
      color: 'bg-violet-500',
    },
    {
      key: 'routing',
      label: '4. Smart Query Routing',
      desc: '30% easy traffic routed to smallest model tier',
      amount: report.leverTotals.routing,
      color: 'bg-amber-500',
    },
    {
      key: 'committedCapacity',
      label: '5. Meterline Committed Capacity',
      desc: 'Flat 20% discount off remaining optimized spend',
      amount: report.leverTotals.committedCapacity,
      color: 'bg-emerald-500',
    },
  ];

  async function handleCopyShareLink() {
    const fullUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${reportPath}`
        : reportPath;

    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  async function handleLeadSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingLead(true);
    setLeadStatus(null);

    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          company: company || undefined,
          reportId,
          estimatedAnnualSavings: report.totalAnnualSavings,
          savingsTier: report.savingsTier,
        }),
      });

      const data = (await res.json()) as {
        success?: boolean;
        message?: string;
        error?: string;
      };

      if (!res.ok || !data.success) {
        setLeadStatus({
          type: 'error',
          text: data.error ?? 'Could not save your report. Please check your email.',
        });
        return;
      }

      setLeadStatus({
        type: 'success',
        text: data.message ?? 'Saved! Check your inbox for your full report.',
      });
      setEmail('');
      setCompany('');
    } catch {
      setLeadStatus({
        type: 'error',
        text: 'Network error submitting form. Please try again.',
      });
    } finally {
      setSubmittingLead(false);
    }
  }

  return (
    <section
      aria-label="Optimization Savings Report"
      className="rounded-2xl border border-emerald-500/30 bg-slate-900/90 p-6 sm:p-8 shadow-2xl space-y-8"
    >
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
            <TrendingDown className="h-4 w-4" />
            Deterministic Audit Complete • Zero AI in Pricing Math
          </div>
          <h2 className="mt-1 text-2xl font-bold text-white">
            Your LLM Cost Optimization Report
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white hover:border-indigo-500/50 hover:bg-slate-750 transition"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-400" />
                Copied Share Link!
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4 text-indigo-400" />
                Copy Shareable URL
              </>
            )}
          </button>

          {!isSharedView && (
            <Link
              href={reportPath}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-3.5 py-2 text-xs font-semibold text-indigo-300 hover:bg-indigo-500/20 transition"
            >
              Open Public Report
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* 1. Headline KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">
            Current Monthly Spend
          </p>
          <p className="mt-1 text-2xl font-bold text-white">
            ${report.totalCurrentMonthly.toLocaleString()}
            <span className="text-xs font-normal text-slate-500">/mo</span>
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">
            Optimised Monthly Spend
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-400">
            ${report.totalOptimizedMonthly.toLocaleString()}
            <span className="text-xs font-normal text-slate-500">/mo</span>
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">
            Monthly Savings
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <p className="text-2xl font-bold text-emerald-300">
              ${report.totalMonthlySavings.toLocaleString()}
            </p>
            <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-300">
              -{savingsPercent}%
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4">
          <p className="text-xs uppercase tracking-wider text-emerald-300">
            Projected Annual Savings
          </p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-300">
            ${report.totalAnnualSavings.toLocaleString()}
            <span className="text-xs font-normal text-emerald-200/80">/yr</span>
          </p>
        </div>
      </div>

      {/* 2. Lever-by-Lever Waterfall Contribution Chart */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <Layers className="h-4 w-4 text-indigo-400" />
            Sequential Savings Waterfall (No Double-Counting)
          </h3>
          <button
            type="button"
            onClick={() => setShowAssumptions((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition"
          >
            <Info className="h-3.5 w-3.5" />
            {showAssumptions ? 'Hide Math Assumptions' : 'View Math Assumptions'}
          </button>
        </div>

        <div className="space-y-3">
          {leverItems.map((lever) => {
            const pctOfSavings =
              report.totalMonthlySavings > 0
                ? Math.round((lever.amount / report.totalMonthlySavings) * 100)
                : 0;
            const barWidth =
              report.totalCurrentMonthly > 0
                ? Math.min(
                    100,
                    Math.max(
                      lever.amount > 0 ? 3 : 0,
                      Math.round((lever.amount / report.totalCurrentMonthly) * 100)
                    )
                  )
                : 0;

            return (
              <div key={lever.key} className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-semibold text-slate-200">{lever.label}</span>
                    <span className="ml-2 text-slate-500 hidden sm:inline">
                      — {lever.desc}
                    </span>
                  </div>
                  <div className="font-mono text-slate-200">
                    ${lever.amount.toLocaleString()}/mo{' '}
                    <span className="text-slate-500">({pctOfSavings}% of savings)</span>
                  </div>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900 border border-slate-800">
                  <div
                    className={`h-full rounded-full ${lever.color} transition-all duration-500`}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {showAssumptions && (
          <div className="mt-3 rounded-lg border border-slate-800 bg-slate-900/90 p-3.5 text-xs text-slate-300 space-y-1.5">
            <p className="font-semibold text-white">Calculation Order & Constants:</p>
            <ul className="list-disc pl-5 space-y-1 text-slate-400">
              {report.assumptions.leverOrder.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* 3. Line-by-Line Breakdown + Top-3 Eligible Model Comparison */}
      <div className="space-y-5">
        <h3 className="text-base font-semibold text-white">
          Workload Line Recommendations & Top-3 Model Alternatives
        </h3>

        {report.lines.map((lineResult) => (
          <div
            key={lineResult.lineId}
            className="rounded-xl border border-slate-800 bg-slate-950/80 p-5 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h4 className="text-base font-bold text-white">{lineResult.label}</h4>
                <p className="mt-0.5 text-xs text-slate-300">
                  <span className="text-slate-400">Current:</span>{' '}
                  <span className="font-medium text-white">
                    {lineResult.currentModel.name}
                  </span>{' '}
                  (${lineResult.currentMonthlyCost.toLocaleString()}/mo) →{' '}
                  <span className="text-slate-400">Recommended:</span>{' '}
                  <span className="font-semibold text-emerald-400">
                    {lineResult.recommendedModel.name}
                  </span>{' '}
                  (${lineResult.optimizedMonthlyCost.toLocaleString()}/mo)
                </p>
                <p className="mt-1.5 text-xs text-indigo-200/90">{lineResult.reason}</p>
              </div>

              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-right">
                <p className="text-[11px] uppercase text-emerald-300">Line Savings</p>
                <p className="text-sm font-bold text-emerald-300">
                  ${lineResult.monthlySavings.toLocaleString()}/mo
                </p>
              </div>
            </div>

            {/* Top-3 Model Comparison Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 pr-3 font-medium">Eligible Model</th>
                    <th className="py-2 px-3 font-medium">Provider</th>
                    <th className="py-2 px-3 font-medium">Task Quality</th>
                    <th className="py-2 px-3 font-medium">Base Monthly Cost</th>
                    <th className="py-2 pl-3 font-medium">Migration Trade-Off</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {lineResult.topOptions.map((opt) => {
                    const isRec = opt.model.id === lineResult.recommendedModel.id;
                    const badge = QUALITY_BADGE[opt.qualityScore];
                    return (
                      <tr
                        key={opt.model.id}
                        className={isRec ? 'bg-emerald-500/5' : undefined}
                      >
                        <td className="py-2.5 pr-3 font-semibold text-white">
                          {opt.model.name}
                          {isRec && (
                            <span className="ml-2 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                              Best Fit
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-slate-300">
                          {opt.model.providerName}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`inline-block rounded border px-2 py-0.5 text-[11px] font-medium ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-200">
                          ${opt.estimatedMonthlyCost.toLocaleString()}/mo
                        </td>
                        <td className="py-2.5 pl-3 text-slate-400">{opt.tradeOff}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      {/* 4. Conditional Callout + Lead Capture Form */}
      <div
        className={`rounded-2xl border p-6 ${
          report.savingsTier === 'high_savings'
            ? 'border-amber-500/40 bg-gradient-to-br from-amber-500/10 via-slate-950 to-indigo-950/30'
            : report.savingsTier === 'already_efficient'
              ? 'border-slate-700 bg-slate-950'
              : 'border-indigo-500/30 bg-slate-950'
        }`}
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-2">
            {report.savingsTier === 'high_savings' && (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  High-Impact Savings Opportunity (&gt;$1,000/mo)
                </span>
                <h3 className="text-xl font-bold text-white">
                  Unlock ${report.totalAnnualSavings.toLocaleString()}/yr with Meterline
                  Committed Capacity
                </h3>
                <p className="text-sm text-slate-300">
                  Your spend qualifies for Meterline&apos;s 20% committed-use discount across
                  OpenAI, Anthropic, and Google—with zero lock-in to a single model. Get your
                  migration playbook emailed now.
                </p>
              </>
            )}

            {report.savingsTier === 'already_efficient' && (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Already Lean Setup (&lt;$50/mo potential savings)
                </span>
                <h3 className="text-xl font-bold text-white">
                  Good news—your current LLM setup is already cost-efficient.
                </h3>
                <p className="text-sm text-slate-300">
                  We won&apos;t pitch an unnecessary migration when savings are under $50/mo.
                  Leave your email if you want price-drop alerts when new smaller models beat
                  your current cost/quality ratio.
                </p>
              </>
            )}

            {report.savingsTier === 'standard' && (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-300">
                  <Mail className="h-3.5 w-3.5" />
                  Save & Email Your Audit
                </span>
                <h3 className="text-xl font-bold text-white">
                  Send this ${report.totalAnnualSavings.toLocaleString()}/yr savings plan to
                  your inbox
                </h3>
                <p className="text-sm text-slate-300">
                  Receive a permanent copy of your model downgrade, caching, and Meterline
                  20% committed-capacity checklist to share with your engineering team.
                </p>
              </>
            )}
          </div>

          <form onSubmit={handleLeadSubmit} className="lg:col-span-5 space-y-3">
            <div>
              <label htmlFor="lead-email" className="sr-only">
                Work Email
              </label>
              <input
                id="lead-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="lead-company" className="sr-only">
                Company (Optional)
              </label>
              <input
                id="lead-company"
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Company or project name (optional)"
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submittingLead}
              className="w-full rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 transition"
            >
              {submittingLead
                ? 'Sending...'
                : report.savingsTier === 'already_efficient'
                  ? 'Notify Me on Price Drops'
                  : 'Email My Savings Report'}
            </button>

            {leadStatus && (
              <p
                role="status"
                className={`text-xs ${
                  leadStatus.type === 'success' ? 'text-emerald-300' : 'text-red-400'
                }`}
              >
                {leadStatus.text}
              </p>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}