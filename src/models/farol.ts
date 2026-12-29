/** O farol da cidade da Lua, apagado: a torre branca de faixas azuis, o rombo da explosão, e em volta dela as máquinas que tiravam pedaços da chama. */
import { type BufferGeometry, BoxGeometry, CylinderGeometry, Group, LatheGeometry, OctahedronGeometry, SphereGeometry, TorusGeometry, Vector2, Vector3 } from 'three';
import { bare } from './quadruped';
import { rod } from './lamps';
import { shard } from './obscuros';
import { add } from './tower';

const wild = (n: number): number => { const s = Math.sin(n * 83.1 + 5.7) * 43758.5453; return s - Math.floor(s); };
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const lathe = (points: readonly (readonly [number, number])[], from = 0, span = Math.PI * 2, sides = 40) => bare(new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), sides, from, span));
const drum = (r0: number, r1: number, h: number, x: number, y: number, z: number, sides = 14) => bare(new CylinderGeometry(r1, r0, h, sides).translate(x, y + h / 2, z));
const box = (w: number, h: number, d: number, x: number, y: number, z: number) => bare(new BoxGeometry(w, h, d).translate(x, y + h / 2, z));
const hoop = (r: number, thick: number, x: number, y: number, z: number) => bare(new TorusGeometry(r, thick, 6, 24).rotateX(Math.PI / 2).translate(x, y, z));
const pipe = (...points: readonly Vector3[]): BufferGeometry[] => points.slice(1).flatMap((p, i) => [bare(rod(points[i]!, p, 0.13, 8)), bare(new SphereGeometry(0.17, 8, 6).translate(p.x, p.y, p.z))]);

/** O raio do pé dele, e até onde vai a luz que ele já não dá. */
export const BEACON = { foot: 4.2, /** Quanto a altura encolhe para ele caber no quadro. */ squat: 0.76 } as const;
const wide = (y: number): number => 3.05 - 0.078 * y;

/** O farol. A porta dá para +z. */
export function beacon(): Group {
  const g = new Group();
  add(g, 'andar-pilar', drum(BEACON.foot, BEACON.foot, 0.42, 0, 0, 0, 40), drum(3.7, 3.7, 0.42, 0, 0.42, 0, 40));
  add(g, 'andar-parede', lathe([[wide(0.8), 0.8], [wide(4), 4], [wide(8), 8], [wide(12), 12]]));
  // As faixas azuis, da cor da chama que ele tinha.
  for (const y of [2.9, 6.4, 9.9]) add(g, 'andar-pano', lathe([[wide(y) + 0.03, y], [wide(y + 1.35) + 0.03, y + 1.35]]));
  add(g, 'andar-faixa', ...[0.86, 4.3, 7.8, 11.3].map((y) => hoop(wide(y) + 0.05, 0.09, 0, y, 0)));
  // O rombo: o fundo escuro, as pedras empurradas para fora, e as rachas vermelhas descendo.
  const a = 0.5, at = (y: number, turn: number, out: number) => v(Math.sin(a + turn) * (wide(y) + out), y, Math.cos(a + turn) * (wide(y) + out));
  add(g, 'obscuro-fundo', bare(new SphereGeometry(1.35, 9, 7).scale(1, 1.25, 0.32).rotateY(a).translate(at(8.9, 0, -0.12).x, 8.9, at(8.9, 0, -0.12).z)));
  add(g, 'andar-pilar', ...Array.from({ length: 15 }, (_, i) => { const k = (i / 15) * Math.PI * 2, p = at(8.9 + 1.75 * Math.sin(k), 0.55 * Math.cos(k), 0.16 + 0.3 * wild(i)), s = 0.3 + 0.32 * wild(i + 7); return bare(new BoxGeometry(s, s * 0.7, s * 0.8).rotateX(wild(i) * 2).rotateY(i * 1.7).translate(p.x, p.y, p.z)); }));
  add(g, 'obscuro-falha', ...[-0.62, -0.2, 0.3, 0.7].flatMap((turn, i) => { const out: BufferGeometry[] = []; let y = 7.4 - 0.3 * i, k = turn; for (let n = 0; n < 5; n++) { const y1 = y - 0.7 - 0.5 * wild(i * 5 + n), k1 = k + 0.3 * (wild(i * 9 + n) - 0.5); out.push(bare(rod(at(y, k, 0.05), at(y1, k1, 0.05), 0.045 - 0.006 * n, 5))); y = y1; k = k1; } return out; }));
  // A galeria e a casa da chama: três dos montantes caíram, e a cúpula pende.
  add(g, 'andar-faixa', drum(2.95, 2.95, 0.24, 0, 12, 0, 32));
  add(g, 'andar-enfeite', hoop(2.8, 0.05, 0, 13.05, 0), hoop(2.8, 0.035, 0, 12.7, 0), ...Array.from({ length: 16 }, (_, i) => { const k = (i / 16) * Math.PI * 2; return drum(0.035, 0.035, 0.85, Math.sin(k) * 2.8, 12.24, Math.cos(k) * 2.8, 5); }));
  add(g, 'andar-enfeite', ...[0, 1, 3, 4, 6].map((i) => { const k = (i / 8) * Math.PI * 2; return drum(0.09, 0.09, 2.3, Math.sin(k) * 1.55, 12.24, Math.cos(k) * 1.55, 6); }), ...[2, 5, 7].map((i) => { const k = (i / 8) * Math.PI * 2; return drum(0.09, 0.06, 0.5 + 0.7 * wild(i), Math.sin(k) * 1.55, 12.24, Math.cos(k) * 1.55, 6); }));
  add(g, 'andar-pano', bare(new SphereGeometry(1.95, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.78, 1).rotateZ(-0.2).translate(-0.25, 14.4, 0)));
  add(g, 'andar-faixa', bare(new CylinderGeometry(0.03, 0.09, 1.5, 6).rotateZ(-0.2).translate(-0.02, 16.5, 0)));
  // A lente, partida: cacos de vidro sem luz em volta do bocal vazio.
  add(g, 'andar-enfeite', drum(0.55, 0.4, 0.5, 0, 12.24, 0, 10));
  add(g, 'vidro-apagado', ...[0, 1, 2, 3, 4].map((i) => bare(new OctahedronGeometry(0.34 + 0.2 * wild(i + 3), 0).scale(0.6, 1.7, 0.4).rotateZ(0.5 * (wild(i) - 0.5)).rotateY(i * 1.3).translate(Math.sin(i * 1.26) * 0.75, 13 + 0.2 * wild(i + 9), Math.cos(i * 1.26) * 0.75))));
  // A porta, no alto de quatro degraus.
  const z = wide(1) + 0.02;
  add(g, 'andar-pilar', ...[0, 1, 2, 3].map((i) => box(2.5 + 0.3 * (3 - i), 0.21, 0.42, 0, 0.21 * i, z + 1.72 - 0.38 * i)));
  add(g, 'andar-faixa', box(0.34, 2.9, 0.5, -1.02, 0.84, z), box(0.34, 2.9, 0.5, 1.02, 0.84, z), box(2.5, 0.36, 0.56, 0, 3.74, z));
  add(g, 'obscuro-fundo', box(1.7, 2.9, 0.12, 0, 0.84, z + 0.04));
  add(g, 'andar-brilho', bare(new OctahedronGeometry(0.2, 0).scale(0.8, 1.5, 0.5).translate(0, 4.36, z + 0.1)));
  g.scale.set(0.94, BEACON.squat, 0.94);
  return g;
}

/** A bobina que puxava um pedaço da chama de cada vez: coluna, anéis de latão e o bulbo de vidro no alto, estourado. */
export function coil(seed: number): Group {
  const g = new Group(), tall = 3 + 0.7 * wild(seed);
  add(g, 'ferro-fundido', drum(0.75, 0.62, 0.4, 0, 0, 0, 12), drum(0.2, 0.17, tall, 0, 0.4, 0, 10));
  add(g, 'andar-enfeite', ...Array.from({ length: 6 }, (_, i) => hoop(0.62 - 0.05 * i, 0.075, 0, 0.85 + i * ((tall - 0.9) / 6), 0)));
  add(g, 'vidro-apagado', bare(new SphereGeometry(0.5, 12, 8, 0, Math.PI * 2, 1.0, 2.1).translate(0, tall + 0.72, 0)));
  add(g, 'andar-enfeite', drum(0.34, 0.26, 0.24, 0, tall + 0.32, 0, 10));
  for (let i = 0; i < 4; i++) add(g, 'vidro-apagado', bare(new OctahedronGeometry(0.12, 0).scale(1, 0.4, 1.6).rotateY(i * 2.1).translate(Math.cos(i * 1.7 + seed) * (0.9 + 0.5 * wild(i + seed)), 0.05, Math.sin(i * 1.7 + seed) * (0.9 + 0.5 * wild(i + seed)))));
  return g;
}
/** O tanque de onde saía a força para as primeiras máquinas, rasgado de cima a baixo, e o cano que o ligava ao farol, a `far` metros em x. */
export function boiler(far: number): Group {
  const g = new Group(), s = Math.sign(far);
  add(g, 'ferro-fundido', lathe([[0.02, 0.35], [1.05, 0.35], [1.2, 0.6], [1.2, 2.3], [1.0, 2.75], [0.3, 2.95], [0.02, 2.95]], 0.7, Math.PI * 2 - 1.1, 26), ...[0, 1, 2, 3].map((i) => box(0.2, 0.4, 0.2, Math.cos(i * 1.57 + 0.8) * 0.9, 0, Math.sin(i * 1.57 + 0.8) * 0.9)));
  add(g, 'andar-enfeite', hoop(1.22, 0.06, 0, 0.75, 0), hoop(1.22, 0.06, 0, 2.15, 0));
  add(g, 'andar-enfeite', ...pipe(v(s * 1.1, 2, 0), v(s * 1.7, 2, 0), v(s * 1.7, 1.1, 0), v(far - s * 2.9, 1.1, 0)));
  add(g, 'obscuro', ...[0, 1, 2].map((i) => shard(1.3 + 0.5 * wild(i), 0.24, 0.2, i * 3 + 2).rotateZ(0.5 - 0.5 * i).translate(0.35, 0.5, 0.35)));
  return g;
}
/** Quem ficou na rua quando a luz acabou: em pé, parado, de costas para o farol. De perto se vê que não é gente. */
export function stander(seed: number): Group {
  const g = new Group(), tall = 1.5 + 0.45 * wild(seed);
  add(g, 'obscuro', shard(tall * 0.62, 0.3, 0.2, seed * 5 + 1, 0.4), shard(tall * 0.42, 0.21, 0.17, seed * 5 + 2, 0.5).translate(0.03, tall * 0.56, 0), shard(tall * 0.2, 0.13, 0.13, seed * 5 + 3, 0.7).translate(-0.02, tall * 0.96, 0.02), ...[-1, 1].map((s) => shard(tall * 0.5, 0.075, 0.075, seed * 7 + s, 0.4).rotateZ(Math.PI - s * 0.14).translate(s * 0.27, tall * 0.92, 0)));
  add(g, 'obscuro-falha', bare(new BoxGeometry(0.34, 0.022, 0.2).translate(0.05, tall * (0.5 + 0.2 * wild(seed + 4)), 0)));
  return g;
}
