/** O ceifador, nosso personagem: elmo fechado de cavaleiro com penacho, e do pescoço para baixo couro e pano, para correr. A barra da capa, a ponta do penacho e a foice se desfazem em luz azul. */
import { type BufferGeometry, CylinderGeometry, TorusGeometry, Vector2, Vector3 } from 'three';
import { BLUE_MOON, crescent } from './scythe';
import { ball, box, dome, feather, type Outfit, patch, type Ring, rim, shell, type Tailor } from './tailor';

const up = new Vector3(0, 1, 0);

/** O elmo é maior que a cabeça de verdade, a partir do pescoço: visto de cima e de longe, é dele que se precisa saber onde começa e onde acaba. */
const HEAD = 1.2, NECK = 1.545;
const grow = <G extends BufferGeometry>(g: G): G => g.translate(0, -NECK, 0).scale(HEAD, HEAD, HEAD).translate(0, NECK + 0.012, 0) as G;

/** Bordado da capa, em metros: do meio das costas para os lados e da nuca para a barra. */
type Spot = readonly [number, number];
const star = ([x, y]: Spot, r: number): Spot[] => [[x - r, y], [x, y - r], [x + r, y], [x + r, y], [x, y + r], [x - r, y]];
/** Linha em quatro pedaços, para acompanhar as dobras do pano. */
const thread = (from: Spot, to: Spot, w = 0.008): Spot[] => {
  const dx = to[0] - from[0], dy = to[1] - from[1], l = Math.hypot(dx, dy), at = (k: number, s: number): Spot => [from[0] + (dx * k) / 4 - (dy / l) * w * s, from[1] + (dy * k) / 4 + (dx / l) * w * s];
  return [0, 1, 2, 3].flatMap((k) => [at(k, 1), at(k, -1), at(k + 1, 1), at(k + 1, 1), at(k, -1), at(k + 1, -1)]);
};
const STARS: readonly Spot[] = [[-0.2, 0.86], [-0.1, 0.72], [0.01, 0.8], [0.1, 0.65], [0.21, 0.73], [0.16, 0.9]];

/** Gibão de couro cruzado por correias, um ombro só de aço, braçadeiras e botas leves. O que clareia é pouco e tem função. */
export const wearReaper = (hem: number) => (t: Tailor): void => {
  const v = (...xy: readonly (readonly [number, number])[]) => xy.map(([x, y]) => new Vector2(x, y));
  // `hem` é até onde a túnica desce na coxa, de 0 (quadril) a 1 (joelho).
  t.skirt('tunica', 0.05, hem, { gap: 0.12 });
  t.skirt('friso', hem, hem + 0.045, { gap: 0.12 });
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
  // Lenço enrolado no pescoço, por cima da gola da capa, com um broche. É quase preto: separa a cabeça do corpo.
  t.rigid('DEF-spine003', 'gola', ball(0, 1.46, -0.12, 0.145, 0.085, 0.09), new TorusGeometry(0.1, 0.042, 7, 18).deleteAttribute('uv').rotateX(Math.PI / 2 + 0.24).translate(0, 1.485, 0.004), new TorusGeometry(0.112, 0.032, 7, 18).deleteAttribute('uv').rotateX(Math.PI / 2 + 0.42).translate(0, 1.44, 0.016));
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
  // Elmo aberto em T: aço em volta, sombra no rosto e dois olhos acesos. As faces se fecham em ponta no queixo.
  const head = (material: string, ...pieces: BufferGeometry[]) => t.rigid('DEF-head', material, ...pieces.map(grow));
  head('elmo', shell(HELM));
  head('fresta', patch(HELM, [[1.61, -0.06, 0.06], [1.66, -0.12, 0.12], [1.72, -0.19, 0.19], [1.735, -0.84, 0.84], [1.77, -1.02, 1.02], [1.81, -0.96, 0.96], [1.828, -0.5, 0.5]]));
  for (const s of [-1, 1]) head('olhos', patch(HELM, [[1.752, s * 0.4, s * 0.6], [1.772, s * 0.24, s * 0.8], [1.792, s * 0.3, s * 0.9], [1.806, s * 0.66, s * 0.88]].map(([y, a, b]) => [y!, Math.min(a!, b!), Math.max(a!, b!)] as const), 0.009));
};
/** Os anéis do elmo, do pescoço ao alto. */
const HELM: readonly Ring[] = [[1.55, 0.066, 0.08, 0.02], [1.58, 0.082, 0.104, 0.034], [1.64, 0.1, 0.12, 0.036], [1.7, 0.114, 0.128, 0.026], [1.76, 0.12, 0.13, 0.014], [1.81, 0.116, 0.12, 0.008], [1.85, 0.096, 0.096, 0.004], [1.88, 0.062, 0.06, 0], [1.9, 0.012, 0.012, 0]];

/**
 * Cada peça usa dois ou três glifos de densidade bem separada, da mesma família, e sem sorteio: metal em `o 8`, pano em `x X`,
 * couro em `x #`. Assim a letra só muda quando a luz muda de verdade, e quem separa as peças é a cor. Com glifos de densidade
 * parecida (`+` e `=`, ou `8`, `@` e `0`), vizinhas iguais trocavam de letra à toa e o corpo virava ruído.
 */
export const REAPER: Outfit = {
  materials: {
    penacho: { glyphs: 'xX8', color: '#6f86d8', ink: [0.45, 1], variety: 0, contour: 0.9, crease: 0.15, glow: 0.15 },
    'penacho-luz': { glyphs: 'X8', color: '#4a86ff', core: '#cfe2ff', ink: [0.55, 1], variety: 0, contour: 0.7, crease: 0.1, glow: 0.8 },
    'penacho-ponta': { glyphs: 'o8', color: '#5b9cff', core: '#f1f7ff', ink: [0.7, 1], variety: 0, contour: 0.4, crease: 0, glow: 1.7 },
    olhos: { glyphs: '=8', color: '#1f7dff', core: '#4fb4ff', ink: [1, 1], variety: 0, contour: 0, crease: 0, glow: 1.9 },
    // O elmo é a peça mais clara dele, e guarda um pouco de luz própria para não azular de noite.
    elmo: { glyphs: '=o8', color: '#e6e6ee', core: '#fffaf0', ink: [0.52, 1], gamma: 1, variety: 0, contour: 1, crease: 0.1, glow: 0.16 },
    gola: { glyphs: '.+', color: '#2a2f4a', ink: [0.16, 0.5], variety: 0, contour: 0.3, crease: 0 },
    fresta: { glyphs: '.:', color: '#15141f', ink: [0.1, 0.35], variety: 0, contour: 0, crease: 0 },
    livro: { glyphs: '=x#', color: '#7c4f6a', ink: [0.45, 1], variety: 0, contour: 0.8, crease: 0.3 },
    bordado: { glyphs: '.*', color: '#c9dcff', core: '#ffffff', ink: [0.7, 1], variety: 0, contour: 0, crease: 0, glow: 0.45 },
    // Aço escuro: o claro é dos frisos, e é a diferença entre os dois que desenha a armadura.
    placa: { glyphs: '=o8', color: '#a3a8ba', ink: [0.36, 1], gamma: 0.95, variety: 0, contour: 1, crease: 0.2 },
    friso: { glyphs: '=8', color: '#f2ead8', ink: [0.72, 1], variety: 0, contour: 0, crease: 0 },
    // Couro azulado e escuro no corpo; o das correias e botas é quente. É essa diferença que separa as peças de longe.
    gibao: { glyphs: '+xX', color: '#525a78', ink: [0.24, 0.74], variety: 0, contour: 1, crease: 0.25 },
    calca: { glyphs: '+xX', color: '#454a60', ink: [0.3, 0.8], variety: 0, crease: 0.25 },
    couro: { glyphs: '=x#', color: '#6e5a56', ink: [0.4, 0.95], variety: 0, crease: 0.3 },
    correia: { glyphs: '+#', color: '#a8876a', ink: [0.5, 1], variety: 0, contour: 0, crease: 0 },
    tunica: { glyphs: '+xX', color: '#3f4a80', ink: [0.26, 0.74], variety: 0, crease: 0.3 },
    'capa-noite': { glyphs: '+xX', color: '#414e8c', ink: [0.32, 0.9], variety: 0, crease: 0.4 },
    // Para baixo o pano vira luz, em três passos.
    'capa-luz': { glyphs: 'xX8', color: '#3f64d6', ink: [0.42, 1], variety: 0, contour: 0.6, crease: 0.2, glow: 0.4 },
    'capa-brasa': { glyphs: 'X8', color: '#3f7dff', core: '#a9ccff', ink: [0.55, 1], variety: 0, contour: 0, crease: 0, glow: 1 },
    'barra-luz': { glyphs: 'o8', color: '#4f94ff', core: '#eef6ff', ink: [0.7, 1], variety: 0, contour: 0, crease: 0, glow: 1.8 },
    lua: { glyphs: '08', color: BLUE_MOON, core: '#f3f8ff', ink: [0.85, 1], variety: 0, contour: 0, crease: 0, glow: 1.6 },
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
  wear: wearReaper(0.6),
  cape: { cloth: 'capa-noite', trim: ['capa-luz', 'capa-brasa', 'barra-luz'], length: 1.42, width: 1.5, away: 0.05, ragged: 0.09,
    stitch: [{ material: 'bordado', triangles: [...STARS.flatMap((p, i) => star(p, i % 2 ? 0.026 : 0.034)), ...STARS.slice(1).flatMap((p, i) => thread(STARS[i]!, p))].map(([x, y]) => [x / 0.31, y / 1.2] as const) }],
  },
  plume: {
    material: ['penacho', 'penacho-luz', 'penacho-ponta'],
    // Crista de crina: nasce na testa, corre pelo alto do elmo e cai pelas costas. De frente é um risco no meio da cabeça, não uma antena.
    points: [[1.87, 0.1], [1.945, 0.05], [1.985, -0.05], [1.975, -0.16], [1.91, -0.26], [1.8, -0.335], [1.66, -0.38], [1.5, -0.4]].map(([y, z]) => new Vector3(0, y!, z!)),
    radius: (t) => 0.02 + 0.066 * Math.sin(Math.PI * Math.min(1, t * 0.98)) ** 0.8,
  },
};
