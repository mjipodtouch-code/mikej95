import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Navigation */}
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="text-2xl font-bold text-slate-900">
            Reception<span className="text-blue-600">AI</span>
          </Link>
          <nav className="flex items-center gap-4">
            <Link
              href="/login"
              className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="text-sm font-medium bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Sign up
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <main className="max-w-6xl mx-auto px-4 pt-24 pb-16">
        <div className="text-center max-w-3xl mx-auto">
          <h1 className="text-5xl font-bold tracking-tight text-slate-900 sm:text-6xl">
            Your Business,
            <br />
            <span className="text-blue-600">Powered by AI</span>
          </h1>
          <p className="mt-6 text-lg leading-8 text-slate-600 max-w-2xl mx-auto">
            ReceptionAI gives your business an intelligent chatbot that answers
            customer questions from your own knowledge base. Upload your
            documents, train it on your FAQs, and let AI handle the rest.
          </p>
          <div className="mt-10 flex items-center justify-center gap-4">
            <Link
              href="/signup"
              className="rounded-lg bg-blue-600 px-8 py-3.5 text-base font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
            >
              Get Started
            </Link>
            <Link
              href="/login"
              className="rounded-lg bg-white px-8 py-3.5 text-base font-semibold text-slate-900 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50 transition-colors"
            >
              Log in
            </Link>
          </div>
        </div>

        {/* Feature highlights */}
        <div className="mt-24 grid grid-cols-1 gap-8 sm:grid-cols-3">
          {[
            {
              title: "Knowledge Base",
              description:
                "Upload PDFs, DOCX, or TXT files. Add FAQs manually. Your chatbot learns from your content.",
            },
            {
              title: "Smart Responses",
              description:
                "AI-powered answers with source citations. When it doesn't know, it says so — no hallucinations.",
            },
            {
              title: "Analytics",
              description:
                "Monitor conversations, track common questions, and see what your customers are asking.",
            },
          ].map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200"
            >
              <h3 className="text-lg font-semibold text-slate-900">
                {feature.title}
              </h3>
              <p className="mt-3 text-sm text-slate-600">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 mt-16">
        <div className="max-w-6xl mx-auto px-4 py-8 text-center text-sm text-slate-500">
          &copy; {new Date().getFullYear()} ReceptionAI. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
