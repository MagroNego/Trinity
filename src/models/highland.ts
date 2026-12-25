/** O alto da montanha, por código: encosta fria, campo de neve e neve caindo. */
import { type Group, type Material, Mesh, Vector3 } from 'three';
import { type AsciiMaterialDef, LooseGlyphs } from 'glifo3d';
import { pine } from './nature';

/** Do pé ao topo as cores esfriam e clareiam: é a cor, mais que a forma, que diz que lá em cima é outro lugar. */
export const HIGHLAND_MATERIALS: Record<string, AsciiMaterialDef> = {
  'rocha-alta': { glyphs: ' .:cosxze03%', color: '#66708c', ink: [0, 0.6], gamma: 2, variety: 0.9, fill: 0.4, shade: 1, contour: 0, crease: 0, pattern: { kind: 'cells', size: [1.5, 1], strength: 0.9, relief: 0.8, grain: 0.7, tint: '#6d7c90' } },
  'grama-fria': { glyphs: ` .,'\`:;"^vwyYV*`, color: '#5f7d7c', ink: [0.12, 0.8], gamma: 2, variety: 0.8, shade: 1, contour: 0, pattern: { kind: 'tufts', size: [0.4, 0.28], strength: 0.95, relief: 0.3, grain: 0.85, tint: '#90a7ab' } },
  neve: { glyphs: ` .,'\`:;~+*o`, color: '#e4edf6', ink: [0.04, 0.62], gamma: 2.2, variety: 0.7, contour: 0, glow: 0.12, pattern: { kind: 'tufts', size: [1.7, 0.7], strength: 0.75, relief: 0.8, grain: 0.7, tint: '#b4cbe2' } },
  'pinheiro-nevado': { glyphs: '&%@8#$AMWXYVvy*+^:;', color: '#c4d6e2', ink: [0.2, 0.92], variety: 1, crease: 0, contour: 0.75, inner: 0, pattern: { kind: 'planks', size: [0.2, 0.42], strength: 0.6, relief: 0.4, grain: 0.35, tint: '#6f8f96' } },
};

const wild = (n: number) => { const s = Math.sin(n * 113.3 + 71.9) * 43758.5453; return s - Math.floor(s); };

/** O mesmo pinheiro da floresta, coberto de neve. */
export function snowyPine(seed: number, height: number): Group {
  const tree = pine(seed, height);
  for (const m of tree.children) if (m instanceof Mesh && (m.material as Material).name === 'pinheiro') (m.material = (m.material as Material).clone()).name = 'pinheiro-nevado';
  return tree;
}

/** Leva (largura, altura, frente) ao mundo. */
type Place = (u: number, y: number, out: number) => Vector3;

function swarm(place: Place, paths: number, steps: number, point: (i: number, f: number) => readonly [u: number, y: number, out: number, light: number]): Float32Array {
  const table = new Float32Array(paths * steps * 4);
  for (let i = 0; i < paths; i++) for (let k = 0; k < steps; k++) {
    const [u, y, out, light] = point(i, k / (steps - 1));
    table.set([...place(u, y, out).toArray(), light], (i * steps + k) * 4);
  }
  return table;
}

/** Neve caindo sobre o alto, só nele: some ao passar da beira. */
export function snowfall(place: Place, { y, spread, depth, count = 700 }: { y: number; spread: number; depth: number; count?: number }): LooseGlyphs {
  const PATHS = 500, STEPS = 25, HIGH = 4.5;
  return new LooseGlyphs({
    count, period: 7, steps: STEPS, size: [0.8, 1], glow: 0.9, plate: 0, full: 70, glyphs: `..*'`, colors: ['#e6f0f7'],
    paths: swarm(place, PATHS, STEPS, (i, f) => {
      const q = (k: number) => wild(i * 3.9 + k * 7.7 + 900);
      return [(q(1) * 2 - 1) * spread + 0.9 * f + 0.18 * Math.sin(f * 9 + q(2) * 6), y + HIGH * (1 - f), 0.6 - q(3) * depth, Math.min(1, 6 * f, 8 * (1 - f)) * 0.9];
    }),
  });
}
