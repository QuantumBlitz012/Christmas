import * as THREE from 'three';
import { AFFIRMATIONS } from './treeShape';

/**
 * Every affirmation drawn once into a single picture. The whole tree is then one draw call,
 * which is what lets phones show hundreds of phrases at once.
 */
const COLUMNS = 2;
const CELL_WIDTH = 1024;
const CELL_HEIGHT = 85;
const FONT_SIZE = 64;
const PADDING = 8;

/** Height of a phrase's quad compared with its font size. */
export const LINE = CELL_HEIGHT / FONT_SIZE;

async function build() {
  const font = new FontFace('TreeWords', 'url(/fonts/grandstander-800.woff)');
  await font
    .load()
    .then((loaded) => document.fonts.add(loaded))
    .catch(() => {}); // a fallback font still makes a tree

  const rows = Math.ceil(AFFIRMATIONS.length / COLUMNS);
  const canvas = document.createElement('canvas');
  canvas.width = COLUMNS * CELL_WIDTH;
  canvas.height = rows * CELL_HEIGHT;
  const ctx = canvas.getContext('2d');
  ctx.font = `800 ${FONT_SIZE}px TreeWords, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';

  const phrases = AFFIRMATIONS.map((text, i) => {
    const x = (i % COLUMNS) * CELL_WIDTH;
    const y = Math.floor(i / COLUMNS) * CELL_HEIGHT;
    const width = Math.min(CELL_WIDTH, ctx.measureText(text).width + PADDING * 2);
    ctx.fillText(text, x + PADDING, y + CELL_HEIGHT / 2 + 4, CELL_WIDTH - PADDING * 2);
    return {
      width: width / FONT_SIZE, // for a font size of 1
      uv: [
        x / canvas.width,
        1 - (y + CELL_HEIGHT) / canvas.height,
        width / canvas.width,
        CELL_HEIGHT / canvas.height,
      ],
    };
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  return { texture, phrases };
}

let pending;
export const loadWordAtlas = () => (pending ??= build());
