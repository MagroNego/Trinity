/**
 * Os obscuros: o escuro que se levantou e saiu andando. Nenhum tem esqueleto. Cada corpo é um punhado de lascas soltas que não se encostam, pretas por dentro, com a
 * beira vermelha; e nada neles se move direito. O corpo pula de pose em pose, em vez de ir; de vez em quando umas fatias escorregam para o lado e voltam, e fica no ar,
 * por um instante, uma cópia vermelha onde elas estavam. É um erro com pernas.
 *
 * O que é regra (quando fere, onde está) está em `src/game/rules.ts`; aqui é só a figura.
 */
import { BufferGeometry, ConeGeometry, CylinderGeometry, Euler, Float32BufferAttribute, Group, type Mesh, Vector3 } from 'three';
import type { AsciiMaterialDef } from 'glifo3d';
import { bare, type Beast, type Prey, skin } from './quadruped';

export type Dark = 'mancha' | 'vulto' | 'estaca' | 'breu' | 'apagador' | 'lenhador';
export const OBSCURE_MATERIALS: Record<string, AsciiMaterialDef> = {
  // O corpo é um buraco na tela: umas poucas letras apagadas, que trocam sozinhas, e a beira, que é quem o desenha.
  obscuro: { glyphs: ' .:+x01', color: '#a8304a', ink: [0.03, 0.3], gamma: 1.7, variety: 3, contour: 1.7, crease: 0.7, inner: 1, shade: 0.6, hold: 0.25 },
  'obscuro-fundo': { glyphs: ' .', color: '#4a1a2c', ink: [0, 0.12], gamma: 2.4, variety: 0.3, contour: 0.7, crease: 0.2, inner: 0.4, shade: 1 },
  // A falha: o vermelho que aparece onde o corpo não fecha.
  'obscuro-falha': { glyphs: '=#%&?!10x', color: '#ff1f38', core: '#ff3a3a', ink: [0.4, 1], variety: 5, contour: 0, crease: 0, glow: 0.85, hold: 0.1 },
};
export const wild = (n: number): number => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
export const smooth = (a: number, b: number, t: number): number => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };

/** Lasca: um caco comprido, de seis lados tortos, com as duas pontas em lugares diferentes. Vai de `y = 0` até `long`. */
export function shard(long: number, wide: number, deep: number, seed: number, tip = 0.12): BufferGeometry {
  const g = bare(new CylinderGeometry(1, 1, 1, 6, 3).translate(0, 0.5, 0)), p = g.getAttribute('position'), jag = (a: number, y: number) => 0.72 + 0.5 * wild(Math.round(a * 6) * 3.1 + Math.round(y * 3) * 7.7 + seed);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = (Math.atan2(z, x) / (2 * Math.PI) + 1) % 1, r = Math.hypot(x, z) * jag(a, y) * (tip + (1 - tip) * Math.sin(Math.PI * (0.12 + 0.76 * y)));
    p.setXYZ(i, Math.cos(a * 2 * Math.PI) * r * wide + 0.16 * wide * Math.sin(y * 5 + seed), y * long, Math.sin(a * 2 * Math.PI) * r * deep);
  }
  g.computeVertexNormals();
  return g;
}
/** Fatia deitada: um caco baixo e largo, de beira quebrada. */
export function slab(wide: number, deep: number, tall: number, seed: number): BufferGeometry {
  const g = bare(new CylinderGeometry(1, 0.86, 1, 7, 1)), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.round(((Math.atan2(z, x) / (2 * Math.PI) + 1) % 1) * 7), r = 0.7 + 0.5 * wild(a * 5.3 + seed); p.setXYZ(i, x * r * wide, (p.getY(i) + 0.22 * (wild(a * 2.9 + seed * 3) - 0.5)) * tall, z * r * deep); }
  g.computeVertexNormals();
  return g;
}
/** Poça: o que escorre dele para o chão, em pontas de tamanho desigual. */
export function pool(wide: number, deep: number, seed: number): BufferGeometry {
  const n = 17, g = bare(new CylinderGeometry(1, 1, 0.03, n, 1)), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.round(((Math.atan2(z, x) / (2 * Math.PI) + 1) % 1) * n) % n, r = a % 2 ? 0.62 + 0.75 * wild(a * 4.1 + seed) : 0.4 + 0.18 * wild(a * 2.3 + seed); p.setXYZ(i, x * r * wide, p.getY(i), z * r * deep); }
  g.computeVertexNormals();
  return g;
}
/** A cópia vermelha: o mesmo corpo cortado em tiras deitadas, umas faltando e outras fora do lugar, como imagem mal recebida. */
function torn(g: BufferGeometry, seed: number): BufferGeometry {
  const p = (g.index ? g.toNonIndexed() : g).getAttribute('position'), all: number[] = [], BAND = 0.085;
  type P = readonly [number, number, number];
  /** As tiras são inclinadas para o fundo: assim o que está deitado também se corta, e não só o que está de pé. */
  const row = (q: P): number => q[1] + 0.8 * q[2];
  /** O que sobra de um polígono de um lado ou do outro de uma tira. */
  const cut = (poly: readonly P[], y: number, side: 1 | -1): P[] => poly.flatMap((a, i) => {
    const b = poly[(i + 1) % poly.length]!, da = side * (row(a) - y), db = side * (row(b) - y), out: P[] = da >= 0 ? [a] : [];
    if (da * db < 0) { const k = da / (da - db); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]); }
    return out;
  });
  for (let i = 0; i < p.count; i += 3) {
    const tri = [0, 1, 2].map((k): P => [p.getX(i + k), p.getY(i + k), p.getZ(i + k)]), low = Math.floor(Math.min(...tri.map(row)) / BAND), high = Math.floor(Math.max(...tri.map(row)) / BAND);
    for (let b = low; b <= high; b++) {
      if (wild(b * 1.9 + seed) < 0.5) continue;
      const off = 0.34 * (wild(b * 5.7 + seed) - 0.5), poly = cut(cut(tri, b * BAND, 1), (b + 0.6) * BAND, -1);
      for (let k = 2; k < poly.length; k++) for (const q of [poly[0]!, poly[k - 1]!, poly[k]!]) all.push(q[0] + off, q[1], q[2]);
    }
  }
  const out = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(all.length ? all : new Array<number>(9).fill(0), 3));
  out.computeVertexNormals();
  return out;
}
export const spike = (long: number, wide: number) => bare(new ConeGeometry(wide, long, 4).translate(0, long / 2, 0));
export const turned = (g: BufferGeometry, x: number, y: number, z: number, at = v(0, 0, 0)) => g.rotateX(x).rotateY(y).rotateZ(z).translate(at.x, at.y, at.z);

/** Uma parte do corpo: a peça preta, a cópia vermelha que aparece quando ela falha, e onde ela deveria estar agora. */
export interface Piece { readonly root: Group; readonly ghost: Mesh; readonly at: Vector3; readonly turn: Euler; readonly size: Vector3; slip: number; readonly seed: number; /** Agora esta parte é só sombra. Só vale para quem tem `rite`. */ mask: boolean }
/** Quantas poses por segundo: o corpo não vai de uma à outra, troca. Num golpe são mais, para ele se ler a tempo. */
const CALM = 9, QUICK = 26;

/**
 * O que todos têm em comum: as peças, as trocas de pose e a falha. `pose` diz onde cada peça deveria estar; daqui sai o tranco, a fatia fora do lugar e o vermelho.
 * `scramble` é quanto o corpo está fora do lugar, de 0 a 1: sobe quando ele apanha, quando vai bater, quando some e quando morre.
 */
export function broken(pieces: readonly (readonly [solid: readonly Mesh[], ghost: BufferGeometry])[], pose: (f: Prey, clock: number, put: readonly Piece[], root: Group, hero: { x: number; z: number }) => number, rite?: { readonly veil: string; readonly shade: string }): Beast {
  // Com `rite` a falha é do corpo inteiro: nada se solta dele. Há mais duas cópias: um segundo rasgo, de outra cor, para o lado oposto do vermelho, e o corpo feito de sombra.
  const frame = new Group(), veils: Mesh[] = [], shades: Mesh[] = [];
  const root = new Group(), all: Piece[] = pieces.map(([solid, copy], i) => {
    if (rite) { const a = skin([torn(copy, i * 3.1 + 40)], rite.veil), b = skin([copy.clone()], rite.shade); a.visible = b.visible = false; veils.push(a); shades.push(b); frame.add(a, b); }
    const own = new Group(), ghost = skin([torn(copy, i * 2.3 + 1)], 'obscuro-falha');
    own.add(...solid);
    ghost.visible = false;
    (rite ? frame : root).add(own, ghost);
    return { root: own, ghost, at: v(0, 0, 0), turn: new Euler(), size: v(1, 1, 1), slip: 0, seed: i * 3.7 + 1, mask: false };
  });
  if (rite) root.add(frame);
  let clock = 0, tick = -1, wait = 0, was = '';
  const set = (f: Prey, dt: number, hero: { x: number; z: number }, now = false) => {
    clock += dt;
    root.rotation.y = f.heading;
    const rate = f.state === 'golpe' || f.state === 'ferido' ? QUICK : CALM, beat = Math.floor(clock * rate);
    if (beat === tick && f.state === was && !now) return;
    tick = beat;
    was = f.state;
    for (const p of all) { p.at.set(0, 0, 0); p.turn.set(0, 0, 0); p.size.set(1, 1, 1); p.mask = false; }
    if (rite) { frame.position.set(0, 0, 0); frame.scale.set(1, 1, 1); frame.userData.tear = 0; }
    const scramble = pose(f, clock, all, rite ? frame : root, hero), roll = wild(beat * 0.73 + f.side * 5);
    if (rite) beast.glitch = (frame.userData.tear as number | undefined) ?? 0;
    // Parado, a falha vem de repente e passa logo; quanto mais fora do lugar ele está, mais ela vem.
    wait -= 1;
    if (wait <= 0 && roll < 0.1 + 0.8 * scramble) wait = 1 + Math.floor(3 * wild(beat + 3));
    const live = wait > 0;
    for (const p of all) {
      const seed = rite ? 1 : p.seed, q = wild(beat * 1.9 + seed), hit = live && q < 0.3 + 0.5 * scramble, far = (0.1 + 0.42 * scramble) * (q < 0.2 ? 1.7 : 1) * (rite ? 0.62 : 1);
      p.slip = hit ? (wild(beat * 2.3 + seed * 2) < 0.5 ? -far : far) : 0;
      p.root.position.copy(p.at);
      p.root.position.x += rite ? p.slip * 0.25 : p.slip;
      p.root.rotation.copy(p.turn);
      p.root.scale.copy(p.size);
      // A cópia fica do outro lado, onde ele não está.
      p.ghost.visible = hit && p.size.y > 0.05;
      if (p.ghost.visible) { p.ghost.position.copy(p.at); p.ghost.position.x -= p.slip * 0.8; p.ghost.rotation.copy(p.turn); p.ghost.scale.copy(p.size).multiplyScalar(0.98); }
      if (!rite) continue;
      const i = all.indexOf(p), veil = veils[i]!, shade = shades[i]!;
      // A sombra no chão e a auréola não têm duplo. O que está apagado some de verdade: minúsculo, ainda custaria um desenho por material.
      const there = p.size.x > 0.004; if (!there || i === 0 || i === all.length - 1) p.ghost.visible = false;
      p.root.visible = there && !p.mask; shade.visible = there && p.mask; veil.visible = p.ghost.visible;
      if (p.mask) { shade.position.copy(p.root.position); shade.rotation.copy(p.turn); shade.scale.copy(p.size).multiplyScalar(1.12); }
      if (veil.visible) { veil.position.copy(p.at); veil.position.x += p.slip * 1.15; veil.position.y += 0.05; veil.rotation.copy(p.turn); veil.scale.copy(p.size); }
    }
  };
  const beast: Beast = { root, update: (f, dt, hero) => set(f, dt, hero), reset(f) { clock = wild(f.side * 3 + f.x) * 10; tick = -1; wait = 0; set(f, 0, { x: f.x, z: f.z + 1 }, true); } };
  if (rite) beast.glitch = 0;
  return beast;
}
const dark = (...g: BufferGeometry[]) => skin(g, 'obscuro'), deep = (...g: BufferGeometry[]) => skin(g, 'obscuro-fundo'), red = (...g: BufferGeometry[]) => skin(g, 'obscuro-falha');
/** Quanto do corpo está inteiro: nasce do chão, e ao morrer cada peça vai para um lado. */
export const born = (f: Prey): number => (f.state === 'nasce' ? Math.min(1, f.t / 0.75) : 1);
/** Morto, ou jogado para longe: as peças se soltam. Devolve quanto, de 0 a 1. */
export const loose = (f: Prey): number => (f.state === 'morto' ? smooth(0, 0.5, f.t) : 0);
export const scatter = (p: Piece, i: number, k: number): void => { if (k <= 0) return; const a = i * 2.4 + p.seed; p.at.x += Math.cos(a) * 0.9 * k; p.at.z += Math.sin(a) * 0.9 * k; p.at.y *= 1 - 0.75 * k; p.turn.z += (wild(p.seed) - 0.5) * 3 * k; p.size.multiplyScalar(1 - 0.55 * k); };
/** Quanto ele está confuso: apanhando, aberto, caído. */
export const shaken = (f: Prey): number => (f.state === 'ferido' ? 0.9 : f.state === 'aparado' ? 0.55 : f.state === 'ar' || f.state === 'derrubado' ? 0.8 : f.state === 'morto' ? 1 : f.state === 'nasce' ? 1 : f.state === 'avisa' ? 0.5 : 0);

// ------------------------------------------------------------------------------------------------------------ a Mancha

/** Uma poça que anda. Na superfície, um monte baixo de cacos com dois riscos vermelhos; quando ataca afunda, corre por baixo, e brota em espinhos. */
const stain = (): Beast => broken([
  [[deep(pool(0.62, 0.56, 2))], slab(0.6, 0.54, 0.05, 2)],
  [[deep(pool(0.4, 0.44, 5).translate(0.34, 0, -0.3)), deep(pool(0.34, 0.3, 8).translate(-0.36, 0, 0.26))], slab(0.4, 0.44, 0.05, 5)],
  [[dark(slab(0.42, 0.36, 0.2, 7), slab(0.3, 0.28, 0.2, 9).translate(0.04, 0.17, 0.03))], slab(0.42, 0.36, 0.22, 7)],
  [[dark(shard(0.4, 0.15, 0.12, 3)), red(turned(bare(new CylinderGeometry(0.02, 0.02, 0.2, 4)), 0, 0, 1.2, v(0.09, 0.2, 0.13)), turned(bare(new CylinderGeometry(0.02, 0.02, 0.2, 4)), 0, 0, -1.2, v(-0.09, 0.2, 0.13)))], shard(0.42, 0.16, 0.12, 3)],
  ...[0, 1, 2, 3, 4, 5, 6].map((i): [Mesh[], BufferGeometry] => [[dark(spike(0.9 + 0.7 * wild(i * 3), 0.12))], spike(1 + 0.7 * wild(i * 3), 0.13)]),
], (f, clock, p) => {
  const strike = f.state === 'golpe', dive = strike && f.blow === 1, bite = strike && !f.blow, k = loose(f), up = born(f);
  // Afundada, só sobra a poça, esticada na direção em que corre.
  const sunk = dive ? smooth(0.1, 0.34, f.t) * (1 - smooth(0.92, 0.98, f.t)) : 0, burst = dive ? smooth(0.93, 0.99, f.t) * (1 - smooth(1.35, 1.75, f.t)) : 0, lean = bite ? smooth(0.05, 0.34, f.t) - 1.7 * smooth(0.36, 0.44, f.t) + 0.7 * smooth(0.6, 0.95, f.t) : 0;
  const limp = f.state === 'aparado' ? 0.5 : f.state === 'derrubado' ? 0.85 : 0;
  p[0]!.size.set(up * (1 + 0.5 * sunk + 0.4 * burst), 1, up * (1 + 0.9 * sunk + 0.4 * burst));
  p[0]!.at.y = p[1]!.at.y = 0.04;
  p[1]!.at.x = 0.12 * Math.sin(clock * 3); p[1]!.at.z = 0.12 * Math.cos(clock * 2.3);
  p[1]!.size.set(up, 1, up);
  const tall = up * (1 - 0.96 * sunk) * (1 - 0.6 * limp) * (1 - 0.7 * burst);
  p[2]!.at.set(0, 0.12 * tall, 0.04 - 0.16 * lean); p[2]!.size.set(1 + 0.3 * limp, Math.max(0.02, tall * (1 + 0.12 * Math.sin(clock * 6))), 1);
  p[3]!.at.set(0.04 * Math.sin(clock * 4), 0.3 * tall, 0.14 - 0.42 * lean); p[3]!.turn.x = 0.35 - 0.9 * lean; p[3]!.size.setScalar(Math.max(0.02, tall));
  for (let i = 0; i < 7; i++) { const q = p[4 + i]!, a = i * 0.9 + 0.3, r = i ? 0.42 + 0.16 * (i % 2) : 0; q.at.set(Math.cos(a) * r, 0, Math.sin(a) * r); q.turn.set(Math.sin(a) * 0.42 * (i ? 1 : 0), 0, -Math.cos(a) * 0.42 * (i ? 1 : 0)); q.size.set(burst > 0 ? 1 : 0.01, Math.max(0.01, burst * (0.8 + 0.4 * wild(i))), burst > 0 ? 1 : 0.01); }
  p.forEach((q, i) => scatter(q, i, k));
  return Math.max(shaken(f), dive && f.t < 0.34 ? 0.7 : 0, 0.8 * burst);
});

// ------------------------------------------------------------------------------------------------------------- o Vulto

/** Alto, magro, feito de sete fatias que não se encostam. Os braços são duas lâminas compridas demais, e no lugar da cara há um risco. */
const figure = (): Beast => broken([
  [[deep(pool(0.4, 0.34, 1))], slab(0.4, 0.34, 0.05, 1)],
  [[dark(turned(shard(1.02, 0.12, 0.1, 11, 0.3), Math.PI, 0, 0.09, v(0.13, 1.02, 0)))], turned(shard(1.02, 0.12, 0.1, 11, 0.3), Math.PI, 0, 0.09, v(0.13, 1.02, 0))],
  [[dark(turned(shard(0.92, 0.11, 0.1, 13, 0.3), Math.PI, 0, -0.1, v(-0.13, 1, 0)))], turned(shard(0.92, 0.11, 0.1, 13, 0.3), Math.PI, 0, -0.1, v(-0.13, 1, 0))],
  [[dark(slab(0.24, 0.17, 0.26, 4))], slab(0.24, 0.17, 0.26, 4)],
  [[dark(slab(0.2, 0.15, 0.22, 6))], slab(0.21, 0.15, 0.22, 6)],
  [[dark(slab(0.36, 0.2, 0.34, 8), turned(shard(0.34, 0.09, 0.08, 5), 0, 0, 0.9, v(-0.22, 0.12, 0)), turned(shard(0.4, 0.09, 0.08, 9), 0, 0, -1, v(0.22, 0.12, 0)))], slab(0.37, 0.2, 0.34, 8)],
  [[dark(shard(0.5, 0.17, 0.15, 21, 0.35)), red(bare(new CylinderGeometry(0.018, 0.03, 0.34, 4)).translate(0.02, 0.25, 0.13))], shard(0.5, 0.18, 0.15, 21, 0.35)],
  [[dark(turned(shard(0.62, 0.08, 0.07, 31, 0.4), Math.PI, 0, 0)), dark(turned(shard(1.25, 0.09, 0.035, 33, 0.1), Math.PI, 0, 0, v(0, -0.6, 0.02))), red(turned(bare(new CylinderGeometry(0.012, 0.012, 0.9, 4)), 0, 0, 0, v(0, -1.2, 0.05)))], turned(shard(1.8, 0.09, 0.05, 33, 0.1), Math.PI, 0, 0)],
  [[dark(turned(shard(0.58, 0.08, 0.07, 35, 0.4), Math.PI, 0, 0)), dark(turned(shard(1.15, 0.09, 0.035, 37, 0.1), Math.PI, 0, 0, v(0, -0.56, 0.02)))], turned(shard(1.7, 0.09, 0.05, 37, 0.1), Math.PI, 0, 0)],
], (f, clock, p, _root, hero) => {
  const strike = f.state === 'golpe', blink = strike && f.blow === 1, k = loose(f), up = born(f), limp = f.state === 'aparado' ? 0.5 : f.state === 'derrubado' ? 1 : f.state === 'ar' ? 0.7 : 0;
  // Sumindo, o corpo se achata numa linha; aparecendo, abre de novo, já com o braço erguido.
  const gone = blink ? smooth(0.08, 0.3, f.t) * (1 - smooth(0.46, 0.56, f.t)) : 0, from = blink ? 0.86 : 0.46;
  const wind = strike ? smooth(blink ? 0.5 : 0.04, from - 0.12, f.t) * (1 - smooth(from, from + 0.1, f.t)) : 0, cut = strike ? smooth(from - 0.02, from + 0.08, f.t) * (1 - smooth(from + 0.34, from + 0.7, f.t)) : 0;
  const stoop = 0.1 + 0.05 * Math.sin(clock * 1.7) + 0.5 * limp + 0.28 * cut, far = Math.hypot(hero.x - f.x, hero.z - f.z), step = f.state === 'anda' || f.state === 'retorna' ? Math.sin(clock * 9) : 0;
  const high = [0.04, 0, 0, 1.12, 1.38, 1.68, 1.98].map((y) => y * up * (1 - 0.55 * limp));
  p[0]!.at.y = high[0]!; p[0]!.size.set(1 + 0.3 * limp, 1, 1 + 0.3 * limp);
  for (const [i, s] of [[1, 1], [2, -1]] as const) { p[i]!.at.set(0, high[i]!, 0.16 * step * s); p[i]!.turn.x = 0.3 * step * s - 0.2 * cut; p[i]!.size.y = up * (1 - 0.5 * limp); }
  for (let i = 3; i < 7; i++) { p[i]!.at.set(0.035 * Math.sin(clock * 2.1 + i * 1.9), high[i]!, (high[i]! - 1) * stoop * 0.75); p[i]!.turn.set(stoop * 0.7, 0.22 * Math.sin(clock * 1.3 + i * 2.3) - 0.5 * wind + 0.7 * cut, 0.08 * Math.sin(clock * 1.9 + i)); }
  // A cabeça olha para ele, e de vez em quando vira para o lado errado.
  p[6]!.turn.y = wild(Math.floor(clock * 1.4) + f.side) < 0.12 ? 2.4 : 0.1 * Math.sin(far);
  for (const [i, s] of [[7, 1], [8, -1]] as const) { const lead = s > 0 ? 1 : 0.55; p[i]!.at.set(s * 0.42, high[5]! + 0.06, high[5]! * stoop * 0.42); p[i]!.turn.set(-2.5 * wind * lead - 1.15 * cut * lead - 0.3 * step * s, 0, s * (0.16 + 0.35 * wind) - 0.9 * cut * lead * s); }
  const flat = 1 - 0.97 * gone;
  for (const q of p) { q.at.x *= flat; q.size.x *= flat; q.size.y *= Math.max(0.02, up); }
  p.forEach((q, i) => scatter(q, i, k));
  return Math.max(shaken(f), blink && f.t < 0.6 ? 0.95 : 0, 0.35 * wind);
});

// ------------------------------------------------------------------------------------------------------------ a Estaca

/** Os paus dela: onde fica cada um, até onde sobe, e para que lado tomba. */
const PALES = [[-0.62, 2.3, 0.1], [-0.3, 3.45, 0.04], [0.02, 2.85, -0.05], [0.33, 3.15, 0.05], [0.63, 1.95, -0.13]] as const;
/** Um pedaço de cerca que se levantou: paus finos, de alturas desiguais, presos por arame vermelho. Uma linha sobe e desce por eles; quando para, é porque achou alguém. */
const stake = (): Beast => broken([
  [[deep(pool(0.95, 0.5, 3))], slab(0.8, 0.5, 0.06, 3)],
  ...PALES.map(([, tall], i): [Mesh[], BufferGeometry] => {
    // Cada pau está quebrado no meio, e as duas metades não se encostam.
    const at = tall * (0.42 + 0.2 * wild(i * 3 + 2)), pale = () => [shard(at, 0.13, 0.11, 41 + i * 3, 0.55), turned(shard(tall - at - 0.07, 0.115, 0.1, 43 + i * 5, 0.1), 0, 0, 0.12 * (wild(i * 7) - 0.5), v(0.06 * (wild(i * 5) - 0.5), at + 0.07, 0.02))];
    return [[dark(...pale())], skin(pale(), 'obscuro').geometry];
  }),
  [[red(...[0.72, 1.36, 1.9].flatMap((y, k) => [-0.46, -0.14, 0.17, 0.48].filter((_, i) => wild(k * 5 + i) > 0.2).map((x, i) => bare(new CylinderGeometry(0.02, 0.02, 0.36, 4)).rotateZ(Math.PI / 2 + 0.5 * (wild(k * 3 + i * 7) - 0.5)).translate(x, y + 0.1 * (wild(k + i * 3) - 0.5), 0.07))))], bare(new CylinderGeometry(0.03, 0.03, 1.4, 4)).rotateZ(Math.PI / 2).translate(0, 1.36, 0)],
  [[red(bare(new CylinderGeometry(0.03, 0.03, 1.62, 5)).rotateZ(Math.PI / 2))], bare(new CylinderGeometry(0.03, 0.03, 1.7, 5)).rotateZ(Math.PI / 2)],
  ...[0, 1, 2].map((i): [Mesh[], BufferGeometry] => [[dark(shard(0.42 + 0.2 * wild(i), 0.08, 0.06, 51 + i).rotateX(Math.PI))], shard(0.5, 0.08, 0.06, 51 + i).rotateX(Math.PI)]),
], (f, clock, p) => {
  const strike = f.state === 'golpe', beam = strike && f.blow === 1, stab = strike && !f.blow, k = loose(f), up = born(f), limp = f.state === 'aparado' ? 0.4 : f.state === 'derrubado' ? 1 : 0;
  const aim = beam ? smooth(0.1, 0.9, f.t) * (1 - smooth(2.4, 2.8, f.t)) : 0, back = stab ? smooth(0.1, 0.55, f.t) * (1 - smooth(0.6, 0.68, f.t)) : 0, jab = stab ? smooth(0.6, 0.72, f.t) * (1 - smooth(1.05, 1.5, f.t)) : 0;
  p[0]!.at.y = 0.03; p[0]!.size.set(up + 0.3 * jab, 1, up + 0.5 * jab);
  // Quieta, balança como quem está mal fincada. No golpe, recua inteira e cai para a frente, pau por pau. Aberta, cada um tomba para um lado.
  PALES.forEach(([x, , lean], i) => {
    const q = p[1 + i]!, late = 0.08 * i, fall = stab ? smooth(0.6 + late * 0.3, 0.72 + late * 0.3, f.t) * (1 - smooth(1.05, 1.5, f.t)) : 0;
    q.at.set(x * (1 + 0.12 * aim), 0, 0.05 * Math.sin(i * 2.1) + 0.35 * fall);
    q.turn.set(0.03 * Math.sin(clock * 0.9 + i) - 0.4 * back + 1.15 * fall + limp * (i % 2 ? 0.8 : -0.5), 0.3 * Math.sin(clock * 0.5 + i * 1.7) * (1 - aim), lean + 0.035 * Math.sin(clock * 1.2 + i * 1.9) - 0.1 * x * aim + limp * 0.4 * (wild(i) - 0.5));
    q.size.y = up;
  });
  const bent = -0.4 * back + 1.15 * jab;
  p[6]!.turn.x = bent; p[6]!.size.set(1, up * (1 - 0.6 * limp), 1);
  // A linha: subindo e descendo; mirando, desce até a altura do peito e engorda.
  const high = 1.5 + 1.1 * Math.sin(clock * 1.6), at = (high + (1.25 - high) * aim) * up * (1 - 0.6 * limp);
  p[7]!.at.set(0, at * Math.cos(bent), at * Math.sin(bent) + 0.12); p[7]!.size.set(1 + 0.1 * aim, 1 + 3.4 * aim, 1 + 2.4 * aim);
  for (let i = 0; i < 3; i++) { const q = p[8 + i]!, x = [-0.46, 0.17, 0.5][i]!; q.at.set(x, 1.36 * up * Math.cos(bent), 0.12 + 1.36 * Math.sin(bent)); q.turn.set(0.2 * Math.sin(clock * 2 + i), 0, 0.4 * Math.sin(clock * 1.7 + i * 2)); q.size.setScalar(up); }
  p.forEach((q, i) => scatter(q, i, k));
  return Math.max(shaken(f), 0.45 * aim, 0.6 * jab);
});

// -------------------------------------------------------------------------------------------------------------- o Breu

/** Um monte de escuro que se arrasta pelos braços. No meio, onde devia haver um peito, há um buraco vermelho, e os cacos giram em volta dele. */
const mound = (): Beast => broken([
  [[deep(pool(0.95, 0.85, 6))], slab(0.95, 0.85, 0.07, 6)],
  [[red(slab(0.34, 0.3, 0.5, 2))], slab(0.4, 0.36, 0.5, 2)],
  [[dark(slab(0.86, 0.66, 0.6, 12))], slab(0.88, 0.66, 0.6, 12)],
  [[dark(slab(0.98, 0.6, 0.52, 14), turned(shard(0.8, 0.22, 0.2, 61), -0.7, 0, 0.5, v(-0.5, 0.1, -0.2)), turned(shard(0.95, 0.24, 0.2, 63), -0.8, 0, -0.45, v(0.46, 0.1, -0.2)), turned(shard(0.75, 0.2, 0.18, 65), -1, 0, 0, v(0, 0.16, -0.28)))], slab(1, 0.6, 0.52, 14)],
  [[dark(slab(0.34, 0.32, 0.36, 16)), red(bare(new CylinderGeometry(0.03, 0.03, 0.4, 4)).rotateZ(1.45).translate(0, 0, 0.32))], slab(0.36, 0.32, 0.36, 16)],
  ...[1, -1].flatMap((s): [Mesh[], BufferGeometry][] => [
    [[dark(turned(shard(1.1, 0.26, 0.24, 71 + s, 0.5), Math.PI, 0, 0))], turned(shard(1.1, 0.27, 0.24, 71 + s, 0.5), Math.PI, 0, 0)],
    [[dark(turned(shard(1.05, 0.34, 0.3, 75 + s, 0.55), Math.PI, 0, 0), ...[-0.18, 0, 0.18].map((x) => turned(spike(0.42, 0.09), 1.9, 0, 0, v(x, -0.98, 0.16))))], turned(shard(1.05, 0.35, 0.3, 75 + s, 0.55), Math.PI, 0, 0)],
  ]),
], (f, clock, p) => {
  const strike = f.state === 'golpe', slam = strike && f.blow !== 2, spin = strike && f.blow === 2, k = loose(f), up = born(f), limp = f.state === 'aparado' ? 0.5 : f.state === 'derrubado' ? 1 : 0, from = f.blow === 1 ? 1.15 : 0.9;
  const lift = slam ? smooth(0.1, from - 0.2, f.t) * (1 - smooth(from - 0.04, from + 0.03, f.t)) : 0, down = slam ? smooth(from - 0.02, from + 0.05, f.t) * (1 - smooth(from + 0.5, from + 1, f.t)) : 0, whirl = spin ? smooth(0.5, 0.85, f.t) * (1 - smooth(1.15, 1.5, f.t)) : 0;
  // Um braço puxa, o outro espera: é assim que ele anda.
  const haul = f.state === 'anda' || f.state === 'retorna' ? Math.sin(clock * 5) : 0.25 * Math.sin(clock * 1.2), low = 0.35 * limp + 0.3 * down - 0.35 * lift;
  p[0]!.at.y = 0.05; p[0]!.size.set(up, 1, up);
  p[1]!.at.set(0, (1.02 - low * 0.8) * up, 0.42 + 0.1 * Math.sin(clock * 3)); p[1]!.turn.set(1.2, clock * 2, 0); p[1]!.size.setScalar(up * (0.8 + 0.2 * Math.sin(clock * 7) + 0.4 * lift));
  p[2]!.at.set(0, (0.62 - low * 0.4) * up, -0.1); p[2]!.turn.set(0.2, 0.15 * haul, 0.05 * haul);
  p[3]!.at.set(0.04 * haul, (1.42 - low) * up, 0.05 - 0.2 * lift + 0.3 * down); p[3]!.turn.set(0.35 - 0.7 * lift + 0.5 * down, 0.2 * haul + 6.28 * whirl, 0.07 * haul);
  p[4]!.at.set(0.05 * haul, (1.72 - low * 1.2) * up, 0.62 - 0.35 * lift + 0.3 * down); p[4]!.turn.set(0.3, 0.3 * Math.sin(clock * 1.1), 0.12 * haul);
  for (const [i, s] of [[5, 1], [7, -1]] as const) {
    const reach = haul * s, a = whirl * 6.28, x = s * (1 + 0.5 * whirl), z = 0.25 + 0.35 * reach - 0.5 * lift + 0.4 * down, sx = x * Math.cos(a) + z * Math.sin(a), sz = z * Math.cos(a) - x * Math.sin(a), high = (1.5 - low) * up;
    p[i]!.at.set(sx, high + 0.9 * lift, sz); p[i]!.turn.set(-0.3 * reach - 2.1 * lift - 0.9 * down, a, s * (0.25 + 1.1 * whirl));
    p[i + 1]!.at.set(sx * 1.12, Math.max(0.55, high - 0.75) + 1.9 * lift - 0.1 * down + 0.35 * whirl, sz + 0.35 + 0.3 * down); p[i + 1]!.turn.set(-0.12 - 2.3 * lift - 0.35 * down, a, s * (0.06 + 1.2 * whirl));
    p[i]!.size.setScalar(up); p[i + 1]!.size.setScalar(up);
  }
  for (const i of [2, 3, 4]) p[i]!.size.setScalar(up);
  p.forEach((q, i) => scatter(q, i, k));
  return Math.max(shaken(f), 0.4 * lift, 0.7 * down, 0.8 * whirl);
});

/** O corpo de um obscuro, pelo nome dele. */
export function obscure(kind: Dark): Beast { return kind === 'mancha' ? stain() : kind === 'vulto' ? figure() : kind === 'estaca' ? stake() : kind === 'breu' ? mound() : kind === 'lenhador' ? feller() : snuffer(); }

// --------------------------------------------------------------------------------------------------------- o Machadeiro

/** Uma acha de lenha, deitada de lado a lado: casca torta por fora. */
const log = (long: number, r: number, seed: number): BufferGeometry => {
  const g = bare(new CylinderGeometry(r, r * 0.94, long, 7, 2)), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.round(((Math.atan2(z, x) / (2 * Math.PI) + 1) % 1) * 7) % 7, k = 0.82 + 0.34 * wild(a * 3.7 + seed + Math.round(p.getY(i) * 4)); p.setXYZ(i, x * k, p.getY(i), z * k); }
  g.computeVertexNormals();
  return g.rotateZ(Math.PI / 2);
};
/** O corte das duas pontas dela, onde o vermelho aparece. */
const ends = (long: number, r: number): BufferGeometry[] => [-1, 1].map((s) => bare(new CylinderGeometry(r * 0.6, r * 0.6, 0.02, 7)).rotateZ(Math.PI / 2).translate(s * (long / 2 + 0.006), 0, 0));
/**
 * O que ficou no lugar de quem derrubava a árvore. Não é ele: é o escuro, e só sabe fazer o que se fazia ali quando a luz se apagou. O corpo é uma pilha de achas de lenha
 * que não se encostam, com o corte vermelho nas pontas, e o braço direito é um machado inteiro.
 */
function feller(): Beast {
  const axe = () => [bare(new CylinderGeometry(0.03, 0.04, 1.5, 6)).translate(0, -1.05, 0), bare(new CylinderGeometry(0.42, 0.42, 0.055, 12, 1, false, -0.8, 1.6)).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2).translate(-0.02, -1.62, 0), bare(new CylinderGeometry(0.09, 0.09, 0.24, 5)).translate(0.02, -1.62, 0)];
  const arm = (seed: number) => log(0.52, 0.1, seed).rotateZ(Math.PI / 2).translate(0, -0.26, 0);
  return broken([
    [[deep(pool(0.52, 0.42, 9))], slab(0.5, 0.42, 0.05, 9)],
    [[dark(log(0.82, 0.13, 3).rotateZ(Math.PI / 2).translate(0, 0.41, 0))], log(0.82, 0.13, 3).rotateZ(Math.PI / 2).translate(0, 0.41, 0)],
    [[dark(log(0.78, 0.12, 5).rotateZ(Math.PI / 2).translate(0, 0.39, 0))], log(0.78, 0.12, 5).rotateZ(Math.PI / 2).translate(0, 0.39, 0)],
    [[dark(log(0.56, 0.16, 7)), red(...ends(0.56, 0.16))], log(0.58, 0.16, 7)],
    [[dark(log(0.7, 0.17, 9)), red(...ends(0.7, 0.17))], log(0.72, 0.17, 9)],
    [[dark(log(0.82, 0.18, 11).translate(0, 0, 0.03), log(0.66, 0.15, 12).translate(0.04, 0.02, -0.2)), red(...ends(0.82, 0.18), ...ends(0.66, 0.15).map((g) => g.translate(0.04, 0.02, -0.2)))], log(0.84, 0.18, 11)],
    [[dark(log(1.12, 0.15, 13)), red(...ends(1.12, 0.15))], log(1.14, 0.15, 13)],
    // A cabeça: um cepo de rachar lenha, com o talho aberto no meio.
    [[dark(log(0.34, 0.17, 15).rotateZ(Math.PI / 2).translate(0, 0.17, 0)), red(bare(new CylinderGeometry(0.012, 0.03, 0.26, 4)).translate(0.03, 0.2, 0.165), bare(new CylinderGeometry(0.1, 0.1, 0.015, 7)).translate(0, 0.345, 0))], log(0.36, 0.18, 15).rotateZ(Math.PI / 2).translate(0, 0.17, 0)],
    [[dark(arm(17), ...axe()), red(bare(new CylinderGeometry(0.44, 0.44, 0.03, 12, 1, true, -0.8, 1.6)).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2).translate(-0.02, -1.62, 0))], mergeOne([arm(17), ...axe()])],
    [[dark(arm(19), log(0.44, 0.085, 21).rotateZ(Math.PI / 2).translate(0.03, -0.78, 0.04)), red(bare(new CylinderGeometry(0.05, 0.05, 0.02, 7)).translate(0.03, -1.01, 0.04))], mergeOne([arm(19), log(0.44, 0.085, 21).rotateZ(Math.PI / 2).translate(0.03, -0.78, 0.04)])],
  ], (f, clock, p) => {
    const { t } = f, strike = f.state === 'golpe', b = strike ? f.blow ?? 0 : -1, k = loose(f), up = born(f), limp = f.state === 'aparado' ? 0.5 : f.state === 'derrubado' ? 1 : f.state === 'ar' ? 0.6 : 0;
    // 0 derruba: o machado passa de lado, na altura da cintura. 1 racha: sobe inteiro e desce no chão.
    const cock = b === 0 ? smooth(0.05, 0.5, t) * (1 - smooth(0.62, 0.74, t)) : 0, past = b === 0 ? smooth(0.64, 0.8, t) * (1 - smooth(1.08, 1.4, t)) : 0, lift = b === 1 ? smooth(0.05, 0.6, t) * (1 - smooth(0.96, 1.03, t)) : 0, slam = b === 1 ? smooth(0.97, 1.05, t) * (1 - smooth(1.5, 1.95, t)) : 0;
    const step = f.state === 'anda' || f.state === 'retorna' ? Math.sin(clock * 6.4) : 0, bow = 0.1 + 0.03 * Math.sin(clock * 1.5) + 0.5 * limp + 0.6 * slam - 0.22 * lift, twist = -0.75 * cock + 0.95 * past, y = (n: number) => n * up * (1 - 0.5 * limp);
    p[0]!.at.y = 0.03; p[0]!.size.set(up, 1, up);
    for (const [i, s] of [[1, 1], [2, -1]] as const) { p[i]!.at.set(s * 0.17, 0.02, 0.2 * step * s + 0.16 * (slam + past) * s); p[i]!.turn.set(-0.3 * step * s - 0.25 * (slam + past) * s, 0, -0.06 * s); p[i]!.size.y = up * (1 - 0.5 * limp); }
    // O peito é uma pilha, e cada acha vira um pouco depois da de baixo.
    for (const [i, h, lag] of [[3, 0.98, 0.25], [4, 1.24, 0.5], [5, 1.54, 0.8], [6, 1.84, 1]] as const) { p[i]!.at.set(0.03 * Math.sin(clock * 1.7 + i * 2), y(h) - 0.25 * slam * (h - 0.9), (h - 0.9) * bow * 0.95); p[i]!.turn.set(bow * 0.5, twist * lag + 0.05 * Math.sin(clock * 1.1 + i), 0.05 * Math.sin(clock * 1.3 + i * 1.7) + 0.05 * step * lag); p[i]!.size.setScalar(up); }
    const top = y(1.84) - 0.25 * slam * 0.94, out = 0.94 * bow * 0.95;
    p[7]!.at.set(0.02 * step, top + 0.2 * up, out + 0.06); p[7]!.turn.set(bow * 0.4, twist * 0.5 + (wild(Math.floor(clock * 1.1) + f.side) < 0.1 ? 1.6 : 0), 0.06 * Math.sin(clock * 0.8)); p[7]!.size.setScalar(up);
    // O machado: arrastado ao lado; atrás, na cintura, e daí para o outro lado; ou no alto, e daí para o chão.
    const reach = 0.56 * Math.cos(twist), deep2 = -0.56 * Math.sin(twist), a = p[8]!, l = p[9]!;
    a.at.set(-reach, top - 0.03, out - deep2);
    a.turn.set(0.35 + 0.1 * step - 1.5 * cock * 0.35 - 1.45 * past - 2.75 * lift - 0.85 * slam, twist * 1.15, -0.18 - 1.0 * cock + 0.35 * past);
    l.at.set(reach, top - 0.05, out + deep2);
    l.turn.set(-0.12 - 0.2 * step - 2.3 * lift - 0.8 * slam - 0.7 * past, twist, 0.22 + 0.2 * cock);
    a.size.setScalar(up); l.size.setScalar(up);
    p.forEach((q, i) => scatter(q, i, k));
    return Math.max(shaken(f), 0.35 * (cock + lift), 0.7 * (past + slam));
  });
}

// ---------------------------------------------------------------------------------------------------------- o Apagador

/**
 * O que apaga os postes. Pouco mais alto que ele, magro, com um casaco que é só a barra, e uma vara de três metros com um sino de apagar vela na ponta. No lugar da cabeça,
 * um lampião sem vidro e sem fogo. No escuro o corpo mal se vê; perto de um poste aceso, dá para contar as lascas.
 */
function snuffer(): Beast {
  const POLE = 3.1, bell = () => [bare(new ConeGeometry(0.27, 0.46, 8, 1, true)).translate(0, POLE + 0.1, 0), bare(new CylinderGeometry(0.03, 0.03, 0.2, 5)).translate(0, POLE + 0.4, 0)];
  const pole = () => [bare(new CylinderGeometry(0.028, 0.034, POLE, 6)).translate(0, POLE / 2, 0), ...bell()];
  const coat = (n: number) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + 0.2; return turned(shard(0.95 + 0.25 * wild(i * 5), 0.15, 0.05, 81 + i, 0.25), Math.PI, 0, 0).rotateX(0.16).rotateY(Math.PI / 2 - a).translate(Math.cos(a) * 0.2, 0, Math.sin(a) * 0.17); });
  return broken([
    [[deep(pool(0.5, 0.45, 1))], slab(0.5, 0.45, 0.05, 1)],
    [[dark(...coat(9))], mergeOne(coat(5))],
    [[dark(slab(0.2, 0.15, 0.26, 4))], slab(0.2, 0.15, 0.26, 4)],
    [[dark(slab(0.33, 0.18, 0.34, 8), turned(shard(0.36, 0.1, 0.09, 5), 0, 0, 1.15, v(-0.2, 0.14, 0)), turned(shard(0.36, 0.1, 0.09, 9), 0, 0, -1.15, v(0.2, 0.14, 0)))], slab(0.34, 0.18, 0.34, 8)],
    // A cabeça: quatro hastes, a tampa e o fundo de um lampião. Dentro, onde devia haver fogo, a falha.
    [[dark(...[0, 1, 2, 3].map((i) => bare(new CylinderGeometry(0.018, 0.018, 0.34, 4)).translate(0.13 * Math.cos(i * 1.57 + 0.78), 0.2, 0.13 * Math.sin(i * 1.57 + 0.78))), bare(new ConeGeometry(0.25, 0.2, 4)).rotateY(0.78).translate(0, 0.46, 0), bare(new CylinderGeometry(0.19, 0.12, 0.07, 4)).rotateY(0.78).translate(0, 0.02, 0)), red(bare(new CylinderGeometry(0.02, 0.05, 0.2, 5)).translate(0, 0.18, 0))], bare(new CylinderGeometry(0.17, 0.15, 0.4, 4)).rotateY(0.78).translate(0, 0.2, 0)],
    [[dark(turned(shard(0.5, 0.075, 0.07, 31, 0.5), Math.PI, 0, 0))], turned(shard(0.5, 0.08, 0.07, 31, 0.5), Math.PI, 0, 0)],
    [[dark(turned(shard(0.5, 0.075, 0.07, 35, 0.5), Math.PI, 0, 0))], turned(shard(0.5, 0.08, 0.07, 35, 0.5), Math.PI, 0, 0)],
    [[dark(...pole()), red(bare(new CylinderGeometry(0.22, 0.22, 0.03, 8)).translate(0, POLE - 0.1, 0))], mergeOne(pole())],
  ], (f, clock, p) => {
    const { t } = f, strike = f.state === 'golpe', b = strike ? f.blow ?? 0 : -1, k = loose(f), up = born(f), limp = f.state === 'aparado' ? 0.55 : f.state === 'derrubado' ? 1 : 0;
    // 0 varre com a vara; 1 desce o sino em cima dele; 2 some e aparece atrás; 3 apaga um poste.
    const back = b === 0 ? smooth(0.05, 0.46, t) * (1 - smooth(0.54, 0.7, t)) : 0, past = b === 0 ? smooth(0.56, 0.72, t) * (1 - smooth(1.05, 1.4, t)) : 0, lift = b === 1 ? smooth(0.05, 0.6, t) * (1 - smooth(0.98, 1.06, t)) : b === 3 ? smooth(0.1, 0.6, t) * (1 - smooth(1.9, 2.2, t)) : 0, slam = b === 1 ? smooth(1, 1.07, t) * (1 - smooth(1.5, 1.9, t)) : 0;
    const gone = b === 2 ? smooth(0.05, 0.24, t) * (1 - smooth(0.36, 0.46, t)) : 0, wind = b === 2 ? smooth(0.42, 0.64, t) * (1 - smooth(0.72, 0.8, t)) : 0, thrust = b === 2 ? smooth(0.72, 0.8, t) * (1 - smooth(1.05, 1.4, t)) : 0;
    const bow = 0.12 + 0.04 * Math.sin(clock * 1.6) + 0.55 * limp + 0.35 * slam + 0.2 * thrust, step = f.state === 'anda' || f.state === 'retorna' ? Math.sin(clock * 7) : 0, y = (n: number) => n * up * (1 - 0.5 * limp);
    p[0]!.at.y = 0.04; p[0]!.size.set(up, 1, up);
    p[1]!.at.set(0, y(1.2), 0); p[1]!.turn.set(0.1 * step, 0.12 * Math.sin(clock * 1.2) + 0.5 * past - 0.4 * back, 0); p[1]!.size.set(up, up * (1 - 0.35 * limp), up);
    p[2]!.at.set(0.02 * step, y(1.36), 0.06 * bow); p[3]!.at.set(0.02 * step, y(1.68), 0.34 * bow); p[4]!.at.set(0.03 * Math.sin(clock * 2), y(1.94), 0.62 * bow);
    const swing = -0.9 * back + 1.1 * past;
    for (const i of [2, 3, 4]) { p[i]!.turn.set(bow * 0.8, i === 4 ? 0.25 * Math.sin(clock * 0.9) : swing, 0.05 * Math.sin(clock * 1.4 + i)); p[i]!.size.setScalar(up); }
    // A vara: em pé, ao lado; deitada na varrida; no alto, e daí para o chão.
    const pole = p[7]!, hand = v(0.36, y(1.18), 0.22);
    pole.at.copy(hand); pole.at.y -= 1.1 * up; pole.turn.set(0.08, 0, -0.06); pole.size.setScalar(up);
    if (back || past) { const a = swing * 1.5; pole.at.set(0.2 * Math.cos(a), y(1.15), 0.2); pole.turn.set(Math.PI / 2 - 0.05, a, 0, 'YXZ'); }
    if (lift || slam) { pole.at.set(0.12, y(1.2) + 0.55 * lift - 0.35 * slam, 0.25 + 0.2 * slam); pole.turn.set(-0.55 * lift + 1.62 * slam, 0, 0); }
    if (wind || thrust) { pole.at.set(0.26, y(1.2), -1.4 * wind + 0.3 * thrust); pole.turn.set(Math.PI / 2, 0, 0); }
    if (limp) pole.turn.z += 1.1 * limp;
    for (const [i, s] of [[5, 1], [6, -1]] as const) { p[i]!.at.set(s * 0.3, y(1.66), 0.3 * bow); p[i]!.turn.set(-0.9 - 1.5 * lift - 0.5 * thrust + 0.7 * wind, swing * 0.7, s * 0.14); p[i]!.size.setScalar(up); }
    const flat = 1 - 0.97 * gone;
    for (const q of p) { q.at.x *= flat; q.size.x *= flat; }
    p.forEach((q, i) => scatter(q, i, k));
    return Math.max(shaken(f), gone, 0.5 * lift, 0.4 * slam);
  });
}
/** Uma malha só, das várias peças de uma cópia. */
function mergeOne(all: BufferGeometry[]): BufferGeometry { return skin(all, 'obscuro-falha').geometry; }
