/** A valquíria: chefe da arena. Armadura de prata, manto vermelho, asas no elmo e nos ombros e um machado de gelo. */
import { type AnimationClip, type BufferGeometry, CylinderGeometry, Group, type Object3D, OctahedronGeometry, PointLight, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { part } from './lamps';
import { choreographer, type Stance } from './moves';
import { chop, crescent, type Strike, sweep } from './scythe';
import { ball, dome, feather, type Outfit, rim, type Tailor, visor, wing } from './tailor';

/** Quantas vezes maior que uma pessoa: uns 6,2 m do chão ao topo do elmo, de pé. */
export const GIANT = 3.4;
export const ICE = '#6fd8ff';
const up = new Vector3(0, 1, 0);

/** Esguia: armadura justa, poucas peças, asas rentes ao corpo. O tamanho dela vem da altura, do manto e do cabelo. */
function wear(t: Tailor): void {
  // Vestido comprido, aberto na frente, com a malha de prata curta por cima.
  t.skirt('manto', 0.05, 1.42, { lift: -0.012, gap: 0.15, flare: 0.85 });
  t.skirt('barra-manto', 1.42, 1.48, { lift: -0.01, gap: 0.15, flare: 0.85 });
  t.skirt('malha-prata', 0.05, 0.5, { lift: 0.01, gap: 0.16, flare: 0.8 });
  t.skirt('ouro-branco', 0.5, 0.55, { lift: 0.014, gap: 0.16, flare: 0.8 });
  // Uma placa fina em cada quadril, em forma de pena.
  for (const s of [-1, 1]) for (const [i, turn] of [0.35, 1.0].entries()) {
    const out = new Vector3(s * Math.sin(turn + 0.55), 0.12, Math.cos(turn + 0.55)).normalize();
    t.rigid('DEF-hips', 'prata', feather(new Vector3(out.x * 0.185, 1.0, out.z * 0.165), new Vector3(out.x * 0.24, -1, out.z * 0.24), out, 0.3 - 0.03 * i, 0.12, 0.016));
  }
  t.band({ material: 'ouro-branco', center: new Vector3(0, 1.04, 0), normal: new Vector3(-0.12, 1, 0).normalize(), width: 0.034, lift: 0.022, reach: 0.3 });
  t.rigid('DEF-hips', 'gelo', new OctahedronGeometry(0.034, 0).deleteAttribute('uv').scale(1, 1.5, 0.7).translate(0, 1.03, 0.15));
  // Peitoral justo: um friso que desce do pescoço e abre em penas cinzeladas.
  for (const s of [-1, 1]) for (const [i, y] of [1.37, 1.33, 1.29].entries()) t.rigid('DEF-spine003', 'ouro-branco', feather(new Vector3(s * 0.012, y - 0.02, 0.146 - i * 0.004), new Vector3(s, 0.7 - i * 0.2, -0.5), new Vector3(s * 0.3, 0.2, 1), 0.12 - i * 0.014, 0.022, 0.018));
  t.rigid('DEF-spine003', 'ouro-branco', feather(new Vector3(0, 1.3, 0.145), new Vector3(0, -1, -0.04), new Vector3(0, 0, 1), 0.17, 0.026, 0.02));
  t.rigid('DEF-spine003', 'manto', ball(0, 1.455, -0.11, 0.15, 0.08, 0.085));
  t.rigid('DEF-spine003', 'prata', new CylinderGeometry(0.066, 0.1, 0.08, 14, 1, true).deleteAttribute('uv').rotateX(0.16).translate(0, 1.49, -0.004));
  for (const side of ['L', 'R'] as const) {
    const s = side === 'L' ? 1 : -1, shoulder = t.joint(`DEF-upper_arm${side}`), shin = t.joint(`DEF-shin${side}`), foot = t.joint(`DEF-foot${side}`), arm = t.joint(`DEF-forearm${side}`), hand = t.joint(`DEF-hand${side}`), along = hand.clone().sub(arm).normalize(), bone = `DEF-upper_arm${side}`;
    for (const [away, r] of [[0.1, 0.076], [0.03, 0.094]] as const) {
      const size = [0.95, 1, 1.02] as const;
      t.rigid(bone, 'prata', dome(shoulder.x + s * away, shoulder.y - 0.008, shoulder.z, r, size));
      t.rigid(bone, 'ouro-branco', rim(shoulder.x + s * away, shoulder.y - 0.008, shoulder.z, r, size));
    }
    // Asa pequena, dobrada para trás por cima da ombreira. Sai da clavícula: não balança com o braço.
    const root = new Vector3(shoulder.x + s * 0.0, shoulder.y + 0.055, shoulder.z - 0.035), front = new Vector3(s * 0.35, 1, 0.25).normalize();
    t.rigid(`DEF-shoulder${side}`, 'asa', ...wing(root, new Vector3(s * 0.8, -0.42, -0.35), new Vector3(s * 0.3, -0.2, -1), front, [0.12, 0.19], 4, 0.05));
    for (const [k, w, lift] of [[0.2, 0.022, 0.016], [0.94, 0.03, 0.018]] as const) t.band({ material: 'ouro-branco', center: arm.clone().lerp(hand, k), normal: along, width: w, lift, reach: 0.12 });
    t.rigid(`DEF-shin${side}`, 'prata', feather(new Vector3(shin.x, shin.y - 0.03, shin.z + 0.062), up, new Vector3(0, 0, 1), 0.13, 0.07, 0.024));
    t.band({ material: 'ouro-branco', center: shin.clone().lerp(foot, 0.86), normal: up, width: 0.024, lift: 0.014, reach: 0.12 });
    // Asa do elmo: rente à cabeça, varrida para trás e para baixo. Vista de cima, o que aponta para trás parece subir.
    const temple = new Vector3(s * 0.106, 1.72, 0.03), out = new Vector3(s, 0.25, 0.1).normalize();
    t.rigid('DEF-head', 'asa', ...wing(temple, new Vector3(s * 0.12, -0.75, -0.7), new Vector3(s * 0.22, 0.02, -1), out, [0.12, 0.22], 4, 0.046));
    t.rigid('DEF-head', 'ouro-branco', new CylinderGeometry(0.022, 0.022, 0.024, 9).deleteAttribute('uv').rotateZ(Math.PI / 2).translate(s * 0.115, 1.722, 0.03));
  }
  // Elmo liso que cobre os olhos e desce em ponta no nariz; boca e queixo ficam à mostra.
  const H = 'DEF-head';
  t.rigid(H, 'prata', dome(0, 1.705, -0.006, 0.12, [0.93, 1.1, 1.05], 0.54), visor([[1.76, 0.121, 0.006], [1.715, 0.126, 0.026], [1.672, 0.119, 0.03]], 1.15));
  t.rigid(H, 'ouro-branco', visor([[1.775, 0.121, 0.012], [1.757, 0.124, 0.02]], 1.3), feather(new Vector3(0, 1.665, 0.152), new Vector3(0, 1, -0.16), new Vector3(0, 0.2, 1), 0.17, 0.022, 0.02));
  t.rigid(H, 'olho-gelo', new OctahedronGeometry(0.02, 0).deleteAttribute('uv').scale(1, 1.6, 0.8).translate(0, 1.792, 0.112));
}

export const VALKYRIE: Outfit = {
  materials: {
    'pele-clara': { glyphs: '0Oo8Q9Cesc=~', color: '#e6c4ac', ink: [0.5, 1], gamma: 0.9, variety: 0.2, crease: 0.4 },
    // Prata polida: vai do escuro ao branco mais depressa que o aço do ceifador.
    prata: { glyphs: '@8%#0S$oxs=+:', color: '#e4ecfb', ink: [0.4, 1], gamma: 0.92, variety: 0.15, contour: 1, crease: 0.45 },
    'ouro-branco': { glyphs: '@8%#0o=+', color: '#ffdf8e', ink: [0.75, 1], variety: 0.1, contour: 0, crease: 0, glow: 0.2 },
    'malha-prata': { glyphs: '8&@0QOoec=~:', color: '#a9b0bc', ink: [0.36, 0.92], variety: 0.5, crease: 0.2 },
    asa: { glyphs: '8%#HX$oxs=+~', color: '#f4f8ff', ink: [0.55, 1], variety: 0.1, contour: 1, crease: 0.7 },
    // A noite azul apaga vermelho: um pouco de luz própria o mantém vivo longe do fogo.
    manto: { glyphs: '8&%S$B3Z5Xaxos=+:', color: '#e01f30', ink: [0.44, 1], variety: 0.3, crease: 0.4, glow: 0.16 },
    'barra-manto': { glyphs: '#%&8X=+', color: '#ffc65c', ink: [0.6, 1], variety: 0.1, contour: 0, crease: 0, glow: 0.22 },
    // Louro quase branco: ao vento, é a linha clara contra o vermelho do manto.
    cabeleira: { glyphs: '%#&8SsJ}{"~', color: '#ffd9a8', ink: [0.52, 1], variety: 0.3, contour: 0.9, crease: 0.2, glow: 0.16 },
    'olho-gelo': { glyphs: '#@', color: ICE, core: '#ffffff', ink: [0.9, 1], variety: 0, contour: 0, crease: 0, glow: 1.6 },
    gelo: { glyphs: '@#%&8X*+', color: '#22aef5', core: '#d9f7ff', ink: [0.75, 1], variety: 0.3, contour: 1, crease: 0.55, glow: 1.1 },
    'fio-gelo': { glyphs: '@#8&*o+', color: ICE, core: '#ffffff', ink: [0.85, 1], variety: 0.2, contour: 0.9, crease: 0, glow: 1.7 },
    'cabo-machado': { glyphs: '#%HX=+', color: '#8b8fa0', ink: [0.45, 1], variety: 0.1, contour: 0.6, crease: 0 },
  },
  garment(bone, x, y, z) {
    if (/head/.test(bone)) return z < -0.02 || y > 1.7 ? 'cabeleira' : 'pele-clara';
    if (/neck/.test(bone)) return y > 1.55 ? 'pele-clara' : 'malha-prata';
    if (/shoulder|upper_arm|forearm/.test(bone)) return Math.abs(x) < 0.17 ? 'prata' : Math.abs(x) < 0.48 ? 'malha-prata' : 'prata';
    if (/hand|f_|thumb/.test(bone)) return 'prata';
    if (/spine/.test(bone)) return y > 1.12 ? 'prata' : 'malha-prata';
    if (/hips/.test(bone)) return 'malha-prata';
    if (/thigh/.test(bone)) return y > 0.62 ? 'malha-prata' : 'prata';
    return 'prata';
  },
  ease: { prata: 0.008, 'malha-prata': 0.002, cabeleira: 0 },
  shape(at, bone) {
    const bell = (x: number, wide: number) => Math.exp(-((x / wide) ** 2));
    if (/head/.test(bone)) { at.x *= 0.9; at.z *= 0.9; }
    if (/spine|hips/.test(bone) || (/shoulder/.test(bone) && Math.abs(at.x) < 0.17)) {
      at.x *= 0.95 - 0.19 * bell(at.y - 1.1, 0.09) - 0.05 * bell(at.y - 1.4, 0.1) + 0.08 * bell(at.y - 0.93, 0.08);
      at.z *= 0.94 - 0.12 * bell(at.y - 1.1, 0.09);
    }
    if (/upper_arm|forearm/.test(bone)) { at.y = 1.441 + (at.y - 1.441) * 0.76; at.z = -0.067 + (at.z + 0.067) * 0.76; }
    if (/thigh|shin/.test(bone)) { const x = Math.sign(at.x) * 0.089; at.x = x + (at.x - x) * 0.84; at.z *= 0.88; }
    if (/neck/.test(bone)) at.x *= 0.82;
  },
  wear,
  cape: { cloth: 'manto', trim: 'barra-manto', length: 1.62, width: 1.6, away: 0.1 },
  plume: {
    material: 'cabeleira', wide: 1.25,
    points: [[1.68, -0.09], [1.58, -0.17], [1.42, -0.25], [1.24, -0.32], [1.05, -0.37], [0.86, -0.4], [0.7, -0.41]].map(([y, z]) => new Vector3(0, y!, z!)),
    radius: (t) => 0.05 + 0.035 * Math.sin(Math.PI * Math.min(1, t * 1.1)) - 0.035 * t ** 3,
  },
};

export interface IceAxe { object: Group; light: PointLight; heel: Vector3; tip: Vector3 }

/** Mesmas medidas de uma pessoa: quem o aumenta é a escala da dona. O fio abre para +x. */
export function iceAxe({ intensity = 9, distance = 10 } = {}): IceAxe {
  const v = (...xy: readonly (readonly [number, number])[]) => xy.map(([x, y]) => new Vector2(x, y));
  // Duas metades de lâmina, com o fio comprido e barba para baixo; do outro lado, um bico.
  const main = crescent(v([0.04, 1.0], [0.1, 0.96], [0.1, 0.72], [0.04, 0.68]), v([0.36, 1.24], [0.62, 1.02], [0.62, 0.62], [0.3, 0.34]), 0.07, 16, 0.6), beak = crescent(v([-0.02, 0.93], [-0.12, 0.99], [-0.26, 0.96], [-0.42, 0.78]), v([-0.02, 0.76], [-0.12, 0.8], [-0.26, 0.83], [-0.42, 0.78]), 0.06, 8, 0.5);
  const shard = (x: number, y: number, z: number, r: number, h: number, tilt: number) => (new OctahedronGeometry(1, 0).deleteAttribute('uv') as BufferGeometry).scale(r, h, r).rotateZ(tilt).translate(x, y, z);
  // Lascas que cresceram em cima do ferro.
  const shards = [shard(0.02, 1.12, 0, 0.055, 0.24, -0.05), shard(0.12, 1.08, 0.02, 0.045, 0.2, -0.5), shard(-0.1, 1.04, -0.01, 0.045, 0.17, 0.55), shard(0.2, 0.84, 0.045, 0.05, 0.13, -1.1), shard(0.17, 0.82, -0.045, 0.05, 0.12, -0.7), shard(0.1, 0.6, 0.0, 0.035, 0.12, -2.5)];
  const bare = (g: BufferGeometry) => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv') as BufferGeometry, ring = (y: number, r: number, h: number) => bare(new CylinderGeometry(r, r, h, 8).translate(0, y, 0));
  // Quase branca: com a cor do gelo, a prata dela virava ciano e o dourado, verde.
  const light = new PointLight('#cfe6ff', intensity, distance, 1.3);
  light.position.set(0.35, 0.85, 0);
  const object = new Group().add(
    part(mergeGeometries([main.body, beak.body, ...shards]), 'gelo'), part(mergeGeometries([main.edge, beak.edge]), 'fio-gelo'),
    part(new CylinderGeometry(0.024, 0.028, 1.84, 8).translate(0, 0.02, 0), 'cabo-machado'),
    part(mergeGeometries([ring(0.68, 0.045, 0.06), ring(0.98, 0.045, 0.05), ring(0.12, 0.034, 0.05), ring(-0.32, 0.034, 0.05), bare(ball(0, -0.94, 0, 0.05, 0.06, 0.05))]), 'ouro-branco'), light,
  );
  return { object, light, heel: new Vector3(0.05, 0.7, 0), tip: new Vector3(0.6, 0.85, 0) };
}

export interface ValkyrieMoves {
  carry: AnimationClip;
  /** Da direita para a esquerda, e a volta. */
  sweep: Strike;
  back: Strike;
  /** Por cima, até fincar o machado no chão. */
  chop: Strike;
  /** Agacha, salta e cai batendo. Quem tira o corpo do chão é o jogo, entre `leave` e `from`. */
  leap: Strike & { leave: number };
  /** Machado ao alto: chama o gelo. */
  call: AnimationClip;
  /** De joelhos, apoiada no machado: derrotada. */
  kneel: AnimationClip;
}

export function valkyrieMoves(humanoid: Object3D, idle: AnimationClip, fist: AnimationClip): ValkyrieMoves {
  const clip = choreographer(humanoid, idle, fist);
  const carry: Stance = { grip: [-0.36, 1.02, 0.16], way: [-0.42, 0.82, -0.3], edge: [-0.9, -0.3, 0.3], free: [0.32, 0.92, 0.06] };
  const ready: Stance = { grip: [-0.3, 1.16, 0.3], way: [0.25, 0.9, 0.2], edge: [0.2, -0.2, 1], low: 0.44, hips: [0, -0.06, 0], left: [0.2, 0, 0.24, 0.2], right: [-0.22, 0, -0.18, -0.6] };
  const coil: Stance = { grip: [-0.44, 1.28, -0.04], ...sweep(-2.5, 0.42, 1), low: 0.44, hips: [-0.07, -0.14, -0.08], turn: [0, -0.6, 0], bend: [0, -0.7, 0], left: [0.18, 0.02, 0.3, 0.1], right: [-0.26, 0, -0.28, -0.9] };
  const through: Stance = { grip: [-0.14, 1.0, 0.53], ...sweep(-0.15, -0.22, 1), low: 0.34, hips: [0.02, -0.2, 0.12], turn: [0.14, 0.05, 0], bend: [0.2, 0, 0], left: [0.2, 0, 0.46, 0.1], right: [-0.24, 0.03, -0.34, -0.5] };
  const past: Stance = { grip: [0.34, 1.04, 0.3], ...sweep(1.95, 0.1, 1), low: 0.4, hips: [0.07, -0.16, 0.12], turn: [0.06, 0.6, 0], bend: [0.08, 0.68, 0], left: [0.2, 0, 0.48, 0.4], right: [-0.2, 0.06, -0.34, -0.1] };
  const coil2: Stance = { ...past, grip: [0.32, 1.1, 0.2], ...sweep(2.35, 0.25, -1) };
  const through2: Stance = { grip: [-0.02, 1.02, 0.53], ...sweep(0.2, -0.18, -1), low: 0.34, hips: [0, -0.2, 0.14], turn: [0.12, 0, 0], bend: [0.16, 0, 0], left: [0.22, 0.02, 0.28, 0.3], right: [-0.2, 0, 0.4, -0.1] };
  const past2: Stance = { grip: [-0.44, 1.22, 0.16], ...sweep(-1.8, 0.25, -1), low: 0.42, hips: [-0.06, -0.15, 0.12], turn: [0, -0.55, 0], bend: [0, -0.62, 0], left: [0.22, 0.06, 0.08, 0], right: [-0.2, 0, 0.42, -0.35] };
  const above: Stance = { grip: [-0.16, 1.78, 0.0], ...chop(-0.95, -0.06), low: 0.38, hips: [0, 0.0, -0.1], turn: [-0.16, -0.1, 0], bend: [-0.34, -0.1, 0], left: [0.18, 0.08, 0.24, 0], right: [-0.22, 0, -0.26, -0.6] };
  const over: Stance = { grip: [-0.1, 1.72, 0.34], ...chop(0.45), low: 0.38, hips: [0, -0.06, 0.1], turn: [0.12, 0, 0], bend: [0.14, 0, 0], left: [0.18, 0.06, 0.46, 0], right: [-0.22, 0.02, -0.3, -0.5] };
  const buried: Stance = { grip: [-0.06, 0.86, 0.62], ...chop(2.0), low: 0.42, hips: [0, -0.32, 0.2], turn: [0.4, 0, 0], bend: [0.46, 0, 0], left: [0.18, 0, 0.58, 0.05], right: [-0.2, 0.12, -0.44, -0.3] };
  const crouch: Stance = { grip: [-0.34, 1.0, 0.0], ...sweep(-2.3, -0.1, 1), low: 0.42, hips: [0, -0.4, -0.02], turn: [0.35, -0.2, 0], bend: [0.35, -0.2, 0], look: [-0.3, 0, 0], left: [0.2, 0, 0.24, 0.2], right: [-0.24, 0.04, -0.2, -0.5] };
  const flying: Stance = { ...above, hips: [0, 0.06, -0.04], left: [0.16, 0.34, 0.24, 0], right: [-0.18, 0.22, -0.4, -0.2], turn: [0.05, 0, 0] };
  const landed: Stance = { ...buried, hips: [0, -0.42, 0.16], left: [0.24, 0, 0.5, 0.2], right: [-0.26, 0.1, -0.36, -0.5] };
  const high: Stance = { grip: [-0.14, 1.88, 0.14], way: [0, 1, -0.04], edge: [0.8, 0, 0.6], low: 0.36, hips: [0, 0.03, 0], bend: [-0.24, 0, 0], look: [-0.3, 0, 0], left: [0.24, 0, 0.12, 0.3], right: [-0.24, 0, -0.1, -0.4] };
  const knee: Stance = { grip: [-0.06, 1.0, 0.4], way: [0, 1, 0.06], edge: [1, 0, 0.2], low: 0.24, hips: [0, -0.43, 0], turn: [0.22, 0, 0], bend: [0.42, 0, 0], look: [0.5, 0, 0], left: [0.18, 0, 0.34, 0.1], right: [-0.16, 0.05, -0.42, -0.1] };
  const strike = (name: string, keys: readonly (readonly [number, Stance])[], from: number, to: number): Strike => ({ clip: clip(name, keys, 30), from, to });
  return {
    carry: clip('Machado no ombro', [[0, carry]]),
    sweep: strike('Varrida', [[0, ready], [0.5, coil], [0.8, { ...coil, ...sweep(-2.65, 0.5, 1) }], [0.92, through], [1.02, past], [1.7, { ...past, hips: [0.03, -0.1, 0.05] }]], 0.84, 1.02),
    back: strike('Revés', [[0, coil2], [0.42, { ...coil2, ...sweep(2.5, 0.32, -1) }], [0.55, through2], [0.65, past2], [1.35, { ...past2, hips: [-0.02, -0.08, 0.05] }]], 0.46, 0.65),
    chop: strike('Talho', [[0, ready], [0.6, above], [0.95, { ...above, ...chop(-1.1, -0.06) }], [1.05, over], [1.14, buried], [1.8, buried], [2.2, ready]], 1.02, 1.18),
    leap: { ...strike('Salto', [[0, ready], [0.45, crouch], [0.62, crouch], [0.78, flying], [1.2, { ...flying, ...chop(-1.15, -0.06) }], [1.3, over], [1.38, landed], [2.0, landed], [2.4, ready]], 1.3, 1.44), leave: 0.66 },
    call: clip('Chama o gelo', [[0, ready], [0.4, high], [1.5, high], [1.9, ready]], 30),
    kneel: clip('De joelhos', [[0, ready], [0.7, knee], [1, knee]], 30),
  };
}
