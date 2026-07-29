'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

interface Document {
  id: string;
  title: string;
  type: 'pdf' | 'docx' | 'txt' | 'faq';
  filePath?: string;
  fileSize?: number | null;
  content?: string;
  indexed: boolean;
  createdAt: string;
  updatedAt?: string;
}

function formatFileSize(bytes: number | null | undefined): string {
  if (bytes == null) return '-';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('receptionai_access_token');
}

async function uploadFile(file: File): Promise<Document> {
  const token = getAccessToken();
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(`${API_BASE}/documents/upload`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Upload failed' }));
    throw new Error(err.error || 'Upload failed');
  }

  const data = await res.json();
  return data.document;
}

async function fetchDocuments(type?: string): Promise<Document[]> {
  const token = getAccessToken();
  const url = type ? `${API_BASE}/documents?type=${type}` : `${API_BASE}/documents`;

  const res = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!res.ok) {
    throw new Error('Failed to fetch documents');
  }

  const data = await res.json();
  return data.documents;
}

async function deleteDocument(id: string): Promise<void> {
  const token = getAccessToken();
  const res = await fetch(`${API_BASE}/documents/${id}`, {
    method: 'DELETE',
    headers: token ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } : {},
  });

  if (!res.ok) {
    throw new Error('Failed to delete document');
  }
}

async function createFaq(question: string, answer: string): Promise<Document> {
  const token = getAccessToken();
  const res = await fetch(`${API_BASE}/documents/faq`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ question, answer }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Failed to create FAQ' }));
    throw new Error(err.error || 'Failed to create FAQ');
  }

  const data = await res.json();
  return data.document;
}

async function updateFaq(id: string, question: string, answer: string): Promise<Document> {
  const token = getAccessToken();
  const res = await fetch(`${API_BASE}/documents/faq/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ question, answer }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Failed to update FAQ' }));
    throw new Error(err.error || 'Failed to update FAQ');
  }

  const data = await res.json();
  return data.document;
}

export default function DocumentsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, logout } = useAuth();

  const [documents, setDocuments] = useState<Document[]>([]);
  const [faqs, setFaqs] = useState<Document[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // FAQ form state
  const [faqQuestion, setFaqQuestion] = useState('');
  const [faqAnswer, setFaqAnswer] = useState('');
  const [faqError, setFaqError] = useState('');
  const [faqSuccess, setFaqSuccess] = useState('');
  const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
  const [isFaqSubmitting, setIsFaqSubmitting] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isLoading, isAuthenticated, router]);

  const loadDocuments = useCallback(async () => {
    try {
      const docs = await fetchDocuments();
      const fileDocs = docs.filter((d) => d.type !== 'faq');
      const faqDocs = docs.filter((d) => d.type === 'faq');
      setDocuments(fileDocs);
      setFaqs(faqDocs);
    } catch {
      // Silently fail — user can retry
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      loadDocuments();
    }
  }, [isAuthenticated, loadDocuments]);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);

      const files = e.dataTransfer.files;
      if (files && files.length > 0) {
        await handleUpload(files[0]);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const handleUpload = async (file: File) => {
    setUploadError('');
    setUploadSuccess('');

    // Validate file type
    const allowedTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
    ];
    if (!allowedTypes.includes(file.type)) {
      setUploadError('Only PDF, DOCX, and TXT files are allowed.');
      return;
    }

    // Validate file size (10MB)
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('File size must be under 10MB.');
      return;
    }

    setIsUploading(true);
    try {
      await uploadFile(file);
      setUploadSuccess(`"${file.name}" uploaded successfully!`);
      await loadDocuments();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      await handleUpload(files[0]);
      // Reset input so same file can be re-uploaded
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this document?')) return;

    setIsDeleting(id);
    try {
      await deleteDocument(id);
      await loadDocuments();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete document.');
    } finally {
      setIsDeleting(null);
    }
  };

  // FAQ handlers
  const handleFaqSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFaqError('');
    setFaqSuccess('');

    if (!faqQuestion.trim() || !faqAnswer.trim()) {
      setFaqError('Both question and answer are required.');
      return;
    }

    setIsFaqSubmitting(true);
    try {
      if (editingFaqId) {
        await updateFaq(editingFaqId, faqQuestion.trim(), faqAnswer.trim());
        setFaqSuccess('FAQ updated successfully!');
      } else {
        await createFaq(faqQuestion.trim(), faqAnswer.trim());
        setFaqSuccess('FAQ added successfully!');
      }
      setFaqQuestion('');
      setFaqAnswer('');
      setEditingFaqId(null);
      await loadDocuments();
    } catch (err) {
      setFaqError(err instanceof Error ? err.message : 'Failed to save FAQ.');
    } finally {
      setIsFaqSubmitting(false);
    }
  };

  const handleFaqEdit = (faq: Document) => {
    try {
      const parsed = JSON.parse(faq.content || '{"question":"","answer":""}');
      setFaqQuestion(parsed.question || '');
      setFaqAnswer(parsed.answer || '');
      setEditingFaqId(faq.id);
      setFaqError('');
      setFaqSuccess('');
      // Scroll to form
      document.getElementById('faq-form')?.scrollIntoView({ behavior: 'smooth' });
    } catch {
      setFaqError('Failed to parse FAQ content.');
    }
  };

  const handleFaqCancelEdit = () => {
    setFaqQuestion('');
    setFaqAnswer('');
    setEditingFaqId(null);
    setFaqError('');
  };

  const handleFaqDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this FAQ?')) return;

    setIsDeleting(id);
    try {
      await deleteDocument(id);
      await loadDocuments();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete FAQ.');
    } finally {
      setIsDeleting(null);
    }
  };

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50">
        <div className="text-slate-500 text-sm">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Header / Nav */}
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="text-xl font-bold text-slate-900">
            Reception<span className="text-blue-600">AI</span>
          </Link>
          <nav className="flex items-center gap-6">
            <Link
              href="/dashboard"
              className="text-sm font-medium text-slate-500 hover:text-slate-700 transition-colors"
            >
              Dashboard
            </Link>
            <Link
              href="/dashboard/documents"
              className="text-sm font-medium text-blue-600"
            >
              Documents
            </Link>
          </nav>
          <div className="flex items-center gap-4">
            <span className="text-sm text-slate-600">
              {user?.businessName || user?.email}
            </span>
            <button
              onClick={() => { logout(); router.push('/'); }}
              className="text-sm font-medium text-slate-500 hover:text-slate-700 transition-colors"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900">Knowledge Base</h1>
          <p className="mt-1 text-slate-600">
            Upload documents and manage FAQs to power your AI chatbot.
          </p>
        </div>

        {/* File Upload Section */}
        <section className="mb-10">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Upload Documents</h2>

          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            className={`relative rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
              dragActive
                ? 'border-blue-500 bg-blue-50'
                : 'border-slate-300 bg-white hover:border-slate-400'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
              onChange={handleFileChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />

            {isUploading ? (
              <div>
                <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-300 border-t-blue-600" />
                <p className="mt-3 text-sm text-slate-600">Uploading...</p>
              </div>
            ) : (
              <div>
                <svg
                  className="mx-auto h-10 w-10 text-slate-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                  />
                </svg>
                <p className="mt-3 text-sm font-medium text-slate-700">
                  Drop your file here, or click to browse
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  PDF, DOCX, or TXT — up to 10MB
                </p>
              </div>
            )}
          </div>

          {uploadError && (
            <div className="mt-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
              {uploadError}
            </div>
          )}
          {uploadSuccess && (
            <div className="mt-3 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">
              {uploadSuccess}
            </div>
          )}
        </section>

        {/* Uploaded Documents List */}
        <section className="mb-10">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">
            Uploaded Documents ({documents.length})
          </h2>

          {documents.length === 0 ? (
            <div className="rounded-xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
              <p className="text-sm text-slate-500">No documents uploaded yet.</p>
            </div>
          ) : (
            <div className="rounded-xl bg-white shadow-sm ring-1 ring-slate-200 overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Name
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Type
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Size
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Indexed
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Date
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {documents.map((doc) => (
                    <tr key={doc.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 text-sm font-medium text-slate-900">
                        {doc.title}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 uppercase">
                          {doc.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-500">
                        {formatFileSize(doc.fileSize)}
                      </td>
                      <td className="px-4 py-3">
                        {doc.indexed ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-green-600">
                            <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
                              <path
                                fillRule="evenodd"
                                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                                clipRule="evenodd"
                              />
                            </svg>
                            Indexed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600">
                            <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
                              <path
                                fillRule="evenodd"
                                d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                                clipRule="evenodd"
                              />
                            </svg>
                            Pending
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-500">
                        {formatDate(doc.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleDelete(doc.id)}
                          disabled={isDeleting === doc.id}
                          className="text-sm font-medium text-red-600 hover:text-red-700 disabled:opacity-50 transition-colors"
                        >
                          {isDeleting === doc.id ? 'Deleting...' : 'Delete'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* FAQ Section */}
        <section>
          <h2 className="text-lg font-semibold text-slate-900 mb-4">FAQs</h2>

          {/* FAQ Form */}
          <div
            id="faq-form"
            className="mb-6 rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200"
          >
            <h3 className="text-sm font-semibold text-slate-900 mb-4">
              {editingFaqId ? 'Edit FAQ' : 'Add New FAQ'}
            </h3>

            <form onSubmit={handleFaqSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="faq-question"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Question
                </label>
                <input
                  id="faq-question"
                  type="text"
                  value={faqQuestion}
                  onChange={(e) => setFaqQuestion(e.target.value)}
                  placeholder="e.g., What are your business hours?"
                  className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="faq-answer"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Answer
                </label>
                <textarea
                  id="faq-answer"
                  value={faqAnswer}
                  onChange={(e) => setFaqAnswer(e.target.value)}
                  placeholder="e.g., We are open Monday through Friday, 9 AM to 5 PM."
                  rows={3}
                  className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-colors resize-y"
                />
              </div>

              {faqError && (
                <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                  {faqError}
                </div>
              )}
              {faqSuccess && (
                <div className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">
                  {faqSuccess}
                </div>
              )}

              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={isFaqSubmitting}
                  className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isFaqSubmitting
                    ? 'Saving...'
                    : editingFaqId
                    ? 'Update FAQ'
                    : 'Add FAQ'}
                </button>
                {editingFaqId && (
                  <button
                    type="button"
                    onClick={handleFaqCancelEdit}
                    className="rounded-lg px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-800 transition-colors"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* FAQ List */}
          {faqs.length === 0 ? (
            <div className="rounded-xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
              <p className="text-sm text-slate-500">No FAQs added yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {faqs.map((faq) => {
                let parsed: { question: string; answer: string };
                try {
                  parsed = JSON.parse(faq.content || '{"question":"","answer":""}');
                } catch {
                  parsed = { question: faq.title, answer: '' };
                }

                return (
                  <div
                    key={faq.id}
                    className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-900">
                          {parsed.question}
                        </p>
                        <p className="mt-1 text-sm text-slate-600">
                          {parsed.answer}
                        </p>
                        <p className="mt-2 text-xs text-slate-400">
                          Added {formatDate(faq.createdAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <button
                          onClick={() => handleFaqEdit(faq)}
                          className="text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleFaqDelete(faq.id)}
                          disabled={isDeleting === faq.id}
                          className="text-sm font-medium text-red-600 hover:text-red-700 disabled:opacity-50 transition-colors"
                        >
                          {isDeleting === faq.id ? 'Deleting...' : 'Delete'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
