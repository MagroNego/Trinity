/** A maquete do mapa em cena: a terra em miniatura, longe de tudo, com o céu e a câmera dela. */
import { type Object3D, Vector3 } from 'three';
import type { AsciiEngine } from '../engine';
import { GlyphAtlas } from '../engine/atlas/glyph-atlas';
import { type Diorama, diorama, PIECE } from '../models/diorama';
import { bosqueLand } from '../world/bosque';
import type { FoeKind, Land } from '../world/land';
import { FACES } from './bounty';
import { FOES } from './foes';
import { FINEST } from './graphics';
import { type Air, byName, FACING } from './realms/common';
import type { Worlds } from './realms';

/** Onde ela fica no mundo: fora do alcance de qualquer luz e de qualquer lugar. */
const FAR = { x: -1200, z: -1200 } as const;
/** Fim de tarde sobre a mesa: um sol só, alto, para a sombra dizer a altura de cada coisa. */
const AIR: Air = {
  sun: { color: '#ffe0b4', intensity: 3.5, from: [-4.4, 4.6, 1.4] }, sky: { color: '#8c9ddc', ground: '#4f4a58', intensity: 0.95 }, fill: { color: '#8f8fd0', intensity: 0.45 },
  wet: 0, rain: 0, wind: [0, 0], fog: { density: 0, height: 0.4, patches: 0, color: '#8d92b4' },
  grade: { saturation: 1.02, contrast: 1.06, light: [1.02, 1, 0.98], shadow: [0.004, 0.008, 0.035] }, shafts: 0, halos: 0.4, lamp: 0,
};

/** Um corpo só para olhar: parado, respirando, virado para `heading`. */
export interface Figure { readonly root: Object3D; idle(dt: number): void }

export class MapStage {
  private readonly pieces: (Figure & { readonly id: string; wait: number })[] = [];
  private beat = 0;
  private clock = 0;
  private model: Diorama | null = null;
  /** Para onde a câmera olhava quando o mapa se abriu. */
  private from: { target: Vector3; scale: number } | null = null;
  private readonly at = new Vector3();
  constructor(private readonly engine: AsciiEngine, private readonly worlds: Pick<Worlds, 'lend'>, private readonly figure: (kind: FoeKind, heading: number) => Figure, readonly land: Land = bosqueLand) {}
  /** Monta a maquete, se ainda não existe. Leva meio segundo: quem chama escolhe uma hora em que ninguém vê. */
  prepare(): Diorama {
    if (this.model) return this.model;
    const d = (this.model = diorama(this.land));
    // As letras miúdas também se desenham uma vez só: aqui, e não no meio de uma luta.
    for (const k of [1, 2]) GlyphAtlas.of({ ...(k === 1 ? this.engine.layers.scenery : this.engine.layers.detail).options, cellWidth: FINEST.width / k, cellHeight: FINEST.height / k });
    d.object.position.set(FAR.x, 0, FAR.z);
    d.object.visible = false;
    // Cada lugar é uma coisa à parte, para poder acender sozinho; o resto é um objeto só.
    const places = [...d.marks.values()];
    for (const g of places) g.removeFromParent();
    this.engine.add(d.object, { layer: (m) => (/^chao:/.test(m.name) ? 'scenery' : 'detail'), material: byName, castShadow: (m) => !/^chao:agua/.test(m.name) });
    for (const g of places) d.object.add(this.engine.add(g, { layer: 'detail', material: byName }));
    // De três quartos: é de lado que se conhece um bicho.
    for (const [id, kind] of Object.entries(FACES)) {
      const base = d.marks.get(id);
      if (!base) continue;
      const f = this.figure(kind, 0.85), size = PIECE.tall / Math.max(FOES[kind].tall, 2.7);
      this.engine.add(f.root, { layer: 'character', material: byName });
      f.root.position.set(0, PIECE.high, 0);
      f.root.scale.multiplyScalar(size);
      base.add(f.root);
      // Um pouco acesa: a peça tem de saltar da mesa.
      this.engine.look(f.root, { color: '#fff0d8', flash: 0.16 });
      this.pieces.push({ root: f.root, idle: (dt) => f.idle(dt), id, wait: 0 });
    }
    return d;
  }
  /** `known` diz que lugares aparecem. */
  show(known: (id: string) => boolean, sharp = true): void {
    const d = this.prepare();
    for (const [id, g] of d.marks) g.visible = known(id);
    d.object.visible = true;
    const { camera } = this.engine;
    this.from ??= { target: camera.target.clone(), scale: camera.pixelsPerUnit };
    this.worlds.lend(AIR);
    this.engine.stillShadows = 12;
    // Na maquete tudo é miúdo: a menor letra que há. Ao fechar, o ar do lugar devolve a do jogo.
    if (sharp && this.engine.layers.scenery.options.cellWidth > FINEST.width) this.engine.setCell(FINEST);
    // Nada aqui está longe do herói nem corre: sem foco raso e sem rastro.
    Object.assign(this.engine.optics, { blur: 0, motion: 0, mix: 0 });
  }
  /** A câmera volta para onde estava: o chão se monta em volta do que ela olha, e a maquete fica longe dele. */
  hide(): void {
    const { camera } = this.engine;
    if (this.from) { camera.target.copy(this.from.target); camera.pixelsPerUnit = this.from.scale; this.from = null; }
    this.engine.stillShadows = 0;
    this.light(null);
    if (this.model) this.model.object.visible = false;
    this.worlds.lend(null);
  }
  private lit: string | null = null;
  /** Acende um lugar, e apaga o que estava aceso. `beat` vai de 0 a 1. */
  light(id: string | null, beat = 0): void {
    const { marks } = this.prepare(), old = this.lit && this.lit !== id ? marks.get(this.lit) : null, now = id ? marks.get(id) : null;
    if (old) this.engine.look(old, { flash: 0 });
    if (now) this.engine.look(now, { color: '#dce8ff', flash: 0.2 + 0.16 * beat });
    this.lit = id;
  }
  update(time: number, lit: (id: string) => boolean): void {
    this.model?.update(time, lit);
    const dt = Math.min(0.05, Math.max(0, time - this.clock));
    this.clock = time;
    // Peças do tamanho de um dedo: cada uma respira um quadro a cada quatro, com o tempo dos quatro. A escolhida, sempre.
    this.beat++;
    this.pieces.forEach((p, i) => { p.wait += dt; if (p.id !== this.lit && (this.beat + i) % 4) return; p.idle(p.wait); p.wait = 0; });
  }

  /** Aponta a câmera para um ponto da terra, a `scale` pixels por unidade; `x` e `y` dizem em que fração da tela ele fica. */
  aim(point: { x: number; z: number }, scale: number, x = 0.5, y = 0.5): void {
    const { camera, renderer } = this.engine, { width, height } = renderer.domElement;
    camera.yaw = FACING;
    camera.pixelsPerUnit = scale;
    const c = this.prepare().spot(point.x, point.z);
    camera.target.set(c.x + FAR.x, 0.25, c.z + FAR.z).sub(camera.groundDirection(1, 0, this.at).multiplyScalar(((x - 0.5) * width) / scale)).add(camera.groundDirection(0, 1, this.at).multiplyScalar(((y - 0.5) * height) / scale / Math.sin(camera.pitch)));
  }
  /** Um ponto da terra no lugar dele na maquete, `up` unidades acima do chão. Guarde-o: a conta do relevo não é de graça. */
  place(x: number, z: number, up = 0): Vector3 { const p = this.prepare().spot(x, z, up); return p.set(p.x + FAR.x, p.y, p.z + FAR.z); }
  /** Onde um ponto da maquete está na tela, de 0 a 1. */
  screen(p: Vector3): readonly [x: number, y: number] {
    const { camera, renderer } = this.engine, { width, height } = renderer.domElement, v = camera.view(width, height);
    this.at.copy(p).sub(v.center);
    return [0.5 + this.at.dot(v.right) / v.width, 0.5 - this.at.dot(v.up) / v.height];
  }
  /** O ponto da terra sob um ponto da tela. O relevo é baixo: duas voltas bastam para acertar a altura. */
  under(x: number, y: number): { x: number; z: number } {
    const d = this.prepare(), { camera, renderer } = this.engine, { width, height } = renderer.domElement, v = camera.view(width, height);
    const p = v.center.clone().addScaledVector(v.right, (x - 0.5) * v.width).addScaledVector(v.up, (0.5 - y) * v.height);
    let high = 0.1, at = { x: 0, z: 0 };
    for (let k = 0; k < 3; k++) { const t = (high - p.y) / v.back.y; at = d.ground(p.x + v.back.x * t - FAR.x, p.z + v.back.z * t - FAR.z); high = Math.min(0.4, d.spot(at.x, at.z).y); }
    return at;
  }
}
