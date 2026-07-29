import Link from "next/link";

export default function SignupPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50">
      <div className="w-full max-w-md mx-4">
        <div className="bg-white rounded-2xl shadow-sm ring-1 ring-slate-200 p-8">
          <div className="text-center mb-8">
            <Link href="/" className="text-2xl font-bold text-slate-900">
              Reception<span className="text-blue-600">AI</span>
            </Link>
            <h1 className="mt-4 text-xl font-semibold text-slate-900">
              Create your account
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Get started with ReceptionAI
            </p>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Full name
              </label>
              <input
                type="text"
                placeholder="John Doe"
                disabled
                className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm bg-slate-50 text-slate-400"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Email
              </label>
              <input
                type="email"
                placeholder="you@example.com"
                disabled
                className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm bg-slate-50 text-slate-400"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Password
              </label>
              <input
                type="password"
                placeholder="••••••••"
                disabled
                className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm bg-slate-50 text-slate-400"
              />
            </div>
            <button
              disabled
              className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white opacity-50 cursor-not-allowed"
            >
              Create account
            </button>
          </div>
          <p className="mt-6 text-center text-sm text-slate-500">
            Signup coming soon.{" "}
            <Link href="/" className="text-blue-600 hover:underline">
              Back home
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
