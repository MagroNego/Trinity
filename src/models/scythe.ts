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
  'lamina-lua': { glyphs: '#%8H$=+~', color: '#d9def0', ink: [0.6, 1], variety: 0.1, contour: 1, crease: 0 },
  // O fio é o que se lê de longe: a foice inteira é um arco de luz.
  'fio-lua': { glyphs: '@#8&*o+', color: BLUE_MOON, core: '#eef5ff', ink: [0.8, 1], variety: 0.2, contour: 0.8, crease: 0, glow: 1.9 },
  // Desenho gravado na lâmina: um sulco e as estrelas, acesos por dentro.
  'gravura-lua': { glyphs: '*+x8o', color: '#3f7dff', core: '#d6e6ff', ink: [0.7, 1], variety: 0.2, contour: 0, crease: 0, glow: 1.5 },
  'fita-foice': { glyphs: '#%&8X=+', color: '#4a5796', ink: [0.45, 1], variety: 0.2, contour: 0.6, crease: 0.2 },
  'cabo-foice': { glyphs: '#%HX=+', color: '#7d7a92', ink: [0.5, 1], variety: 0.1, contour: 0, crease: 0 },
  'prata-foice': { glyphs: '@8%#0o=+', color: '#c3c8d8', ink: [0.55, 1], variety: 0.1, contour: 0.8, crease: 0 },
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
  const object = new Group().add(
    part(mergeGeometries([blade.body, horn.body, ...teeth]), 'lamina-lua'), part(mergeGeometries([blade.edge, horn.edge, gem]), 'fio-lua'),
    part(new TubeGeometry(shaft, 22, 0.024, 7), 'cabo-foice'), part(mergeGeometries(fittings), 'prata-foice'),
    part(mergeGeometries([...groove, ...stars]), 'gravura-lua'), part(mergeGeometries([...wraps, ...tails]), 'fita-foice'), light,
  );
  return { object, light, heel: new Vector3(0, 0.95, 0), tip: new Vector3(1.24, 0.5, 0) };
}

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

/** Um golpe: o clipe, e de que segundo a que segundo ele fere. */
export interface Strike { clip: AnimationClip; from: number; to: number }

export interface ScytheMoves {
  /** Foice no ombro, uma mão só. Para `addOverlay(carry, 'DEF-shoulderR')`. */
  carry: AnimationClip;
  slashes: readonly Strike[];
  dash: AnimationClip;
  /** Lâmina erguida: chama a magia. */
  cast: AnimationClip;
  /** Foice ao alto com as duas mãos e descida: chama a lua. */
  call: AnimationClip;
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
  return {
    carry: clip('Foice no ombro', [[0, carry]]),
    slashes: [
      { clip: clip('Ceifa 1', [[0, wind1], [0.12, { ...wind1, ...sweep(-2.6, 0.26, 1) }], [0.2, mid1], [0.26, end1], [0.5, rest1]]), from: 0.14, to: 0.26 },
      { clip: clip('Ceifa 2', [[0, coil2], [0.11, whirl(1.3, 0.06)], [0.18, whirl(3.5, 0.14)], [0.25, whirl(5.7, 0.05)], [0.34, land2], [0.56, rest2]]), from: 0.12, to: 0.24 },
      { clip: clip('Ceifa 3', [[0, { ...rest2, spin: 0 }], [0.15, rise3], [0.23, top3], [0.29, over3], [0.36, hit3], [0.78, rest3]]), from: 0.26, to: 0.37 },
    ],
    dash: clip('Investida', [[0, lean], [0.12, { ...lean, hips: [0, -0.34, 0.16], turn: [0.62, 0, 0] }], [0.24, { ...lean, hips: [0, -0.2, 0.08], turn: [0.36, 0, 0] }]]),
    cast: clip('Conjura', [[0, raise], [0.16, raise], [0.28, throwIt], [0.55, throwIt]]),
    call: clip('Chama a lua', [[0, high], [0.55, high], [0.72, plant], [1.1, plant]]),
  };
}
