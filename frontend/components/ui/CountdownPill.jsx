import { Gift, LockKeyhole } from 'lucide-react';

export default function CountdownPill({ countdown }) {
  if (!countdown.ready) return null;

  if (countdown.unlocked) {
    return (
      <p className="glass flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold sm:text-base">
        <Gift size={18} className="text-gold" aria-hidden />
        Merry Christmas! Wishes Unlocked
      </p>
    );
  }

  const [days, hours, minutes, seconds] = countdown.parts;
  return (
    <p className="glass flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold" role="timer">
      <LockKeyhole size={16} className="text-gold" aria-hidden />
      <span>Wishes open in</span>
      <span className="font-extrabold tabular-nums text-gold">
        {days.value}d {hours.value}h {minutes.value}m {seconds.value}s
      </span>
    </p>
  );
}
