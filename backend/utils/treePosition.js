/**
 * Picks a free spot for a new trinket on the tree's cone spiral.
 *
 * These numbers mirror frontend/lib/treeShape.js. If you reshape the tree, change both.
 */
const BOTTOM_Y = 0.95;
const TOP_Y = 6.2;
const BOTTOM_RADIUS = 2.35;
const TOP_RADIUS = 0.2;
const TURNS = 7;
const HANG_OUT = 0.16; // how far in front of the branches a trinket hangs
const SPACINGS = [0.62, 0.48, 0.36, 0.28, 0.2]; // tighter passes are used only once the tree fills up

function slotsWithSpacing(spacing) {
  const slots = [];
  let t = 0.08; // the branches start a little way up the trunk
  while (t < 0.9) {
    const radius = BOTTOM_RADIUS + (TOP_RADIUS - BOTTOM_RADIUS) * t + HANG_OUT;
    const angle = t * TURNS * Math.PI * 2 + Math.PI;
    slots.push({
      x: Math.sin(angle) * radius,
      y: BOTTOM_Y + (TOP_Y - BOTTOM_Y) * t,
      z: Math.cos(angle) * radius,
    });
    t += spacing / (radius * TURNS * Math.PI * 2);
  }
  return slots;
}

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const round = (n) => Math.round(n * 1000) / 1000;

export function nextTreePosition(taken) {
  for (const spacing of SPACINGS) {
    let best = null;
    let bestScore = -Infinity;

    for (const slot of slotsWithSpacing(spacing)) {
      let nearest = 3;
      for (const other of taken) nearest = Math.min(nearest, distance(slot, other));
      if (nearest < spacing * 0.75) continue;

      // Favour open areas, with a little randomness so the tree doesn't fill in a pattern.
      const score = nearest + Math.random() * 0.5;
      if (score > bestScore) {
        bestScore = score;
        best = slot;
      }
    }

    if (best) return { x: round(best.x), y: round(best.y), z: round(best.z) };
  }

  // Several hundred trinkets later: overlap is unavoidable, so any slot will do.
  const slots = slotsWithSpacing(SPACINGS.at(-1));
  const slot = slots[Math.floor(Math.random() * slots.length)];
  return { x: round(slot.x), y: round(slot.y), z: round(slot.z) };
}
