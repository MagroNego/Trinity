/**
 * O pouso: um tronco para sentar e um círculo de pedras com gravetos, onde a lanterna aberta serve de fogueira. As medidas são as do
 * corpo de quem senta, com a frente em +z.
 */
import { type BufferGeometry, CircleGeometry, CylinderGeometry, Group, IcosahedronGeometry, PointLight, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from '../engine';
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

export interface Camp {
  object: Group;
  light: PointLight;
  /** `lit` é o quanto o fogo está alto, de 0 (brasa) a 1. */
  burn(time: number, lit: number): void;
}
export function camp(seed = 1): Camp {
  const object = new Group(), hearth = new Group(), wild = (n: number) => { const s = Math.sin(n * 91.7 + seed * 13.1) * 43758.5453; return s - Math.floor(s); };
  // O tronco fica atrás, deitado de lado a lado, com as duas pontas serradas à vista.
  const long = 1.35, log = bare(new CylinderGeometry(0.2, 0.225, long, 11, 3)).rotateZ(Math.PI / 2).translate(0, 0.2, -0.13);
  object.add(part(log, 'tronco-casca'), part(mergeGeometries([1, -1].map((s) => bare(new CircleGeometry(s > 0 ? 0.225 : 0.2, 11)).rotateY((s * Math.PI) / 2).translate(s * (long / 2 + 0.002), 0.2, -0.13))), 'tronco-corte'));
  const ring = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2 + 0.2, r = 0.075 + 0.025 * wild(i); return bare(new IcosahedronGeometry(r, 0)).scale(1.2, 0.85, 1).rotateY(i * 1.7).translate(Math.cos(a) * 0.36, r * 0.55, Math.sin(a) * 0.36); });
  const twigs = Array.from({ length: 5 }, (_, i) => bare(new CylinderGeometry(0.018, 0.026, 0.46, 5)).rotateZ(1.15).translate(0.12, 0.09, 0).rotateY((i / 5) * Math.PI * 2 + wild(i + 20)));
  const flames = fire(seed + 4, 0.2, 0.62, 4, 'chama-lua'), light = new PointLight('#86acff', 6, 8.5, 1.1);
  light.position.y = 0.55;
  flames.object.position.y = 0.07;
  hearth.add(part(mergeGeometries(ring), 'pedra-pouso'), part(mergeGeometries(twigs), 'tronco-casca'), part(bare(new CircleGeometry(0.3, 14)).rotateX(-Math.PI / 2).translate(0, 0.012, 0), 'cinza'), flames.object, light);
  hearth.position.copy(HEARTH);
  object.add(hearth);
  return {
    object, light,
    burn(time, lit) {
      flames.burn(time);
      const k = 0.02 + 0.98 * lit;
      flames.object.visible = lit > 0.02;
      flames.object.scale.set(0.5 + 0.5 * k, k, 0.5 + 0.5 * k);
      light.visible = lit > 0.02;
      light.intensity = 6.5 * lit * (0.93 + 0.07 * Math.sin(time * 11) * Math.sin(time * 6.3 + 1));
    },
  };
}
