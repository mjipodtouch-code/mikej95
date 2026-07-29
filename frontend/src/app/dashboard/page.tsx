'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';

export default function DashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, logout } = useAuth();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isLoading, isAuthenticated, router]);

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50">
        <div className="text-slate-500 text-sm">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect in useEffect
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="text-xl font-bold text-slate-900">
            Reception<span className="text-blue-600">AI</span>
          </Link>
          <nav className="flex items-center gap-6">
            <Link
              href="/dashboard"
              className="text-sm font-medium text-blue-600"
            >
              Dashboard
            </Link>
            <Link
              href="/dashboard/documents"
              className="text-sm font-medium text-slate-500 hover:text-slate-700 transition-colors"
            >
              Documents
            </Link>
          </nav>
          <div className="flex items-center gap-4">
            <span className="text-sm text-slate-600">
              {user.businessName || user.email}
            </span>
            <button
              onClick={handleLogout}
              className="text-sm font-medium text-slate-500 hover:text-slate-700 transition-colors"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-12">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome{user.businessName ? `, ${user.businessName}` : ''}!
          </h1>
          <p className="mt-2 text-slate-600">
            Your ReceptionAI dashboard. Manage your knowledge base, monitor
            conversations, and view analytics here.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {[
            { title: 'Documents', description: 'Upload and manage your knowledge base' },
            { title: 'Conversations', description: 'View customer chat history' },
            { title: 'Analytics', description: 'Track usage and common questions' },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200"
            >
              <h3 className="font-semibold text-slate-900">{item.title}</h3>
              <p className="mt-1 text-sm text-slate-500">{item.description}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h3 className="font-semibold text-slate-900">Account Details</h3>
          <div className="mt-3 space-y-2 text-sm text-slate-600">
            <p>
              <span className="font-medium text-slate-700">Email:</span>{' '}
              {user.email}
            </p>
            <p>
              <span className="font-medium text-slate-700">Business:</span>{' '}
              {user.businessName || 'Not set'}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
