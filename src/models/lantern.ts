/**
 * A lanterna dele: uma gaiola pequena de aço com um pedaço de luar dentro. É daqui que sai toda magia: a chama cresce com a
 * reserva e salta quando ele a derrama na foice. Ela não pende da mão: paira ao lado dele, na altura do peito, sempre do lado em
 * que a silhueta está livre. Pendurada, em quase todo ângulo caía em cima do corpo, e as duas formas viravam uma só.
 */
import { CylinderGeometry, Group, LatheGeometry, type Mesh, type Object3D, PointLight, Quaternion, SphereGeometry, TorusGeometry, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { flutter, part } from './lamps';

export const LANTERN_MATERIALS: Record<string, AsciiMaterialDef> = {
  // O mesmo aço azulado das placas dele, mais apagado que a chama: de longe se vê uma luz com uma moldura, não outra peça de roupa.
  lanterna: { glyphs: '=o', color: '#8c9ccc', ink: [0.45, 0.85], variety: 0, contour: 0.7, crease: 0, inner: 0 },
  corrente: { glyphs: '.o', color: '#8c9ccc', ink: [0.4, 0.7], variety: 0, contour: 0, crease: 0 },
  'luar-vivo': { glyphs: '08', color: '#8fb8ff', core: '#ffffff', ink: [0.95, 1], variety: 0, contour: 0, crease: 0, hold: 0.5, glow: 2.5 },
};

/** A luz dela, mais branca que a da foice: não tinge a roupa toda de azul. */
const GLOW = '#b9d0ff';
/** Tamanho dela perto do desenho original, que era do tamanho da cabeça dele. */
const SIZE = 0.8;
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

const bare = <G extends CylinderGeometry | LatheGeometry | TorusGeometry | SphereGeometry>(g: G) => { g.deleteAttribute('uv'); return g; };

export function lantern(owner: Object3D): Lantern {
  const hand = owner.getObjectByName('DEF-handL'), chest = owner.getObjectByName('DEF-spine003');
  if (!hand || !chest) throw new Error('O dono da lanterna não tem "DEF-handL" e "DEF-spine003"');
  const v = (...xy: readonly (readonly [number, number])[]) => xy.map(([x, y]) => new Vector2(x, y));
  // A origem do corpo é a argola, no alto; tudo pende para baixo.
  // O telhado é estreito: a câmera olha de cima, e um largo taparia a chama.
  const roof = bare(new LatheGeometry(v([0.082, -0.125], [0.09, -0.112], [0.066, -0.09], [0.04, -0.06], [0.022, -0.035], [0.001, -0.02]), 8));
  const foot = bare(new LatheGeometry(v([0.001, -0.47], [0.024, -0.45], [0.05, -0.425], [0.094, -0.41], [0.104, -0.396], [0.09, -0.38], [0.001, -0.38]), 8));
  const bars = Array.from({ length: 3 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI * 2) / 3; return bare(new CylinderGeometry(0.01, 0.01, 0.29, 5)).rotateY(Math.PI / 2 - a).translate(Math.cos(a) * 0.092, -0.25, Math.sin(a) * 0.092); });
  const ring = bare(new TorusGeometry(0.03, 0.01, 5, 10));
  const frame = part(mergeGeometries([roof, foot, ...bars, ring]), 'lanterna');
  const flame = part(bare(new SphereGeometry(0.104, 12, 9)).scale(1, 1.18, 1), 'luar-vivo');
  flame.position.y = -0.262;
  const light = new PointLight(GLOW, 4, 7.5, 1);
  light.position.set(0, -0.26, 0);
  const body = new Group().add(frame, flame, light), links: Mesh[] = Array.from({ length: LINKS }, () => part(bare(new SphereGeometry(0.021, 6, 5)), 'corrente')), object = new Group().add(body, ...links);
  owner.add(object);

  body.scale.setScalar(SIZE);

  const at = new Vector3(), pin = new Vector3(), last = new Vector3(), foot3 = new Vector3(), flow = new Vector3(), pace = new Vector3(), from = new Vector3(), speed = new Vector3(), goal = new Vector3(), heart = new Vector3(), step = new Vector3(), turn = new Quaternion(), tilt = new Quaternion();
  const laid = new Vector3();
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
      // Do mundo para o dono: ela some e aparece com ele.
      owner.updateWorldMatrix(true, false);
      turn.setFromRotationMatrix(owner.matrixWorld).invert();
      tilt.setFromUnitVectors(DOWN, step.set(-speed.x * 0.12, -1, -speed.z * 0.12).normalize());
      body.quaternion.copy(turn).multiply(tilt).multiply(turn.setFromAxisAngle(UP, 0.4));
      // A argola fica acima do meio da chama.
      at.y += HANG;
      body.position.copy(owner.worldToLocal(at));
      owner.worldToLocal(pin);
      links.forEach((l, i) => { l.visible = down < 0.12; l.position.copy(pin).lerp(body.position, (i + 0.5) / links.length); });
      swell += (pour - swell) * (1 - Math.exp(-dt * 22));
      const live = 0.94 + 0.06 * flutter(time, 3.1), size = (0.72 + 0.36 * power + 0.5 * swell) * live;
      flame.scale.set(size, size * (1 + 0.16 * swell), size);
      light.intensity = ((1.5 + 1.3 * power) * lantern.reach + 3.4 * swell) * live;
    },
    reset() { fresh = true; swell = down = lantern.near = 0; },
  };
  return lantern;
}
