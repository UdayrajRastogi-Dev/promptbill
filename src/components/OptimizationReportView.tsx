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
  ChevronDown,
  ArrowRight,
  BarChart3,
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
    className: 'bg-[#D4AF37]/15 text-[#E8C96A] border-[#D4AF37]/30',
  },
  2: {
    label: 'Tier 2 • Good Enough',
    className: 'bg-[#38B28B]/15 text-[#38B28B] border-[#38B28B]/30',
  },
  1: {
    label: 'Tier 1 • Basic / Fast',
    className: 'bg-white/[0.05] text-[#9A9AA2] border-white/10',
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

  const optimizedWidthPct =
    report.totalCurrentMonthly > 0
      ? Math.min(
          100,
          Math.max(
            report.totalOptimizedMonthly > 0 ? 4 : 0,
            Math.round((report.totalOptimizedMonthly / report.totalCurrentMonthly) * 100)
          )
        )
      : 0;

  const leverItems = [
    {
      key: 'downgrade',
      label: '1. Model Downgrade',
      desc: 'Cheapest model meeting your task quality threshold',
      amount: report.leverTotals.downgrade,
      barStyle: 'bg-gradient-to-r from-[#B58E2A] to-[#D4AF37]',
    },
    {
      key: 'caching',
      label: '2. Prompt Caching',
      desc: '95% cache hit rate on repeated system/context prefix',
      amount: report.leverTotals.caching,
      barStyle: 'bg-gradient-to-r from-[#D4AF37] to-[#E8C96A]',
    },
    {
      key: 'batch',
      label: '3. Batch API Pricing',
      desc: 'Async 24h traffic shifted to batch discount tier',
      amount: report.leverTotals.batch,
      barStyle: 'bg-gradient-to-r from-[#9E7B22] to-[#C48B45]',
    },
    {
      key: 'routing',
      label: '4. Smart Query Routing',
      desc: '30% easy traffic routed to smallest model tier',
      amount: report.leverTotals.routing,
      barStyle: 'bg-gradient-to-r from-[#71717A] to-[#A1A1AA]',
    },
    {
      key: 'committedCapacity',
      label: '5. Meterline Committed Capacity',
      desc: 'Flat 20% discount off remaining optimized spend',
      amount: report.leverTotals.committedCapacity,
      barStyle: 'bg-gradient-to-r from-[#2A8C6D] to-[#38B28B]',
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
      className="animate-fade-in-up luxury-card rounded-2xl sm:rounded-3xl border-[#D4AF37]/30 p-6 sm:p-8 space-y-8"
    >
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#E8C96A]">
            <TrendingDown className="h-4 w-4 text-[#D4AF37]" />
            Deterministic Audit Complete • Zero AI in Pricing Math
          </div>
          <h2 className="mt-1.5 text-xl sm:text-2xl font-bold tracking-tight text-[#F5F5F2]">
            Your LLM Cost Optimization Report
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#121216] px-3.5 py-2 text-xs font-semibold text-[#F5F5F2] hover:border-[#D4AF37]/55 hover:text-[#E8C96A] active:scale-[0.98] transition-all"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#38B28B]" />
                Copied Share Link!
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4 text-[#D4AF37]" />
                Copy Shareable URL
              </>
            )}
          </button>

          {!isSharedView && (
            <Link
              href={reportPath}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3.5 py-2 text-xs font-semibold text-[#E8C96A] hover:bg-[#D4AF37]/20 hover:border-[#D4AF37]/60 active:scale-[0.98] transition-all"
            >
              Open Public Report
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* 1. Headline KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-white/[0.08] bg-[#0B0B0E] p-4 hover:border-white/20 hover:-translate-y-0.5 transition-all duration-300">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#9A9AA2]">
            Current Monthly Spend
          </p>
          <p className="mt-1.5 text-2xl font-bold text-[#F5F5F2] tabular-nums">
            ${report.totalCurrentMonthly.toLocaleString()}
            <span className="ml-0.5 text-xs font-normal text-[#63636C]">/mo</span>
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#0B0B0E] p-4 hover:border-white/20 hover:-translate-y-0.5 transition-all duration-300">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#9A9AA2]">
            Optimised Monthly Spend
          </p>
          <p className="mt-1.5 text-2xl font-bold text-[#38B28B] tabular-nums">
            ${report.totalOptimizedMonthly.toLocaleString()}
            <span className="ml-0.5 text-xs font-normal text-[#63636C]">/mo</span>
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#0B0B0E] p-4 hover:border-white/20 hover:-translate-y-0.5 transition-all duration-300">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#9A9AA2]">
            Monthly Savings
          </p>
          <div className="mt-1.5 flex items-baseline gap-2">
            <p className="text-2xl font-bold text-[#38B28B] tabular-nums">
              ${report.totalMonthlySavings.toLocaleString()}
            </p>
            <span className="rounded-md border border-[#38B28B]/30 bg-[#38B28B]/15 px-2 py-0.5 text-xs font-semibold text-[#38B28B] tabular-nums">
              -{savingsPercent}%
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-[#D4AF37]/50 bg-gradient-to-br from-[#D4AF37]/18 via-[#121216] to-[#08080A] p-4 hover:border-[#D4AF37]/75 hover:-translate-y-0.5 transition-all duration-300">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#E8C96A]">
            Projected Annual Savings
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#F3DC8B] tabular-nums">
            ${report.totalAnnualSavings.toLocaleString()}
            <span className="ml-0.5 text-xs font-normal text-[#E8C96A]/80">/yr</span>
          </p>
        </div>
      </div>

      {/* 1b. Before vs. After Spend Comparison Visual */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#0B0B0E] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm sm:text-base font-semibold text-[#F5F5F2] flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#D4AF37]" />
            Before vs. After Monthly Spend
          </h3>
          <span className="inline-flex items-center rounded-full border border-[#38B28B]/30 bg-[#38B28B]/15 px-2.5 py-0.5 text-xs font-semibold text-[#38B28B] tabular-nums">
            {savingsPercent}% cost reduction
          </span>
        </div>

        <div className="space-y-3.5">
          {/* Baseline */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#9A9AA2]">Current Baseline Spend</span>
              <span className="font-mono font-semibold text-[#F5F5F2] tabular-nums">
                ${report.totalCurrentMonthly.toLocaleString()}/mo
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full border border-white/[0.06] bg-[#16161B]">
              <div
                className="h-full rounded-full bg-[#52525B] animate-grow-bar"
                style={{ width: report.totalCurrentMonthly > 0 ? '100%' : '0%' }}
              />
            </div>
          </div>

          {/* Optimized */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#E8C96A]">
                Optimized Spend (All 5 Levers)
              </span>
              <span className="font-mono font-bold text-[#38B28B] tabular-nums">
                ${report.totalOptimizedMonthly.toLocaleString()}/mo
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full border border-white/[0.06] bg-[#16161B]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#D4AF37] to-[#38B28B] animate-grow-bar"
                style={{ width: `${optimizedWidthPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 2. Sequential 5-Lever Waterfall Breakdown */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#0B0B0E] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm sm:text-base font-semibold text-[#F5F5F2] flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#D4AF37]" />
            Sequential Savings Waterfall (No Double-Counting)
          </h3>
          <button
            type="button"
            onClick={() => setShowAssumptions((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121216] px-2.5 py-1 text-xs font-medium text-[#9A9AA2] hover:border-white/20 hover:text-[#F5F5F2] transition-all"
          >
            <Info className="h-3.5 w-3.5 text-[#D4AF37]" />
            {showAssumptions ? 'Hide Math Assumptions' : 'View Math Assumptions'}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                showAssumptions ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>

        <div className="space-y-2">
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
              <div
                key={lever.key}
                className="space-y-1.5 rounded-xl p-2.5 -mx-2.5 hover:bg-white/[0.03] transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-semibold text-[#F5F5F2]">{lever.label}</span>
                    <span className="ml-2 text-[#63636C] hidden sm:inline">
                      — {lever.desc}
                    </span>
                  </div>
                  <div className="font-mono text-[#F5F5F2] tabular-nums">
                    ${lever.amount.toLocaleString()}/mo{' '}
                    <span className="text-[#9A9AA2]">({pctOfSavings}% of savings)</span>
                  </div>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#16161B] border border-white/[0.06]">
                  <div
                    className={`h-full rounded-full ${lever.barStyle} animate-grow-bar`}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {showAssumptions && (
          <div className="mt-3 rounded-xl border border-white/[0.08] bg-[#121216] p-4 text-xs text-[#9A9AA2] space-y-2 animate-fade-in-up">
            <p className="font-semibold text-[#F5F5F2]">Calculation Order &amp; Constants:</p>
            <ul className="list-disc pl-5 space-y-1">
              {report.assumptions.leverOrder.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* 3. Line-by-Line Breakdown + Top-3 Eligible Model Comparison */}
      <div className="space-y-5">
        <h3 className="text-base sm:text-lg font-semibold text-[#F5F5F2]">
          Workload Line Recommendations &amp; Top-3 Model Alternatives
        </h3>

        {report.lines.map((lineResult) => (
          <div
            key={lineResult.lineId}
            className="rounded-2xl border border-white/[0.08] bg-[#0B0B0E] p-4 sm:p-5 space-y-4 hover:border-white/15 transition-colors"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <h4 className="text-base font-bold text-[#F5F5F2]">{lineResult.label}</h4>
                <p className="text-xs text-[#9A9AA2] flex flex-wrap items-center gap-x-1.5 gap-y-1">
                  <span>Current:</span>
                  <span className="font-medium text-[#F5F5F2]">
                    {lineResult.currentModel.name}
                  </span>
                  <span className="font-mono text-[#9A9AA2] tabular-nums">
                    (${lineResult.currentMonthlyCost.toLocaleString()}/mo)
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#D4AF37] inline" />
                  <span>Recommended:</span>
                  <span className="font-semibold text-[#38B28B]">
                    {lineResult.recommendedModel.name}
                  </span>
                  <span className="font-mono text-[#38B28B] tabular-nums">
                    (${lineResult.optimizedMonthlyCost.toLocaleString()}/mo)
                  </span>
                </p>
                <p className="pt-0.5 text-xs text-[#E8C96A]/90">{lineResult.reason}</p>
              </div>

              <div className="rounded-xl border border-[#38B28B]/30 bg-[#38B28B]/10 px-3.5 py-2 text-right shrink-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#38B28B]">
                  Line Savings
                </p>
                <p className="text-sm font-bold text-[#38B28B] tabular-nums">
                  ${lineResult.monthlySavings.toLocaleString()}/mo
                </p>
              </div>
            </div>

            {/* Top-3 Model Comparison Table */}
            <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
              <table className="w-full min-w-[600px] text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.08] text-[11px] uppercase tracking-wider text-[#9A9AA2]">
                    <th className="py-2.5 pr-3 font-medium">Eligible Model</th>
                    <th className="py-2.5 px-3 font-medium">Provider</th>
                    <th className="py-2.5 px-3 font-medium">Task Quality</th>
                    <th className="py-2.5 px-3 font-medium">Base Monthly Cost</th>
                    <th className="py-2.5 pl-3 font-medium">Migration Trade-Off</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {lineResult.topOptions.map((opt) => {
                    const isRec = opt.model.id === lineResult.recommendedModel.id;
                    const badge = QUALITY_BADGE[opt.qualityScore];
                    return (
                      <tr
                        key={opt.model.id}
                        className={`transition-colors hover:bg-white/[0.03] ${
                          isRec ? 'bg-[#D4AF37]/[0.07] hover:bg-[#D4AF37]/[0.11]' : ''
                        }`}
                      >
                        <td className="py-3 pr-3 font-semibold text-[#F5F5F2] whitespace-nowrap">
                          {opt.model.name}
                          {isRec && (
                            <span className="ml-2 rounded-md border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#E8C96A]">
                              Best Fit
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-[#9A9AA2] whitespace-nowrap">
                          {opt.model.providerName}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-medium ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono text-[#F5F5F2] tabular-nums whitespace-nowrap">
                          ${opt.estimatedMonthlyCost.toLocaleString()}/mo
                        </td>
                        <td className="py-3 pl-3 text-[#9A9AA2]">{opt.tradeOff}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      {/* 4. Conditional Callout + Concierge Lead Form */}
      <div className="rounded-2xl border border-[#D4AF37]/35 bg-[#0B0B0E] p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-2.5">
            {report.savingsTier === 'high_savings' && (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-3 py-1 text-xs font-semibold text-[#E8C96A]">
                  <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" />
                  High-Impact Savings Opportunity (&gt;$1,000/mo)
                </span>
                <h3 className="text-xl font-bold text-[#F5F5F2] tabular-nums">
                  Unlock ${report.totalAnnualSavings.toLocaleString()}/yr with Meterline
                  Committed Capacity
                </h3>
                <p className="text-sm text-[#9A9AA2] leading-relaxed">
                  Your spend qualifies for Meterline&apos;s 20% committed-use discount across
                  OpenAI, Anthropic, and Google—with zero lock-in to a single model. Get your
                  migration playbook emailed now.
                </p>
              </>
            )}

            {report.savingsTier === 'already_efficient' && (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#38B28B]/35 bg-[#38B28B]/15 px-3 py-1 text-xs font-semibold text-[#38B28B]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Already Lean Setup (&lt;$50/mo potential savings)
                </span>
                <h3 className="text-xl font-bold text-[#F5F5F2]">
                  Good news—your current LLM setup is already cost-efficient.
                </h3>
                <p className="text-sm text-[#9A9AA2] leading-relaxed">
                  We won&apos;t pitch an unnecessary migration when savings are under $50/mo.
                  Leave your email if you want price-drop alerts when new smaller models beat
                  your current cost/quality ratio.
                </p>
              </>
            )}

            {report.savingsTier === 'standard' && (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-3 py-1 text-xs font-semibold text-[#E8C96A]">
                  <Mail className="h-3.5 w-3.5 text-[#D4AF37]" />
                  Save &amp; Email Your Audit
                </span>
                <h3 className="text-xl font-bold text-[#F5F5F2] tabular-nums">
                  Send this ${report.totalAnnualSavings.toLocaleString()}/yr savings plan to
                  your inbox
                </h3>
                <p className="text-sm text-[#9A9AA2] leading-relaxed">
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
                className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#121216] px-3.5 py-2.5 text-sm text-[#F5F5F2] placeholder-[#63636C] focus:border-[#D4AF37]/65 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/15 transition-all"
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
                className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#121216] px-3.5 py-2.5 text-sm text-[#F5F5F2] placeholder-[#63636C] focus:border-[#D4AF37]/65 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/15 transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={submittingLead}
              className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#E8C96A] via-[#D4AF37] to-[#B8922A] px-4 py-2.5 text-sm font-bold text-[#060608] shadow-lg shadow-[#D4AF37]/15 hover:brightness-110 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-[#D4AF37]/20 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none transition-all"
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
                  leadStatus.type === 'success' ? 'text-[#38B28B]' : 'text-[#E88484]'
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
