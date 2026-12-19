import Dialog from './Dialog';

function LeafMark() {
  return (
    <svg viewBox="0 0 120 120" className="size-24" aria-hidden>
      <defs>
        <linearGradient id="leaf" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#37B27E" />
          <stop offset="1" stopColor="#F5C542" />
        </linearGradient>
      </defs>
      <path d="M18 102C10 52 44 16 104 14c2 58-32 94-78 84" fill="url(#leaf)" />
      <path
        d="M12 110 84 36M40 81l-4-27M40 81l28 3M60 60l-3-25M60 60l26 2"
        stroke="#0C3B29"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

/** A 4:5 card with everything inside its edges. Close sits below, out of the screenshot. */
export default function KeepsakeCard({ fortune, onClose }) {
  return (
    <Dialog label="Your 2027 keepsake" onClose={onClose} closeButton={false} className="max-w-sm">
      <div className="flex aspect-4/5 flex-col justify-between rounded-[28px] border-2 border-gold bg-[radial-gradient(circle_at_85%_0%,#2E8A63_0%,#1B5E43_42%,#0C3B29_100%)] p-7 shadow-[0_30px_80px_rgb(3_5_20/0.6)] sm:p-8">
        <div className="flex items-start justify-between">
          <p className="font-words text-6xl font-extrabold leading-none tracking-tight text-gold sm:text-7xl">2027</p>
          <LeafMark />
        </div>
        <p className="font-words text-[1.7rem] font-semibold leading-snug text-balance text-snow sm:text-3xl">
          {fortune}
        </p>
        <p className="text-sm font-medium text-snow/80">A keepsake leaf from the Christmas tree</p>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="glass mx-auto mt-5 block min-h-12 rounded-full px-9 text-lg font-bold hover:bg-white/15"
      >
        Close
      </button>
    </Dialog>
  );
}
