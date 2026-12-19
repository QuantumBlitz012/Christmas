'use client';

import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';

const FOCUSABLE = 'button:not(:disabled), input, textarea, a[href], [tabindex]:not([tabindex="-1"])';

/** Shared behaviour for every overlay: Escape closes, focus stays inside and returns after. */
export default function Dialog({ label, onClose, className = '', closeButton = true, children }) {
  const panel = useRef(null);
  const close = useRef(onClose);

  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const before = document.activeElement;
    panel.current?.focus();

    const onKey = (e) => {
      if (e.key === 'Escape') close.current();
      if (e.key !== 'Tab') return;
      const items = [...panel.current.querySelectorAll(FOCUSABLE)];
      const first = items[0];
      const last = items.at(-1);
      const at = document.activeElement;
      if (e.shiftKey && (at === first || at === panel.current)) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && at === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      before?.focus?.();
    };
  }, []);

  return (
    <motion.div
      className="fixed inset-0 z-30 grid overflow-y-auto bg-night/45 p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={`relative m-auto w-full outline-none ${className}`}
        initial={{ scale: 0.94, y: 16 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.97, y: 8 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
      >
        {closeButton && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-3 top-3 grid size-11 place-items-center rounded-full text-frost hover:bg-white/10 hover:text-snow"
          >
            <X size={22} />
          </button>
        )}
        {children}
      </motion.div>
    </motion.div>
  );
}
