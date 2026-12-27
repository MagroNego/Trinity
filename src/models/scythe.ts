/** Foice de guerra: lâmina em lua crescente, com o fio aceso, e os golpes dela. */
import { type AnimationClip, BufferGeometry, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, Group, type Object3D, PointLight, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { part } from './lamps';
import { choreographer, type Stance, type TowOptions } from './moves';

/** Luar azul, a magia dele. O gelo da valquíria é ciano claro, e a água, verde: nenhum se confunde com este. */
export const MOONLIGHT = '#6f9bff';
export const BLUE_MOON = '#4a86ff';
export const SCYTHE_MATERIALS: Record<string, AsciiMaterialDef> = {
  'lamina-lua': { glyphs: '=o8', color: '#d9def0', ink: [0.6, 1], variety: 0, contour: 1, crease: 0 },
  // O fio é o que se lê de longe: a foice inteira é um arco de luz.
  'fio-lua': { glyphs: 'o8', color: BLUE_MOON, core: '#eef5ff', ink: [0.8, 1], variety: 0, contour: 0.8, crease: 0, glow: 1.9 },
  // Desenho gravado na lâmina: um sulco e as estrelas, acesos por dentro.
  'gravura-lua': { glyphs: 'o8', color: '#3f7dff', core: '#d6e6ff', ink: [0.7, 1], variety: 0, contour: 0, crease: 0, glow: 1.5 },
  // A lâmina com a luz da lanterna dentro: o aço some, fica só o arco aceso.
  'lamina-acesa': { glyphs: '08', color: '#6f9bff', core: '#ffffff', ink: [0.85, 1], variety: 0, contour: 0.4, crease: 0, hold: 0.5, glow: 2.6 },
  'fita-foice': { glyphs: '+xX', color: '#4a5796', ink: [0.45, 1], variety: 0, contour: 0.6, crease: 0.2 },
  'cabo-foice': { glyphs: ':X', color: '#7d7a92', ink: [0.5, 1], variety: 0, contour: 0, crease: 0 },
  'prata-foice': { glyphs: '=8', color: '#c3c8d8', ink: [0.55, 1], variety: 0, contour: 0.8, crease: 0 },
};

const bare = (g: BufferGeometry) => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv') as BufferGeometry;
/** Ponto de uma curva de Bézier de quatro pontos. */
const bezier = (p: readonly Vector2[], t: number) => {
  const u = 1 - t;
  return new Vector2().addScaledVector(p[0]!, u * u * u).addScaledVector(p[1]!, 3 * u * u * t).addScaledVector(p[2]!, 3 * u * t * t).addScaledVector(p[3]!, t * t * t);
};
const points = (...xy: readonly (readonly [number, number])[]) => xy.map(([x, y]) => new Vector2(x, y));

/** Lâmina curva entre o dorso e o fio, mais grossa perto do dorso. Devolve o corpo e a faixa do fio. */
export function crescent(back: readonly Vector2[], edge: readonly Vector2[], thick: number, steps = 18, share = 0.62): { body: BufferGeometry; edge: BufferGeometry } {
  const body: number[] = [], bright: number[] = [], at = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps, a = bezier(back, t), b = bezier(edge, t), thin = thick * Math.min(1, (1 - t) * 3 + 0.12);
    return { back: a, ridge: a.clone().lerp(b, share), edge: b, thin };
  });
  const quad = (to: number[], a: Vector3, b: Vector3, c: Vector3, d: Vector3) => { for (const v of [a, b, c, a, c, d]) to.push(v.x, v.y, v.z); };
  const v = (p: Vector2, z: number) => new Vector3(p.x, p.y, z);
  for (let i = 0; i < steps; i++) {
    const a = at[i]!, b = at[i + 1]!;
    for (const s of [1, -1]) {
      quad(body, v(a.back, s * a.thin * 0.35), v(a.ridge, s * a.thin * 0.5), v(b.ridge, s * b.thin * 0.5), v(b.back, s * b.thin * 0.35));
      quad(bright, v(a.ridge, s * a.thin * 0.5), v(a.edge, 0), v(b.edge, 0), v(b.ridge, s * b.thin * 0.5));
    }
    quad(body, v(a.back, a.thin * 0.35), v(b.back, b.thin * 0.35), v(b.back, -b.thin * 0.35), v(a.back, -a.thin * 0.35));
  }
  const build = (list: number[]) => { const g = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(list, 3)); g.computeVertexNormals(); return g; };
  return { body: build(body), edge: build(bright) };
}

export interface Scythe {
  object: Group;
  light: PointLight;
  /** Dois pontos da lâmina, no espaço da foice: a base e a ponta. */
  heel: Vector3;
  tip: Vector3;
  /** O dorso da lâmina, por onde a luz corre até a ponta. */
  crown: Vector3;
  /** Enche a lâmina de luz, de 0 a 1. Com `grow` ela também cresce: 0,25 é um quarto maior. `tip` acompanha. */
  charge(k: number, grow?: number): void;
}

/** Origem onde a mão da frente segura; +y vai para a lâmina, que abre para +x. Tem 2,3 m, mais alta que o dono. */
export function scythe({ intensity = 3.4, distance = 5 } = {}): Scythe {
  const blade = crescent(points([-0.16, 0.98], [0.1, 1.56], [0.98, 1.5], [1.24, 0.5]), points([0.02, 0.9], [0.26, 1.17], [0.86, 1.12], [1.24, 0.5]), 0.05);
  // Do outro lado, uma lua menor equilibra a silhueta.
  const horn = crescent(points([-0.04, 0.92], [-0.14, 1.2], [-0.36, 1.24], [-0.46, 0.98]), points([-0.02, 0.86], [-0.16, 1.02], [-0.32, 1.06], [-0.46, 0.98]), 0.04, 9);
  // Dentes no dorso, um sulco que acompanha a curva e cinco estrelas ligadas a ele, dos dois lados.
  const spine = points([-0.16, 0.98], [0.1, 1.56], [0.98, 1.5], [1.24, 0.5]), inner = points([0.0, 0.93], [0.2, 1.33], [0.92, 1.28], [1.2, 0.56]);
  const teeth = [0.2, 0.31, 0.42].map((t, i) => { const p = bezier(spine, t), q = bezier(spine, t + 0.06), out = p.clone().sub(bezier(inner, t)).normalize().multiplyScalar(0.11 - 0.02 * i); return bare(new ExtrudeGeometry(new Shape([p, p.clone().lerp(q, 0.3).add(out), q]), { depth: 0.022, bevelEnabled: false }).translate(0, 0, -0.011)); });
  const groove = [1, -1].flatMap((s) => Array.from({ length: 12 }, (_, i) => { const t = 0.1 + i * 0.062, a = bezier(inner, t).lerp(bezier(spine, t), 0.42), b = bezier(inner, t + 0.066).lerp(bezier(spine, t + 0.066), 0.42), d = b.clone().sub(a), n = new Vector2(-d.y, d.x).normalize().multiplyScalar(0.0115); return bare(new ExtrudeGeometry(new Shape([a.clone().add(n), a.clone().sub(n), b.clone().sub(n), b.clone().add(n)]), { depth: 0.004, bevelEnabled: false }).translate(0, 0, s * 0.027 - 0.002)); }));
  const stars = [1, -1].flatMap((s) => [0.16, 0.3, 0.44, 0.58, 0.72].map((t, i) => { const p = bezier(inner, t).lerp(bezier(spine, t), i % 2 ? 0.2 : 0.68), r = i % 2 ? 0.026 : 0.034; return bare(new ExtrudeGeometry(new Shape([[r, 0], [0, r], [-r, 0], [0, -r]].map(([x, y]) => new Vector2(p.x + x!, p.y + y!))), { depth: 0.006, bevelEnabled: false }).translate(0, 0, s * 0.028 - 0.003)); }));
  // Punho enrolado em fita, e duas pontas dela soltas no pescoço da foice.
  const wraps = [-0.5, -0.46, -0.42, -0.06, -0.02, 0.02, 0.06, 0.1].map((y) => bare(new CylinderGeometry(0.031, 0.031, 0.026, 7).rotateZ(0.28).translate(0, y, 0)));
  const tails = [[-0.05, 0.24], [-0.1, 0.32]].map(([x, long]) => bare(new ExtrudeGeometry(new Shape([[0, 0], [0.045, 0], [0.03 + x!, -long!], [x!, -long! + 0.05]].map(([a, b]) => new Vector2(a, b))), { depth: 0.008, bevelEnabled: false }).translate(-0.03, 0.84, 0.03)));
  const shaft = new CatmullRomCurve3([[0.05, -1.02], [0.02, -0.7], [0, -0.4], [0, 0], [0, 0.45], [-0.02, 0.8], [0.0, 1.06]].map(([x, y]) => new Vector3(x, y, 0)));
  const ring = (y: number, r = 0.034, h = 0.05) => bare(new CylinderGeometry(r, r, h, 8).translate(0, y, 0));
  const fittings = [ring(0.2), ring(-0.2), ring(-0.62), ring(0.74, 0.04, 0.09), bare(new TorusGeometry(0.105, 0.017, 6, 16).translate(0, 0.96, 0)), bare(new CylinderGeometry(0.026, 0.002, 0.2, 6).rotateX(Math.PI).translate(0.055, -1.1, 0).rotateZ(0))];
  const gem = bare(new SphereGeometry(0.062, 10, 8).translate(0, 0.96, 0)), light = new PointLight(MOONLIGHT, intensity, distance, 1.3);
  light.position.set(0.5, 1.0, 0);
  // A mesma lâmina, um pouco mais cheia, com a origem no encaixe: é dali que ela cresce.
  const full = crescent(points([-0.18, 1.0], [0.08, 1.62], [1.02, 1.55], [1.28, 0.47]), points([0.02, 0.86], [0.26, 1.1], [0.84, 1.05], [1.28, 0.47]), 0.075, 18, 0.5), lit = part(mergeGeometries([full.body, full.edge]).translate(0, -SOCKET, 0), 'lamina-acesa');
  lit.position.y = SOCKET;
  lit.visible = false;
  const heel = new Vector3(0, 0.95, 0), tip = new Vector3(1.24, 0.5, 0), crown = new Vector3(0.72, 1.32, 0), ends = [tip, crown].map((v) => [v, v.clone()] as const);
  const charge = (k: number, grow = 0) => {
    const size = 1 + grow * k;
    lit.visible = k > 0.04;
    lit.scale.set(size, size, 0.4 + 0.6 * k);
    for (const [v, rest] of ends) v.set(rest.x * size, SOCKET + (rest.y - SOCKET) * size, 0);
    light.intensity = intensity * (0.12 + 1.6 * k);
  };
  const object = new Group().add(
    lit, part(mergeGeometries([blade.body, horn.body, ...teeth]), 'lamina-lua'), part(mergeGeometries([blade.edge, horn.edge, gem]), 'fio-lua'),
    part(new TubeGeometry(shaft, 22, 0.024, 7), 'cabo-foice'), part(mergeGeometries(fittings), 'prata-foice'),
    part(mergeGeometries([...groove, ...stars]), 'gravura-lua'), part(mergeGeometries([...wraps, ...tails]), 'fita-foice'), light,
  );
  return { object, light, heel, tip, crown, charge };
}
/** Onde a lâmina entra no cabo. */
const SOCKET = 0.96;

/** Arma na horizontal, girada `angle` a partir da frente (positivo é a esquerda), subida `rise`; o fio vai para `toward`. */
export function sweep(angle: number, rise: number, toward: 1 | -1): Pick<Stance, 'way' | 'edge'> {
  const c = Math.cos(rise);
  return { way: [Math.sin(angle) * c, Math.sin(rise), Math.cos(angle) * c], edge: [Math.cos(angle) * toward, 0, -Math.sin(angle) * toward] };
}
/** Arma no plano da frente: 0 é em pé, positivo tomba para a frente. O fio acompanha a descida. */
export function chop(angle: number, side = 0): Pick<Stance, 'way' | 'edge'> {
  return { way: [side, Math.cos(angle), Math.sin(angle)], edge: [0, -Math.sin(angle), Math.cos(angle)] };
}

/** Correndo: a mão baixa, ao lado do quadril, e a lâmina rente ao chão, atrás dele. */
export const SCYTHE_TOW = { hand: [-0.16, -0.5, -0.2], way: [-0.3, -0.3, -0.9] } as const satisfies TowOptions;

/** Quanto dura uma volta do redemoinho. */
export const REEL = 0.27;
/** Um golpe: o clipe, e de que segundo a que segundo ele fere. */
export interface Strike { clip: AnimationClip; from: number; to: number }

export interface ScytheMoves {
  /** Foice no ombro, uma mão só. Para `addOverlay(carry, 'DEF-shoulderR')`. */
  carry: AnimationClip;
  /** Lanterna à frente, na mão esquerda. Para `addOverlay(bear, 'DEF-shoulderL')`. */
  bear: AnimationClip;
  /** Na ordem de `SLASHES`: corte, giro e salto; a ceifa que sobe, o moinho e o cometa; o contra-ataque; o revés e a rasteira. */
  slashes: readonly Strike[];
  dash: AnimationClip;
  /** A foice sai da mão e volta. */
  hurl: AnimationClip;
  /** Lanterna à frente, foice recuada, e o arco que solta a crescente. */
  sling: AnimationClip;
  /** Lâmina erguida ao lado da lanterna: chama as estrelas. */
  cast: AnimationClip;
  /** Lanterna lançada à frente e a foice puxando para si: abre o eclipse. */
  hook: AnimationClip;
  /** A lanterna sobe ao longo da lâmina e a deixa acesa. */
  temper: AnimationClip;
  /** Foice ao alto com as duas mãos e descida: chama a lua. */
  call: AnimationClip;
  /** Sentado: a foice em pé, encostada no ombro, e a esquerda solta para a chama. Dá a volta em si mesmo, sem emenda. */
  sit: AnimationClip;
  /** Parado há um tempo: olha em volta, levanta a lanterna, planta a foice, gira a foice. Começam e acabam na pose de sempre. */
  pastimes: readonly AnimationClip[];
  /** A mão esquerda na boca e a cabeça para trás: bebe. Para tocar só do ombro esquerdo e do pescoço para cima. */
  sip: AnimationClip;
  /** A lanterna erguida até o rosto, e o olhar na chama. Dá a volta em si mesmo, sem emenda. */
  muse: AnimationClip;
  /** A lanterna estendida, baixa, e erguida até o peito: puxa o que está no chão. */
  gather: AnimationClip;
  /** O cabo atravessado à frente do corpo, e o empurrão que desvia o golpe. */
  guard: AnimationClip;
  deflect: AnimationClip;
  /** Os comandos. `redemoinho` é uma volta só, sem emenda, e `pouso`, o fim dela. */
  arts: Readonly<Record<'arrebenta' | 'redemoinho' | 'pouso' | 'eco' | 'noite', AnimationClip>>;
  /** A caça às bruxas, inteira, no tempo da regra: encolhe, condensa com a mão na lâmina, recua e corta deitado. */
  hunt: AnimationClip;
  /** O chute: a perna sobe reta à frente, com a foice recuada para fazer peso. */
  kick: AnimationClip;
}

export function scytheMoves(humanoid: Object3D, idle: AnimationClip, fist: AnimationClip): ScytheMoves {
  const clip = choreographer(humanoid, idle, fist);
  const carry: Stance = { grip: [-0.27, 1.05, 0.17], way: [-0.12, 0.8, -0.58], edge: [1, 0.1, -0.12], free: [0.3, 0.92, 0.08] };
  // Os três golpes são um movimento só, sempre para o mesmo lado: abre, gira e cai de cima.
  // 1: da direita para a esquerda, baixo e aberto, com o corpo entrando junto.
  const wind1: Stance = { grip: [-0.46, 1.2, -0.02], ...sweep(-2.45, 0.22, 1), low: 0.42, spin: -0.45, hips: [-0.05, -0.14, -0.06], turn: [0.05, -0.45, 0], bend: [0, -0.6, 0], left: [0.16, 0, 0.3, 0.1], right: [-0.24, 0, -0.26, -0.9] };
  const mid1: Stance = { grip: [-0.16, 1.02, 0.52], ...sweep(-0.25, -0.08, 1), low: 0.34, spin: 0, hips: [0.02, -0.24, 0.12], turn: [0.18, 0, 0], bend: [0.2, 0, 0], left: [0.17, 0, 0.5, 0.1], right: [-0.22, 0.05, -0.42, -0.5] };
  const end1: Stance = { grip: [0.32, 0.98, 0.34], ...sweep(1.75, 0.02, 1), low: 0.4, spin: 0.5, hips: [0.06, -0.24, 0.12], turn: [0.14, 0.4, 0], bend: [0.12, 0.5, 0], left: [0.18, 0, 0.46, 0.2], right: [-0.16, 0.1, -0.4, -0.1] };
  const rest1: Stance = { ...end1, grip: [0.34, 0.98, 0.26], ...sweep(2.0, 0.1, 1), spin: 0.7, hips: [0.03, -0.18, 0.08] };
  // 2: a pirueta. A foice fica estendida e quem gira é o corpo, num salto rente ao chão: pega tudo em volta.
  const coil2: Stance = { grip: [0.32, 1.0, 0.3], ...sweep(1.9, 0.04, 1), low: 0.4, spin: 0.6, hips: [0.03, -0.24, 0.05], turn: [0.12, 0.35, 0], bend: [0.1, 0.45, 0], left: [0.16, 0, 0.3, 0.3], right: [-0.16, 0.05, -0.28, 0] };
  const whirl = (spin: number, up: number): Stance => ({ grip: [0.2, 1.06 + up, 0.45], ...sweep(1.2, -0.02, 1), low: 0.36, spin, hips: [0, -0.06 + up, 0.02], turn: [0.1, 0.1, 0], bend: [0.1, 0.2, 0], left: [0.08, 0.03 + up, 0.05, 0.2], right: [-0.12, 0.3 + up, -0.26, -0.2] });
  const land2: Stance = { grip: [0.3, 1.0, 0.34], ...sweep(1.8, 0.06, 1), low: 0.4, spin: 6.28, hips: [0.02, -0.26, 0.08], turn: [0.14, 0.3, 0], bend: [0.12, 0.4, 0], left: [0.2, 0, 0.36, 0.3], right: [-0.2, 0.06, -0.34, -0.2] };
  const rest2: Stance = { ...land2, ...sweep(2.0, 0.14, 1), hips: [0.02, -0.18, 0.06] };
  // 3: sobe com a foice em roda, fica um instante no ar e desce com tudo.
  const rise3: Stance = { grip: [0.02, 1.4, 0.34], ...chop(-0.1, 0.35), low: 0.38, hips: [0, 0.06, 0.02], turn: [0, 0.2, 0], bend: [-0.05, 0.2, 0], left: [0.14, 0.05, 0.12, 0.1], right: [-0.16, 0.2, -0.2, -0.2] };
  const top3: Stance = { grip: [-0.16, 2.16, 0.02], ...chop(-1.2, -0.08), low: 0.36, hips: [0, 0.5, -0.02], turn: [-0.18, -0.1, 0], bend: [-0.34, -0.1, 0], left: [0.13, 0.62, 0.16, 0], right: [-0.15, 0.56, -0.4, -0.3] };
  const over3: Stance = { grip: [-0.1, 1.98, 0.36], ...chop(0.45, -0.03), low: 0.36, hips: [0, 0.32, 0.1], turn: [0.16, 0, 0], bend: [0.2, 0, 0], left: [0.15, 0.36, 0.42, 0], right: [-0.18, 0.4, -0.34, -0.3] };
  const hit3: Stance = { grip: [-0.06, 0.86, 0.62], ...chop(1.9), low: 0.42, hips: [0, -0.36, 0.2], turn: [0.4, 0, 0], bend: [0.44, 0, 0], left: [0.18, 0, 0.56, 0.05], right: [-0.18, 0.12, -0.46, -0.3] };
  const rest3: Stance = { ...hit3, grip: [-0.08, 0.9, 0.56], ...chop(1.82), hips: [0, -0.3, 0.16] };
  const lean: Stance = { grip: [-0.4, 0.98, -0.12], way: [-0.42, 0.16, -0.9], edge: [-0.5, -0.8, 0.1], low: 0.4, free: [0.34, 1.05, 0.34], hips: [0, -0.26, 0.12], turn: [0.5, 0, 0], bend: [0.2, 0, 0], look: [-0.15, 0, 0], left: [0.12, 0.02, 0.5, 0], right: [-0.12, 0.2, -0.56, 0] };
  const raise: Stance = { grip: [-0.34, 1.52, 0.24], way: [-0.1, 1, 0.06], edge: [0.5, 0, 0.86], low: 0.4, free: [0.26, 1.36, 0.52], hips: [0, -0.04, 0.03], turn: [-0.05, 0.12, 0], bend: [-0.12, 0.1, 0], left: [0.17, 0, 0.26, 0.1], right: [-0.2, 0, -0.22, -0.6] };
  const throwIt: Stance = { ...raise, grip: [-0.3, 1.34, 0.42], way: [-0.2, 0.86, 0.46], free: [0.12, 1.3, 0.6], hips: [0, -0.12, 0.12], turn: [0.12, 0, 0], bend: [0.16, 0, 0] };
  const high: Stance = { grip: [-0.12, 1.86, 0.16], way: [-0.02, 1, -0.06], edge: [1, 0, 0.1], low: 0.34, hips: [0, 0.03, 0], bend: [-0.22, 0, 0], look: [-0.35, 0, 0], left: [0.2, 0, 0.12, 0.2], right: [-0.2, 0, -0.12, -0.3] };
  const plant: Stance = { grip: [-0.16, 1.16, 0.42], way: [0, 1, 0.02], edge: [1, 0, 0.1], low: 0.36, hips: [0, -0.24, 0.08], turn: [0.16, 0, 0], bend: [0.2, 0, 0], left: [0.2, 0, 0.32, 0.2], right: [-0.2, 0.04, -0.3, -0.4] };
  const bear: Stance = { ...carry, free: [0.46, 1.27, 0.4] };
  // Pesado sozinho: do chão, à direita, para o alto, à esquerda. O corpo sobe junto.
  const low4: Stance = { grip: [-0.42, 0.92, -0.06], way: [-0.62, -0.3, -0.72], edge: [0.1, -0.5, 0.86], low: 0.38, spin: -0.35, hips: [-0.04, -0.3, -0.04], turn: [0.16, -0.5, 0], bend: [0.2, -0.55, 0], left: [0.16, 0, 0.36, 0.1], right: [-0.24, 0, -0.3, -0.9] };
  const mid4: Stance = { grip: [-0.12, 1.08, 0.5], way: [-0.5, -0.12, 0.86], edge: [0.55, 0.8, 0.25], low: 0.36, spin: 0, hips: [0.02, -0.16, 0.12], turn: [0.06, 0.05, 0], bend: [0.05, 0, 0], left: [0.17, 0, 0.5, 0.1], right: [-0.2, 0.06, -0.38, -0.5] };
  const top4: Stance = { grip: [0.16, 1.66, 0.3], way: [0.42, 0.9, 0.1], edge: [0.25, -0.15, -0.95], low: 0.36, spin: 0.35, hips: [0.05, 0.05, 0.14], turn: [-0.1, 0.35, 0], bend: [-0.22, 0.35, 0], look: [-0.1, 0, 0], left: [0.16, 0, 0.42, 0.2], right: [-0.14, 0.14, -0.3, -0.2] };
  const rest4: Stance = { ...top4, right: [-0.16, 0.06, -0.3, -0.3], grip: [0.2, 1.52, 0.22], way: [0.5, 0.8, -0.3], hips: [0.03, -0.06, 0.1], bend: [-0.1, 0.35, 0] };
  // Moinho: duas voltas de corpo inteiro com a foice aberta, andando para a frente.
  const mill = (spin: number, up: number, tip: number): Stance => ({ ...whirl(spin, up), ...sweep(1.25, tip, 1), grip: [0.16, 1.08 + up, 0.46] });
  const land5: Stance = { ...land2, spin: 12.56 }, rest5: Stance = { ...rest2, spin: 12.56 };
  // Cometa: agacha, sobe bem alto com a lâmina para trás e desce inteiro em cima dela.
  const crouch6: Stance = { grip: [-0.24, 1.0, 0.1], ...chop(-1.0, -0.4), low: 0.4, hips: [0, -0.36, -0.02], turn: [0.3, -0.2, 0], bend: [0.24, -0.2, 0], left: [0.16, 0, 0.26, 0.1], right: [-0.18, 0, -0.24, -0.4] };
  const leap6: Stance = { grip: [-0.12, 2.3, 0.0], ...chop(-1.5, -0.1), low: 0.36, hips: [0, 0.78, 0], turn: [-0.24, 0, 0], bend: [-0.4, 0, 0], left: [0.13, 1.02, 0.22, 0], right: [-0.15, 0.86, -0.42, -0.2] };
  const over6: Stance = { grip: [-0.08, 2.1, 0.42], ...chop(0.3, -0.03), low: 0.36, hips: [0, 0.5, 0.12], turn: [0.22, 0, 0], bend: [0.24, 0, 0], left: [0.15, 0.6, 0.42, 0], right: [-0.18, 0.62, -0.36, -0.2] };
  const hit6: Stance = { ...hit3, grip: [-0.05, 0.8, 0.66], ...chop(1.98), hips: [0, -0.42, 0.24], turn: [0.5, 0, 0], bend: [0.5, 0, 0] };
  const rest6: Stance = { ...hit6, grip: [-0.06, 0.86, 0.6], ...chop(1.88), hips: [0, -0.34, 0.18] };
  // A foice sai da mão: o braço abre atrás, solta à frente e fica esperando a volta.
  const cock7: Stance = { grip: [-0.52, 1.24, -0.18], ...sweep(-2.6, 0.1, 1), free: [0.22, 1.24, 0.5], spin: -0.4, hips: [-0.04, -0.2, -0.06], turn: [0.06, -0.5, 0], bend: [0, -0.6, 0], left: [0.16, 0, 0.36, 0.1], right: [-0.24, 0, -0.28, -0.9] };
  const loose7: Stance = { grip: [0.08, 1.2, 0.62], ...sweep(0.5, 0, 1), free: [0.42, 1.06, -0.04], spin: 0.3, hips: [0.04, -0.24, 0.16], turn: [0.24, 0.35, 0], bend: [0.18, 0.4, 0], left: [0.18, 0, 0.5, 0.15], right: [-0.16, 0.14, -0.44, -0.2] };
  const wait7: Stance = { ...loose7, grip: [-0.2, 1.24, 0.56], ...sweep(-0.3, 0.1, 1), free: [0.4, 1.1, 0.2], spin: 0, hips: [0.02, -0.16, 0.08], turn: [0.1, 0.1, 0], bend: [0.05, 0, 0] };
  const catch7: Stance = { ...wait7, grip: [-0.44, 1.2, 0.1], ...sweep(-1.5, 0.3, 1), spin: -0.2, hips: [-0.02, -0.2, -0.02], turn: [0, -0.3, 0], bend: [0, -0.3, 0] };
  // Magias: a esquerda traz a lanterna, a direita leva a foice até a luz.
  const load8: Stance = { grip: [-0.44, 1.26, 0.06], way: [-0.5, 0.62, 0.3], edge: [0.8, 0.2, 0.5], free: [0.2, 1.34, 0.52], hips: [0, -0.14, 0], turn: [0.04, -0.3, 0], bend: [0, -0.35, 0], left: [0.17, 0, 0.34, 0.1], right: [-0.22, 0, -0.26, -0.8] };
  const back8: Stance = { ...load8, grip: [-0.5, 1.16, -0.08], ...sweep(-2.1, 0.12, 1), free: [0.26, 1.3, 0.48], spin: -0.2 };
  const cut8: Stance = { grip: [0.02, 1.1, 0.56], ...sweep(0.7, -0.02, 1), free: [0.44, 1.12, 0.06], spin: 0.2, hips: [0.03, -0.24, 0.14], turn: [0.16, 0.2, 0], bend: [0.14, 0.3, 0], left: [0.18, 0, 0.5, 0.1], right: [-0.2, 0.08, -0.4, -0.4] };
  const end8: Stance = { ...cut8, grip: [0.14, 1.08, 0.42], ...sweep(1.6, 0.06, 1), spin: 0.3 };
  const offer9: Stance = { grip: [-0.46, 1.36, -0.06], way: [-0.35, 0.72, -0.4], edge: [0.6, 0.1, 0.8], free: [0.12, 1.4, 0.62], hips: [0, -0.1, 0.08], turn: [0.05, 0.05, 0], bend: [0.06, -0.1, 0], left: [0.17, 0, 0.42, 0.1], right: [-0.2, 0, -0.26, -0.6] };
  const reach9: Stance = { ...offer9, grip: [-0.22, 1.34, 0.56], way: [-0.05, 0.5, 0.86], edge: [0.3, -0.8, 0.45], free: [0.3, 1.26, 0.4], hips: [0, -0.18, 0.14], bend: [0.2, 0.1, 0] };
  const pull9: Stance = { ...reach9, grip: [-0.4, 1.0, 0.12], way: [-0.3, 0.55, 0.62], edge: [0.35, -0.7, -0.5], free: [0.38, 1.16, 0.2], hips: [-0.02, -0.26, -0.08], turn: [-0.06, -0.25, 0], bend: [-0.05, -0.25, 0] };
  const low10: Stance = { grip: [-0.3, 1.12, 0.36], way: [0.5, 0.78, 0.2], edge: [0.78, -0.5, 0.1], free: [0.06, 1.3, 0.5], hips: [0, -0.12, 0.02], turn: [0, 0, 0], bend: [0.05, -0.05, 0], left: [0.18, 0, 0.26, 0.2], right: [-0.2, 0, -0.2, -0.6] };
  const high10: Stance = { ...low10, free: [0.34, 1.62, 0.42], bend: [-0.1, 0.05, 0], look: [-0.15, 0, 0], hips: [0, -0.05, 0.03] };
  const show10: Stance = { ...low10, grip: [-0.44, 1.12, 0.14], ...sweep(-1.2, -0.1, 1), free: [0.42, 1.16, 0.22], hips: [0, -0.2, 0.05], turn: [0.1, -0.2, 0] };
  // Aparar: o cabo deitado na frente do peito, a lâmina para fora do corpo, os joelhos dobrados e o peso atrás. Pego o golpe, ele abre para o lado e já arma o troco.
  const ward11: Stance = { grip: [-0.16, 1.16, 0.46], way: [-0.9, 0.38, 0.2], edge: [0.3, 0.45, 0.84], low: 0.5, hips: [-0.02, -0.2, -0.04], turn: [0.04, -0.12, 0], bend: [0.05, -0.1, 0], look: [0.04, 0.08, 0], left: [0.18, 0, 0.34, 0.15], right: [-0.24, 0, -0.32, -0.8] };
  const brace11: Stance = { ...ward11, grip: [-0.14, 1.2, 0.5], hips: [-0.02, -0.24, 0] };
  const push11: Stance = { ...ward11, grip: [-0.22, 1.36, 0.56], way: [-0.62, 0.72, 0.3], edge: [0.6, 0.2, 0.78], hips: [0, -0.16, 0.1], turn: [0.02, -0.25, 0], bend: [-0.06, -0.3, 0] };
  const cock11: Stance = { grip: [-0.46, 1.16, 0], ...sweep(-2.2, 0.16, 1), low: 0.42, spin: -0.3, hips: [-0.03, -0.24, 0], turn: [0.1, -0.45, 0], bend: [0.02, -0.5, 0], left: [0.17, 0, 0.38, 0.1], right: [-0.24, 0, -0.32, -0.9] };
  // Contra-ataque: um passo comprido e um corte só, de um lado ao outro, com o corpo inteiro atrás dele.
  const coil12: Stance = { ...cock11, grip: [-0.48, 1.1, -0.08], ...sweep(-2.5, 0.08, 1), hips: [-0.03, -0.32, 0.06], turn: [0.28, -0.5, 0] };
  const mid12: Stance = { grip: [-0.12, 1.04, 0.6], ...sweep(-0.2, -0.04, 1), low: 0.34, spin: 0.1, hips: [0.02, -0.34, 0.24], turn: [0.3, 0, 0], bend: [0.22, 0, 0], left: [0.18, 0, 0.66, 0.05], right: [-0.2, 0.08, -0.56, -0.4] };
  const end12: Stance = { grip: [0.36, 1.1, 0.34], ...sweep(1.95, 0.22, 1), low: 0.4, spin: 0.75, hips: [0.05, -0.32, 0.24], turn: [0.2, 0.45, 0], bend: [0.1, 0.5, 0], look: [0, -0.4, 0], left: [0.2, 0, 0.62, 0.2], right: [-0.18, 0.12, -0.56, -0.1] };
  // O revés: a lâmina vira na mão e volta pelo caminho do giro, da esquerda para a direita.
  const wind13: Stance = { grip: [0.36, 1.12, 0.16], ...sweep(2.25, 0.2, -1), low: 0.4, spin: 0.55, hips: [0.04, -0.16, 0], turn: [0.06, 0.4, 0], bend: [0.02, 0.5, 0], left: [0.2, 0, 0.3, 0.4], right: [-0.18, 0, -0.3, -0.3] };
  const mid13: Stance = { grip: [0.06, 1.04, 0.54], ...sweep(0.15, -0.06, -1), low: 0.34, spin: 0, hips: [0, -0.24, 0.12], turn: [0.18, 0, 0], bend: [0.18, 0, 0], left: [0.2, 0.05, 0.4, 0.2], right: [-0.2, 0, 0.1, -0.2] };
  const end13: Stance = { grip: [-0.4, 1.04, 0.28], ...sweep(-1.9, 0.05, -1), low: 0.42, spin: -0.5, hips: [-0.05, -0.22, 0.12], turn: [0.14, -0.4, 0], bend: [0.1, -0.5, 0], left: [0.2, 0.08, -0.34, 0.3], right: [-0.2, 0, 0.46, -0.1] };
  // A rasteira: agachado, uma volta inteira com a lâmina rente ao chão.
  const coil14: Stance = { grip: [-0.36, 0.86, 0.14], ...sweep(-2.0, -0.1, 1), low: 0.42, spin: -0.4, hips: [-0.03, -0.4, 0], turn: [0.2, -0.35, 0], bend: [0.18, -0.4, 0], left: [0.2, 0, 0.36, 0.2], right: [-0.26, 0, -0.2, -0.7] };
  const low14 = (spin: number): Stance => ({ grip: [0.14, 0.74, 0.46], ...sweep(0.9, -0.24, 1), low: 0.36, spin, hips: [0, -0.46, 0.04], turn: [0.24, 0.1, 0], bend: [0.26, 0.15, 0], look: [-0.2, 0, 0], left: [0.18, 0, 0.3, 0.3], right: [-0.36, 0.03, -0.42, -0.6] });
  const land14: Stance = { ...land2, hips: [0.02, -0.32, 0.08], grip: [0.3, 0.92, 0.34] };
  // Comandos. A arrebentação vem de trás, por cima da cabeça, com os pés no chão; armada, a lâmina quase encosta nas costas.
  const back20: Stance = { grip: [-0.18, 1.86, -0.08], ...chop(-1.95, -0.12), low: 0.38, hips: [0, -0.2, -0.08], turn: [-0.16, -0.15, 0], bend: [-0.3, -0.15, 0], look: [0.2, 0.1, 0], left: [0.16, 0, 0.42, 0.1], right: [-0.2, 0, -0.36, -0.5] };
  const over20: Stance = { ...over3, grip: [-0.08, 1.9, 0.42], ...chop(0.35, -0.03), hips: [0, -0.08, 0.14], left: [0.17, 0, 0.6, 0.05], right: [-0.2, 0.05, -0.44, -0.4] };
  // O redemoinho: ereto, com a foice toda para fora, na ponta dos pés.
  const reel21 = (spin: number): Stance => ({ ...whirl(spin, 0.03), ...sweep(1.35, -0.05, 1), grip: [0.14, 1.06, 0.48], hips: [0, -0.12, 0.02], left: [0.12, 0.02, 0.12, 0.2], right: [-0.14, 0.14, -0.2, -0.2] });
  // O eco: o corpo cai para trás e a foice fica na frente, ainda no lugar do golpe.
  const slip22: Stance = { grip: [-0.16, 1.1, 0.5], ...sweep(-0.9, 0.12, 1), low: 0.4, hips: [0, -0.3, -0.16], turn: [-0.34, -0.1, 0], bend: [0.3, -0.15, 0], look: [0.1, 0.1, 0], left: [0.15, 0.06, 0.52, 0.1], right: [-0.18, 0.02, -0.12, -0.4] };
  const plant22: Stance = { ...slip22, grip: [-0.4, 1.08, 0.14], ...sweep(-2.1, 0.1, 1), hips: [0, -0.32, -0.02], turn: [0.12, -0.3, 0], bend: [0.1, -0.3, 0], left: [0.18, 0, 0.42, 0.1], right: [-0.22, 0, -0.42, -0.6] };
  // O fio da noite: agachado e quieto, a lâmina escondida atrás dele; e então já passou.
  const hush23: Stance = { ...coil12, grip: [-0.44, 0.96, -0.12], ...sweep(-2.75, 0.02, 1), spin: -0.55, hips: [-0.04, -0.46, -0.02], turn: [0.34, -0.5, 0], bend: [0.2, -0.5, 0], look: [-0.2, 0.5, 0], left: [0.2, 0, 0.56, 0.1], right: [-0.26, 0, -0.44, -0.9] };
  const gone23: Stance = { ...end12, ...sweep(2.3, 0.3, 1), hips: [0.05, -0.36, 0.3], left: [0.2, 0, 0.74, 0.15] };
  // O chute: joelho no peito, e a sola que vai reta, com o tronco para trás e a foice de contrapeso.
  const coil24: Stance = { grip: [-0.44, 1.16, -0.02], ...sweep(-2.3, 0.14, 1), low: 0.42, spin: -0.2, hips: [-0.02, -0.14, -0.04], turn: [-0.1, -0.3, 0], bend: [0.06, -0.3, 0], left: [0.15, 0, 0.04, 0.2], right: [-0.12, 0.62, 0.3, 0] };
  const kick24: Stance = { ...coil24, grip: [-0.5, 1.12, -0.2], ...sweep(-2.7, 0.06, 1), hips: [0.02, -0.12, 0.12], turn: [-0.42, -0.35, 0], bend: [-0.05, -0.35, 0], look: [0.25, 0.3, 0], left: [0.14, 0, -0.06, 0.3], right: [-0.1, 0.92, 0.98, 0] };
  // A caça: encolhido, a foice deitada à frente do peito e a mão esquerda na lâmina, que vai do pé dela até o meio enquanto a luz se junta. Então
  // ele recua a lâmina, e o corte sai deitado.
  const hold25: Stance = { grip: [-0.6, 0.86, -0.04], way: [0.974, 0.03, 0.22], edge: [-0.22, 0, 0.975], free: [0.31, 0.93, 0.3], hips: [0, -0.44, -0.04], turn: [0.26, 0.05, 0], bend: [0.34, 0.05, 0], look: [0.15, 0.1, 0], left: [0.25, 0, 0.36, 0.25], right: [-0.27, 0, -0.32, -0.7] };
  const deep25: Stance = { ...hold25, grip: [-0.58, 0.76, -0.04], free: [0.44, 0.84, 0.5], hips: [0, -0.56, -0.06], turn: [0.34, 0.05, 0], bend: [0.42, 0.08, 0] };
  const draw25: Stance = { ...coil12, grip: [-0.48, 0.98, -0.12], ...sweep(-2.7, 0.03, 1), spin: -0.4, hips: [-0.03, -0.5, 0], turn: [0.3, -0.55, 0], left: [0.24, 0, 0.5, 0.1], right: [-0.27, 0, -0.46, -0.9] };
  // Colher: a foice em pé, ao lado, e a lanterna que vai baixa à frente e sobe devagar, trazendo tudo.
  const reach15: Stance = { grip: [-0.4, 1.2, 0.12], way: [-0.12, 1, 0.04], edge: [1, 0, 0.1], free: [0.2, 0.92, 0.66], hips: [0, -0.24, 0.14], turn: [0.16, 0.12, 0], bend: [0.24, 0.12, 0], look: [0.12, 0, 0], left: [0.18, 0, 0.46, 0.1], right: [-0.22, 0, -0.3, -0.6] };
  const draw15: Stance = { ...reach15, free: [0.24, 1.52, 0.5], hips: [0, -0.08, 0.04], turn: [0, 0.05, 0], bend: [-0.08, 0.06, 0], look: [-0.12, 0, 0] };
  // Sentado num tronco, com uma perna mais à frente. A cada volta ele respira, levanta os olhos, aquece a mão e quase cochila.
  const sit16: Stance = { seat: 1, grip: [-0.4, 1.02, 0.24], way: [0.08, 1, -0.06], edge: [-0.93, 0, 0.36], free: [0.21, 0.66, 0.44], hips: [0, -0.5, -0.02], turn: [0.02, 0, 0], bend: [0.3, 0.06, 0], look: [0.16, 0.14, 0], left: [0.2, 0, 0.62, 0.2], right: [-0.18, 0, 0.36, -0.25] };
  const full16: Stance = { ...sit16, hips: [0, -0.493, -0.02], bend: [0.24, 0.05, 0], look: [0.12, 0.14, 0], free: [0.21, 0.675, 0.44], grip: [-0.4, 1.03, 0.235] };
  const sky16: Stance = { ...sit16, bend: [0.1, 0.02, 0], look: [-0.34, -0.2, 0], free: [0.2, 0.66, 0.4], grip: [-0.4, 1.04, 0.22] }, sky16b: Stance = { ...sky16, look: [-0.3, 0.3, 0] };
  const warm16: Stance = { ...sit16, bend: [0.38, 0.22, 0], look: [0.1, 0.3, 0], free: [0.46, 0.66, 0.6] }, warm16b: Stance = { ...warm16, free: [0.5, 0.7, 0.62] };
  const nod16: Stance = { ...sit16, bend: [0.4, 0.04, 0], look: [0.44, 0.02, 0], hips: [0, -0.505, -0.02] };
  // Os passatempos partem da foice no ombro.
  const calm17: Stance = { ...carry, hips: [0, -0.012, 0.02], left: [0.12, 0, 0.05, 0.2], right: [-0.12, 0, 0, -0.25] };
  const left17: Stance = { ...calm17, hips: [0.035, -0.02, 0.02], turn: [0, 0.08, 0], bend: [0, 0.22, 0], look: [0, 0.55, 0] }, right17: Stance = { ...calm17, hips: [-0.03, -0.02, 0.02], turn: [0, -0.08, 0], bend: [0, -0.2, 0], look: [-0.05, -0.6, 0] };
  const lamp17: Stance = { ...calm17, free: [0.2, 1.44, 0.44], bend: [0.05, 0.12, 0], look: [0.05, 0.26, 0] }, lamp17b: Stance = { ...lamp17, free: [0.17, 1.47, 0.42], look: [0.1, 0.2, 0], bend: [0.08, 0.1, 0] };
  const muse17: Stance = { ...calm17, free: [0.3, 1.8, 0.44], hips: [0.03, -0.03, 0.03], bend: [0.07, 0.16, 0], look: [0.1, 0.3, 0] }, muse17b: Stance = { ...muse17, free: [0.29, 1.82, 0.41], bend: [0.1, 0.17, 0], look: [0.14, 0.26, 0.05] };
  const plant17: Stance = { grip: [-0.36, 1.28, 0.3], way: [0.02, 1, 0.02], edge: [0.9, 0, 0.4], free: [0.28, 0.9, 0.12], hips: [-0.05, -0.03, 0.03], turn: [0, -0.06, 0], bend: [0.04, -0.06, 0], look: [0.04, 0.16, 0], left: [0.13, 0, 0.12, 0.3], right: [-0.12, 0, 0, -0.25] };
  const lean17: Stance = { ...plant17, hips: [-0.07, -0.045, 0.05], bend: [0.1, -0.1, 0], look: [-0.06, 0.3, 0] };
  const wheel = (a: number): Stance => ({ ...calm17, grip: [-0.36, 1.2, 0.4], way: [-0.12, Math.cos(a), Math.sin(a)], edge: [0, -Math.sin(a), Math.cos(a)], bend: [0.02, -0.12, 0], look: [0.02, -0.1, 0] });
  return {
    sit: clip('Sentado', [[0, sit16], [1.7, full16], [3.4, sit16], [4.6, sky16], [6.2, sky16], [7.8, sky16b], [9, full16], [10.4, warm16], [11.6, warm16b], [12.8, warm16], [14.2, sit16], [15.9, full16], [17.8, nod16], [19.4, nod16], [19.9, full16], [21.4, sit16]], 24),
    pastimes: [
      clip('Olha em volta', [[0, calm17], [0.9, left17], [2, left17], [3.2, right17], [4.5, right17], [5.4, calm17]], 30),
      clip('Olha a lanterna', [[0, calm17], [0.8, lamp17], [2, lamp17b], [3.1, lamp17], [4.1, calm17]], 30),
      clip('Planta a foice', [[0, calm17], [0.7, plant17], [1.7, lean17], [3.4, plant17], [4.8, lean17], [5.7, plant17], [6.5, calm17]], 30),
      clip('Gira a foice', [[0, calm17], [0.5, wheel(-0.5)], [0.75, wheel(1.1)], [1, wheel(2.7)], [1.25, wheel(4.3)], [1.5, wheel(5.8)], [1.75, wheel(7.4)], [2, wheel(9)], [2.25, wheel(10.6)], [2.5, wheel(12.1)], [3.2, calm17]], 60),
    ],
    arts: {
      arrebenta: clip('Arrebentação', [[0, { ...back20, hips: [0, -0.1, -0.02] }], [0.1, back20], [0.14, back20], [0.2, over20], [0.26, hit3], [0.56, rest3]]),
      redemoinho: clip('Redemoinho', [0, 1, 2, 3, 4, 5, 6].map((i) => [(i / 6) * REEL, reel21((i / 6) * Math.PI * 2)] as const)),
      pouso: clip('Fim do redemoinho', [[0, { ...land2, spin: 0 }], [0.3, { ...rest2, spin: 0 }]]),
      eco: clip('Eco', [[0, slip22], [0.16, slip22], [0.26, plant22], [0.4, plant22]]),
      noite: clip('Fio da noite', [[0, coil12], [0.1, hush23], [0.33, { ...hush23, hips: [-0.04, -0.48, 0] }], [0.38, mid12], [0.42, gone23], [0.72, gone23], [0.92, end12]]),
    },
    kick: clip('Chute', [[0, coil24], [0.05, coil24], [0.1, kick24], [0.16, kick24], [0.3, { ...coil24, hips: [0, -0.16, 0.08] }], [0.4, rest1]]),
    hunt: clip('Caça às Bruxas', [[0, coil12], [0.2, hold25], [0.7, { ...hold25, free: [0.38, 0.89, 0.41], hips: [0, -0.5, -0.05] }], [1.28, deep25], [1.42, draw25], [1.48, draw25], [1.54, mid12], [1.6, { ...end12, hips: [0.05, -0.4, 0.26] }], [1.8, gone23], [2.05, end12]]),
    sip: clip('Bebe', [[0, { ...calm17, free: [0.085, 1.6, 0.27], look: [-0.42, 0.05, 0], bend: [-0.1, 0.04, 0] }]]),
    muse: clip('Encara a lanterna', [[0, muse17], [2.1, muse17b], [4.2, muse17]], 24),
    gather: clip('Colhe', [[0, reach15], [0.12, reach15], [0.4, draw15], [0.7, draw15]]),
    guard: clip('Guarda', [[0, ward11], [0.08, brace11], [0.24, brace11], [0.46, ward11]]),
    deflect: clip('Desvia', [[0, brace11], [0.07, push11], [0.2, cock11], [0.4, cock11]]),
    bear: clip('Lanterna à frente', [[0, bear]]),
    hurl: clip('Arremesso', [[0, cock7], [0.1, cock7], [0.17, loose7], [0.34, wait7], [0.62, wait7], [0.72, catch7], [0.95, catch7]]),
    sling: clip('Solta a crescente', [[0, load8], [0.13, load8], [0.19, back8], [0.27, cut8], [0.36, end8], [0.6, end8]]),
    hook: clip('Abre o eclipse', [[0, offer9], [0.2, offer9], [0.3, reach9], [0.42, pull9], [0.7, pull9]]),
    temper: clip('Acende a lâmina', [[0, low10], [0.06, low10], [0.32, high10], [0.46, show10], [0.75, show10]]),
    carry: clip('Foice no ombro', [[0, carry]]),
    slashes: [
      { clip: clip('Ceifa 1', [[0, wind1], [0.12, { ...wind1, ...sweep(-2.6, 0.26, 1) }], [0.2, mid1], [0.26, end1], [0.5, rest1]]), from: 0.14, to: 0.26 },
      { clip: clip('Ceifa 2', [[0, coil2], [0.11, whirl(1.3, 0.06)], [0.18, whirl(3.5, 0.14)], [0.25, whirl(5.7, 0.05)], [0.34, land2], [0.56, rest2]]), from: 0.12, to: 0.24 },
      { clip: clip('Ceifa 3', [[0, { ...rest2, spin: 0 }], [0.15, rise3], [0.23, top3], [0.29, over3], [0.36, hit3], [0.78, rest3]]), from: 0.26, to: 0.37 },
      { clip: clip('Ceifa que sobe', [[0, low4], [0.17, { ...low4, hips: [-0.04, -0.34, -0.06] }], [0.24, mid4], [0.31, top4], [0.7, rest4]]), from: 0.19, to: 0.31 },
      { clip: clip('Moinho', [[0, coil2], [0.12, mill(1.2, 0.05, -0.1)], [0.24, mill(4.2, 0.16, 0.06)], [0.36, mill(7.2, 0.18, -0.06)], [0.48, mill(10.2, 0.1, 0.05)], [0.6, land5], [0.95, rest5]]), from: 0.14, to: 0.26 },
      { clip: clip('Cometa', [[0, crouch6], [0.08, crouch6], [0.24, leap6], [0.33, { ...leap6, grip: [-0.12, 2.36, 0.02], hips: [0, 0.84, 0.04] }], [0.4, over6], [0.47, hit6], [1.05, rest6]]), from: 0.37, to: 0.48 },
      { clip: clip('Contra-ataque', [[0, cock11], [0.07, coil12], [0.17, mid12], [0.24, end12], [0.66, { ...end12, hips: [0.03, -0.2, 0.14] }]]), from: 0.13, to: 0.25 },
      { clip: clip('Revés', [[0, wind13], [0.1, { ...wind13, ...sweep(2.4, 0.24, -1) }], [0.18, mid13], [0.25, end13], [0.52, { ...end13, hips: [-0.03, -0.16, 0.08] }]]), from: 0.12, to: 0.24 },
      { clip: clip('Rasteira', [[0, coil14], [0.1, { ...coil14, spin: -0.2 }], [0.16, low14(1.6)], [0.21, low14(3.6)], [0.27, low14(5.6)], [0.36, land14], [0.58, rest2]]), from: 0.13, to: 0.25 },
    ],
    dash: clip('Investida', [[0, lean], [0.12, { ...lean, hips: [0, -0.34, 0.16], turn: [0.62, 0, 0] }], [0.24, { ...lean, hips: [0, -0.2, 0.08], turn: [0.36, 0, 0] }]]),
    cast: clip('Conjura', [[0, raise], [0.16, raise], [0.28, throwIt], [0.55, throwIt]]),
    call: clip('Chama a lua', [[0, high], [0.55, high], [0.72, plant], [1.1, plant]]),
  };
}
