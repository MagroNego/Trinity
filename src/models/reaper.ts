/** O ceifador, nosso personagem: elmo fechado de cavaleiro com penacho, e do pescoço para baixo couro e pano, para correr. A barra da capa, a ponta do penacho e a foice se desfazem em luz azul. */
import { CylinderGeometry, TorusGeometry, Vector2, Vector3 } from 'three';
import { BLUE_MOON, crescent } from './scythe';
import { ball, box, dome, feather, type Outfit, rim, type Tailor, visor } from './tailor';

const up = new Vector3(0, 1, 0);

/** Bordado da capa, em metros: do meio das costas para os lados e da nuca para a barra. */
type Spot = readonly [number, number];
const star = ([x, y]: Spot, r: number): Spot[] => [[x - r, y], [x, y - r], [x + r, y], [x + r, y], [x, y + r], [x - r, y]];
/** Linha em quatro pedaços, para acompanhar as dobras do pano. */
const thread = (from: Spot, to: Spot, w = 0.008): Spot[] => {
  const dx = to[0] - from[0], dy = to[1] - from[1], l = Math.hypot(dx, dy), at = (k: number, s: number): Spot => [from[0] + (dx * k) / 4 - (dy / l) * w * s, from[1] + (dy * k) / 4 + (dx / l) * w * s];
  return [0, 1, 2, 3].flatMap((k) => [at(k, 1), at(k, -1), at(k + 1, 1), at(k + 1, 1), at(k, -1), at(k + 1, -1)]);
};
const moonOn = ([x, y]: Spot, r: number): Spot[] => {
  const N = 16, outer = (k: number): Spot => { const a = 0.5 + (k / N) * (Math.PI * 2 - 1); return [x + Math.cos(a) * r, y - Math.sin(a) * r]; }, inner = (k: number): Spot => { const [ox, oy] = outer(k), t = Math.sin((k / N) * Math.PI); return [ox + (x + r * 0.32 - ox) * 0.62 * t, oy + (y - oy) * 0.62 * t]; };
  return Array.from({ length: N }, (_, k) => [outer(k), inner(k), outer(k + 1), outer(k + 1), inner(k), inner(k + 1)]).flat();
};
const STARS: readonly Spot[] = [[-0.2, 0.86], [-0.1, 0.72], [0.01, 0.8], [0.1, 0.65], [0.21, 0.73], [0.16, 0.9]];

/** Gibão de couro cruzado por correias, um ombro só de aço, braçadeiras e botas leves. O que clareia é pouco e tem função. */
function wear(t: Tailor): void {
  const v = (...xy: readonly (readonly [number, number])[]) => xy.map(([x, y]) => new Vector2(x, y));
  t.skirt('tunica', 0.05, 0.6, { gap: 0.12 });
  t.skirt('friso', 0.6, 0.645, { gap: 0.12 });
  // Faixa de pano na cintura, com dois cintos por cima: um reto e um caído de lado, onde vai o que ele usa.
  t.band({ material: 'capa-noite', center: new Vector3(0, 1.065, 0), normal: up, width: 0.1, lift: 0.018, reach: 0.3 });
  t.band({ material: 'correia', center: new Vector3(0, 1.035, 0), normal: up, width: 0.036, lift: 0.032, reach: 0.3 });
  t.band({ material: 'correia', center: new Vector3(0, 0.97, 0), normal: new Vector3(0.24, 1, 0).normalize(), width: 0.04, lift: 0.045, reach: 0.34 });
  t.rigid('DEF-hips', 'friso', box(0, 1.035, 0.168, 0.05, 0.055, 0.026), box(-0.07, 0.988, 0.186, 0.046, 0.05, 0.024));
  t.rigid('DEF-hips', 'livro', box(0.232, 0.88, 0.05, 0.05, 0.15, 0.115));
  t.rigid('DEF-hips', 'friso', box(0.26, 0.88, 0.05, 0.012, 0.05, 0.05), box(0.232, 0.95, 0.05, 0.056, 0.014, 0.12), box(0.232, 0.81, 0.05, 0.056, 0.014, 0.12));
  t.rigid('DEF-hips', 'correia', ball(-0.212, 0.985, 0.045, 0.038, 0.055, 0.05));
  // Dois frascos de luar no cinto.
  for (const [x, z] of [[-0.17, 0.14], [-0.12, 0.17]] as const) t.rigid('DEF-hips', 'lua', ball(x, 0.93, z, 0.02, 0.034, 0.02));
  // Correias cruzadas no peito, presas por um medalhão com a lua acesa.
  for (const s of [-1, 1]) t.band({ material: 'correia', center: new Vector3(0, 1.27, 0), normal: new Vector3(s * 0.72, 1, 0).normalize(), width: 0.042, lift: 0.024, reach: 0.34 });
  t.rigid('DEF-spine003', 'placa', new CylinderGeometry(0.076, 0.082, 0.026, 16).deleteAttribute('uv').rotateX(Math.PI / 2).translate(0, 1.275, 0.158));
  t.rigid('DEF-spine003', 'friso', new TorusGeometry(0.08, 0.011, 5, 18).deleteAttribute('uv').translate(0, 1.275, 0.168));
  const moon = crescent(v([0.02, 0.075], [-0.085, 0.07], [-0.085, -0.07], [0.02, -0.075]), v([0.02, 0.075], [-0.035, 0.045], [-0.035, -0.045], [0.02, -0.075]), 0.05, 10, 0.4);
  for (const g of [moon.body, moon.edge]) t.rigid('DEF-spine003', 'lua', g.scale(0.8, 0.8, 1).translate(0.016, 1.275, 0.175));
  // Fechos do gibão, descendo do medalhão.
  for (const [i, y] of [1.175, 1.135].entries()) t.rigid(i ? 'DEF-spine001' : 'DEF-spine002', 'friso', box(0, y, 0.146, 0.05, 0.014, 0.022));
  // Lenço enrolado no pescoço, por cima da gola da capa, com um broche.
  t.rigid('DEF-spine003', 'capa-noite', ball(0, 1.46, -0.12, 0.145, 0.085, 0.09), new TorusGeometry(0.1, 0.042, 7, 18).deleteAttribute('uv').rotateX(Math.PI / 2 + 0.24).translate(0, 1.485, 0.004), new TorusGeometry(0.112, 0.032, 7, 18).deleteAttribute('uv').rotateX(Math.PI / 2 + 0.42).translate(0, 1.44, 0.016));
  t.rigid('DEF-spine003', 'friso', new CylinderGeometry(0.026, 0.026, 0.024, 8).deleteAttribute('uv').rotateX(Math.PI / 2 - 0.3).translate(0.06, 1.425, 0.142));
  for (const side of ['L', 'R'] as const) {
    const s = side === 'L' ? 1 : -1, shoulder = t.joint(`DEF-upper_arm${side}`), shin = t.joint(`DEF-shin${side}`), foot = t.joint(`DEF-foot${side}`), thigh = t.joint(`DEF-thigh${side}`), arm = t.joint(`DEF-forearm${side}`), hand = t.joint(`DEF-hand${side}`), along = hand.clone().sub(arm).normalize(), bone = `DEF-upper_arm${side}`;
    if (s > 0) {
      // Só o ombro esquerdo tem aço, com uma lua fina em pé. O direito fica livre para a foice.
      for (const [away, r] of [[0.13, 0.092], [0.05, 0.116]] as const) {
        const size = [0.9, 1, 1.08] as const;
        t.rigid(bone, 'placa', dome(shoulder.x + away, shoulder.y - 0.006, shoulder.z, r, size));
        t.rigid(bone, 'friso', rim(shoulder.x + away, shoulder.y - 0.006, shoulder.z, r, size));
      }
      const fin = crescent(v([0.08, 0.13], [-0.055, 0.1], [-0.055, -0.04], [0.07, -0.05]), v([0.08, 0.13], [0, 0.08], [0, -0.02], [0.07, -0.05]), 0.024, 10, 0.4);
      for (const g of [fin.body, fin.edge]) t.rigid(bone, 'friso', g.rotateY(-0.35).translate(shoulder.x + 0.05, shoulder.y + 0.125, shoulder.z + 0.01));
    } else {
      t.rigid(bone, 'couro', dome(shoulder.x + s * 0.03, shoulder.y - 0.006, shoulder.z, 0.094, [0.95, 1, 1.05]));
      t.rigid(bone, 'correia', rim(shoulder.x + s * 0.03, shoulder.y - 0.006, shoulder.z, 0.094, [0.95, 1, 1.05]));
    }
    // Braçadeira: uma chapa fina no dorso, presa por três correias.
    t.rigid(`DEF-forearm${side}`, 'placa', feather(new Vector3(hand.x - s * 0.02, hand.y + 0.04, hand.z), new Vector3(-s, 0.1, 0), up, 0.24, 0.085, 0.022));
    for (const k of [0.3, 0.6, 0.92]) t.band({ material: 'correia', center: arm.clone().lerp(hand, k), normal: along, width: 0.024, lift: 0.02, reach: 0.12 });
    t.band({ material: 'friso', center: shoulder.clone().lerp(arm, 0.72), normal: arm.clone().sub(shoulder).normalize(), width: 0.026, lift: 0.014, reach: 0.12 });
    // Coxa: na esquerda duas correias com uma bolsinha; na direita, uma.
    for (const k of s > 0 ? [0.5, 0.68] : [0.6]) t.band({ material: 'correia', center: thigh.clone().lerp(shin, k), normal: up, width: 0.026, lift: 0.016, reach: 0.16 });
    if (s > 0) t.rigid(`DEF-thigh${side}`, 'couro', box(thigh.x + 0.095, thigh.y + (shin.y - thigh.y) * 0.6, thigh.z + 0.03, 0.045, 0.085, 0.075));
    // Joelheira pequena, canela protegida só na frente e o cano dobrado da bota.
    t.rigid(`DEF-shin${side}`, 'friso', ball(shin.x, shin.y + 0.01, shin.z + 0.048, 0.044, 0.05, 0.036));
    t.rigid(`DEF-shin${side}`, 'placa', feather(new Vector3(shin.x, shin.y - 0.05, shin.z + 0.068), new Vector3(0, -1, 0.01), new Vector3(0, 0, 1), 0.26, 0.07, 0.022));
    for (const [k, w, m] of [[0.17, 0.045, 'correia'], [0.5, 0.022, 'correia'], [0.78, 0.022, 'correia']] as const) t.band({ material: m, center: shin.clone().lerp(foot, k), normal: up, width: w, lift: 0.018, reach: 0.12 });
  }
  // Elmo fechado: calota, nuca em lâminas, viseira em bico, e a fresta com o luar dentro.
  const H = 'DEF-head';
  t.rigid(H, 'placa', dome(0, 1.705, -0.006, 0.13, [0.93, 1.15, 1.06], 0.56), new CylinderGeometry(0.119, 0.112, 0.1, 16, 1, true).deleteAttribute('uv').scale(1, 1, 1.05).translate(0, 1.64, -0.006),
    new CylinderGeometry(0.113, 0.138, 0.055, 16, 1, true).deleteAttribute('uv').scale(1, 1, 1.06).translate(0, 1.572, -0.008));
  t.rigid(H, 'placa', visor([[1.7, 0.137, 0.034], [1.665, 0.136, 0.085], [1.63, 0.13, 0.062], [1.575, 0.118, 0.012]]));
  t.rigid(H, 'fresta', visor([[1.782, 0.128, 0.014], [1.695, 0.13, 0.022]], 1.2));
  for (const s of [-1, 1]) t.rigid(H, 'olhos', new CylinderGeometry(0.138, 0.14, 0.05, 5, 1, true, s * 0.44 - 0.3, 0.6).deleteAttribute('uv').scale(0.98, 1, 1.12).translate(0, 1.737, 0.012));
  t.rigid(H, 'friso', visor([[1.812, 0.122, 0.01], [1.782, 0.13, 0.012]], 1.5), visor([[1.702, 0.141, 0.038], [1.684, 0.141, 0.056]], 1.42));
  // Respiros da viseira, só de um lado, como nos elmos de justa.
  for (const [i, x] of [0.05, 0.082].entries()) t.rigid(H, 'fresta', box(x, 1.655 - i * 0.004, 0.168 - i * 0.026, 0.014, 0.034, 0.03));
  for (const s of [-1, 1]) t.rigid(H, 'friso', new CylinderGeometry(0.03, 0.03, 0.028, 10).deleteAttribute('uv').rotateZ(Math.PI / 2).translate(s * 0.127, 1.735, 0.0));
  // Crista de prata da testa à nuca, com o pé do penacho.
  t.rigid(H, 'friso', new TorusGeometry(0.143, 0.014, 5, 18, Math.PI * 0.86).deleteAttribute('uv').rotateY(-Math.PI / 2).rotateX(-0.12).scale(1.1, 1.05, 1).translate(0, 1.705, -0.006), new CylinderGeometry(0.026, 0.04, 0.05, 8).deleteAttribute('uv').rotateX(0.2).translate(0, 1.845, 0.045));
}

export const REAPER: Outfit = {
  materials: {
    penacho: { glyphs: '%#&8SsJ}{"~', color: '#6f86d8', ink: [0.45, 1], variety: 0.35, contour: 0.9, crease: 0.15, glow: 0.15 },
    'penacho-luz': { glyphs: '%#&8SsJ}{"~', color: '#4a86ff', core: '#cfe2ff', ink: [0.55, 1], variety: 0.35, contour: 0.7, crease: 0.1, glow: 0.8 },
    'penacho-ponta': { glyphs: '*&8xo+', color: '#5b9cff', core: '#f1f7ff', ink: [0.7, 1], variety: 0.5, contour: 0.4, crease: 0, glow: 1.7 },
    olhos: { glyphs: '@#', color: '#a9ccff', core: '#ffffff', ink: [1, 1], variety: 0, contour: 0, crease: 0, glow: 2.4 },
    fresta: { glyphs: '#@', color: '#1d1b28', ink: [0.4, 0.8], variety: 0, contour: 0, crease: 0 },
    livro: { glyphs: '#%HX8=+', color: '#7c4f6a', ink: [0.45, 1], variety: 0.1, contour: 0.8, crease: 0.3 },
    bordado: { glyphs: '*+oX8', color: '#c9dcff', core: '#ffffff', ink: [0.7, 1], variety: 0.1, contour: 0, crease: 0, glow: 0.45 },
    // Aço escuro: o claro é dos frisos, e é a diferença entre os dois que desenha a armadura.
    placa: { glyphs: '@8%#0S$oxs=+', color: '#a3a8ba', ink: [0.36, 1], gamma: 0.95, variety: 0.15, contour: 1, crease: 0.2 },
    friso: { glyphs: '@8%#0o=+', color: '#f2ead8', ink: [0.72, 1], variety: 0.1, contour: 0, crease: 0 },
    // Couro azulado e escuro no corpo; o das correias e botas é quente. É essa diferença que separa as peças de longe.
    gibao: { glyphs: '@#%&8DBXaos=+:', color: '#58607c', ink: [0.34, 0.92], variety: 0.3, contour: 1, crease: 0.25 },
    calca: { glyphs: '#%&8XZxs=+:', color: '#454a60', ink: [0.3, 0.8], variety: 0.3, crease: 0.25 },
    couro: { glyphs: '@#%&8DBX=+', color: '#6e5a56', ink: [0.4, 0.95], variety: 0.3, crease: 0.3 },
    correia: { glyphs: '#%&8X=+', color: '#a8876a', ink: [0.5, 1], variety: 0.1, contour: 0, crease: 0 },
    tunica: { glyphs: '8&%S$B3Z5Xaxos=+:', color: '#3f4a80', ink: [0.32, 0.85], variety: 0.3, crease: 0.3 },
    'capa-noite': { glyphs: '8&%S$B3Z5Xaxos=+:', color: '#414e8c', ink: [0.32, 0.9], variety: 0.3, crease: 0.4 },
    // Para baixo o pano vira luz, em três passos.
    'capa-luz': { glyphs: '8&%S$B3Z5Xaxos=+:', color: '#3f64d6', ink: [0.42, 1], variety: 0.3, contour: 0.6, crease: 0.2, glow: 0.4 },
    'capa-brasa': { glyphs: '8&%X*+oxs=', color: '#3f7dff', core: '#a9ccff', ink: [0.55, 1], variety: 0.4, contour: 0, crease: 0, glow: 1 },
    'barra-luz': { glyphs: '*+xo8&', color: '#4f94ff', core: '#eef6ff', ink: [0.7, 1], variety: 0.6, contour: 0, crease: 0, glow: 1.8 },
    lua: { glyphs: '@8&*0', color: BLUE_MOON, core: '#f3f8ff', ink: [0.85, 1], variety: 0.1, contour: 0, crease: 0, glow: 1.6 },
  },
  garment(bone, x, y) {
    if (/head/.test(bone)) return 'fresta'; // dentro do elmo
    if (/neck|shoulder|spine/.test(bone)) return 'gibao';
    if (/upper_arm|forearm/.test(bone)) return Math.abs(x) < 0.45 ? 'gibao' : 'couro';
    if (/hand|f_|thumb/.test(bone)) return 'couro';
    if (/hips/.test(bone)) return 'tunica';
    if (/thigh/.test(bone)) return 'calca';
    return y > 0.46 ? 'calca' : 'couro';
  },
  ease: { gibao: 0.012, couro: 0.014, calca: 0.006, tunica: 0.012 },
  shape(at, bone) {
    // A cabeça encolhe para caber no elmo.
    if (/head/.test(bone)) { at.x *= 0.82; at.z = at.z * 0.72 - 0.004; at.y = 1.6 + (at.y - 1.6) * 0.86; }
    // Enxuto: ombros largos, cintura fina.
    const waist = Math.exp(-(((at.y - 1.08) / 0.1) ** 2));
    if (/spine|hips/.test(bone)) { at.x *= 1 - 0.1 * waist; at.z *= 1 - 0.08 * waist; }
  },
  wear,
  cape: { cloth: 'capa-noite', trim: ['capa-luz', 'capa-brasa', 'barra-luz'], length: 1.42, width: 1.5, away: 0.05, ragged: 0.09,
    stitch: [{ material: 'bordado', triangles: [...moonOn([-0.01, 0.4], 0.15), ...STARS.flatMap((p, i) => star(p, i % 2 ? 0.026 : 0.034)), ...STARS.slice(1).flatMap((p, i) => thread(STARS[i]!, p))].map(([x, y]) => [x / 0.31, y / 1.2] as const) }],
  },
  plume: {
    material: ['penacho', 'penacho-luz', 'penacho-ponta'],
    // Crina cheia: nasce ao longo da crista, sobe pouco e cai pela nuca até o meio das costas.
    points: [[1.84, 0.05], [1.905, 0.0], [1.93, -0.08], [1.9, -0.17], [1.81, -0.235], [1.69, -0.265], [1.56, -0.285], [1.43, -0.3]].map(([y, z]) => new Vector3(0, y!, z!)),
    radius: (t) => 0.02 + 0.062 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)) ** 0.7,
  },
};
