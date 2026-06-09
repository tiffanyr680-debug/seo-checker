'use client';

import { useState, useEffect } from 'react';
import { Check, X } from 'lucide-react';

function classNames(...values) {
  return values.filter(Boolean).join(' ');
}

export default function Home() {
  const [url, setUrl] = useState('');
  const [submittedUrl, setSubmittedUrl] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!submittedUrl) return;
    setLoading(true);
    setError('');
    fetch(`/api/check?url=${encodeURIComponent(submittedUrl)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Audit failed');
        setData(json);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [submittedUrl]);

  const renderResult = () => {
    if (loading) {
      return (
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <p className="text-sm text-gray-600">Running audit…</p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
          <p className="text-sm font-medium text-red-700">{error}</p>
        </div>
      );
    }

    if (!data) return null;

    const grade =
      data.score >= 80
        ? { label: 'Good', color: 'text-green-700', ring: 'ring-green-200' }
        : data.score >= 50
        ? { label: 'Needs work', color: 'text-yellow-700', ring: 'ring-yellow-200' }
        : { label: 'Poor', color: 'text-red-700', ring: 'ring-red-200' };

    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-gray-900">Audit results</h2>
            <p className="mt-1 font-mono text-sm text-gray-500">{data.hostname}</p>
          </div>
          <div
            className={classNames(
              'flex h-24 w-24 flex-col items-center justify-center rounded-full border-2 ring-8',
              grade.ring
            )}
          >
            <span className="text-2xl font-bold">{data.score}</span>
            <span className={classNames('text-xs font-medium', grade.color)}>{grade.label}</span>
          </div>
        </div>

        <ul className="mt-8 grid gap-3">
          {data.checks.map((check, idx) => (
            <li
              key={idx}
              className="flex items-start gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3"
            >
              {check.passed ? (
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-green-600" aria-hidden="true" />
              ) : (
                <X className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
              )}
              <span
                className={classNames(
                  'text-sm',
                  check.passed ? 'text-gray-900' : 'text-red-700'
                )}
              >
                {check.label}
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-8 rounded-2xl border border-gray-200 bg-gray-50 px-6 py-6">
          <h3 className="text-lg font-semibold text-gray-900">Want the full fix list?</h3>
          <p className="mt-2 text-sm text-gray-600">
            One-click export with exact fixes, priority order, and copy-paste-ready snippets.
          </p>
          <a
            href="https://gum.co/seo-checker-pro"
            className="mt-4 inline-flex rounded-lg bg-gray-900 px-5 py-3 text-sm font-medium text-white hover:bg-gray-800"
          >
            Get full report — $9
          </a>
          <p className="mt-2 text-xs text-gray-500">One-time payment. No subscription. Instant download.</p>
        </div>
      </div>
    );
  };

  return (
    <main className="min-h-screen bg-white text-gray-900">
      <section className="mx-auto max-w-2xl px-6 py-24">
        <a href="/" className="flex items-center gap-2 text-sm font-medium text-gray-600">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-gray-900 text-[10px] font-bold text-white">S</span>
          <span>SEO Checker</span>
        </a>

        <h1 className="mt-10 text-4xl font-bold tracking-tight">Paste a URL. Get an SEO score.</h1>
        <p className="mt-4 text-lg text-gray-600">
          Instant free audit. No signup. Full fix list for $9.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSubmittedUrl(url.trim());
          }}
          className="mt-10 flex flex-col gap-4 sm:flex-row"
        >
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
            placeholder="https://example.com"
            className="flex-1 rounded-lg border border-gray-200 bg-white px-4 py-3 text-base shadow-sm outline-none focus:border-gray-900"
          />
          <button
            type="submit"
            className="rounded-lg bg-gray-900 px-6 py-3 text-sm font-medium text-white hover:bg-gray-800"
          >
            Check now
          </button>
        </form>

        <div className="mt-10">{renderResult()}</div>

        <p className="mt-8 text-xs text-gray-500">We fetch public pages only. No logins. No tracking.</p>
      </section>
    </main>
  );
}
