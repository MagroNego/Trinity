/**
 * O que se vê do Ashband. A cinza é uma sombra de areia: massa escura, quase sem luz, que apaga o que está atrás, com grãos soltos em volta; e por dentro dela
 * corre brasa viva, laranja puxado para o vermelho. A brasa é sempre pouca: é ela que se lê, e só se lê porque o resto é escuro.
 * Nada aqui decide a luta. As peças que ficam (a cinza no chão, a roda, as flechas, a bolinha) seguem `Ashes`; as que passam vêm dos avisos dela.
 */
import { BufferGeometry, CircleGeometry, Group, type Object3D, OctahedronGeometry, Quaternion, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { type AsciiEngine, type AsciiMaterialDef, LooseGlyphs } from '../engine';
import { part } from '../models/lamps';
import { ASH, type AshArrow, type Ashes, type AshEvent } from './ashes';
import type { Effects } from './effects';
import { crest, out, ribbon, smooth, strands, taper } from './ink';

export const ASH_MATERIALS: Record<string, AsciiMaterialDef> = {
  'cinza-massa': { glyphs: ' .:%', color: '#241b1e', core: '#6a5954', ink: [0.15, 0.62], variety: 0.45, contour: 0, crease: 0, hold: 0.3, glow: 0.34, fill: 0.94 },
  'cinza-chao': { glyphs: '.,:;', color: '#3a2d2e', core: '#7c675f', ink: [0.25, 0.7], variety: 0.6, contour: 0, crease: 0, hold: 0.4, glow: 0.3, fill: 0.8 },
  'cinza-clara': { glyphs: '.:+%', color: '#6b5a54', core: '#b39a8c', ink: [0.4, 0.85], variety: 0.5, contour: 0, crease: 0, hold: 0.35, glow: 0.5 },
  'brasa-viva': { glyphs: '*+x=8', color: '#ff4314', core: '#ff9a3c', ink: [0.75, 1], variety: 0.25, contour: 0, crease: 0, hold: 0.4, glow: 2.1 },
  'brasa-rubra': { glyphs: '*x8@', color: '#d81e10', core: '#ff5a24', ink: [0.7, 1], variety: 0.2, contour: 0.5, crease: 0, hold: 0.4, glow: 1.7 },
};
/** Os vultos da esquiva, quando o anel está na mão: areia escura com a beira em brasa, no lugar do luar. */
export const ASH_GHOST: AsciiMaterialDef = { glyphs: '.:%*x', color: '#5a2a1c', core: '#ff6a2c', ink: [0.3, 0.9], variety: 0.5, contour: 1.2, crease: 0, inner: 0, hold: 0.5, glow: 0.8 };
export const EMBER = '#ff6a2c';
/** Os grãos: três partes de cinza para uma de brasa. */
export const GRAINS = ['#2f2527', '#4a3c3b', '#7a6962', '#5a4a48', '#3a2e30', '#ff5a24', '#ff3216', '#ffb15e'] as const;

const TAU = Math.PI * 2, FRONT = new Vector3(0, 0, 1), UP = new Vector3(0, 1, 0);
const wild = (n: number) => { const s = Math.sin(n * 53.9 + 1.7) * 43758.5453; return s - Math.floor(s); };
/** `n` caminhos de `steps` pontos, como em `effects.ts`: `at` diz onde o grão está em t e quanto se vê dele. */
function paths(n: number, steps: number, at: (q: (k: number) => number, t: number) => readonly [number, number, number, number]): Float32Array {
  const o = new Float32Array(n * steps * 4);
  for (let i = 0; i < n; i++) for (let k = 0; k < steps; k++) o.set(at((j) => wild(i * 6.31 + j * 4.17 + n), k / (steps - 1)), (i * steps + k) * 4);
  return o;
}
/** Grãos que não param: cada um recomeça sozinho. */
const drift = (count: number, period: number, size: readonly [number, number], at: Parameters<typeof paths>[2], full = 80) =>
  new LooseGlyphs({ count, period, steps: 14, glyphs: ".:,'%*", colors: [...GRAINS], size, turn: 0.5, glow: 0.75, tint: 0.2, plate: 0.55, full, paths: paths(count, 14, at) });

/** Um disco de beira rasgada, com `lobes` línguas. */
function patch(seed: number): BufferGeometry {
  const g = new CircleGeometry(1, 56).rotateX(-Math.PI / 2), p = g.getAttribute('position');
  for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 0.86 + 0.09 * Math.sin(a * 3 + seed) + 0.06 * Math.sin(a * 7 + seed * 2) + 0.04 * Math.sin(a * 13); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  return g.deleteAttribute('uv') as BufferGeometry;
}
/** Estilhaços em volta do centro, cada um na sua altura. */
const shards = (n: number, seed: number, low: number, high: number, size: number) => mergeGeometries(Array.from({ length: n }, (_, i) => {
  const q = (k: number) => wild(seed + i * 7.7 + k), a = TAU * (i + 0.6 * q(0)) / n, r = 0.3 + 0.62 * q(1), k = size * (0.6 + 0.8 * q(2));
  return new OctahedronGeometry(1).scale(k * 0.55, k * 1.5, k * 0.4).rotateZ((q(3) - 0.5) * 1.6).rotateY(q(4) * TAU).translate(Math.sin(a) * r, low + (high - low) * q(5), Math.cos(a) * r).deleteAttribute('uv');
}));
/** Línguas de areia que sobem do chão, viradas para quem olha: `wide` na base, `tall` no alto. */
const tongues = (n: number, seed: number, wide: number, tall: number, lean = 0.7) => mergeGeometries(Array.from({ length: n }, (_, i) => {
  const q = (k: number) => wild(seed + i * 4.7 + k), a = TAU * (i + q(0) * 0.7) / n, r = 0.12 + 0.5 * q(1), x0 = Math.sin(a) * r, z0 = Math.cos(a) * r, h = tall * (0.5 + 0.5 * q(2)) * (1.2 - 0.7 * r);
  return ribbon(16, (t, p, b) => { const w = wide * (1 - t) ** 0.7 * Math.min(1, t * 6 + 0.3) * 0.5, go = t * t * lean, x = x0 * (1 + go * 2.4) + 0.05 * Math.sin(t * 7 + i), z = z0 * (1 + go * 2.4), y = h * t; p.set(x - w * 0.71, y, z + w * 0.71); b.set(x + w * 0.71, y, z - w * 0.71); });
}));

export class AshShow {
  private readonly ground: Group;
  private readonly dunes: Object3D;
  private readonly veins: Object3D;
  private readonly dust: LooseGlyphs;
  private readonly lights: Group;
  private readonly wheel: Group;
  private readonly gust: LooseGlyphs;
  private readonly swirl: LooseGlyphs;
  /** As brasas miúdas entre os fragmentos. */
  private readonly cinders: LooseGlyphs;
  /** A bolinha que o acompanha, os grãos em volta dela, e onde ela está: vai atrás dele como uma mola, sempre um pouco atrasada. */
  private readonly orb: Group;
  private readonly halo: LooseGlyphs;
  private readonly at = new Vector3();
  private readonly drag = new Vector3();
  private kick = 0;
  private trail = 0;
  private readonly bow: Group;
  private readonly lane: Object3D;
  private readonly arrows = new Map<AshArrow, { o: Object3D; due: number }>();
  /** Quanto cada peça já abriu, de 0 a 1. */
  private readonly open = { ground: 0, embers: 0, wheel: 0, bow: 0, hand: 0, orb: 0 };
  /** O estalo a caminho: quanto a cinza já se juntou. */
  private pull = 0;
  private clock = 0;
  private readonly face = new Quaternion();

  constructor(private readonly fx: Effects, private readonly engine: AsciiEngine) {
    const add = <T extends Object3D>(o: T): T => { engine.add(o, { layer: 'detail', material: (_m, source) => source.name, castShadow: false }); o.visible = false; return o; };
    this.dunes = new Group().add(part(strands(15, 11, 0.15, 0.98, 0.05, 0.15, 0.02), 'cinza-massa'), part(strands(8, 31, 0.3, 0.9, 0.1, 0.07, 0.03), 'cinza-clara'));
    // Os veios brilham à parte: por isso não vão dentro do chão.
    this.veins = add(new Group().add(part(strands(9, 71, 0.18, 0.92, 0.05, 0.05, 0.02), 'brasa-viva'), part(strands(5, 91, 0.3, 0.98, 0.05, 0.04, 0.02), 'brasa-rubra')));
    this.ground = add(new Group().add(part(patch(2), 'cinza-chao'), this.dunes));
    this.lights = add(new Group().add(part(shards(9, 5, 0.5, 1.9, 0.15), 'brasa-viva'), part(shards(9, 47, 0.7, 2.2, 0.16), 'brasa-rubra'), part(shards(10, 87, 0.3, 1.7, 0.09), 'cinza-massa')));
    const low = new Group().add(part(strands(12, 7, 0.42, 1, 0.4, 0.15, 0.1), 'cinza-massa'), part(strands(7, 37, 0.5, 0.98, 0.5, 0.06, 0.12), 'cinza-clara'), part(strands(8, 57, 0.45, 1, 0.45, 0.045, 0.1), 'brasa-viva')), high = new Group().add(part(strands(11, 23, 0.2, 0.7, 2.2, 0.1, 0.25), 'cinza-massa'), part(strands(5, 93, 0.25, 0.7, 2, 0.05, 0.25), 'cinza-clara'), part(strands(6, 77, 0.2, 0.62, 2.2, 0.04, 0.25), 'brasa-rubra'));
    this.wheel = add(new Group().add(low, high));
    // Miolo em brasa, casca de cinza rachada: a brasa aparece pelas frestas.
    this.orb = add(new Group().add(part(new OctahedronGeometry(0.115, 2).deleteAttribute('uv') as BufferGeometry, 'brasa-viva'), part(mergeGeometries(Array.from({ length: 11 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 11, a = i * 2.4, r = Math.sqrt(1 - y * y), k = 0.055 + 0.03 * wild(i * 3.1); return new OctahedronGeometry(1).scale(k * 1.25, k, k * 0.8).rotateY(-a).rotateZ(wild(i) * 2).translate(Math.cos(a) * r * 0.15, y * 0.15, Math.sin(a) * r * 0.15).deleteAttribute('uv'); })), 'cinza-massa')));
    this.bow = add(new Group().add(part(crest(0.92, 0.13, 0, 0.45, 2.7), 'cinza-massa'), part(crest(0.94, 0.035, 0, 0.55, 2.6), 'brasa-viva')));
    // Vermelho corrido no chão é aviso de golpe inimigo: a mira é de cinza clara, em traços, com uma brasa miúda entre eles.
    this.lane = add(new Group().add(part(mergeGeometries(Array.from({ length: 9 }, (_, i) => ribbon(6, (t, a, b) => { const w = 0.05 * taper(t, 0.5), z = 1.6 + i * 1.15 + 0.62 * t; a.set(-w, 0, z); b.set(w, 0, z); }))), 'cinza-clara'), part(mergeGeometries(Array.from({ length: 8 }, (_, i) => new OctahedronGeometry(0.055).scale(1, 0.3, 1).translate(0, 0, 2.48 + i * 1.15).deleteAttribute('uv') as BufferGeometry)), 'brasa-viva')));
    this.dust = drift(90, 2.6, [0.7, 1.4], (q, t) => { const a = q(1) * TAU + 0.9 * t, r = Math.sqrt(q(2)); return [Math.cos(a) * r, 0.06 + (0.25 + 1.1 * q(3) ** 2) * t, Math.sin(a) * r, Math.sin(Math.PI * t) * 0.9]; });
    this.gust = drift(150, 0.9, [0.8, 1.6], (q, t) => { const a = q(1) * TAU - 5.4 * t, h = q(3), r = (1 - 0.5 * h) * (0.55 + 0.45 * q(2)) * (1 - 0.25 * t); return [Math.cos(a) * r, 0.1 + 2 * h + 0.4 * t, Math.sin(a) * r, Math.sin(Math.PI * t)]; });
    this.swirl = drift(26, 0.85, [0.6, 1.15], (q, t) => { const a = q(1) * TAU + 6 * t, r = 0.06 + 0.2 * q(2) * (0.4 + t); return [Math.cos(a) * r, (q(3) - 0.6) * 0.34 + 0.18 * t, Math.sin(a) * r, Math.sin(Math.PI * t) * 0.95]; }, 60);
    this.halo = drift(24, 1.1, [0.6, 1.1], (q, t) => { const a = q(1) * TAU + 5 * t, r = 0.2 + 0.14 * q(2) * Math.sin(Math.PI * t); return [Math.cos(a) * r, (q(3) - 0.5) * 0.3 - 0.12 * t, Math.sin(a) * r, Math.sin(Math.PI * t) * 0.9]; }, 60);
    this.cinders = new LooseGlyphs({ count: 84, period: 2.2, steps: 14, glyphs: '*x8+%', colors: ['#ff3a12', '#ff5a1c', '#e0200c', '#ff8a34', '#ff4a18', '#5a2a22'], size: [1, 2.1], turn: 0.7, glow: 1.3, tint: 0, plate: 0.5, full: 70, paths: paths(84, 14, (q, t) => { const a = q(1) * TAU + 0.7 * t, r = Math.sqrt(q(2)); return [Math.cos(a) * r, 0.35 + 1.7 * q(3) + 0.22 * Math.sin(t * TAU + q(4) * 6), Math.sin(a) * r, Math.min(1, 3 * Math.sin(Math.PI * t))]; }) });
    for (const g of [this.dust, this.gust, this.swirl, this.cinders, this.halo]) { engine.scene.add(g); g.visible = false; }
  }

  private pillar() { return this.fx.take('cinza-coluna', () => new Group().add(part(tongues(34, 9, 0.15, 1), 'cinza-massa'), part(tongues(20, 71, 0.075, 1.15), 'brasa-viva'), part(tongues(14, 131, 0.06, 1.05, 1), 'brasa-rubra'))); }
  private crown() { return this.fx.take('cinza-anel', () => new Group().add(part(strands(14, 3, 0.62, 1.02, 0.35, 0.13), 'cinza-massa'), part(strands(8, 41, 0.72, 1, 0.3, 0.05), 'brasa-viva'))); }
  private scar() { return this.fx.take('cinza-marca', () => new Group().add(part(patch(5), 'cinza-chao'), part(strands(10, 63, 0.15, 0.85, 0.02, 0.05, 0.01), 'brasa-rubra'))); }
  private fan() { return this.fx.take('cinza-leque', () => { const flat = (r: number, thick: number, half: number, lag = 0) => crest(r, thick, lag, Math.PI / 2 - half, Math.PI / 2 + half).rotateZ(Math.PI / 2); return new Group().add(part(mergeGeometries([flat(1, 0.42, 1.15), flat(0.72, 0.16, 0.95).translate(0, 0.05, 0)]), 'cinza-massa'), part(mergeGeometries([flat(1.02, 0.06, 1.05).translate(0, 0.02, 0), flat(0.66, 0.03, 0.85).translate(0, 0.07, 0)]), 'brasa-viva')); }); }
  /** Um golpe de mão: a cinza abre em leque à frente dele, do lado de onde o braço veio. */
  swat(x: number, y: number, z: number, heading: number, reach: number, side: number): void {
    const o = this.fan();
    this.fx.run(0.3, (k) => {
      const go = out(k, 5);
      o.position.set(x, y, z);
      o.rotation.set(0, heading + side * (0.9 - 1.1 * go), 0);
      o.scale.set(reach * (0.55 + 0.45 * go), 1, reach * (0.55 + 0.45 * go));
      o.children[1]!.visible = k < 0.6;
      this.engine.look(o, { vanish: smooth((k - 0.25) / 0.75) });
    }, () => { o.visible = false; });
    this.fx.spark('cinza-bate', x + Math.sin(heading) * reach * 0.5, y, z + Math.cos(heading) * reach * 0.5, heading, 0.9);
  }
  private shaft() {
    return this.fx.take('cinza-flecha', () => new Group().add(part(mergeGeometries([0, 1, 2].map((i) => ribbon(16, (t, a, b) => { const w = 0.1 * taper(t, 0.5), c = Math.cos(i * 1.05), s = Math.sin(i * 1.05), z = -1.5 + 1.7 * t; a.set(-w * c, -w * s, z); b.set(w * c, w * s, z); }))), 'cinza-massa'),
      part(new OctahedronGeometry(0.1).scale(0.8, 0.8, 2.6).translate(0, 0, 0.26).deleteAttribute('uv') as BufferGeometry, 'brasa-viva'), part(ribbon(16, (t, a, b) => { const w = 0.03 * taper(t, 0.5), z = -1.3 + 1.5 * t; a.set(-w, w, z); b.set(w, -w, z); }), 'brasa-rubra')));
  }
  private bolt() {
    return this.fx.take('cinza-tiro-corpo', () => new Group().add(part(mergeGeometries([0, 1, 2, 3].map((i) => ribbon(14, (t, a, b) => { const w = 0.15 * taper(t, 0.45), c = Math.cos(i * 0.785), s = Math.sin(i * 0.785), z = -1.7 + 2 * t; a.set(-w * c, -w * s, z); b.set(w * c, w * s, z); }))), 'cinza-massa'),
      part(mergeGeometries([new OctahedronGeometry(0.15).scale(0.7, 0.7, 4.4).translate(0, 0, 0.1).deleteAttribute('uv'), new OctahedronGeometry(0.07).scale(1, 1, 7).translate(0.09, 0.05, -0.7).deleteAttribute('uv')] as BufferGeometry[]), 'brasa-viva')));
  }
  /** O tiro da bolinha: sai dela e chega em quem levou o golpe. */
  private fling(from: Vector3, to: Vector3, time: number): void {
    const o = this.bolt(), a = from.clone(), way = to.clone().sub(a), look = new Quaternion().setFromUnitVectors(FRONT, way.clone().normalize());
    this.fx.run(time, (k) => { o.position.copy(a).addScaledVector(way, k); o.quaternion.copy(look); o.scale.setScalar(0.55); this.engine.look(o, { vanish: 0 }); }, () => { o.visible = false; });
  }
  /** Um tiro da rajada: a cinza sai da mão reta e se crava lá na frente. */
  private dart(from: Vector3, heading: number, size: number): void {
    const o = this.bolt(), { x, y, z } = from, sx = Math.sin(heading), sz = Math.cos(heading), far = ASH.rajada.reach, end = this.fx.floor(x + sx * far, z + sz * far) + 1.1;
    this.fx.run(0.22, (k) => {
      const go = 0.6 + far * k;
      o.position.set(x + sx * go, y + (end - y) * k, z + sz * go);
      o.quaternion.copy(this.face.setFromAxisAngle(UP, heading));
      o.scale.set(size * 1.25, size * 1.25, size * 1.2);
      this.engine.look(o, { vanish: smooth((k - 0.7) / 0.3) });
    }, () => { o.visible = false; });
  }
  /** Uma de cada, para a placa de vídeo já conhecer. */
  pieces(): Object3D[] { const all = [this.pillar(), this.crown(), this.scar(), this.shaft(), this.fan(), this.bolt()]; for (const o of [this.ground, this.veins, this.lights, this.wheel, this.bow, this.lane, this.dust, this.gust, this.swirl, this.cinders, this.orb, this.halo]) { o.visible = true; } return [...all, this.ground, this.veins, this.lights, this.wheel, this.bow, this.lane, this.dust, this.gust, this.swirl, this.cinders, this.orb, this.halo]; }
  clear(): void {
    for (const o of [this.ground, this.veins, this.lights, this.wheel, this.bow, this.lane, this.dust, this.gust, this.swirl, this.cinders, this.orb, this.halo]) o.visible = false;
    for (const { o } of this.arrows.values()) o.visible = false;
    this.arrows.clear();
    Object.assign(this.open, { ground: 0, embers: 0, wheel: 0, bow: 0, hand: 0, orb: 0 });
  }

  /** A explosão: a cinza rompe o chão em línguas, abre em anel e deixa uma marca que esfria. `force` de 0 a 1. */
  private boom(x: number, z: number, radius: number, force: number): void {
    const { fx } = this, y = fx.floor(x, z), up = this.pillar(), ring = this.crown(), scar = this.scar(), time = 0.5 + 0.3 * force, spin = wild(x + z) * TAU;
    up.position.set(x, y, z);
    scar.position.set(x, y + 0.03, z);
    ring.position.set(x, y + 0.08, z);
    up.rotation.y = 0;
    fx.run(time, (k) => {
      const go = out(k, 6), fall = smooth((k - 0.4) / 0.6);
      up.scale.set(radius * (0.3 + 0.36 * go), (1.5 + 2.6 * force) * go * (1 - 0.5 * fall), radius * (0.3 + 0.36 * go));
      ring.rotation.y = spin + 2.6 * go;
      ring.scale.set(radius * (0.3 + 0.8 * go), 1.2, radius * (0.3 + 0.8 * go));
      up.children[1]!.visible = k < 0.6;
      this.engine.look(up, { vanish: fall });
      this.engine.look(ring, { vanish: smooth((k - 0.3) / 0.7) });
    }, () => { up.visible = ring.visible = false; });
    fx.run(1.5 + force, (k) => { const r = radius * 0.92 * Math.min(1, out(k * 8, 4)); scar.scale.set(r, 1, r); this.engine.look(scar, { vanish: smooth((k - 0.35) / 0.65) }); }, () => { scar.visible = false; });
    fx.burst('cinza-explode', x, 0.1, z, spin, radius / 4.2);
    fx.burst('poeira', x, 0, z, 0, 0.8 + force);
    fx.flash('#ff7a36', x, 1.4, z, 22 + 34 * force, 0.3 + 0.35 * force);
    fx.shake = Math.max(fx.shake, 0.08 + 0.24 * force);
  }

  /** Os avisos das regras. `hand` é onde está a mão do anel. */
  on(e: AshEvent, hand: Vector3): void {
    const { fx } = this;
    switch (e.type) {
      case 'cinza': if (e.ash === 'flecha') fx.spark('cinza-rastro', e.x, fx.floor(e.x, e.z), e.z, e.heading + Math.PI); else if (e.ash === 'salto') fx.burst('cinza-sobe', e.x, 0, e.z, 0, 0.8); else if (e.ash === 'esfera') fx.spark('cinza-junta', hand.x, hand.y - 0.9, hand.z, 0, 0.45); break;
      case 'cinza-sai':
        if (e.ash === 'rajada') { const last = e.n === ASH.rajada.hits - 1; this.dart(hand, e.heading + (last ? 0 : (wild(e.n * 3 + this.clock) - 0.5) * 0.1), last ? 1.5 : 0.8); fx.spark(last ? 'cinza-tirao' : 'cinza-tiro', hand.x, hand.y - 0.05, hand.z, e.heading + (last ? 0 : (wild(e.n + this.clock) - 0.5) * 0.12)); if (last || e.n % 3 === 0) fx.flash('#ff7a36', hand.x, hand.y - fx.floor(hand.x, hand.z), hand.z, last ? 20 : 7, last ? 0.25 : 0.1); if (last) fx.shake = Math.max(fx.shake, 0.1); }
        else if (e.ash === 'flecha') { fx.spark('cinza-tirao', hand.x, hand.y, hand.z, e.heading, 0.7); fx.flash('#ff7a36', e.x, 1.4, e.z, 12, 0.2); }
        break;
      case 'punhado': {
        // Vai em arco, desfazendo-se atrás.
        const y0 = hand.y, x0 = hand.x, z0 = hand.z, y1 = fx.floor(e.to.x, e.to.z) + 0.1, heading = Math.atan2(e.to.x - x0, e.to.z - z0);
        let due = 0;
        fx.run(e.time, (k) => { if (k < due) return; due += 0.12; fx.spark('cinza-cauda', x0 + (e.to.x - x0) * k, y0 + (y1 - y0) * k + 1.3 * 4 * k * (1 - k) * 0.5, z0 + (e.to.z - z0) * k, heading, 1.3); }, () => {});
        break;
      }
      case 'cinzas-caem': this.open.ground = 0; fx.burst('cinza-cai', e.x, 0, e.z, 0, e.radius / 2.6); fx.burst('poeira', e.x, 0, e.z, 0, 1); fx.shake = Math.max(fx.shake, 0.05); break;
      case 'brasas': this.open.embers = 0; fx.burst('cinza-sobe', e.x, 0, e.z, 0, e.radius / 1.6); fx.flash('#ff5a24', e.x, 1.1, e.z, 18, 0.5); break;
      case 'estala': fx.spark('estalo', hand.x, hand.y, hand.z, 0, e.ash === 'estalo' ? 1.5 : 1); fx.flash('#ffe2b8', hand.x, hand.y - fx.floor(hand.x, hand.z), hand.z, e.ash === 'estalo' ? 16 : 9, 0.09); if (e.ash === 'estalo') fx.hush = Math.max(fx.hush, 0.7); break;
      case 'explode': this.boom(e.x, e.z, e.radius, e.force); break;
      // Nasce na palma dele, e de lá vai para o ombro; no fim, esfarela.
      case 'esfera': if (e.on) { this.at.copy(hand).y += 0.22; this.drag.set(0, 1.2, 0); this.open.orb = 0; fx.flash('#ff7a36', hand.x, hand.y - fx.floor(hand.x, hand.z), hand.z, 9, 0.3); } else fx.spark('cinza-bate', this.at.x, this.at.y, this.at.z, 0, 0.7); break;
      case 'esfera-atira': this.kick = 1; this.fling(this.at, new Vector3(e.x, fx.floor(e.x, e.z) + 1.15, e.z), e.time); break;
      default: break;
    }
  }

  /** A bolinha vai atrás dele, na altura do ombro. Quando ele corre ou salta, fica para trás e larga um fio de cinza. */
  private follow(dt: number, left: number, hero: { x: number; z: number; heading: number }, time: number): void {
    const { fx, orb, halo, at, drag, open } = this, k = (open.orb = Math.min(1, Math.max(0, open.orb + dt * (left > 0 ? 1 / 0.25 : -1 / 0.12))));
    orb.visible = halo.visible = k > 0;
    if (k <= 0) return;
    const { heading: a } = hero, x = hero.x - Math.cos(a) * 0.86 - Math.sin(a) * 0.26, z = hero.z + Math.sin(a) * 0.86 - Math.cos(a) * 0.26, y = fx.floor(hero.x, hero.z) + 1.86 + 0.09 * Math.sin(time * 2.6), far = Math.hypot(x - at.x, z - at.z);
    // Mola de verdade: passa um pouco do lugar e volta. Muito longe, ele mudou de lugar no mundo, e ela aparece do lado.
    if (far > 14) at.set(x, y, z);
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    for (let i = 0; i < n; i++) { drag.x += ((x - at.x) * 60 - drag.x * 11) * h; drag.y += ((y - at.y) * 60 - drag.y * 11) * h; drag.z += ((z - at.z) * 60 - drag.z * 11) * h; at.addScaledVector(drag, h); }
    this.kick = Math.max(0, this.kick - dt / 0.16);
    orb.position.copy(at);
    orb.rotation.set(time * 0.9, time * 1.7, 0);
    orb.scale.setScalar(1.35 * smooth(k) * (1 + 0.35 * this.kick));
    this.engine.look(orb, { color: '#ffd9a0', flash: 0.7 * this.kick });
    halo.position.copy(at);
    halo.share = smooth(k);
    if (drag.length() > 4 && (this.trail -= dt) <= 0) { this.trail = 0.045; fx.spark('cinza-cauda', at.x, at.y, at.z, Math.atan2(drag.x, drag.z), 0.5); }
  }
  /** Um passo de tudo o que fica. `held` diz se o anel está na mão; `lead`, a mão da frente, onde nasce o arco. */
  update(dt: number, ashes: Ashes, held: boolean, hero: { x: number; z: number; heading: number }, act: { ash: string; t: number; shot: number } | null, hand: Vector3, lead: Vector3): void {
    const { fx, engine, open } = this, ease = (k: keyof typeof open, on: boolean, up: number, down: number) => (open[k] = Math.min(1, Math.max(0, open[k] + dt * (on ? 1 / up : -1 / down)))), time = engine.weather.time;
    this.clock += dt;
    // Em volta da mão do anel sempre corre um fio de cinza; usando uma skill, ele engrossa.
    this.swirl.visible = ease('hand', held, 0.3, 0.2) > 0;
    if (this.swirl.visible) { this.swirl.position.copy(hand); this.swirl.share = open.hand * (act ? 1 : 0.45); this.swirl.scale.setScalar(act ? 1.5 : 1); }
    const { field, wheel } = ashes, folding = act?.ash === 'estalo' && act.t < ASH.estalo.from && !!field;
    this.pull = folding ? Math.min(1, act!.t / ASH.estalo.snap) : 0;
    this.ground.visible = this.veins.visible = this.dust.visible = !!field;
    if (field) {
      const k = ease('ground', true, 0.22, 0.2), y = fx.floor(field.x, field.z), wide = field.radius * smooth(k) * (1 - 0.62 * smooth(this.pull)), beat = 0.5 + 0.5 * Math.sin(time * 3.1);
      this.ground.position.set(field.x, y + 0.035, field.z);
      this.ground.scale.set(wide, 1 + 3 * this.pull, wide);
      this.veins.position.copy(this.ground.position).setY(y + 0.06);
      this.veins.scale.copy(this.ground.scale);
      this.dunes.rotation.y = time * 0.35 + 9 * this.pull ** 2;
      this.veins.rotation.y = -time * 0.22 + 11 * this.pull ** 2;
      engine.look(this.veins, { color: '#ff7a2c', flash: 0.1 + 0.3 * beat * (1 - this.pull) + 0.6 * this.pull });
      this.dust.position.set(field.x, y, field.z);
      this.dust.scale.set(wide, 1, wide);
      this.dust.share = smooth(k);
    }
    this.follow(dt, ashes.orb, hero, time);
    // As brasas pairam, cada roda para um lado; no estalo, juntam-se num ponto.
    const up = ashes.embers !== null && !!field;
    this.lights.visible = this.cinders.visible = up;
    if (up && field) {
      const k = smooth(ease('embers', true, 0.32, 0.2)), shut = smooth(this.pull), r = field.radius * 0.86 * k * (1 - 0.9 * shut);
      this.lights.position.set(field.x, fx.floor(field.x, field.z) + 0.12 * Math.sin(time * 1.9) + 1.0 * shut, field.z);
      this.lights.scale.set(r, k * (1 - 0.75 * shut), r);
      this.lights.children.forEach((o, i) => { o.rotation.y = time * [0.8, -0.6, 0.45][i]! + (i % 2 ? -1 : 1) * 8 * shut * shut; });
      engine.look(this.lights, { color: '#ffb46a', flash: 0.75 * shut });
      this.cinders.position.copy(this.lights.position);
      this.cinders.scale.set(r, this.lights.scale.y, r);
      this.cinders.share = k;
    }
    this.wheel.visible = this.gust.visible = !!wheel;
    if (wheel) {
      const k = smooth(wheel.t / 0.22), shut = wheel.fuse >= 0 ? 1 - Math.max(0, wheel.fuse) / ASH.roda.late : 0, r = ASH.roda.radius * k * (1 - 0.6 * shut), y = fx.floor(wheel.x, wheel.z) + 0.05;
      this.wheel.position.set(wheel.x, y, wheel.z);
      this.wheel.scale.set(r, k * (1 + 0.3 * shut), r);
      this.wheel.children[0]!.rotation.y = -wheel.t * 7.5;
      this.wheel.children[1]!.rotation.y = -wheel.t * 10.5 + 1;
      engine.look(this.wheel, { vanish: 1 - k, color: '#ffcf96', flash: 0.6 * shut });
      this.gust.position.set(wheel.x, y, wheel.z);
      this.gust.scale.set(r, 1, r);
      this.gust.share = k;
    }
    // O arco nasce na mão da frente, de barriga para o alvo; no chão, um risco de brasa mostra para onde vai a flecha.
    const aiming = act?.ash === 'flecha' && act.shot < 0 && act.t > ASH.flecha.dash * 0.6, y = fx.floor(hero.x, hero.z);
    this.bow.visible = ease('bow', aiming, 0.12, 0.1) > 0;
    this.lane.visible = aiming;
    if (this.bow.visible) { this.bow.position.set(lead.x - Math.sin(hero.heading) * 0.72, lead.y, lead.z - Math.cos(hero.heading) * 0.72); this.bow.rotation.set(0, hero.heading, 0); this.bow.scale.setScalar(smooth(open.bow)); engine.look(this.bow, { vanish: 1 - open.bow }); }
    if (aiming) { this.lane.position.set(hero.x, y + 0.06, hero.z); this.lane.rotation.y = hero.heading; }
    for (const a of ashes.arrows) {
      let s = this.arrows.get(a);
      if (!s) this.arrows.set(a, (s = { o: this.shaft(), due: 0 }));
      s.o.position.set(a.x, fx.floor(a.x, a.z) + 1.25, a.z);
      s.o.quaternion.copy(this.face.setFromAxisAngle(UP, a.heading));
      s.o.rotateOnAxis(FRONT, a.t * 14);
      if (a.t >= s.due) { s.due = a.t + 0.03; fx.burst('cinza-cauda', a.x, 1.25, a.z, a.heading, 0.9); }
    }
    for (const [a, { o }] of this.arrows) if (!ashes.arrows.includes(a)) { o.visible = false; this.arrows.delete(a); }
  }
}
