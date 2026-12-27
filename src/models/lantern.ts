/**
 * A lanterna dele: uma gaiola pequena de aço, aberta em cima, com um pedaço de luar vivo dentro, em línguas que passam da coroa. É daqui que sai toda magia: a chama cresce com a
 * reserva e salta quando ele a derrama na foice. Ela não pende da mão: paira ao lado dele, na altura do peito, sempre do lado em
 * que a silhueta está livre. Pendurada, em quase todo ângulo caía em cima do corpo, e as duas formas viravam uma só.
 */
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, DynamicDrawUsage, Group, LatheGeometry, type Mesh, type Object3D, PointLight, Quaternion, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { flutter, part } from './lamps';

export const LANTERN_MATERIALS: Record<string, AsciiMaterialDef> = {
  // O mesmo aço azulado das placas dele, mais apagado que a chama: de longe se vê uma luz com uma moldura, não outra peça de roupa.
  lanterna: { glyphs: '=o', color: '#8c9ccc', ink: [0.45, 0.85], variety: 0, contour: 0.7, crease: 0, inner: 0 },
  corrente: { glyphs: '.o', color: '#8c9ccc', ink: [0.4, 0.7], variety: 0, contour: 0, crease: 0 },
  // A chama, de fora para dentro: a beira escura, o corpo azul e o miolo branco.
  'luar-beira': { glyphs: '+x*', color: '#3a6cff', core: '#8fb4ff', ink: [0.7, 1], variety: 0.2, contour: 0.9, crease: 0, inner: 0, hold: 0.2, glow: 1.9 },
  'luar-lingua': { glyphs: 'x*8', color: '#86b4ff', core: '#f0f5ff', ink: [0.86, 1], variety: 0.15, contour: 0.5, crease: 0, inner: 0, hold: 0.2, glow: 2.7 },
  'luar-vivo': { glyphs: '08', color: '#8fb8ff', core: '#ffffff', ink: [0.95, 1], variety: 0, contour: 0, crease: 0, hold: 0.5, glow: 3.2 },
};

/** A luz dela, mais branca que a da foice: não tinge a roupa toda de azul. */
const GLOW = '#b9d0ff';
/** Tamanho dela perto do desenho original, que era do tamanho da cabeça dele. */
const SIZE = 1;
/**
 * Ela pende da mão por uma corrente. Se a mão está na frente do corpo, a corrente abre para o lado até a lanterna sair da
 * silhueta: `ASIDE` metros do peito, na tela. `DROP` é da mão até a argola; `REACH`, até onde a corrente estica.
 */
const ASIDE = 0.54, DROP = 0.1, REACH = 0.5;
/** Quanto dessa folga some quando ele a traz para o rosto. */
const CLOSER = 0.16;
/** Só troca de lado quando a mão passa bem para o outro: na dúvida, fica. */
const SWITCH = 0.16;
/** A mola que a leva até lá, quanto ela freia, e quanto fica para trás quando ele arranca. */
const PULL = 58, DRAG = 11, LAG = 0.05;
const LINKS = 7;
/** No osso da mão, o meio dos dedos fechados. */
const HOLD = new Vector3(0.041, 0.114, 0.002);
/** Da argola ao meio da chama. */
const HANG = 0.262 * SIZE;
const UP = new Vector3(0, 1, 0), DOWN = new Vector3(0, -1, 0), EAST = new Vector3(1, 0, 0);

const bare = <G extends LatheGeometry | TorusGeometry | SphereGeometry | TubeGeometry>(g: G) => { g.deleteAttribute('uv'); return g; };

/** As línguas da chama: de que material, onde nasce, a altura, a largura, e o compasso dela. As de dentro ficam mais perto de quem olha. */
const TONGUES: readonly { inner: boolean; x: number; tall: number; wide: number; beat: number; phase: number }[] = [
  { inner: false, x: -0.046, tall: 0.34, wide: 0.044, beat: 6.1, phase: 0.4 }, { inner: false, x: 0.05, tall: 0.39, wide: 0.042, beat: 7.3, phase: 2.9 }, { inner: false, x: 0, tall: 0.5, wide: 0.064, beat: 5.2, phase: 4.6 },
  { inner: true, x: -0.012, tall: 0.37, wide: 0.046, beat: 7.9, phase: 1.7 }, { inner: true, x: 0.022, tall: 0.29, wide: 0.042, beat: 9.1, phase: 5.3 },
];
/** Labaredas que se soltam da ponta, sobem e somem. */
const LOOSE = 3, RINGS = 9, SIDES = 7;
/** A largura de uma língua ao longo dela: barriga embaixo, ponta fina em cima. */
const girth = (v: number) => (v < 0.24 ? Math.sqrt(Math.max(0, 1 - ((0.24 - v) / 0.26) ** 2)) : Math.cos(((v - 0.24) / 0.76) * Math.PI * 0.5) ** 1.15);

/** A chama: poucas gotas compridas, dobradas a cada quadro. Fica de pé no mundo, por mais que a gaiola balance. */
class Fire {
  readonly object = new Group();
  private readonly parts: { mesh: Mesh; at: BufferAttribute; from: number; count: number }[] = [];
  private readonly core: Mesh;
  constructor() {
    const kinds = [{ name: 'luar-beira', count: TONGUES.filter((t) => !t.inner).length }, { name: 'luar-lingua', count: TONGUES.filter((t) => t.inner).length + LOOSE }], each = RINGS * SIDES;
    for (const { name, count } of kinds) {
      const g = new BufferGeometry(), index: number[] = [];
      for (let n = 0; n < count; n++) for (let j = 0; j + 1 < RINGS; j++) for (let i = 0; i < SIDES; i++) { const a = n * each + j * SIDES + i, b = n * each + j * SIDES + ((i + 1) % SIDES); index.push(a, b, a + SIDES, b, b + SIDES, a + SIDES); }
      const at = new BufferAttribute(new Float32Array(count * each * 3), 3).setUsage(DynamicDrawUsage);
      g.setAttribute('position', at);
      // A luz é toda dela: a normal só diz ao desenho que aquilo é um volume.
      g.setAttribute('normal', new BufferAttribute(new Float32Array(count * each * 3).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
      g.setIndex(index);
      const mesh = part(g, name);
      mesh.frustumCulled = false;
      this.object.add(mesh);
      this.parts.push({ mesh, at, from: 0, count });
    }
    this.core = part(bare(new SphereGeometry(0.038, 10, 8)).scale(1, 1.9, 1), 'luar-vivo');
    this.object.add(this.core);
  }
  /** `size` é o tamanho; `wind`, para onde o ar a empurra, no mundo; `right` e `toward`, a direita da tela e quem olha, no chão. */
  update(time: number, size: number, swell: number, wind: Vector3, right: Vector3, toward: Vector3): void {
    const tongue = (at: BufferAttribute, n: number, foot: { x: number; y: number; near: number }, tall: number, wide: number, beat: number, phase: number) => {
      for (let j = 0; j < RINGS; j++) {
        const v = j / (RINGS - 1), r = wide * girth(v), sway = tall * v ** 1.3 * (0.2 * Math.sin(time * beat + phase - v * 4.2) + 0.09 * Math.sin(time * beat * 1.9 + phase * 2 - v * 7)), y = foot.y + tall * v;
        for (let i = 0; i < SIDES; i++) {
          const a = (i / SIDES) * Math.PI * 2, across = foot.x + sway + Math.cos(a) * r, deep = foot.near + Math.sin(a) * r * 0.6, bend = v ** 1.5;
          at.setXYZ((n * RINGS + j) * SIDES + i, right.x * across + toward.x * deep + wind.x * bend, y + wind.y * bend, right.z * across + toward.z * deep + wind.z * bend);
        }
      }
    };
    // O pé da chama fica no prato da gaiola, por maior que ela esteja.
    const count = [0, 0], base = -0.1 * SIZE;
    for (const t of TONGUES) {
      const k = t.inner ? 1 : 0, leap = 0.86 + 0.2 * Math.sin(time * t.beat * 0.83 + t.phase * 3) + 0.1 * Math.sin(time * t.beat * 2.3 + t.phase);
      tongue(this.parts[k]!.at, count[k]!++, { x: t.x * size, y: base + (t.inner ? 0.012 : 0), near: t.inner ? 0.03 * size : 0 }, t.tall * size * leap * (1 + 0.5 * swell), t.wide * size, t.beat, t.phase);
    }
    for (let i = 0; i < LOOSE; i++) {
      const turn = time * (0.9 + 0.5 * swell) + i / LOOSE, s = turn % 1, seed = Math.floor(turn) * 7.3 + i * 2.1, k = Math.sin(Math.PI * s) ** 0.8 * size;
      tongue(this.parts[1]!.at, count[1]!++, { x: (0.11 * Math.sin(seed * 12.9) * (0.3 + s) + 0.03 * Math.sin(time * 5 + i * 2)) * size, y: base + (0.27 + 0.42 * s) * size, near: 0.02 }, 0.11 * k, 0.024 * k, 8, seed);
    }
    for (const p of this.parts) p.at.needsUpdate = true;
    this.core.position.copy(toward).multiplyScalar(0.05 * size).setY(base + 0.105 * size);
    const live = size * (0.94 + 0.08 * Math.sin(time * 11.3) * Math.sin(time * 4.1)) * (1 + 0.35 * swell);
    this.core.scale.set(live, live * (1 + 0.14 * swell), live);
  }
}

export interface Lantern {
  /** Já é filha do dono. */
  object: Group;
  light: PointLight;
  /** O meio da chama, no mundo. */
  readonly heart: Vector3;
  /** Quanto ela clareia em volta quando ninguém a usa, de 0 a 1. A magia derramada brilha sempre inteira. */
  reach: number;
  /** Quanto ela vem para perto do corpo, de 0 a 1: erguida até o rosto, a folga de sempre a deixaria longe demais do olhar. */
  near: number;
  /** Pousada: onde a base dela toca o chão, no mundo. Sem lugar, volta para a corrente. */
  set: Vector3 | null;
  /**
   * Chame depois de animar o corpo. `power` é a reserva, de 0 a 1; `pour`, quanto está sendo derramado agora; `right`, para onde
   * fica a direita da tela, no chão.
   */
  update(dt: number, time: number, power: number, pour: number, right?: Vector3): void;
  reset(): void;
}


export function lantern(owner: Object3D): Lantern {
  const hand = owner.getObjectByName('DEF-handL'), chest = owner.getObjectByName('DEF-spine003');
  if (!hand || !chest) throw new Error('O dono da lanterna não tem "DEF-handL" e "DEF-spine003"');
  const v = (...xy: readonly (readonly [number, number])[]) => xy.map(([x, y]) => new Vector2(x, y));
  // A origem do corpo é a argola, no alto; tudo pende para baixo.
  // Sem telhado: a câmera olha de cima, e é por ali que a chama sai. As hastes saem do pé, abrem na barriga e se fecham na coroa; dela, dois arcos vão à argola.
  const foot = bare(new LatheGeometry(v([0.001, -0.47], [0.03, -0.452], [0.054, -0.425], [0.098, -0.41], [0.108, -0.394], [0.09, -0.378], [0.001, -0.376]), 10));
  const rod = (points: readonly (readonly [number, number])[], a: number, r: number) => bare(new TubeGeometry(new CatmullRomCurve3(points.map(([x, y]) => new Vector3(x * Math.cos(a), y, x * Math.sin(a)))), 7, r, 5));
  const bars = Array.from({ length: 5 }, (_, i) => rod([[0.09, -0.385], [0.114, -0.3], [0.104, -0.21], [0.076, -0.15]], Math.PI / 2 + (i * Math.PI * 2) / 5, 0.0085));
  const arcs = [0.35, 0.35 + Math.PI / 2].map((a) => rod([[-0.076, -0.15], [-0.07, -0.075], [0, -0.026], [0.07, -0.075], [0.076, -0.15]], a, 0.0075));
  const crown = bare(new TorusGeometry(0.076, 0.012, 5, 16).rotateX(Math.PI / 2)).translate(0, -0.15, 0), ring = bare(new TorusGeometry(0.03, 0.01, 5, 10));
  const frame = part(mergeGeometries([foot, ...bars, ...arcs, crown, ring]), 'lanterna'), fire = new Fire();
  const light = new PointLight(GLOW, 4, 7.5, 1);
  light.position.set(0, -0.26, 0);
  const body = new Group().add(frame, light), links: Mesh[] = Array.from({ length: LINKS }, () => part(bare(new SphereGeometry(0.021, 6, 5)), 'corrente')), object = new Group().add(body, fire.object, ...links);
  owner.add(object);

  body.scale.setScalar(SIZE);

  const at = new Vector3(), pin = new Vector3(), last = new Vector3(), foot3 = new Vector3(), flow = new Vector3(), pace = new Vector3(), from = new Vector3(), speed = new Vector3(), goal = new Vector3(), heart = new Vector3(), step = new Vector3(), turn = new Quaternion(), tilt = new Quaternion();
  const laid = new Vector3(), wind = new Vector3(), toward = new Vector3(), upright = new Quaternion(), about = new Vector3();
  let fresh = true, swell = 0, side = 1, down = 0;
  const lantern: Lantern = {
    object, light, heart, reach: 1, near: 0, set: null,
    update(dt, time, power, pour, right = EAST) {
      hand.updateWorldMatrix(true, false);
      pin.copy(HOLD).applyMatrix4(hand.matrixWorld);
      foot3.setFromMatrixPosition(owner.matrixWorld);
      // De que lado da silhueta a mão está. `from` é onde ela paira, a partir dos pés dele.
      const mid = step.setFromMatrixPosition(chest.matrixWorld).sub(foot3).dot(right), off = step.copy(pin).sub(foot3).dot(right) - mid;
      if (fresh ? off !== 0 : off * side < -SWITCH) side = Math.sign(off);
      // Pende logo abaixo da mão, e para o lado só o que falta para não tapar o corpo.
      goal.copy(pin).sub(foot3).addScaledVector(right, side * Math.max(0, ASIDE - CLOSER * lantern.near - Math.abs(off))).setY(pin.y - foot3.y - DROP - HANG + 0.012 * Math.sin(time * 1.7));
      if (fresh || foot3.distanceTo(last) > 4) { from.copy(goal); speed.set(0, 0, 0); flow.set(0, 0, 0); last.copy(foot3); fresh = false; }
      if (dt > 0) {
        pace.copy(foot3).sub(last).divideScalar(dt);
        // Quando ele arranca ou freia, ela demora um pouco a acompanhar.
        speed.addScaledVector(step.copy(pace).sub(flow), -LAG);
        flow.copy(pace);
        const n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n;
        for (let i = 0; i < n; i++) { speed.addScaledVector(step.copy(goal).sub(from), PULL * h).multiplyScalar(Math.exp(-DRAG * h)); from.addScaledVector(speed, h); }
        last.copy(foot3);
      }
      // A corrente não estica mais que isto: por mais rápido que seja o golpe, a lanterna vai junto.
      step.copy(from).add(foot3).sub(pin).setY(from.y + foot3.y - pin.y + HANG);
      const far = step.length();
      if (far > REACH) { step.multiplyScalar(REACH / far); from.copy(pin).add(step).sub(foot3); from.y -= HANG; speed.multiplyScalar(0.6); }
      at.copy(foot3).add(from);
      // Pousada no chão, a corrente se solta e a chama sobe.
      down += ((lantern.set ? 1 : 0) - down) * (1 - Math.exp(-dt * 5));
      if (lantern.set) laid.copy(lantern.set).setY(lantern.set.y + 0.21 * SIZE);
      if (down > 0.002) at.lerp(laid, down * down * (3 - 2 * down));
      heart.copy(at);
      about.copy(at);
      // Do mundo para o dono: ela some e aparece com ele.
      owner.updateWorldMatrix(true, false);
      turn.setFromRotationMatrix(owner.matrixWorld).invert();
      upright.copy(turn);
      tilt.setFromUnitVectors(DOWN, step.set(-speed.x * 0.12, -1, -speed.z * 0.12).normalize());
      body.quaternion.copy(turn).multiply(tilt).multiply(turn.setFromAxisAngle(UP, 0.4));
      // A argola fica acima do meio da chama.
      at.y += HANG;
      body.position.copy(owner.worldToLocal(at));
      owner.worldToLocal(pin);
      links.forEach((l, i) => { l.visible = down < 0.12; l.position.copy(pin).lerp(body.position, (i + 0.5) / links.length); });
      swell += (pour - swell) * (1 - Math.exp(-dt * 22));
      const live = 0.92 + 0.08 * flutter(time, 3.1), size = (0.86 + 0.5 * power + 0.42 * swell) * SIZE;
      // Correndo, a chama deita para trás; parada, uma brisa a leva de um lado para o outro.
      wind.copy(pace).multiplyScalar(-0.034).addScaledVector(speed, -0.03).clampLength(0, 0.26).multiplyScalar(size);
      wind.addScaledVector(right, 0.028 * size * Math.sin(time * 1.3) * Math.sin(time * 0.47 + 1));
      toward.crossVectors(right, UP);
      fire.object.quaternion.copy(upright);
      fire.object.position.copy(owner.worldToLocal(about));
      fire.update(time, size, swell, wind, right, toward);
      light.intensity = ((1.5 + 1.3 * power) * lantern.reach + 3.4 * swell) * live;
    },
    reset() { fresh = true; swell = down = lantern.near = 0; },
  };
  return lantern;
}
