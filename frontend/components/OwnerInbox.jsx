'use client';

import { LoaderCircle, LogOut, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { getOwnerMessages } from '@/lib/api';

const formatDate = (iso, withTime) =>
  new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...(withTime && { hour: 'numeric', minute: '2-digit' }),
  }).format(new Date(iso));

const TABS = [
  { type: 'anonymous', label: 'Anonymous Notes', empty: 'No anonymous notes yet. Share your link and check back.' },
  { type: 'wish', label: 'Christmas Wishes', empty: 'No wishes yet. Share your link and check back.' },
];

export default function OwnerInbox() {
  // Kept in memory only: closing or refreshing the page locks it again.
  const [passcode, setPasscode] = useState('');
  const [messages, setMessages] = useState(null);
  const [tab, setTab] = useState('anonymous');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function load(e) {
    e?.preventDefault();
    if (!passcode) return setError('Enter your passcode.');
    setLoading(true);
    setError('');
    try {
      setMessages((await getOwnerMessages(passcode)).messages);
    } catch (err) {
      setError(err.message);
      if (err.status === 401) setMessages(null);
    } finally {
      setLoading(false);
    }
  }

  function lock() {
    setMessages(null);
    setPasscode('');
  }

  const alert = (
    <p role="alert" className="font-semibold text-[#FFB3A8] empty:hidden">
      {error}
    </p>
  );

  if (!messages) {
    return (
      <main className="grid min-h-dvh place-items-center p-5">
        <form onSubmit={load} className="glass w-full max-w-sm space-y-5 rounded-3xl p-7 sm:p-8">
          <h1 className="text-3xl font-extrabold tracking-tight">Your messages</h1>
          <label className="block">
            <span className="mb-1.5 block font-bold">Passcode</span>
            <input
              type="password"
              className="field"
              value={passcode}
              autoComplete="current-password"
              onChange={(e) => setPasscode(e.target.value)}
            />
          </label>
          {alert}
          <button
            type="submit"
            disabled={loading}
            className="flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-gold text-lg font-extrabold text-night hover:bg-[#FFD768] disabled:opacity-70"
          >
            {loading && <LoaderCircle size={20} className="animate-spin" aria-hidden />}
            {loading ? 'Opening' : 'Open messages'}
          </button>
        </form>
      </main>
    );
  }

  const active = TABS.find((t) => t.type === tab);
  const shown = messages.filter((m) => m.type === tab);

  return (
    <main className="mx-auto max-w-5xl px-5 py-8 sm:py-12">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">Your messages</h1>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => load()}
            disabled={loading}
            className="glass flex min-h-11 items-center gap-2 rounded-full px-4 font-bold hover:bg-white/15"
          >
            <RefreshCw size={17} className={loading ? 'animate-spin' : ''} aria-hidden />
            Refresh
          </button>
          <button
            type="button"
            onClick={lock}
            className="glass flex min-h-11 items-center gap-2 rounded-full px-4 font-bold hover:bg-white/15"
          >
            <LogOut size={17} aria-hidden />
            Lock
          </button>
        </div>
      </header>

      <div role="group" aria-label="Show" className="mt-7 flex gap-6 border-b border-frost/25 sm:gap-8">
        {TABS.map(({ type, label }) => (
          <button
            key={type}
            type="button"
            aria-pressed={tab === type}
            onClick={() => setTab(type)}
            className={`-mb-px min-h-12 border-b-4 text-sm font-bold sm:text-lg ${
              tab === type ? 'border-gold text-snow' : 'border-transparent text-frost hover:text-snow'
            }`}
          >
            {label} <span className="tabular-nums">({messages.filter((m) => m.type === type).length})</span>
          </button>
        ))}
      </div>

      <div className="mt-5">{alert}</div>

      {shown.length === 0 ? (
        <p className="py-16 text-lg text-frost">{active.empty}</p>
      ) : (
        <ul className="mt-3 gap-5 sm:columns-2">
          {shown.map((m) => (
            <li
              key={m._id}
              className="glass mb-5 break-inside-avoid rounded-2xl border-t-4 p-5 sm:p-6"
              style={{ borderTopColor: m.color }}
            >
              <p className="font-words text-lg leading-relaxed font-semibold whitespace-pre-wrap wrap-anywhere">
                {m.content}
              </p>
              <p className="mt-4 text-sm text-frost wrap-anywhere">
                {m.type === 'wish' && <strong className="block text-base text-snow">{m.senderName}</strong>}
                {/* Notes show the day only: an exact time could give away who wrote one. */}
                {formatDate(m.createdAt, m.type === 'wish')}
              </p>
            </li>
          ))}
        </ul>
      )}

      <Link href="/" className="mt-6 inline-block font-bold text-gold underline">
        Back to the tree
      </Link>
    </main>
  );
}
