import * as THREE from 'three';
import { BOTTOM_Y, TOP_Y, coneAt, leaveAt } from './treeShape';
import { LINE } from './wordAtlas';

/* How a word is bent into place. The numbers are read by the shader in WordTree.jsx. */
const NEEDLE = 0; // wraps around the tree, following the droop of its branches
const BRANCH = 1; // a straight line out from the trunk
const BARK = 2; // runs up the trunk

const TIERS = 8;
const TRUNK_TOP = TOP_Y + 0.15;

/* From the shaded top of a tier down to its bright tips. */
const GREENS = ['#1F8A5B', '#2BA56E', '#43C48A', '#7FE3B4'];
const ACCENTS = ['#F5C542', '#FFE7A3', '#F6F8FF', '#FF6B62'];
const DEPTHS = ['#0B3525', '#092C1F', '#0E402C'];
const BOUGHS = ['#1B7A50', '#23905F', '#176844'];
const BARKS = ['#D9995E', '#BC7A45', '#EDB97F', '#A0683A'];
const BARK_DEPTHS = ['#4A2A16', '#3B2010'];

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export const trunkRadius = (y) => 0.38 * (1 - y / (TRUNK_TOP * 1.12)) + 0.3 * Math.exp(-y * 4.5);

/** Deals phrases in shuffled rounds, so neighbours are rarely the same. */
function dealer(count) {
  let deck = [];
  return () => {
    if (!deck.length) {
      deck = Array.from({ length: count }, (_, i) => i).sort(() => Math.random() - 0.5);
    }
    return deck.pop();
  };
}

export function layOutWords(phrases) {
  const words = [];
  const deal = dealer(phrases.length);

  /* A full ring of phrases, sized so the ends meet. */
  function ring({ y, radius, size, slope, boughs, phase, droop, inner, shade }) {
    const around = Math.PI * 2 * radius;
    const gap = size * 0.3;
    const chosen = [];
    let length = 0;
    while (length < around * 0.9 || !chosen.length) {
      const phrase = deal();
      chosen.push(phrase);
      length += phrases[phrase].width * size + gap;
    }
    const fit = around / length;
    let angle = rand(0, Math.PI * 2);
    for (const phrase of chosen) {
      const width = phrases[phrase].width * size * fit;
      const half = (width + gap * fit) / 2 / radius;
      angle += half;
      const gilded = !inner && Math.random() < 0.16;
      words.push({
        kind: NEEDLE,
        phrase,
        angle,
        y,
        radius,
        width,
        height: size * Math.min(fit, 1.08) * LINE,
        bend: [boughs, phase, droop, slope],
        color: inner ? pick(DEPTHS) : gilded ? pick(ACCENTS) : shade,
        leave: leaveAt(y) - (inner ? 0.3 : 0) + rand(0, 0.2),
      });
      angle += half;
    }
  }

  /* ----- Branches and needles: eight tiers, each flaring out like a real fir ----- */

  let bottom = BOTTOM_Y + 0.4; // leaves the foot of the trunk in view
  const shrink = 0.9;
  const first = ((TOP_Y - bottom) * (1 - shrink)) / (1 - shrink ** TIERS);

  for (let tier = 0; tier < TIERS; tier += 1) {
    const tall = first * shrink ** tier;
    const top = bottom + tall;
    const outer = coneAt(bottom) - 0.02;
    const inner = Math.max(0.1, coneAt(top) * 0.8);
    const boughs = Math.max(5, Math.round(11 - tier * 0.85));
    const phase = rand(0, Math.PI * 2);
    const size = 0.3 - 0.021 * tier;
    const rows = Math.max(3, Math.round(tall / (size * 0.9)));
    const droop = 0.17 - tier * 0.012;

    for (let row = 0; row < rows; row += 1) {
      const down = (row + 0.5) / rows; // 0 at the trunk side, 1 at the tips
      const shape = {
        y: top - tall * down,
        radius: inner + (outer - inner) * down ** 0.85,
        slope: (outer - inner) / tall,
        boughs,
        phase,
        droop: droop * (0.35 + 0.65 * down),
      };
      const shade = GREENS[Math.min(3, Math.floor(down * 3 + rand(0, 1)))];
      ring({ ...shape, size, shade });
      // Dark words behind, set half a row apart, so the tree has a body.
      for (const [depth, shift] of [[0.84, 0.5], [0.68, 0]]) {
        const y = shape.y + (shift * tall) / rows;
        ring({ ...shape, y, radius: shape.radius * depth, size: size * 1.25, inner: true });
      }
    }

    // One phrase inside every bough, from the trunk to just past its tip.
    for (let i = 0; i < boughs; i += 1) {
      const angle = (i * Math.PI * 2 - phase) / boughs;
      const phrase = deal();
      const start = trunkRadius(bottom) * 0.9;
      const length = outer + 0.2 - start;
      const branchSize = Math.min(size * 1.15, length / phrases[phrase].width);
      const width = branchSize * phrases[phrase].width;
      words.push({
        kind: BRANCH,
        phrase,
        angle,
        y: bottom + 0.2,
        radius: outer + 0.2 - width / 2,
        width,
        height: branchSize * LINE,
        bend: [0, 0, 0.34, 0],
        color: pick(BOUGHS),
        leave: leaveAt(bottom) - 0.25 + rand(0, 0.2),
      });
    }
    bottom = top;
  }

  /* ----- Bark: phrases climbing the trunk side by side ----- */

  let y = -0.06;
  while (y < TRUNK_TOP - 0.3) {
    const radius = trunkRadius(y + 0.35);
    const size = Math.max(0.08, 0.19 - y * 0.017);
    const columns = Math.max(5, Math.round((Math.PI * 2 * radius) / (size * 0.68)));
    const reach = size * 7;
    for (let i = 0; i < columns * 2; i += 1) {
      const behind = i >= columns; // a dark layer of words closes the gaps
      const c = behind ? i + 0.5 : i;
      const phrase = deal();
      // Short phrases are set larger and long ones smaller, so each course of bark is filled.
      const fit = Math.min(1.25, reach / (phrases[phrase].width * size));
      const width = phrases[phrase].width * size * fit;
      words.push({
        kind: BARK,
        phrase,
        angle: (c / columns) * Math.PI * 2 + y,
        y: y + width / 2 + rand(0, reach * 0.15),
        radius: behind ? radius * 0.86 : radius,
        width,
        height: size * fit * LINE * (behind ? 1.15 : 1),
        bend: [0, 0, 0, 0],
        color: pick(behind ? BARK_DEPTHS : BARKS),
        leave: 0.05 + 1.5 * (y / TRUNK_TOP) + rand(0, 0.25),
      });
    }
    y += reach * 0.98;
  }

  return words;
}

/** Packs the words into one instanced geometry. */
export function wordGeometry(words, phrases) {
  const quad = new THREE.PlaneGeometry(1, 1, 16, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  g.instanceCount = words.length;

  const color = new THREE.Color();
  const add = (name, size, read) =>
    g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(words.flatMap(read)), size));

  add('aPlace', 4, (w) => [w.angle, w.y, w.radius, w.kind]);
  add('aSize', 4, (w) => [w.width, w.height, w.leave, Math.random()]);
  add('aBend', 4, (w) => w.bend);
  add('aCell', 4, (w) => phrases[w.phrase].uv);
  add('aColor', 3, (w) => {
    color.set(w.color).convertLinearToSRGB(); // the shader writes screen colours directly
    return [color.r, color.g, color.b];
  });
  return g;
}
