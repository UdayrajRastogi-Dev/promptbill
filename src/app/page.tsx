import Link from 'next/link';
import { ArrowRight, ArrowUpRight, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import WorkloadBuilder from '@/components/WorkloadBuilder';
import NeonGlyphs from '@/components/NeonGlyphs';

const SUPPORTED_PROVIDERS = [
  { name: 'OpenAI', dot: 'bg-[#38B28B]' },
  { name: 'Anthropic', dot: 'bg-[#E8C96A]' },
  { name: 'Google Gemini', dot: 'bg-[#A1A1AA]' },
  { name: 'Mistral', dot: 'bg-[#D4AF37]' },
  { name: 'DeepSeek', dot: 'bg-[#C48B45]' },
  { name: 'Groq', dot: 'bg-[#E5E5E0]' },
];

export default function HomePage() {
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

      {/* Subtle radial vignette for crisp foreground legibility */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none bg-[radial-gradient(circle_at_center,transparent_30%,rgba(6,6,8,0.68)_100%)]"
      />

      {/* Sticky Glass Navbar */}
      <nav className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#060608]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#F3DC8B] via-[#D4AF37] to-[#9E7B22] text-[#060608] font-black text-sm shadow-lg shadow-[#D4AF37]/20">
              PB
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-[#F5F5F2]">
                  PromptBill
                </span>
                <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#9A9AA2]">
                  by Meterline
                </span>
              </div>
              <p className="text-[11px] text-[#7A7A85] hidden sm:block">
                Deterministic LLM Cost &amp; Routing Intelligence
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden md:inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/25 bg-[#D4AF37]/10 px-3 py-1 text-xs font-medium text-[#E8C96A]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D4AF37]" />
              Deterministic Engine • 18 Models
            </span>
            <Link
              href="/report/demo"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#111114]/90 px-3.5 py-2 text-xs font-semibold text-[#F5F5F2] hover:border-[#D4AF37]/60 hover:text-[#E8C96A] hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-300"
            >
              View Demo Report
              <ArrowUpRight className="h-3.5 w-3.5 text-[#D4AF37]" />
            </Link>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="relative z-10 mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Balanced 12-Column Hero */}
        <header className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Hero Copy */}
          <div className="lg:col-span-7 space-y-6 animate-fade-in-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-3.5 py-1 text-xs font-medium text-[#E8C96A]">
              <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" />
              Enterprise LLM Cost &amp; Spend Intelligence
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-[#F5F5F2] sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
              Stop overpaying for{' '}
              <span className="bg-gradient-to-r from-[#F3DC8B] via-[#D4AF37] to-[#B58E2A] bg-clip-text text-transparent">
                frontier LLMs
              </span>{' '}
              on routine tasks.
            </h1>

            <p className="max-w-2xl text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
              Audit your monthly API spend across six leading model providers. Quantify exact, double-count-free savings from quality-safe model downgrades, prompt caching, async batching, smart routing, and Meterline committed capacity.
            </p>

            {/* Primary CTA Row */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#audit-workspace"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#F3DC8B] via-[#D4AF37] to-[#B8922A] px-5 py-3 text-sm font-bold text-[#060608] shadow-lg shadow-[#D4AF37]/20 hover:brightness-110 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-300"
              >
                Start Free Spend Audit
                <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                href="/report/demo"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#111114]/80 px-4 py-3 text-sm font-semibold text-[#E5E5E0] hover:border-[#D4AF37]/50 hover:text-[#E8C96A] transition-all duration-300"
              >
                Explore Sample Report
              </Link>
            </div>

            {/* Provider Pill Strip */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {SUPPORTED_PROVIDERS.map((p) => (
                <span
                  key={p.name}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#111114]/85 px-3 py-1.5 text-xs font-medium text-[#D4D4D8] hover:border-[#D4AF37]/40 transition-colors"
                >
                  <span className={`h-2 w-2 rounded-full ${p.dot}`} />
                  {p.name}
                </span>
              ))}
            </div>
          </div>

          {/* Right Floating Executive Audit Preview Card */}
          <div className="lg:col-span-5 animate-fade-in-up">
            <div className="luxury-card rounded-2xl p-5 sm:p-6 animate-float-slow border-[#D4AF37]/25 space-y-5">
              <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-3.5">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-[#D4AF37]/15 border border-[#D4AF37]/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#E8C96A]">
                  Live Sample Audit
                </span>
                <span className="text-xs text-[#9A9AA2]">
                  GPT-4o + Claude Sonnet 4
                </span>
              </div>

              <div>
                <p className="text-xs uppercase tracking-wider text-[#9A9AA2]">
                  Projected Annual Savings
                </p>
                <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
                  <span className="font-mono text-3xl sm:text-4xl font-extrabold text-[#F3DC8B]">
                    $46,080/yr
                  </span>
                  <span className="rounded-md bg-[#38B28B]/15 border border-[#38B28B]/30 px-2 py-0.5 text-xs font-bold text-[#38B28B]">
                    -64% Spend
                  </span>
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#D4D4D8]">Model Right-Sizing</span>
                    <span className="font-mono text-[#E8C96A]">-$2,140/mo</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                    <div className="h-full w-[78%] rounded-full bg-gradient-to-r from-[#D4AF37] to-[#F3DC8B]" />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#D4D4D8]">Prompt Caching (95% hit)</span>
                    <span className="font-mono text-[#E8C96A]">-$980/mo</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                    <div className="h-full w-[48%] rounded-full bg-gradient-to-r from-[#C48B45] to-[#E8C96A]" />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#D4D4D8]">Meterline 20% Committed</span>
                    <span className="font-mono text-[#38B28B]">-$720/mo</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                    <div className="h-full w-[36%] rounded-full bg-[#38B28B]" />
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between text-xs">
                <span className="text-[#7A7A85]">Click background to burst token glyphs</span>
                <Link
                  href="/report/demo"
                  className="font-semibold text-[#E8C96A] hover:underline inline-flex items-center gap-1"
                >
                  Inspect breakdown
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </div>
        </header>

        {/* Gold Hairline Horizon Divider */}
        <div
          aria-hidden="true"
          className="my-10 h-px w-full bg-gradient-to-r from-transparent via-[#D4AF37]/35 to-transparent"
        />

        <div id="audit-workspace">
          <WorkloadBuilder />
        </div>

        {/* Footer */}
        <footer className="mt-16 border-t border-white/[0.08] pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#7A7A85]">
          <div className="flex items-center gap-2">
            <Zap className="h-3.5 w-3.5 text-[#D4AF37]" />
            <span>
              PromptBill by Meterline — Zero AI used in pricing calculations. All rates verified from published provider pricing pages.
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1 text-[#9A9AA2]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#38B28B]" />
              Deterministic Math
            </span>
            <Link href="/report/demo" className="text-[#E8C96A] hover:underline transition">
              Sample Enterprise Audit →
            </Link>
          </div>
        </footer>
      </main>
    </div>
  );
}