/**
 * The tree is a cone. backend/utils/treePosition.js uses the same numbers to hang trinkets
 * on a spiral around it, so change both together.
 */
export const BOTTOM_Y = 0.95;
export const TOP_Y = 6.2;
export const BOTTOM_RADIUS = 2.35;
export const TOP_RADIUS = 0.2;

export const STAR_Y = 6.75;
export const GROW_SECONDS = 5;

/** Radius of the cone at height y. */
export const coneAt = (y) =>
  BOTTOM_RADIUS + ((TOP_RADIUS - BOTTOM_RADIUS) * (y - BOTTOM_Y)) / (TOP_Y - BOTTOM_Y);

export const smooth = (x) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};

/** Seconds after loading at which the words at height y start to fly in, and how long they take. */
export const FLIGHT = 0.95;
export const leaveAt = (y) => 0.85 + 2.95 * Math.min(1, Math.max(0, y / TOP_Y));

/** Every word of the tree: bark, branches and needles. Keep each under about 26 characters. */
export const AFFIRMATIONS = [
  'You are enough',
  'Grateful for you',
  '2027 is yours',
  'Keep shining',
  'Peace & joy',
  'New beginnings',
  'So proud of you',
  'Magic awaits',
  'You are so loved',
  'Rest is allowed',
  'Good things are coming',
  'You made it here',
  'Brave looks good on you',
  'Be gentle with yourself',
  'Your laugh is a gift',
  'Dream a little louder',
  'You belong',
  'Hope lives here',
  'Trust yourself',
  'You light up rooms',
  'Breathe',
  'Keep going',
  'Joy is yours',
  'You matter',
];
