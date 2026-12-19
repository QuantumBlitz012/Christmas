'use client';

import { AnimatePresence, MotionConfig, useReducedMotion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getTrinkets, wakeServer } from '@/lib/api';
import { useCountdown } from '@/lib/useCountdown';
import SceneBoundary from './SceneBoundary';
import CountdownPill from './ui/CountdownPill';
import KeepsakeCard from './ui/KeepsakeCard';
import MessageModal from './ui/MessageModal';
import TrinketCard from './ui/TrinketCard';

// Three.js needs a browser, so the canvas never renders on the server.
const Scene = dynamic(() => import('./scene/Scene'), { ssr: false });

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export default function Experience() {
  const [trinkets, setTrinkets] = useState([]);
  const [loading, setLoading] = useState('loading'); // loading | waking | ready | failed
  const [writing, setWriting] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [leaf, setLeaf] = useState(null);
  const [fortune, setFortune] = useState('');
  const [keepsake, setKeepsake] = useState(false);
  const [grown, setGrown] = useState(false);
  const [noScene, setNoScene] = useState(false);
  const calm = useReducedMotion();
  const countdown = useCountdown();
  const { unlocked } = countdown;

  const load = useCallback(async () => {
    const fresh = await getTrinkets();
    setTrinkets((current) => {
      // Keep anything hung while this request was on its way.
      const ids = new Set(fresh.map((t) => t._id));
      return [...fresh, ...current.filter((t) => !ids.has(t._id))];
    });
    setLoading('ready');
    return fresh;
  }, []);

  const start = useCallback(async () => {
    setLoading('loading');
    const slow = setTimeout(() => setLoading((s) => (s === 'loading' ? 'waking' : s)), 4000);
    try {
      await wakeServer();
      for (let attempt = 1; ; attempt += 1) {
        try {
          await load();
          break;
        } catch (err) {
          // The database can take a few seconds longer than the server to come up.
          if (attempt === 5) throw err;
          await new Promise((r) => setTimeout(r, 2500));
        }
      }
    } catch {
      setLoading('failed');
    } finally {
      clearTimeout(slow);
    }
  }, [load]);

  useEffect(() => {
    start();
  }, [start]);

  // At Christmas midnight, fetch again: only now will the server send the wishes.
  useEffect(() => {
    if (!unlocked) return undefined;
    let timer;
    let tries = 0;
    const open = async () => {
      tries += 1;
      const fresh = await load().catch(() => null);
      const sealed = !fresh || fresh.some((t) => t.type === 'wish' && !t.content);
      if (sealed && tries < 10) timer = setTimeout(open, 3000);
    };
    open();
    return () => clearTimeout(timer);
  }, [unlocked, load]);

  // Pick up friends' new trinkets when someone comes back to the tab.
  useEffect(() => {
    const onVisible = () => document.visibilityState === 'visible' && load().catch(() => {});
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [load]);

  const showKeepsake = useCallback(() => {
    setLeaf(null);
    setKeepsake(true);
  }, []);

  function onHung({ trinket, fortune: text }) {
    setWriting(false);
    setTrinkets((current) => [...current.filter((t) => t._id !== trinket._id), trinket]);
    setFortune(text);
    setLeaf(trinket);
  }

  // Without a 3D scene there is no leaf to wait for.
  const settled = useRef(showKeepsake);
  useEffect(() => {
    if (leaf && noScene) settled.current();
  }, [leaf, noScene]);

  const open = trinkets.find((t) => t._id === openId);
  const wishes = trinkets.filter((t) => t.type === 'wish').length;
  const notes = trinkets.length - wishes;
  const busy = writing || Boolean(open) || Boolean(leaf) || keepsake;

  return (
    <MotionConfig reducedMotion="user">
      <main className="fixed inset-0 overflow-hidden">
        <div className="absolute inset-0 touch-none">
          <SceneBoundary onFail={() => setNoScene(true)}>
            <Scene
              trinkets={trinkets}
              onSelect={setOpenId}
              focus={leaf?.position}
              leaf={leaf}
              onLeafSettled={showKeepsake}
              onGrown={() => setGrown(true)}
              still={busy || !grown}
              calm={Boolean(calm)}
            />
          </SceneBoundary>
        </div>

        <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center px-4 pt-[max(1rem,env(safe-area-inset-top))]">
          <CountdownPill countdown={countdown} />
        </div>

        <div
          className={`pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-night via-night/75 to-transparent px-5 pt-14 sm:from-night/80 sm:via-night/40 pb-[max(1.5rem,env(safe-area-inset-bottom))] transition-opacity duration-500 sm:px-10 sm:pb-9 ${
            leaf ? 'opacity-0' : ''
          }`}
        >
          <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-end sm:justify-between sm:text-left">
            <div>
              <h1 className="max-w-md text-2xl leading-[1.05] font-extrabold tracking-tight sm:text-[2.75rem]">
                This tree grows on kind words. Add yours.
              </h1>
              <p className="mt-2 font-medium text-balance text-frost" role="status">
                {loading === 'waking' && 'Waking the server. Messages will appear in a moment.'}
                {loading === 'ready' &&
                  (trinkets.length
                    ? `${count(wishes, 'wish', 'wishes')} and ${count(notes, 'secret note', 'secret notes')} so far. Tap one to open it.`
                    : 'Nobody has hung anything yet. Yours can be the first.')}
                {loading === 'failed' && (
                  <>
                    Couldn&apos;t load the messages.{' '}
                    <button type="button" onClick={start} className="pointer-events-auto font-bold text-gold underline">
                      Try again
                    </button>
                  </>
                )}
              </p>
            </div>
            <button
              type="button"
              disabled={Boolean(leaf)}
              onClick={() => setWriting(true)}
              className="pointer-events-auto flex min-h-14 shrink-0 items-center gap-2.5 rounded-full bg-gold px-7 text-lg font-extrabold text-night shadow-[0_8px_40px_rgb(245_197_66/0.4)] transition-transform hover:scale-[1.03] active:scale-[0.98]"
            >
              <Sparkles size={21} aria-hidden />
              Hang a Message
            </button>
          </div>
        </div>

        <AnimatePresence>
          {writing && (
            <MessageModal key="write" unlocked={unlocked} onClose={() => setWriting(false)} onHung={onHung} />
          )}
          {open && <TrinketCard key="open" trinket={open} countdown={countdown} onClose={() => setOpenId(null)} />}
          {keepsake && <KeepsakeCard key="keepsake" fortune={fortune} onClose={() => setKeepsake(false)} />}
        </AnimatePresence>
      </main>
    </MotionConfig>
  );
}
