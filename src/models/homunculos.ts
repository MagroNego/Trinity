/**
 * Os homúnculos de Crowford: quem o Instituto tentou trazer de volta do escuro com luz de estrela. O corpo é inteiro, comprido demais, feito de noite; o signo dele está desenhado
 * em ouro sobre a pele, e no lugar do rosto há uma carta. A falha é metade obscuro e metade rito, e é sempre do corpo todo: nada se solta dele.
 * Por código, de frente para +z, com a origem no chão. As medidas estão em metros.
 */
import { BoxGeometry, type BufferGeometry, CylinderGeometry, type Group, type Mesh, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import type { AsciiMaterialDef } from 'glifo3d';
import { type Sign, STARS } from '../world/crowford';
import { flesh as organic, type P3 } from './flesh';
import { born, broken, type Piece, shaken, smooth, wild } from './obscuros';
import { bare, type Beast, type Prey, skin } from './quadruped';

/** Entram no fim da fila de materiais. */
export const HOMUNCULO_MATERIALS: Record<string, AsciiMaterialDef> = {
  // A pele é noite, mas com volume: mais clara que a dos obscuros, para o corpo se ler inteiro.
  'homunculo-noite': { glyphs: '.:=+xo8%', color: '#6f74d6', core: '#c3ccff', ink: [0.08, 0.95], gamma: 1.3, fill: 0.5, body: 0.56, shade: 1, variety: 0.2, contour: 1.1, crease: 0.55, glow: 0.08, pattern: { kind: 'cells', size: [0.2, 0.26], strength: 0.45, relief: 0.4, tint: '#3a3790' } },
  // O manto e o capuz.
  'homunculo-manto': { glyphs: '.:=+xoH%', color: '#8a4fb0', core: '#e2b8ff', ink: [0.1, 0.94], gamma: 1.3, fill: 0.5, body: 0.58, shade: 1, variety: 0.2, contour: 1, crease: 0.7, glow: 0.06, pattern: { kind: 'cells', size: [0.07, 0.5], strength: 0.55, relief: 0.8, tint: '#4a2470' } },
  'homunculo-ouro': { glyphs: '~=+x*', color: '#ffb83a', core: '#fff3c4', ink: [0.5, 1], fill: 0.62, variety: 0.1, contour: 0, crease: 0, glow: 1.5, hold: 0.35 },
  'homunculo-tinta': { glyphs: '=+x8', color: '#7a4fd6', ink: [0.5, 1], fill: 0.7, body: 0.7, variety: 0, contour: 0, crease: 0, glow: 0.2 },
};
/** O que voa quando a foice acerta. */
export const SPILL = ['#f2f5ff', '#a9c0ff', '#6f8cf4', '#ffcf6a'] as const;

/** Um pedaço de corpo liso, de doze lados. */
const flesh = (path: readonly P3[], radii: readonly number[], flat = 1): BufferGeometry => organic(path, radii, 1, flat, 0.05, 12);
const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => bare(new BoxGeometry(w, h, d).translate(x, y, z));
const orb = (r: number, x = 0, y = 0, z = 0, tall = 1, deep = 1) => bare(new SphereGeometry(r, 12, 9).scale(1, tall, deep).translate(x, y, z));
const hoop = (r: number, thick: number, arc = Math.PI * 2, sides = 40) => bare(new TorusGeometry(r, thick, 5, sides, arc));
const wave = (t: number, a: number, b: number, c: number, d: number) => smooth(a, b, t) * (1 - smooth(c, d, t));
const night = (...g: BufferGeometry[]) => skin(g, 'homunculo-noite'), robe = (...g: BufferGeometry[]) => skin(g, 'homunculo-manto'), gold = (...g: BufferGeometry[]) => skin(g, 'homunculo-ouro'), node = (...g: BufferGeometry[]) => skin(g, 'homunculo-estrela');
type Part = readonly [solid: readonly Mesh[], ghost: BufferGeometry];

/** O signo em ouro, do tamanho que for, com uma estrela em cada ponto. */
function sigil(sign: Sign, size: number, thick: number, x = 0, y = 0, z = 0): { lines: BufferGeometry[]; stars: BufferGeometry[] } {
  const { at, lines } = STARS[sign], spot = (i: number) => [x + at[i]![0] * size, y - at[i]![1] * size] as const;
  return { lines: lines.map(([a, b]) => { const [ax, ay] = spot(a), [bx, by] = spot(b), l = Math.hypot(bx - ax, by - ay); return box(l, thick, thick).rotateZ(Math.atan2(by - ay, bx - ax)).translate((ax + bx) / 2, (ay + by) / 2, z); }), stars: at.map((_, i) => orb(thick * 1.5, ...spot(i), z)) };
}
/** A sombra que ele pisa: uma mancha mole, sem ponta. */
const shadow = (wide: number, deep: number, z = 0): Part => { const g = new CylinderGeometry(1, 1, 0.02, 28, 1), q = g.getAttribute('position'); for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getZ(i), a = Math.atan2(y, x), r = Math.hypot(x, y) * (0.86 + 0.1 * Math.sin(a * 2 + 1) + 0.06 * Math.sin(a * 3)); q.setXYZ(i, Math.cos(a) * r * wide, q.getY(i), Math.sin(a) * r * deep + z); } g.computeVertexNormals(); const made = bare(g); return [[skin([made], 'homunculo')], made.clone()]; };

/** A cabeça: um pescoço comprido demais, um capuz redondo que cai para trás, e a carta com moldura de ouro no lugar do rosto. A origem é a base do pescoço. */
function hooded(sign: Sign, size: number, neck = 0.17): Part {
  const w = size, h = size * 1.5, y = neck + 0.24, z = 0.17, { lines, stars } = sigil(sign, w * 0.74, 0.011, 0, y, z + 0.016);
  const hood = flesh([[0, neck - 0.03, -0.01], [0, neck + 0.14, -0.01], [0, neck + 0.32, -0.03], [0, neck + 0.43, -0.1], [0, neck + 0.36, -0.24]], [0.1, 0.19, 0.2, 0.15, 0.05]);
  return [[robe(hood), night(flesh([[0, -0.05, 0], [0, neck * 0.5, 0.02], [0, neck + 0.04, 0]], [0.075, 0.05, 0.07])), skin([box(w * 2, h * 2, 0.02, 0, y, z)], 'homunculo-carta'), gold(...[1, -1].flatMap((s) => [box(w * 2 + 0.05, 0.028, 0.034, 0, y + s * h, z), box(0.028, h * 2 + 0.05, 0.034, s * w, y, z)])), skin([...lines, ...stars], 'homunculo-tinta')], hood.clone()];
}
/** Um tranco da cabeça: quase sempre nada, e de repente ela está virada. */
const jerk = (clock: number, seed: number) => { const n = Math.floor(clock * 4.5), q = wild(n * 1.31 + seed); return q > 0.8 ? (wild(n * 2.7 + seed) - 0.5) * 2 : 0; };
/** Uma mão de quatro dedos compridos, inteira, que aponta para -y. */
const hand = (y: number, z = 0): BufferGeometry[] => [flesh([[0, y, z], [0, y - 0.11, z + 0.01]], [0.042, 0.052], 0.6), ...[-1.5, -0.5, 0.5, 1.5].map((i) => flesh([[i * 0.022, y - 0.12, z + 0.01], [i * 0.034, y - 0.24, z + 0.045], [i * 0.036, y - 0.36, z + 0.03]], [0.017, 0.015, 0.005]))];
/** Lua de luz: a lâmina que ele traz na mão. Vai de `y` para baixo e curva para a frente. */
const sickle = (y: number): BufferGeometry => flesh([[0, y + 0.1, 0.03], [0, y - 0.14, -0.06], [0, y - 0.46, 0], [0, y - 0.7, 0.24]], [0.012, 0.034, 0.042, 0.004], 0.4);

/** A auréola: dois aros, doze riscos, um para cada casa, e o signo dele no meio. Acende na falha e quando ele abre a constelação. */
const HALO = 1.2;
const halo = (sign: Sign): Part => {
  const { lines, stars } = sigil(sign, 0.62, 0.026), ticks = Array.from({ length: 12 }, (_, i) => box(0.022, i ? 0.14 : 0.32, 0.02, 0, HALO - (i ? 0.1 : 0.02), 0).rotateZ((i * Math.PI) / 6));
  return [[gold(hoop(HALO, 0.018), hoop(HALO - 0.2, 0.012), ...ticks, ...lines), node(...stars.map((g) => g.scale(1.1, 1.1, 1)), ...Array.from({ length: 12 }, (_, i) => orb(i % 3 ? 0.028 : 0.052, Math.sin((i * Math.PI) / 6) * HALO, Math.cos((i * Math.PI) / 6) * HALO, 0.01)))], hoop(HALO, 0.03)];
};
const UNRAVEL = { veil: 'homunculo-ouro', shade: 'obscuro' } as const;
/** Onde fica, no corpo inteiro, um ponto que é desta peça: é o que mantém uma coisa presa na outra. */
const on = (q: Piece, x: number, y: number, z: number): Vector3 => new Vector3(x * q.size.x, y * q.size.y, z * q.size.z).applyEuler(q.turn).add(q.at);
/**
 * A falha, sempre do corpo todo. Primeiro ele pisca em sombra; depois a auréola acende e uma de três coisas acontece: os dois duplos, o vermelho e o dourado, saem um para cada lado;
 * ou o corpo se estica e se achata como imagem mal recebida; ou vira obscuro de vez, com a carta acesa. Durante um golpe só a auréola aparece, e só para a constelação.
 * Devolve quanto ele está fora do lugar. `heads` são as peças que nunca viram sombra.
 */
function rite(p: readonly Piece[], frame: Group, f: Prey, clock: number, cast: number, tall: number, heads: readonly number[]): number {
  const ring = p[p.length - 1]!, beat = Math.floor(clock * 9), look = Math.PI / 4 - f.heading;
  ring.size.setScalar(0.001); ring.turn.order = 'YXZ';
  const shine = (k: number) => { if (k < 0.03) return; ring.at.set(-Math.sin(look) * 0.5, tall, -Math.cos(look) * 0.5); ring.turn.set(-0.45, look, -beat * 0.13); ring.size.setScalar(k); };
  const dark = () => { for (let i = 1; i < p.length - 1; i++) if (!heads.includes(i)) p[i]!.mask = true; };
  /** Quanto a tela rasga o corpo (`Unravel`, em `src/game/tear.ts`). */
  const tear = (k: number) => { frame.userData.tear = k; };
  if (f.state === 'nasce') { if (f.t < 0.5 && beat % 3) dark(); tear(0.5 * (1 - smooth(0.3, 0.75, f.t))); shine(smooth(0, 0.25, f.t) * (1 - smooth(0.5, 0.75, f.t))); return 0; }
  // Morre inteiro: a auréola se fecha, e ele se estica num fio de luz e some.
  if (f.state === 'morto') { const k = smooth(0.12, 0.6, f.t); if (beat % 2) dark(); tear(0.6); shine(1.2 * (1 - k)); frame.scale.set(Math.max(0.02, 1 - 0.98 * k), 1 + 0.55 * k * (1 - smooth(0.55, 0.75, f.t)) - smooth(0.6, 0.8, f.t), Math.max(0.02, 1 - 0.98 * k)); return 0; }
  if (f.state === 'golpe') { tear(0.12 * cast); shine(cast); return 0; }
  const every = f.state === 'ferido' || f.state === 'aparado' ? 1.2 : 2.8, now = clock / every + f.side * 0.37, n = Math.floor(now), into = (now - n) * every;
  if (into > 1.05) return 0;
  // Entra e sai do mesmo jeito: vira sombra, com o rasgo correndo por ele. No meio, uma das três, e cada uma tem um desenho só.
  const edge = into < 0.24 || into > 0.84, kind = Math.floor(wild(n * 5.7 + f.side) * 3);
  shine(edge ? 0.62 : beat % 2 ? 1 : 0.96);
  if (edge) { if (into < 0.13 || into > 0.94) dark(); tear(0.45); return 0; }
  // Os dois duplos, inteiros, um para cada lado: o que ele era para os obscuros e o que o Instituto queria que ele fosse.
  if (kind === 0) { tear(0.1); return 1.4; }
  if (kind === 1) { const k = beat % 3; frame.scale.set(k === 0 ? 0.66 : k === 1 ? 1.26 : 0.92, k === 0 ? 1.2 : k === 1 ? 0.86 : 1.06, 1); tear(0.8); return 0; }
  dark(); tear(0.2); return 0;
}
const walking = (f: Prey) => f.state === 'anda' || f.state === 'retorna', weak = (f: Prey) => (f.state === 'aparado' ? 0.5 : f.state === 'derrubado' ? 1 : 0);
const rise = (p: readonly Piece[], up: number) => { for (const q of p) q.size.y *= Math.max(0.02, up); };

/** Os Gêmeos: dois sacerdotes espelhados que nascem do mesmo manto. Um golpe de um é o golpe do outro, um instante depois. */
export const twins = (): Beast => {
  const { lines, stars } = sigil('gemeos', 0.2, 0.018), front = (g: BufferGeometry) => g.rotateX(-0.22).translate(0, 0.5, 0.315);
  const skirt = flesh([[0, 0.03, 0], [0, 0.28, 0], [0, 0.62, 0], [0, 0.98, 0], [0, 1.08, 0]], [0.54, 0.46, 0.37, 0.29, 0.2]).scale(1, 1, 0.72);
  const chest = (s: number): Part => { const g = flesh([[0, -0.06, 0], [s * 0.01, 0.2, 0], [s * 0.02, 0.44, 0], [0, 0.6, 0]], [0.18, 0.17, 0.2, 0.08]).scale(1, 1, 0.8); return [[robe(g, flesh([[-0.2, 0.46, 0], [0, 0.53, 0], [0.2, 0.46, 0]], [0.09, 0.1, 0.09])), gold(hoop(0.13, 0.02).rotateX(Math.PI / 2 - 0.15).translate(0, 0.56, 0.01), box(0.018, 0.4, 0.018, 0, 0.26, 0.165)), node(orb(0.035, 0, 0.44, 0.18))], g.clone()]; };
  // A manga é larga na boca, e a mão sai dela já com a lâmina de luz.
  const arm = (): Part => { const sleeve = flesh([[0, 0.03, 0], [0, -0.22, -0.02], [0, -0.44, 0], [0, -0.6, 0.02]], [0.085, 0.08, 0.1, 0.14]); return [[robe(sleeve), night(...hand(-0.6, 0.02)), gold(hoop(0.14, 0.014).rotateX(Math.PI / 2).translate(0, -0.6, 0.02), sickle(-0.78))], flesh([[0, 0, 0], [0, -0.6, 0], [0, -1.4, 0.1]], [0.09, 0.12, 0.03])]; };
  // As mãos de dentro ficam juntas, segurando a estrela que é dos dois.
  const clasp = [-1, 1].map((s) => flesh([[s * 0.34, 0.02, 0], [s * 0.26, -0.16, 0.14], [s * 0.07, -0.18, 0.27]], [0.08, 0.085, 0.04]));
  return broken([
    shadow(0.66, 0.5),
    [[robe(skirt), gold(hoop(0.52, 0.018).rotateX(Math.PI / 2).scale(1, 1, 0.72).translate(0, 0.1, 0), hoop(0.27, 0.02).rotateX(Math.PI / 2).scale(1, 1, 0.72).translate(0, 0.98, 0), ...lines.map(front)), node(...stars.map(front))], skirt.clone()],
    chest(-1), chest(1), hooded('gemeos', 0.15), hooded('gemeos', 0.15), arm(), arm(),
    [[robe(...clasp), night(...[-1, 1].map((s) => flesh([[s * 0.07, -0.18, 0.27], [s * 0.02, -0.12, 0.32]], [0.036, 0.03])))], clasp[0]!.clone()],
    [[node(orb(0.08), ...[0, 1, 2, 3].map((i) => box(0.026, 0.36, 0.026).rotateZ((i * Math.PI) / 4)))], orb(0.09)],
    halo('gemeos'),
  ], (f, clock, p, frame) => {
    const hit = f.state === 'golpe', t = f.t, blink = hit && f.blow === 1, cast = hit && f.blow === 2, up = born(f), limp = weak(f), from = blink ? 0.74 : 0.42, gone = blink ? wave(t, 0.06, 0.26, 0.38, 0.48) : 0, wind = hit && !cast ? wave(t, blink ? 0.4 : 0.04, from - 0.1, from, from + 0.08) : 0, cut = hit && !cast ? wave(t, from - 0.02, from + 0.08, from + 0.28, from + 0.6) : 0, raise = cast ? wave(t, 0.06, 0.5, 1, 1.45) : 0, go = walking(f) ? 1 : 0;
    const base = p[1]!, spark = p[9]!; p[0]!.at.y = 0.02;
    // Desliza: o manto não tem passo, só ondula.
    base.at.set(0.03 * Math.sin(clock * 2.1), 0, 0); base.turn.set(0.12 * go + 0.2 * cut - 0.06 * raise, 0, 0.03 * Math.sin(clock * 1.7)); base.size.set(1 + 0.03 * Math.sin(clock * 3), 1 - 0.3 * limp, 1);
    for (const s of [-1, 1] as const) {
      const i = s < 0 ? 0 : 1, body = p[2 + i]!, head = p[4 + i]!, arm = p[6 + i]!, late = s < 0 ? 1 : 0.7;
      body.at.copy(on(base, s * 0.1, 1.0, 0)); body.turn.set(0.08 + 0.4 * cut * late - 0.25 * raise, s * (0.25 - 0.5 * cut), -s * (0.3 + 0.12 * raise) - 0.03 * Math.sin(clock * 1.7 + s));
      head.at.copy(on(body, 0, 0.6, 0)); head.turn.set(0.06 - 0.35 * raise + 0.25 * limp, s * 0.12 + 0.7 * jerk(clock, 3 + s), s * (0.16 + 0.05 * Math.sin(clock * 1.3 + s)) + 0.6 * jerk(clock, 11 + s));
      arm.at.copy(on(body, s * 0.22, 0.46, 0)); arm.turn.set((-0.35 - 2.2 * wind - 1.15 * cut) * late - 2.5 * raise, s * 0.2, s * (0.3 + 0.35 * wind + 0.2 * raise) - s * 0.95 * cut * late);
    }
    p[8]!.at.copy(on(base, 0, 1.42, 0.06)); p[8]!.turn.set(-0.5 * raise, 0, 0); spark.at.copy(on(p[8]!, 0, -0.08 + 0.3 * raise, 0.36)); spark.turn.z = Math.floor(clock * 9) * 0.39; spark.size.setScalar(0.62 + 0.1 * Math.sin(clock * 5) + 1.2 * raise);
    if (gone) frame.scale.x = 1 - 0.95 * gone;
    const lost = rite(p, frame, f, clock, raise, 1.55, [4, 5]);
    rise(p, up);
    return Math.max(shaken(f) * 0.7, lost, blink && t < 0.5 ? 1.4 : 0);
  }, UNRAVEL);
};

/** O Escorpião: da cintura para cima é gente, de capuz; para baixo, um escorpião de carapaça lisa. A cauda é a constelação dele, com uma estrela em cada junta. */
const TAIL = 7;
export const scorpion = (): Beast => {
  const flat = 0.66, shell = flesh([[0, 0, -0.62], [0, 0, -0.34], [0, 0, 0.02], [0, 0, 0.36]], [0.15, 0.31, 0.35, 0.2]).scale(1, flat, 1), seams = [[-0.42, 0.27], [-0.2, 0.34], [0.04, 0.355], [0.24, 0.3]].map(([z, r]) => hoop(r! + 0.005, 0.014, Math.PI, 18).scale(1, flat, 1).translate(0, 0, z!));
  const trunk = flesh([[0, -0.08, 0], [0, 0.2, 0.01], [0, 0.44, 0], [0, 0.58, 0]], [0.18, 0.15, 0.2, 0.08]).scale(1, 1, 0.8);
  const claw = (s: number): Part => {
    const reach = flesh([[0, 0, 0], [s * 0.2, -0.06, 0.12], [s * 0.2, -0.08, 0.42]], [0.075, 0.07, 0.075]), palm = flesh([[s * 0.2, -0.08, 0.38], [s * 0.2, -0.08, 0.56], [s * 0.2, -0.08, 0.68]], [0.075, 0.14, 0.1]), out = flesh([[s * 0.28, -0.08, 0.6], [s * 0.4, -0.08, 0.82], [s * 0.24, -0.08, 1.1]], [0.075, 0.075, 0.008]), inn = flesh([[s * 0.13, -0.08, 0.62], [s * 0.03, -0.08, 0.8], [s * 0.13, -0.08, 1.02]], [0.06, 0.06, 0.008]);
    return [[robe(reach), night(palm, out, inn), gold(hoop(0.09, 0.016).translate(s * 0.2, -0.08, 0.42), flesh([[s * 0.24, -0.02, 0.62], [s * 0.34, -0.02, 0.82], [s * 0.23, -0.05, 1.06]], [0.01, 0.016, 0.004])), node(orb(0.036, s * 0.2, 0.05, 0.56))], flesh([[0, 0, 0], [s * 0.2, -0.08, 0.5], [s * 0.2, -0.08, 1.05]], [0.08, 0.13, 0.05])];
  };
  const prong = (s: number): Part => { const g = flesh([[0, 0, 0], [s * 0.3, 0.24, 0], [s * 0.56, 0.02, 0], [s * 0.7, -0.6, 0]], [0.06, 0.052, 0.042, 0.008]); return [[night(g), gold(hoop(0.05, 0.012, Math.PI * 2, 14).rotateY(Math.PI / 2).rotateZ(-s * 0.5).translate(s * 0.44, 0.16, 0))], g.clone()]; };
  const link = (i: number): Part => { const r = 0.115 - 0.009 * i; if (i === TAIL - 1) { const bulb = flesh([[0, -0.02, 0], [0, 0.14, 0.01], [0, 0.26, 0.02]], [0.06, 0.12, 0.05]); return [[night(bulb), gold(flesh([[0, 0.24, 0.02], [0, 0.42, 0.0], [0, 0.6, 0.12]], [0.045, 0.034, 0.003])), node(orb(0.055, 0, 0.14, 0.12))], bulb.clone()]; } const g = flesh([[0, -0.02, 0], [0, 0.16, 0], [0, 0.35, 0]], [r * 0.72, r * 1.12, r * 0.7]); return [[night(g), gold(hoop(r * 0.82, 0.012, Math.PI * 2, 18).rotateX(Math.PI / 2).translate(0, 0.32, 0)), node(orb(0.036 + 0.008 * (i % 2), 0, 0.16, r * 1.08))], g.clone()]; };
  return broken([
    shadow(0.84, 0.86, -0.1), [[night(shell), gold(...seams)], shell.clone()],
    [[robe(trunk, flesh([[-0.2, 0.42, 0], [0, 0.5, 0], [0.2, 0.42, 0]], [0.09, 0.1, 0.09])), gold(hoop(0.13, 0.02).rotateX(Math.PI / 2 - 0.15).translate(0, 0.54, 0.01), hoop(0.17, 0.018).rotateX(Math.PI / 2).scale(1, 1, 0.84).translate(0, 0.03, 0)), node(orb(0.045, 0, 0.34, 0.17))], trunk.clone()],
    hooded('escorpiao', 0.16), claw(-1), claw(1),
    ...[1, 1, 1, -1, -1, -1].map((s) => prong(s)), ...Array.from({ length: TAIL }, (_, i) => link(i)), halo('escorpiao'),
  ], (f, clock, p, frame) => {
    const hit = f.state === 'golpe', t = f.t, grab = hit && !f.blow, sting = hit && f.blow === 1, cast = hit && f.blow === 2, up = born(f), limp = weak(f), wind = grab ? wave(t, 0.05, 0.42, 0.5, 0.58) : 0, snap = grab ? wave(t, 0.48, 0.62, 0.85, 1.2) : 0, coil = sting ? wave(t, 0.08, 0.7, 0.84, 0.9) : 0, stab = sting ? wave(t, 0.84, 0.92, 1.2, 1.6) : 0, raise = cast ? wave(t, 0.08, 0.6, 1.1, 1.6) : 0;
    const high = 0.6 * (1 - 0.4 * limp) + 0.015 * Math.sin(clock * 2.2) + 0.1 * raise - 0.05 * stab, shell = p[1]!, chest = p[2]!;
    p[0]!.at.y = 0.02; shell.at.set(0, high, 0.18 * snap); shell.turn.set(-0.12 * raise + 0.08 * snap, 0, 0.02 * Math.sin(clock * 1.9));
    chest.at.copy(on(shell, 0, 0.1, 0.24)); chest.turn.set(0.12 + 0.3 * snap - 0.3 * raise - 0.12 * wind + 0.3 * limp, 0, 0.03 * Math.sin(clock * 1.4));
    p[3]!.at.copy(on(chest, 0, 0.56, 0.01)); p[3]!.turn.set(-0.1 - 0.3 * raise + 0.25 * limp, 0.12 * Math.sin(clock * 1.1) + 0.8 * jerk(clock, 5), 0.7 * jerk(clock, 7));
    for (const [i, s] of [[4, -1], [5, 1]] as const) { p[i]!.at.copy(on(chest, s * 0.22, 0.42, 0.02)); p[i]!.turn.set(0.3 - 1.3 * raise - 0.35 * wind + 0.15 * snap, s * (0.3 + 0.65 * wind - 0.75 * snap), 0); p[i]!.size.z = 1 + 0.25 * snap; }
    for (let i = 0; i < 6; i++) { const s = i < 3 ? 1 : -1, q = p[6 + i]!, row = i % 3, go = walking(f) ? Math.sin(clock * 13 + row * 2.1 + (s > 0 ? 0 : Math.PI)) : 0; q.at.copy(on(shell, s * 0.24, -0.02, 0.2 - row * 0.3)); q.at.y += 0.06 * Math.max(0, go); q.turn.set(0, -s * (0.42 - row * 0.42) + 0.22 * go, 0); q.size.y = high / 0.6; }
    let { x, y, z } = on(shell, 0, 0.06, -0.58), a = -1.75 + 0.3 * limp - 0.3 * coil;
    for (let i = 0; i < TAIL; i++) { const q = p[12 + i]!, bend = 0.45 + 0.05 * Math.sin(clock * 1.6 + i) + 0.1 * coil - (stab ? 0.18 * stab * (i < 3 ? 1 : -0.35) : 0) - 0.12 * raise - 0.3 * limp; q.at.set(x, y, z); q.turn.set(a, 0, 0.05 * Math.sin(clock * 1.9 + i * 0.8)); y += Math.cos(a) * 0.34; z += Math.sin(a) * 0.34 + (stab ? 0.16 * stab : 0); x += 0.017 * Math.sin(clock * 1.9 + i * 0.8); a += bend; }
    const lost = rite(p, frame, f, clock, raise, 1.35, [3]);
    rise(p, up);
    return Math.max(shaken(f) * 0.7, lost);
  }, UNRAVEL);
};

/** O Sagitário: um centauro comprido, de noite, com cascos e arco de luz. */
export const archer = (): Beast => {
  const barrel = flesh([[0, 0, 0.16], [0, 0.02, -0.12], [0, 0.01, -0.5], [0, 0.03, -0.82]], [0.22, 0.28, 0.23, 0.22]), tail = flesh([[0, 0.08, -0.96], [0, 0.06, -1.14], [0, -0.22, -1.24], [0, -0.56, -1.2]], [0.05, 0.07, 0.06, 0.004]), trunk = flesh([[0, -0.1, 0], [0, 0.18, 0], [0, 0.44, 0], [0, 0.6, 0]], [0.17, 0.15, 0.2, 0.08]).scale(1, 1, 0.8);
  const side = [1, -1].map((s) => { const m = sigil('sagitario', 0.2, 0.016), put = (g: BufferGeometry) => g.rotateY((s * Math.PI) / 2).translate(s * 0.255, 0.05, -0.38); return { lines: m.lines.map(put), stars: m.stars.map(put) }; });
  const leg = (back: boolean): Part => { const g = back ? flesh([[0, 0.06, 0], [0, -0.26, 0.07], [0, -0.52, -0.08], [0, -0.88, -0.01]], [0.16, 0.115, 0.062, 0.055]) : flesh([[0, 0.05, 0], [0, -0.3, 0.02], [0, -0.54, 0.03], [0, -0.88, 0]], [0.14, 0.1, 0.064, 0.055]); return [[night(g), gold(bare(new CylinderGeometry(0.062, 0.092, 0.11, 12).translate(0, -0.92, 0)), hoop(0.07, 0.013, Math.PI * 2, 14).rotateX(Math.PI / 2).translate(0, -0.6, back ? -0.06 : 0.02))], g.clone()]; };
  const bow = flesh([[0, 0.92, 0.28], [0, 0.6, 0.6], [0, 0.2, 0.66], [0, 0, 0.6], [0, -0.2, 0.66], [0, -0.6, 0.6], [0, -0.92, 0.28]], [0.01, 0.03, 0.036, 0.03, 0.036, 0.03, 0.01]);
  return broken([
    shadow(0.56, 0.86, -0.3), leg(false), leg(false), leg(true), leg(true),
    [[night(barrel, tail), gold(...side.flatMap((m) => m.lines), hoop(0.285, 0.016).translate(0, 0.02, -0.1)), node(...side.flatMap((m) => m.stars))], barrel.clone()],
    [[robe(trunk, flesh([[-0.2, 0.44, 0], [0, 0.52, 0], [0.2, 0.44, 0]], [0.09, 0.1, 0.09])), gold(hoop(0.13, 0.02).rotateX(Math.PI / 2 - 0.15).translate(0, 0.56, 0.01), hoop(0.215, 0.018).scale(1, 1.12, 0.8).rotateX(Math.PI / 2).rotateZ(0.7).translate(0, 0.26, 0)), node(orb(0.045, 0, 0.34, 0.18))], trunk.clone()],
    hooded('sagitario', 0.15),
    [[robe(flesh([[0, 0, 0], [0.02, -0.02, 0.22], [0, 0, 0.44]], [0.085, 0.075, 0.1])), night(flesh([[0, 0, 0.42], [0, 0, 0.6]], [0.046, 0.05])), gold(bow, bare(new CylinderGeometry(0.008, 0.008, 1.82, 5).translate(0, 0, 0.29)), hoop(0.1, 0.014).translate(0, 0, 0.44)), node(orb(0.05, 0, 0.92, 0.28), orb(0.05, 0, -0.92, 0.28))], bow.clone()],
    [[robe(flesh([[0, 0, 0], [-0.12, -0.03, 0.1], [-0.08, 0, 0.32]], [0.085, 0.08, 0.1])), night(flesh([[-0.08, 0, 0.3], [0.02, 0.01, 0.42], [0.09, 0.02, 0.5]], [0.046, 0.042, 0.036]))], flesh([[0, 0, 0], [-0.08, 0, 0.3], [0.08, 0, 0.5]], [0.08, 0.08, 0.04])],
    [[gold(flesh([[0, 0, 0], [0, 0, 0.5], [0, 0, 0.98]], [0.012, 0.014, 0.012]), ...[0, 1, 2].map((i) => box(0.012, 0.12, 0.16, 0, 0.05, 0.08).rotateZ((i * Math.PI * 2) / 3))), node(orb(0.06, 0, 0, 1.0))], flesh([[0, 0, 0], [0, 0, 1]], [0.03, 0.02])],
    halo('sagitario'),
  ], (f, clock, p, frame) => {
    const hit = f.state === 'golpe', t = f.t, bash = hit && !f.blow, shoot = hit && f.blow === 1, cast = hit && f.blow === 2, up = born(f), limp = weak(f), wind = bash ? wave(t, 0.05, 0.4, 0.48, 0.54) : 0, cut = bash ? wave(t, 0.46, 0.58, 0.8, 1.1) : 0, draw = shoot ? wave(t, 0.08, 0.66, 0.8, 0.84) : cast ? wave(t, 0.08, 0.5, 0.65, 0.7) : 0, aim = shoot ? wave(t, 0.05, 0.3, 1.1, 1.45) : cast ? wave(t, 0.05, 0.3, 1, 1.5) : 0, tip = cast ? aim : 0, low = 1 - 0.4 * limp, go = walking(f) ? clock * 9 : 0, barrel = p[5]!, chest = p[6]!, lift = 0.1 - 1.05 * tip;
    p[0]!.at.y = 0.02; barrel.at.set(0, 0.96 * low + 0.012 * Math.sin(clock * 2), -0.08); barrel.turn.set(-0.1 * wind + 0.06 * cut, 0, go ? 0.03 * Math.sin(go) : 0);
    for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, back = i > 1, sway = go ? Math.sin(go + (i === 0 || i === 3 ? 0 : Math.PI)) : 0, q = p[1 + i]!; q.at.copy(on(barrel, s * 0.16, -0.02, back ? -0.74 : 0.06)); q.turn.set(-0.42 * sway - (back ? 0 : 0.5 * wind), 0, s * 0.03); q.size.y = low; }
    chest.at.copy(on(barrel, 0, 0.14, 0.12)); chest.turn.set(0.04 + 0.3 * cut - 0.2 * tip, 0.5 * aim - 0.45 * wind + 0.55 * cut, 0.02 * Math.sin(clock * 1.3));
    p[7]!.at.copy(on(chest, 0, 0.58, 0.01)); p[7]!.turn.set(-0.35 * tip + 0.3 * limp, 0.35 * aim + 0.1 * Math.sin(clock * 1.2) + (1 - aim) * 0.8 * jerk(clock, 5), (1 - aim) * 0.7 * jerk(clock, 7));
    p[8]!.at.copy(on(chest, 0.23, 0.46, 0.02)); p[8]!.turn.set(aim ? lift : 0.7 - 1.7 * wind + 0.6 * cut, 0.2 * (1 - aim) - 0.5 * cut, 1.15 * (1 - aim) * (1 - wind) * (1 - cut)); p[8]!.size.z = 1 + 0.2 * cut;
    p[9]!.at.copy(on(chest, -0.23, 0.46, 0.02 - 0.14 * draw)); p[9]!.turn.set(aim ? lift : 1.05, 0.5 * aim - 0.2, 0);
    p[10]!.at.copy(on(chest, 0.12, 0.47, 0.1 - 0.24 * draw)); p[10]!.turn.x = lift; p[10]!.size.setScalar(aim && draw > 0.05 ? 1 : 0.001);
    const lost = rite(p, frame, f, clock, tip, 1.75, [7]);
    rise(p, up);
    return Math.max(shaken(f) * 0.7, lost);
  }, UNRAVEL);
};
