import { LockKeyhole } from 'lucide-react';
import Dialog from './Dialog';

const shell = 'glass max-w-md rounded-3xl p-7 pt-14 sm:p-9 sm:pt-14';

function SecretCard() {
  return (
    <div className="text-center">
      <LockKeyhole size={34} className="mx-auto text-frost" aria-hidden />
      <p className="mt-5 text-2xl font-extrabold leading-snug text-balance">
        A secret note whispered for the host — kept private 🔒
      </p>
    </div>
  );
}

function LockedCard({ parts }) {
  return (
    <div className="text-center">
      <div role="timer" className="flex justify-center gap-1.5 sm:gap-2.5">
        {parts.map(({ label, value }, i) => (
          <div key={label} className="flex gap-1.5 sm:gap-2.5">
            {i > 0 && (
              <span className="pt-1 text-4xl font-bold text-frost/60 sm:text-5xl" aria-hidden>
                :
              </span>
            )}
            <div>
              <div className="text-5xl font-extrabold tabular-nums tracking-tight text-gold sm:text-6xl">{value}</div>
              <div className="mt-1 text-xs font-medium text-frost sm:text-sm">{label}</div>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-7 text-lg font-bold leading-snug text-balance">
        This Christmas wish unlocks on Dec 25 at 12:00 AM IST ✨
      </p>
    </div>
  );
}

function WishCard({ trinket }) {
  return (
    <figure>
      <blockquote className="font-words text-2xl font-semibold leading-relaxed whitespace-pre-wrap wrap-anywhere">
        {trinket.content}
      </blockquote>
      <figcaption className="mt-6 flex items-center gap-3 text-lg font-extrabold wrap-anywhere">
        <span className="size-4 shrink-0 rounded-full" style={{ background: trinket.color }} aria-hidden />
        {trinket.senderName}
      </figcaption>
    </figure>
  );
}

export default function TrinketCard({ trinket, countdown, onClose }) {
  const secret = trinket.type === 'anonymous';
  return (
    <Dialog label={secret ? 'Secret note' : 'Christmas wish'} onClose={onClose} className={shell}>
      {secret && <SecretCard />}
      {!secret && trinket.content && <WishCard trinket={trinket} />}
      {!secret && !trinket.content && !countdown.unlocked && <LockedCard parts={countdown.parts} />}
      {!secret && !trinket.content && countdown.unlocked && (
        <p className="text-center text-xl font-bold">Unsealing this wish. One moment.</p>
      )}
    </Dialog>
  );
}
