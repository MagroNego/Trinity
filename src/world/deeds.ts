/**
 * As provas espalhadas pela terra. Uma **seara** é um trigal velho que ninguém ceifou: corta-se inteiro antes do tempo acabar, e ele rende vida. Um **poste perdido** é um
 * poste apagado no meio do mato: a chama dele foge, e quem a pega em cada parada a traz de volta; rende lua. Cada uma se faz uma vez, e quem falha tenta de novo.
 *
 * Aqui é só onde ficam e que forma têm. A conta da prova está em `src/game/deeds.ts`.
 */
import type { Land, Point } from './land';

type Uv = readonly [u: number, v: number];
export interface Seara { readonly kind: 'seara'; readonly id: string; readonly name: string; readonly at: Uv; /** Onde está fincada a foice velha, por onde se começa. */ readonly mark: Uv; /** Os feixes, a partir do meio. */ readonly sheaves: readonly Uv[]; /** Quantos segundos se tem. */ readonly time: number }
export interface Poste { readonly kind: 'poste'; readonly id: string; readonly name: string; readonly at: Uv; readonly mark: Uv; /** Para que lado a chama foge primeiro, em radianos, e quantas vezes ela para. */ readonly way: number; readonly stops: number }
export type Deed = Seara | Poste;

const ring = (r: number, n: number, from = 0, to = 1): Uv[] => Array.from({ length: n }, (_, i): Uv => { const a = (from + ((to - from) * i) / (to - from === 1 ? n : Math.max(1, n - 1))) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; });
const patch = (u: number, v: number, n: number): Uv[] => [[u, v], ...ring(1.15, n - 1).map(([a, b]): Uv => [u + a, v + b])];
const rows = (wide: number, all: readonly number[]): Uv[] => all.flatMap((v) => Array.from({ length: Math.round(wide / 1.15) + 1 }, (_, i): Uv => [-wide / 2 + i * 1.15, v]));
const seara = (id: string, name: string, at: Uv, sheaves: readonly Uv[], time: number): Seara => ({ kind: 'seara', id: `seara-${id}`, name, at, mark: [at[0], at[1] + 6.7], sheaves, time });
const poste = (id: string, name: string, at: Uv, way: number, stops: number): Poste => ({ kind: 'poste', id: `poste-${id}`, name, at, mark: at, way, stops });

export const SEARAS: readonly Seara[] = [
  // Uma roda e o miolo: dá para fazer girando.
  seara('moinho', 'Seara do Moinho', [21, 99], [...ring(4.6, 22), ...patch(0, 0, 7)], 10.4),
  // Três fileiras compridas.
  seara('chuva', 'Seara da Chuva', [116.5, 286], rows(10.4, [-2.6, 0.2, 3]), 10.6),
  // Cinco moitas longe umas das outras: é para quem investe.
  seara('queda', 'Seara da Cachoeira', [-49.5, 58], [patch(0, 0, 6), patch(-4.6, -2.8, 6), patch(4.6, -2.8, 6), patch(-4.4, 3, 6), patch(4.4, 3, 6)].flat(), 9.6),
  // Um caracol, de fora para dentro.
  seara('fundo', 'Seara do Vale', [37, 209], Array.from({ length: 34 }, (_, i): Uv => { const a = Math.sqrt(i + 1.2) * 2.35, r = 0.93 * Math.sqrt(i + 1); return [Math.cos(a) * r, Math.sin(a) * r]; }), 8.8),
  // Duas luas de costas.
  seara('leste', 'Seara da Estrada', [140, 190.5], [...ring(4.8, 13, 0.3, 0.7), ...ring(3.4, 9, 0.32, 0.68), ...ring(4.8, 13, 0.8, 1.2), ...ring(3.4, 9, 0.82, 1.18)], 9.3),
  // Tudo de uma vez, sem folga.
  seara('oeste', 'Seara dos Túmulos', [-124.5, 224], [...ring(5, 24), ...ring(3.1, 14), ...patch(0, 0, 6)], 12.6),
];
export const POSTES: readonly Poste[] = [
  poste('refugio', 'Poste da Mata', [44.5, 19.5], 0.4, 5), poste('estrada', 'Poste da Curva', [126.5, 219], 1.6, 6), poste('cervos', 'Poste do Pasto', [-64, 129], 3.4, 6), poste('ursos', 'Poste da Barranca', [105.5, 28.5], 2.6, 7),
  poste('cidade', 'Poste do Sul', [195.5, 275], 2.2, 7), poste('neve', 'Poste da Neve', [-19.5, 379], 0.2, 7), poste('ferro', 'Poste da Sucata', [278.5, 153], 1.3, 8), poste('vigilia', 'Poste da Vigília', [-154.5, 269.5], 2.8, 8),
];
export const DEEDS: readonly Deed[] = [...SEARAS, ...POSTES];
export const deedOf = (id: string): Deed | undefined => DEEDS.find((d) => d.id === id);
/** O nome do lugar dela no mapa. É outro que o da prova: ver não é fazer. */
export const sightOf = (d: Deed): string => `visto-${d.id}`;
/** A prova que este lugar do mapa mostra. */
export const deedAt = (mark: string): Deed | undefined => DEEDS.find((d) => sightOf(d) === mark);
/** Até onde o chão de uma prova fica limpo de árvore e de mato. */
export const clearOf = (d: Deed): number => (d.kind === 'seara' ? 7.4 : 1.8);

/**
 * Por onde a chama de um poste foge: cada parada fica a uma corrida da outra, em chão seco e sem nada no caminho, longe de quem morde, e a última volta para o poste.
 * Sai sempre igual, porque sai da própria terra.
 */
export function flight(land: Land, d: Poste): Point[] {
  const home = land.at(...d.at), foes = [...land.rounds.flatMap((r) => r.packs), ...land.camps], out: Point[] = [], open = (a: Point, b: Point): boolean => {
    for (let k = 1; k <= 8; k++) { const q = { x: a.x + ((b.x - a.x) * k) / 8, z: a.z + ((b.z - a.z) * k) / 8 }, s = land.stand(q, 0.4); if (Math.hypot(s.x - q.x, s.z - q.z) > 0.06 || land.shore(q.x, q.z) < 0.4) return false; }
    return true;
  };
  let here: Point = { x: home.x, z: home.z }, way = d.way;
  for (let i = 0; i < d.stops; i++) {
    // Na primeira metade ela se afasta; na outra, dá a volta.
    const back = i / d.stops, goal = Math.atan2(home.x - here.x, home.z - here.z);
    let best: { p: Point; way: number; bad: number } | null = null;
    for (let a = 0; a < 24; a++) for (const far of [8.5, 7.2, 6]) {
      const turn = (a / 24) * Math.PI * 2, p = { x: here.x + Math.sin(turn) * far, z: here.z + Math.cos(turn) * far }, off = Math.abs(Math.atan2(Math.sin(turn - way), Math.cos(turn - way))), home2 = Math.abs(Math.atan2(Math.sin(turn - goal), Math.cos(turn - goal)));
      const from = Math.hypot(p.x - home.x, p.z - home.z), left = d.stops - i - 1;
      if (foes.some((f) => Math.hypot(f.x - p.x, f.z - p.z) < 10.5) || from > 8 * (left + 1) || (left === 0 && from < 4)) continue;
      // Virar um pouco a cada parada, nunca de costas nem em linha reta.
      const bad = Math.abs(off - 0.75) + (back > 0.45 ? 0.9 * home2 : 0) + (out.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 5) ? 1.5 : 0) + (8.5 - far) * 0.06;
      if ((!best || bad < best.bad) && open(here, p)) best = { p, way: turn, bad };
    }
    if (!best) break;
    out.push(best.p);
    here = best.p;
    way = best.way;
  }
  return [...out, { x: home.x, z: home.z }];
}
