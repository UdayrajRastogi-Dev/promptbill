import WorkloadBuilder from '@/components/WorkloadBuilder';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="mb-8 border-b border-slate-800 pb-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300 mb-3">
            PromptBill by Meterline • Free LLM Cost Audit
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Stop overpaying for frontier LLMs on routine tasks.
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400 sm:text-base">
            Audit your monthly API spend across OpenAI, Anthropic, Google, Mistral, DeepSeek, and Groq. See exact savings from model downgrades, prompt caching, batching, routing, and Meterline committed capacity.
          </p>
        </header>

        <WorkloadBuilder />
      </div>
    </main>
  );
}