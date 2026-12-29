/**
 * Tinta e luar: o desenho dos comandos. Tudo é feito de fios que afinam nas pontas, uns de tinta escura, que apagam o que está atrás, e
 * poucos de luar por cima. O meio fica sempre limpo: é onde ele está. As peças são guardadas e reaproveitadas por `Effects`.
 */
import { BufferAttribute, BufferGeometry, Group, Matrix4, type Object3D, Quaternion, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiEngine, AsciiMaterialDef } from '../engine';
import { part } from '../models/lamps';
import { ARTS } from './arts';
import type { Effects } from './effects';

export const INK_MATERIALS: Record<string, AsciiMaterialDef> = {
  tinta: { glyphs: ' .:', color: '#0b1030', ink: [0.1, 0.5], variety: 0.3, contour: 0, crease: 0, hold: 0.3, glow: 0.3, fill: 0.95 },
};
const TAU = Math.PI * 2, FACE = new Vector3(0, 0, 1);
const wild = (n: number) => { const s = Math.sin(n * 91.7 + 2.3) * 43758.5453; return s - Math.floor(s); };
export const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
export const out = (t: number, k = 3) => (1 - Math.exp(-k * Math.min(1, t))) / (1 - Math.exp(-k));

/** Uma fita entre duas beiradas, com `n` trechos, vista dos dois lados. A normal para cima deixa a luz própria mandar. */
export function ribbon(n: number, at: (t: number, a: Vector3, b: Vector3) => void): BufferGeometry {
  const pos = new Float32Array((n + 1) * 6), index: number[] = [], a = new Vector3(), b = new Vector3();
  for (let i = 0; i <= n; i++) { at(i / n, a, b); a.toArray(pos, i * 6); b.toArray(pos, i * 6 + 3); }
  for (let i = 0; i < n; i++) { const k = i * 2; index.push(k, k + 1, k + 3, k, k + 3, k + 2, k, k + 3, k + 1, k, k + 2, k + 3); }
  const g = new BufferGeometry().setIndex(index);
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return g;
}
/** Quanto uma fita tem de largura em t: cheia no meio, nada nas pontas. */
export const taper = (t: number, p = 0.7) => Math.max(0, Math.sin(Math.PI * t)) ** p;

/** `n` arcos em volta do centro, entre os raios `near` e `far`, a até `high` metros do chão, cada um um pouco tombado. */
export function strands(n: number, seed: number, near: number, far: number, high: number, wide: number, tilt = 0.12): BufferGeometry {
  const turn = new Quaternion(), axis = new Vector3();
  return mergeGeometries(Array.from({ length: n }, (_, i) => {
    const q = (k: number) => wild(seed + i * 5.3 + k), r = near + (far - near) * q(0), from = TAU * q(1), span = 1.1 + 2.9 * q(2), w = wide * (0.35 + 0.65 * q(3)), y = high * q(4), a0 = TAU * q(5);
    turn.setFromAxisAngle(axis.set(Math.cos(a0), 0, Math.sin(a0)), tilt * (q(6) * 2 - 1));
    return ribbon(34, (t, a, b) => {
      const at = from + span * t, half = w * taper(t) * 0.5, swell = r * (1 + 0.05 * Math.sin(t * 3 + i));
      for (const [v, s] of [[a, -1], [b, 1]] as const) { v.set(Math.sin(at) * (swell + s * half), 0, Math.cos(at) * (swell + s * half)).applyQuaternion(turn); v.y += y; }
    });
  }));
}
/** Uma lua fina em pé, no plano YZ, com a barriga para +z: `thick` é a grossura no meio, e `lag`, o quanto ela fica para dentro. */
export function crest(r: number, thick: number, lag: number, from: number, to: number): BufferGeometry {
  return ribbon(44, (t, a, b) => {
    const at = from + (to - from) * t, outer = r - lag, inner = outer - thick * taper(t, 0.85);
    a.set(0, Math.cos(at) * outer, Math.sin(at) * outer);
    b.set(0, Math.cos(at) * inner, Math.sin(at) * inner);
  });
}
/** Fios que correm de z = 0 a z = 1 no plano YZ, abertos no começo e juntos no fim. */
function threads(n: number, seed: number, wide: number): BufferGeometry {
  return mergeGeometries(Array.from({ length: n }, (_, i) => {
    const q = (k: number) => wild(seed + i * 3.7 + k), side = ((i + 0.5) / n) * 2 - 1 + 0.2 * (q(0) - 0.5), w = wide * (0.5 + 0.5 * q(2)), start = 0.22 * q(3);
    return ribbon(20, (t, a, b) => {
      const z = start + (1 - start) * t, y = side * (0.12 + 0.5 * (1 - z) ** 0.7) + 0.06 * Math.sin(z * 8 + i * 2), half = w * taper(t, 0.5) * 0.5;
      a.set(0, y - half, z);
      b.set(0, y + half, z);
    });
  }));
}

const NIGHT = 'tinta', LIGHT = 'rasgo', THREAD = 'fio-estrela';

export class Ink {
  private wheel: Object3D | null = null;
  private turn = 0;
  private open = 0;
  private readonly side = new Vector3();
  private readonly ahead = new Vector3();
  private readonly face = new Quaternion();
  constructor(private readonly fx: Effects, private readonly engine: AsciiEngine) {}

  private crown() { return this.fx.take('tinta-anel', () => new Group().add(part(strands(13, 3, 0.62, 1.02, 0.35, 0.15), NIGHT), part(strands(6, 41, 0.7, 1, 0.3, 0.05), LIGHT))); }
  private storm() {
    return this.fx.take('tinta-giro', () => {
      const { radius } = ARTS.redemoinho, low = new Group().add(part(strands(15, 7, radius * 0.56, radius, 0.5, 0.34, 0.1), NIGHT), part(strands(6, 57, radius * 0.6, radius, 0.4, 0.07, 0.1), LIGHT));
      const high = new Group().add(part(strands(9, 23, radius * 0.5, radius * 0.8, 1.5, 0.2, 0.3), NIGHT), part(strands(4, 77, radius * 0.45, radius * 0.75, 1.5, 0.05, 0.3), THREAD));
      return new Group().add(low, high);
    });
  }
  private wave() {
    return this.fx.take('tinta-onda', () => new Group().add(
      part(crest(2.3, 0.74, 0.07, -0.55, 2.85), NIGHT), part(crest(2.36, 0.17, 0, -0.45, 2.75), LIGHT),
      part(mergeGeometries([crest(2.3, 0.1, 0.95, -0.2, 2.4), crest(2.3, 0.08, 1.25, 0.1, 2)]), NIGHT), part(crest(2.3, 0.05, 1.08, 0, 2.2), THREAD),
    ));
  }
  private line() { return this.fx.take('tinta-corte', () => new Group().add(part(ribbon(24, (t, a, b) => { const w = 0.15 * taper(t); a.set(t - 0.5, -w * 1.5, -0.03); b.set(t - 0.5, w * 0.7, -0.03); }), NIGHT), part(ribbon(24, (t, a, b) => { const w = 0.045 * taper(t); a.set(t - 0.5, -w, 0); b.set(t - 0.5, w, 0); }), LIGHT))); }
  private trace() { return this.fx.take('tinta-fios', () => new Group().add(part(threads(7, 5, 0.13), NIGHT), part(threads(4, 61, 0.055), LIGHT))); }

  /** Lâminas de água que sobem do chão, cada uma num ponto, viradas para quem olha. */
  private spout() {
    return this.fx.take('tinta-jorro', () => {
      const blades = (n: number, seed: number, wide: number, tall: number) => mergeGeometries(Array.from({ length: n }, (_, i) => {
        const q = (k: number) => wild(seed + i * 4.7 + k), a = TAU * (i + q(0) * 0.7) / n, r = 0.35 + 0.65 * q(1) ** 0.6, x0 = Math.sin(a) * r, z0 = Math.cos(a) * r, h = tall * (0.55 + 0.45 * q(2)) * (1.15 - 0.45 * r), lean = (q(3) - 0.5) * 0.5 + x0 * 0.25;
        // Em 45 graus entre x e z: a face fica para a câmera, que olha dali.
        return ribbon(18, (t, p, b) => { const w = wide * (1 - t) ** 0.8 * Math.min(1, t * 7 + 0.25) * 0.5, x = x0 + lean * t * t, y = h * t; p.set(x - w * 0.71, y, z0 + w * 0.71); b.set(x + w * 0.71, y, z0 - w * 0.71); });
      }));
      return new Group().add(part(blades(15, 9, 0.2, 1), NIGHT), part(blades(9, 71, 0.07, 1.08), LIGHT));
    });
  }

  /** O corte deitado: luas finas no plano do chão, com a barriga para +z, e fios que as seguem por dentro. */
  private scythed() {
    return this.fx.take('tinta-ceifa', () => {
      const flat = (r: number, thick: number, half: number, y: number, late = 0) => ribbon(52, (t, a, b) => { const at = late - half + 2 * half * t, inner = r - thick * taper(t, 0.8); a.set(Math.sin(at) * r, y, Math.cos(at) * r); b.set(Math.sin(at) * inner, y, Math.cos(at) * inner); });
      return new Group().add(part(flat(1, 0.34, 1.42, 0), NIGHT), part(flat(1.02, 0.085, 1.36, 0.02), LIGHT),
        part(mergeGeometries([flat(0.8, 0.05, 1.2, 0.03, -0.12), flat(0.62, 0.05, 1.05, 0.05, -0.25), flat(0.9, 0.03, 1.3, 0.12, 0.05)]), NIGHT), part(mergeGeometries([flat(0.72, 0.02, 1.1, 0.06, -0.18), flat(0.88, 0.018, 1.2, 0.1, -0.05)]), THREAD));
    });
  }

  /** Uma de cada, para a placa de vídeo já conhecer. */
  pieces(): Object3D[] { return [this.crown(), this.storm(), this.wave(), this.line(), this.trace(), this.spout(), this.scythed()]; }

  /** Um anel de fios que gira, abre e se desfaz. */
  ring(x: number, z: number, radius: number, time = 0.4, spin = 5): void {
    const o = this.crown(), from = wild(x + z) * TAU;
    this.fx.run(time, (k) => {
      o.position.set(x, this.fx.floor(x, z) + 0.06, z);
      o.rotation.y = from + spin * time * out(k, 2);
      o.scale.set(radius * (0.45 + 0.55 * out(k, 5)), radius * 0.6, radius * (0.45 + 0.55 * out(k, 5)));
      this.engine.look(o, { vanish: smooth((k - 0.35) / 0.65) });
    }, () => { o.visible = false; });
  }

  /** O plano que contém o caminho e mostra a face para a câmera: Z é para onde se vai, X, para quem olha. */
  private lean(heading: number): Quaternion {
    const view = this.fx.toViewer(), up = new Vector3();
    this.ahead.set(Math.sin(heading), 0, Math.cos(heading));
    this.side.copy(view).addScaledVector(this.ahead, -view.dot(this.ahead)).normalize();
    up.crossVectors(this.ahead, this.side);
    if (up.y < 0) { up.negate(); this.side.negate(); }
    return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(this.side, up, this.ahead));
  }

  /** Os fios que ele deixa por onde passou. */
  trail(from: { x: number; z: number }, heading: number, long: number): void {
    const o = this.trace(), y = this.fx.floor(from.x, from.z) + 0.75;
    o.position.set(from.x, y, from.z);
    o.quaternion.copy(this.lean(heading));
    this.fx.run(0.85, (k) => { o.scale.set(1, 1, long * out(k * 5, 3)); this.engine.look(o, { vanish: smooth((k - 0.25) / 0.75) }); }, () => { o.visible = false; });
  }

  /** A crescente em pé. O plano dela contém o caminho e se deita o bastante para a câmera sempre ver a face. */
  breaker(x: number, z: number, heading: number, long: number, load: number): void {
    const o = this.wave(), size = 1 + 0.35 * load, lean = this.lean(heading), swing = new Quaternion(), X = new Vector3(1, 0, 0), y = this.fx.floor(x, z);
    const dir = { x: Math.sin(heading), z: Math.cos(heading) };
    this.fx.run(0.46, (k) => {
      const go = out(k, 3.2), at = (long - 2.2) * go;
      o.position.set(x + dir.x * at, y + 1.05, z + dir.z * at);
      // Já nasce inteira, que o golpe para o tempo por um instante: cai de trás para a frente e segue em pé.
      o.quaternion.copy(lean).multiply(swing.setFromAxisAngle(X, -0.75 * (1 - out(k * 6, 3))));
      o.scale.setScalar(size * (0.86 + 0.24 * go));
      this.engine.look(o, { vanish: smooth((k - 0.42) / 0.58), color: '#eaf2ff', flash: 0.5 * Math.max(0, 1 - k * 5) });
    }, () => { o.visible = false; });
    this.trail({ x, z }, heading, long);
  }

  /** A caça às bruxas: varre de um lado ao outro, abre até `reach` e se desfaz. */
  reap(x: number, z: number, heading: number, reach: number): void {
    const o = this.scythed(), y = this.fx.floor(x, z);
    this.fx.run(0.52, (k) => {
      const go = out(k, 3.4), r = reach * (0.5 + 0.5 * go);
      o.position.set(x, y + 0.95, z);
      // Entra pela direita dele e termina do outro lado.
      o.rotation.set(0, heading - 0.75 * (1 - out(k * 3.2, 2.4)) + 0.12 * k, 0);
      o.scale.set(r, reach * 0.6, r);
      this.engine.look(o, { vanish: smooth((k - 0.4) / 0.6), color: '#eaf2ff', flash: 0.55 * Math.max(0, 1 - k * 5) });
    }, () => { o.visible = false; });
  }

  /** A vazante: a mesma lâmina, mas rente ao chão, dando a volta inteira. */
  ebb(x: number, z: number, heading: number, reach: number): void {
    const y = this.fx.floor(x, z);
    for (const turn of [0, Math.PI]) {
      const o = this.scythed();
      this.fx.run(0.4, (k) => {
        const go = out(k, 3), r = reach * (0.62 + 0.38 * go);
        o.position.set(x, y + 0.16, z);
        o.rotation.set(0, heading + turn + 2.6 * go, 0);
        o.scale.set(r, reach * 0.22, r);
        this.engine.look(o, { vanish: smooth((k - 0.4) / 0.6), color: '#eaf2ff', flash: 0.45 * Math.max(0, 1 - k * 5) });
      }, () => { o.visible = false; });
    }
  }

  /** A preamar: a maré sobe de uma vez, fica um instante e desce. */
  tide(x: number, z: number, radius: number): void {
    const o = this.spout(), y = this.fx.floor(x, z);
    this.ring(x, z, radius, 0.5, 4);
    o.rotation.y = 0;
    this.fx.run(0.62, (k) => {
      const up = out(k * 4.5, 3) * (1 - 0.35 * smooth((k - 0.5) / 0.5));
      o.position.set(x, y, z);
      o.scale.set(radius * (0.75 + 0.2 * k), 3.3 * up + 0.01, radius * (0.75 + 0.2 * k));
      this.engine.look(o, { vanish: smooth((k - 0.45) / 0.55), color: '#eaf2ff', flash: 0.4 * Math.max(0, 1 - k * 5) });
    }, () => { o.visible = false; });
  }
  /** A condensação junta tudo num ponto: um anel que se fecha. */
  gatherIn(x: number, z: number, radius: number, time: number): void {
    const o = this.crown();
    this.fx.run(time, (k) => { const r = radius * (1 - 0.86 * smooth(k)); o.position.set(x, this.fx.floor(x, z) + 0.1 + 0.6 * k, z); o.rotation.y = -7 * k * k; o.scale.set(r, radius * 0.5, r); this.engine.look(o, { vanish: 0.5 * (1 - smooth(k * 2)) }); }, () => { o.visible = false; });
  }
  /** E solta: riscos que saem do meio para todos os lados. */
  bloom(x: number, z: number, radius: number): void {
    const y = this.fx.floor(x, z) + 0.75;
    this.ring(x, z, radius, 0.42, 6);
    this.face.setFromUnitVectors(FACE, this.fx.toViewer());
    for (let i = 0; i < 9; i++) {
      const o = this.line(), a = (i / 9) * TAU + 0.5 * (wild(i + x) - 0.5), look = this.face.clone().multiply(new Quaternion().setFromAxisAngle(FACE, a)), way = new Vector3(1, 0, 0).applyQuaternion(look), long = radius * (0.75 + 0.5 * wild(i * 3 + z));
      this.fx.run(0.36, (k) => {
        const go = out(k, 4), size = long * (0.35 + 0.65 * Math.min(1, k * 6));
        o.position.set(x, y, z).addScaledVector(way, 0.25 + size * 0.5 + long * 0.35 * go);
        o.quaternion.copy(look);
        o.scale.set(size, 1.7 * (1 - 0.6 * k), 1);
        o.children[1]!.visible = k < 0.55;
        this.engine.look(o, { vanish: smooth((k - 0.35) / 0.65) });
      }, () => { o.visible = false; });
    }
  }

  /** O tranco do chute: três riscos curtos que abrem à frente do pé, e nada mais. */
  shove(x: number, z: number, heading: number): void {
    const y = this.fx.floor(x, z) + 0.95, lean = this.lean(heading), X = new Vector3(1, 0, 0);
    for (const [i, turn] of [-0.42, 0, 0.42].entries()) {
      const o = this.line(), look = lean.clone().multiply(new Quaternion().setFromAxisAngle(X, turn)).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -Math.PI / 2)), way = new Vector3(0, 0, 1).applyQuaternion(lean.clone().multiply(new Quaternion().setFromAxisAngle(X, turn)));
      this.fx.run(0.24, (k) => {
        const size = (i === 1 ? 1.5 : 1.1) * (0.4 + 0.6 * Math.min(1, k * 5));
        o.position.set(x, y, z).addScaledVector(way, 0.95 + size * 0.5 + 0.7 * out(k, 3));
        o.quaternion.copy(look);
        o.scale.set(size, 1.5 * (1 - 0.5 * k), 1);
        this.engine.look(o, { vanish: smooth((k - 0.3) / 0.7) });
      }, () => { o.visible = false; });
    }
  }

  /** O giro em volta dele, enquanto durar. `size` é o quanto do raio cheio, e `spin`, para que lado e com que pressa. */
  storming(on: boolean, x: number, z: number, dt: number, size = 1, spin = 1): void {
    if (on && !this.wheel) { this.wheel = this.storm(); this.open = 0; }
    if (!this.wheel) return;
    if (!on) { const o = this.wheel; this.wheel = null; this.fx.run(0.26, (k) => { o.rotation.y += 0.12; o.scale.setScalar(1 + 0.4 * out(k)); this.engine.look(o, { vanish: smooth(k) }); }, () => { o.visible = false; }); return; }
    this.open = Math.min(1, this.open + dt / 0.16);
    this.turn += dt * 11 * spin;
    const o = this.wheel, wide = size * (0.3 + 0.7 * smooth(this.open));
    o.position.set(x, this.fx.floor(x, z) + 0.05, z);
    o.rotation.y = 0;
    o.children[0]!.rotation.y = this.turn;
    o.children[1]!.rotation.y = this.turn * 1.35 + 1;
    o.scale.set(wide, 1, wide);
    this.engine.look(o, { vanish: 1 - smooth(this.open * 1.4) });
  }

  /** Os cortes do fio da noite: um feixe de riscos cruzados, cada um num instante, em volta de um ponto à frente. */
  slashes(x: number, z: number, heading: number): void {
    const cx = x + Math.sin(heading) * 2.9, cz = z + Math.cos(heading) * 2.9, y = this.fx.floor(cx, cz) + 1.05;
    this.face.setFromUnitVectors(FACE, this.fx.toViewer());
    for (let i = 0; i < 11; i++) {
      const o = this.line(), late = i * 0.024, life = 0.34, q = (k: number) => wild(i * 4.1 + k + x), angle = (i % 2 ? 1 : -1) * (0.25 + 0.75 * q(0)) + (i % 5 === 0 ? Math.PI / 2 : 0), long = 4.6 + 3.4 * q(1), off = (q(2) - 0.5) * 2.4;
      const look = this.face.clone().multiply(new Quaternion().setFromAxisAngle(FACE, angle));
      this.fx.run(late + life, (k) => {
        const t = (k * (late + life) - late) / life;
        // Ainda não é a vez dele: continua ocupado, só que sem tamanho.
        if (t < 0) { o.scale.setScalar(1e-4); return; }
        o.position.set(cx + Math.cos(heading) * off, y + (q(3) - 0.5) * 1.5, cz - Math.sin(heading) * off);
        o.quaternion.copy(look);
        o.scale.set(long * out(t * 7, 3), 1 + 0.5 * (1 - t), 1);
        // O luar passa depressa, e a tinta demora a sair.
        o.children[1]!.visible = t < 0.5;
        this.engine.look(o, { vanish: smooth((t - 0.3) / 0.7) });
      }, () => { o.visible = false; });
    }
  }

  clear(): void { if (this.wheel) this.wheel.visible = false; this.wheel = null; }
}
