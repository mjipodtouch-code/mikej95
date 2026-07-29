import Link from "next/link";

export default function DashboardPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="text-xl font-bold text-slate-900">
            Reception<span className="text-blue-600">AI</span>
          </Link>
          <span className="text-sm text-slate-500">Dashboard</span>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-12">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="mt-2 text-slate-600">
          Your ReceptionAI dashboard is coming soon. You&apos;ll be able to manage
          your knowledge base, monitor conversations, and view analytics here.
        </p>
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
          {["Documents", "Conversations", "Analytics"].map((item) => (
            <div
              key={item}
              className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200"
            >
              <h3 className="font-semibold text-slate-900">{item}</h3>
              <p className="mt-1 text-sm text-slate-500">Coming soon</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
