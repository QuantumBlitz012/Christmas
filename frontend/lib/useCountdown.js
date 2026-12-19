'use client';

import { useEffect, useState } from 'react';
import { serverNow } from './api';

export const UNLOCK_AT = new Date('2026-12-25T00:00:00+05:30').getTime();

const pad = (n) => String(n).padStart(2, '0');

/** Ticks every second. `ready` is false on the server render, so the markup always matches. */
export function useCountdown() {
  const [left, setLeft] = useState(null);

  useEffect(() => {
    const tick = () => setLeft(Math.max(0, UNLOCK_AT - serverNow()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const seconds = Math.ceil((left ?? 0) / 1000);
  return {
    ready: left !== null,
    unlocked: left === 0,
    parts: [
      { label: 'days', value: pad(Math.floor(seconds / 86400)) },
      { label: 'hours', value: pad(Math.floor((seconds % 86400) / 3600)) },
      { label: 'minutes', value: pad(Math.floor((seconds % 3600) / 60)) },
      { label: 'seconds', value: pad(seconds % 60) },
    ],
  };
}
