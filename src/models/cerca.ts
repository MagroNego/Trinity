/** O que os obscuros deixaram em volta de Montferraz: a cerca de escuro nas estradas, e a bagagem de quem tentou sair. */
import { type BufferGeometry, CylinderGeometry, Group } from 'three';
import { bare, skin } from './quadruped';
import { Kit } from './kit';
import { shard } from './obscuros';

const wild = (n: number): number => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };

/** Um moirão da cerca: três lascas pretas que não se encostam, com um risco vermelho no meio. */
export function darkPost(seed: number): Group {
  const g = new Group(), piece = (long: number, wide: number, at: readonly [number, number, number], lean: number, k: number) => shard(long, wide, wide * 0.8, seed * 7 + k, 0.35).rotateZ(lean).translate(...at);
  g.add(skin([piece(1.3, 0.24, [0, 0, 0], 0.05, 1), piece(1.15, 0.21, [-0.04, 1.4, 0.03], -0.07, 2), piece(0.95, 0.17, [0.05, 2.62, -0.02], 0.1, 3)], 'obscuro'), skin([1.32, 2.56].map((y) => bare(new CylinderGeometry(0.13, 0.13, 0.03, 7)).translate(0, y, 0)), 'obscuro-falha'));
  return g;
}
/** Os fios entre dois moirões, de `-long / 2` a `long / 2` em x: quebrados, cada pedaço numa altura. */
export function darkWire(long: number, seed: number): Group {
  const all: BufferGeometry[] = [];
  for (const [row, y] of [0.55, 1.15, 1.75].entries()) for (let x = -long / 2, i = 0; x < long / 2; i++) { const l = Math.min(long / 2 - x, 0.4 + 0.7 * wild(seed + row * 13 + i * 3)); all.push(bare(new CylinderGeometry(0.022, 0.022, l, 4).rotateZ(Math.PI / 2)).translate(x + l / 2, y + 0.16 * (wild(seed + row * 5 + i * 7) - 0.5), 0)); x += l * 1.02; }
  return new Group().add(skin(all, 'obscuro-falha'));
}
/** Malas empilhadas, uma aberta, e um guarda-chuva que ninguém voltou para buscar. */
export function luggage(seed: number): Group {
  const k = new Kit(), g = new Group(), n = 3 + Math.floor(3 * wild(seed));
  let high = 0;
  for (let i = 0; i < n; i++) {
    const w = 0.36 + 0.2 * wild(seed * 3 + i), d = 0.22 + 0.1 * wild(seed * 5 + i), h = 0.2 + 0.12 * wild(seed * 7 + i), pile = i < 2, x = pile ? 0.04 * i : 0.55 * (i % 2 ? 1 : -1) + 0.1 * i, z = pile ? 0 : 0.35 * (wild(seed + i) - 0.3), y = pile ? high : 0, skinOf = ['porta-verde', 'gente-couro', 'porta-rubra'][(seed + i) % 3]!;
    k.box(skinOf, x - w, y, z - d, x + w, y + h, z + d);
    for (const s of [-0.55, 0.55]) k.box('latao', x + s * w - 0.025, y - 0.004, z - d - 0.012, x + s * w + 0.025, y + h + 0.012, z + d + 0.012);
    k.box('viga', x - 0.09, y + h, z - 0.02, x + 0.09, y + h + 0.05, z + 0.02);
    if (pile) high += h + 0.01;
  }
  g.add(...k.build());
  g.add(skin([bare(new CylinderGeometry(0.02, 0.07, 0.85, 6)).rotateZ(1.32).translate(-0.7, 0.09, 0.5)], 'gente-couro'));
  return g;
}
