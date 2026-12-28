/**
 * O pouso: um tronco para sentar e um círculo de pedras com gravetos, onde a lanterna aberta serve de fogueira. As medidas são as do
 * corpo de quem senta, com a frente em +z.
 */
import { type BufferGeometry, CircleGeometry, CylinderGeometry, Group, IcosahedronGeometry, type Object3D, PointLight, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { type AsciiMaterialDef, LooseGlyphs } from '../engine';
import { fire, part } from './lamps';

export const CAMP_MATERIALS: Record<string, AsciiMaterialDef> = {
  'tronco-casca': { glyphs: '.:i[H#', color: '#8a6a52', ink: [0.3, 0.95], gamma: 1.2, variety: 0.5, contour: 0.9, crease: 0.3 },
  'tronco-corte': { glyphs: '=o0', color: '#d8b48a', ink: [0.5, 1], variety: 0, contour: 0.7, crease: 0 },
  'pedra-pouso': { glyphs: '.:=o8', color: '#8e95ac', ink: [0.3, 1], gamma: 1.2, variety: 0.3, contour: 0.7, crease: 0.3 },
  cinza: { glyphs: '.:', color: '#5a6284', ink: [0.3, 0.6], variety: 0.6, contour: 0 },
  // Luar que queima: a mesma luz da lanterna, em língua de fogo.
  'chama-lua': { glyphs: '*+x&8@', color: '#5f93ff', core: '#f4f9ff', ink: [0.7, 1], variety: 0.7, contour: 0, crease: 0, hold: 0.15, glow: 2.3 },
};
/** Onde a lanterna fica, a partir de quem está sentado. */
export const HEARTH = new Vector3(0.66, 0, 0.74);
const bare = (g: BufferGeometry) => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv') as BufferGeometry;

/** A altura do mastro: passa por cima das moitas, e a fumaça passa por cima das árvores. */
export const MAST = 2.7;
/** O fogo de uma fogueira que ele ainda não achou, o das que já achou, e o de quando ele senta. */
export const EMBER = 0.3, KEPT = 0.85;

export interface Camp {
  object: Group;
  /** A fumaça sobe solta, fora do grupo: quem o põe no mundo a põe também. */
  smoke: LooseGlyphs;
  /** O fogo, à parte: é a única peça que se mexe. */
  flames: Object3D;
  light: PointLight;
  /** `lit` é o quanto o fogo está alto, de 0 (brasa) a 1. */
  burn(time: number, lit: number): void;
}
/** Um fio de fumaça clara que sobe até passar das copas e se desfaz com o vento. É o que se vê de longe. */
function plume(seed: number): LooseGlyphs {
  const STEPS = 16, count = 46, wild = (n: number) => { const s = Math.sin(n * 71.3 + seed * 5.7) * 43758.5453; return s - Math.floor(s); }, paths = new Float32Array(count * STEPS * 4), own = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = wild(i) * 6.28, q = wild(i + 40);
    own.set([i, (i + 0.5 * q) / count, 0.5 + 0.4 * wild(i + 80)], i * 3);
    for (let k = 0; k < STEPS; k++) {
      const t = k / (STEPS - 1), wide = 0.06 + 0.5 * t * (0.4 + t), sway = 0.28 * Math.sin(t * 5 + 1.3) * t;
      paths.set([Math.cos(a + 2 * t) * wide + sway + 0.9 * t * t, 0.75 + 6.4 * t - 0.9 * t * t, Math.sin(a + 2 * t) * wide - 0.35 * t * t, Math.min(1, t * 7) * (1 - t) ** 0.8], (i * STEPS + k) * 4);
    }
  }
  return new LooseGlyphs({ glyphs: 'oO~oe', colors: ['#a9c0f5', '#dbe6ff', '#86a3e6'], size: [1.1, 2.7], turn: 0.4, glow: 0.85, tint: 0.15, plate: 0.1, full: 90, count, steps: STEPS, period: 7.5, own, paths });
}
export function camp(seed = 1): Camp {
  const object = new Group(), hearth = new Group(), wild = (n: number) => { const s = Math.sin(n * 91.7 + seed * 13.1) * 43758.5453; return s - Math.floor(s); };
  // O tronco fica atrás, deitado de lado a lado, com as duas pontas serradas à vista.
  const long = 1.35, log = bare(new CylinderGeometry(0.2, 0.225, long, 11, 3)).rotateZ(Math.PI / 2).translate(0, 0.2, -0.13);
  object.add(part(log, 'tronco-casca'), part(mergeGeometries([1, -1].map((s) => bare(new CircleGeometry(s > 0 ? 0.225 : 0.2, 11)).rotateY((s * Math.PI) / 2).translate(s * (long / 2 + 0.002), 0.2, -0.13))), 'tronco-corte'));
  const ring = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2 + 0.2, r = 0.075 + 0.025 * wild(i); return bare(new IcosahedronGeometry(r, 0)).scale(1.2, 0.85, 1).rotateY(i * 1.7).translate(Math.cos(a) * 0.36, r * 0.55, Math.sin(a) * 0.36); });
  const twigs = Array.from({ length: 5 }, (_, i) => bare(new CylinderGeometry(0.018, 0.026, 0.46, 5)).rotateZ(1.15).translate(0.12, 0.09, 0).rotateY((i / 5) * Math.PI * 2 + wild(i + 20)));
  const flames = fire(seed + 4, 0.24, 0.8, 5, 'chama-lua'), light = new PointLight('#86acff', 9, 11, 1.1);
  light.position.y = 0.55;
  flames.object.position.y = 0.07;
  hearth.add(part(mergeGeometries(ring), 'pedra-pouso'), part(mergeGeometries(twigs), 'tronco-casca'), part(bare(new CircleGeometry(0.3, 14)).rotateX(-Math.PI / 2).translate(0, 0.012, 0), 'cinza'), flames.object, light);
  hearth.position.copy(HEARTH);
  object.add(hearth);
  // O mastro fica atrás do tronco: um galho torto fincado, com um gancho, e um lampião azul pendurado nele.
  const lean = 0.07, mast = [bare(new CylinderGeometry(0.035, 0.06, MAST, 7, 4)).translate(0, MAST / 2, 0).rotateZ(lean), bare(new CylinderGeometry(0.025, 0.032, 0.62, 6)).rotateZ(Math.PI / 2 - 0.22).translate(0.09, MAST - 0.12, 0), bare(new CylinderGeometry(0.012, 0.012, 0.26, 4)).translate(0.33, MAST - 0.2, 0)];
  const lampion = [bare(new CylinderGeometry(0.02, 0.13, 0.1, 6)).translate(0.33, MAST - 0.36, 0), bare(new CylinderGeometry(0.12, 0.1, 0.05, 6)).translate(0.33, MAST - 0.68, 0)];
  const glass = part(bare(new CylinderGeometry(0.095, 0.085, 0.24, 6)).translate(0.33, MAST - 0.53, 0), 'chama-lua'), post = new Group();
  post.add(part(mergeGeometries([...mast, ...lampion]), 'tronco-casca'), glass);
  post.position.set(-0.98, 0, -0.3);
  object.add(post);
  const smoke = plume(seed);
  return {
    object, light, smoke, flames: flames.object,
    burn(time, lit) {
      flames.burn(time);
      const k = 0.02 + 0.98 * lit;
      flames.object.visible = lit > 0.02;
      flames.object.scale.set(0.5 + 0.5 * k, k, 0.5 + 0.5 * k);
      light.visible = lit > 0.02;
      light.intensity = 9 * lit * (0.93 + 0.07 * Math.sin(time * 11) * Math.sin(time * 6.3 + 1));
    },
  };
}
