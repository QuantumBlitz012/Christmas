'use client';

import { motion } from 'framer-motion';
import { EyeOff, Gift, LoaderCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { hangMessage } from '@/lib/api';
import Dialog from './Dialog';

const MAX = 600;

const MODES = {
  wish: { label: 'Christmas Wish', Icon: Gift, accent: 'bg-crimson text-white' },
  anonymous: { label: 'Unsaid Message', Icon: EyeOff, accent: 'bg-frost text-night' },
};

export default function MessageModal({ unlocked, onClose, onHung }) {
  const [mode, setMode] = useState('wish');
  const [name, setName] = useState('');
  const [wish, setWish] = useState('');
  const [unsaid, setUnsaid] = useState('');
  const [status, setStatus] = useState('idle');
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState('');

  const isWish = mode === 'wish';
  const text = isWish ? wish : unsaid;
  const setText = isWish ? setWish : setUnsaid;
  const sending = status === 'sending';

  useEffect(() => {
    if (!sending) return undefined;
    const id = setTimeout(() => setSlow(true), 5000);
    return () => {
      clearTimeout(id);
      setSlow(false);
    };
  }, [sending]);

  async function submit(e) {
    e.preventDefault();
    if (sending) return;
    if (isWish && !name.trim()) return setError('Add your name so your wish can be signed.');
    if (!text.trim()) return setError('Write a message first.');

    setError('');
    setStatus('sending');
    try {
      // Anonymous mode sends no name at all, even if one was typed in the other tab.
      const result = await hangMessage(
        isWish ? { type: 'wish', senderName: name, content: text } : { type: 'anonymous', content: text }
      );
      onHung(result);
    } catch (err) {
      setError(err.message);
      setStatus('idle');
    }
  }

  return (
    <Dialog label="Hang a message" onClose={onClose} className="glass max-w-md rounded-3xl p-6 sm:p-8">
      <h2 className="pr-10 text-3xl font-extrabold tracking-tight">Hang a message</h2>

      <div role="group" aria-label="Kind of message" className="mt-5 grid grid-cols-2 gap-1 rounded-2xl bg-night/60 p-1">
        {Object.entries(MODES).map(([key, { label, Icon, accent }]) => (
          <button
            key={key}
            type="button"
            aria-pressed={mode === key}
            disabled={sending}
            onClick={() => {
              setMode(key);
              setError('');
            }}
            className="relative min-h-11 rounded-xl px-2 py-2.5 text-sm font-bold"
          >
            {mode === key && (
              <motion.span
                layoutId="mode"
                className={`absolute inset-0 rounded-xl ${accent}`}
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            )}
            <span
              className={`relative flex items-center justify-center gap-2 whitespace-nowrap ${
                mode === key ? (key === 'wish' ? 'text-white' : 'text-night') : 'text-frost'
              }`}
            >
              <Icon size={17} aria-hidden className="hidden sm:block" />
              {label}
            </span>
          </button>
        ))}
      </div>

      <form onSubmit={submit} noValidate className="mt-5 space-y-4">
        <p className="min-h-12 leading-snug text-frost">
          {isWish
            ? unlocked
              ? 'Everyone who visits the tree can read your name and wish.'
              : 'Sealed until Dec 25 at 12:00 AM IST. After that, everyone who visits can read your name and wish.'
            : 'Something you wanted to tell me this year. Kept strictly anonymous and visible ONLY to me.'}
        </p>

        {isWish && (
          <label className="block">
            <span className="mb-1.5 block font-bold">Your name</span>
            <input
              className="field"
              value={name}
              maxLength={60}
              autoComplete="name"
              disabled={sending}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
        )}

        <label className="block">
          <span className="mb-1.5 flex items-baseline justify-between">
            <span className="font-bold">{isWish ? 'Your wish' : 'Your message'}</span>
            <span className="text-sm tabular-nums text-frost">
              {text.length}/{MAX}
            </span>
          </span>
          <textarea
            className="field min-h-32 resize-none font-words leading-relaxed"
            value={text}
            maxLength={MAX}
            disabled={sending}
            onChange={(e) => setText(e.target.value)}
          />
        </label>

        <p role="alert" className="font-semibold text-[#FFB3A8] empty:hidden">
          {error}
        </p>

        <button
          type="submit"
          disabled={sending}
          className="flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-gold px-5 text-lg font-extrabold text-night hover:bg-[#FFD768] disabled:opacity-70"
        >
          {sending && <LoaderCircle size={20} className="animate-spin" aria-hidden />}
          {sending ? 'Hanging it on the tree' : 'Hang it on the tree'}
        </button>
        {slow && (
          <p role="status" className="text-center text-sm text-frost">
            The server was asleep and is waking up. This can take a minute.
          </p>
        )}
      </form>
    </Dialog>
  );
}
