import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#0b0d10] text-[#f4f4f5]">
      <header className="border-b border-[#232832]">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
          <span className="font-mono text-sm font-semibold">{{brand}}</span>
          <a
            href="mailto:support@{{domain}}"
            className="rounded-lg border border-[#232832] px-3 py-1.5 text-xs text-[#98a1b0] hover:text-white"
          >
            Contact
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-24">
        <div className="max-w-2xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#232832] px-3 py-1 font-mono text-xs text-[#10b981]">
            ● Audit-ready starter
          </div>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{{brand}}</h1>
          <p className="mt-4 text-lg leading-relaxed text-[#98a1b0]">
            Your AI-discoverable Next.js SaaS starter is ready. Edit <code className="font-mono text-white">src/app/page.tsx</code> and run <code className="font-mono text-white">okship audit</code> before launch.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="mailto:support@{{domain}}"
              className="rounded-xl bg-[#10b981] px-5 py-2.5 text-sm font-semibold text-[#052e16]"
            >
              Get Started
            </a>
            <Link
              href="/llms.txt"
              className="rounded-xl border border-[#232832] px-5 py-2.5 text-sm text-[#d4d4d8]"
            >
              View llms.txt
            </Link>
          </div>
        </div>
      </main>

      <footer className="border-t border-[#1d222c] py-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 text-xs text-[#667085]">
          <span>{{brand}}</span>
          <div className="flex gap-5">
            <Link href="/privacy" className="hover:text-white">Privacy</Link>
            <Link href="/terms" className="hover:text-white">Terms</Link>
            <Link href="/refund" className="hover:text-white">Refund</Link>
            <a href="mailto:support@{{domain}}" className="hover:text-white">support@{{domain}}</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
