/**
 * A lanterna dele: uma gaiola de ferro com um pedaço de luar dentro, presa à mão esquerda por uma corrente curta. É daqui que
 * sai toda magia: a chama cresce com a reserva e salta quando ele a derrama na foice. Balança com peso próprio.
 */
import { CylinderGeometry, Group, LatheGeometry, type Mesh, type Object3D, PointLight, Quaternion, SphereGeometry, TorusGeometry, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { flutter, part } from './lamps';

export const LANTERN_MATERIALS: Record<string, AsciiMaterialDef> = {
  // Latão velho: é o único metal quente nele, e é isso que a separa da capa azul.
  lanterna: { glyphs: '@8%#0o=+', color: '#d9b878', ink: [0.6, 1], variety: 0.1, contour: 0.9, crease: 0 },
  corrente: { glyphs: 'o8', color: '#d9b878', ink: [0.7, 1], variety: 0, contour: 0, crease: 0 },
  'luar-vivo': { glyphs: '@8&0*', color: '#8fb8ff', core: '#ffffff', ink: [0.95, 1], variety: 0.1, contour: 0, crease: 0, hold: 0.5, glow: 2.5 },
};

/** A luz dela, mais branca que a da foice: não tinge a roupa toda de azul. */
const GLOW = '#b9d0ff';
/** Da mão até o alto da lanterna. */
const CHAIN = 0.17;
/** Quanto o ar segura, e quanto dele anda junto com o dono: sem isso, correndo, ela iria deitada para trás. */
const DRAG = 3.4, WAKE = 0.86;
/** No osso da mão, o meio dos dedos fechados. */
const HOLD = new Vector3(0.041, 0.114, 0.002);
const UP = new Vector3(0, 1, 0), DOWN = new Vector3(0, -1, 0);

export interface Lantern {
  /** Já é filha do dono. */
  object: Group;
  light: PointLight;
  /** O meio da chama, no mundo. */
  readonly heart: Vector3;
  /** Chame depois de animar o corpo. `power` é a reserva, de 0 a 1; `pour`, quanto está sendo derramado agora. */
  update(dt: number, time: number, power: number, pour: number): void;
  reset(): void;
}

const bare = <G extends CylinderGeometry | LatheGeometry | TorusGeometry | SphereGeometry>(g: G) => { g.deleteAttribute('uv'); return g; };

export function lantern(owner: Object3D): Lantern {
  const hand = owner.getObjectByName('DEF-handL');
  if (!hand) throw new Error('O dono da lanterna não tem "DEF-handL"');
  const v = (...xy: readonly (readonly [number, number])[]) => xy.map(([x, y]) => new Vector2(x, y));
  // A origem do corpo é a argola, no alto; tudo pende para baixo.
  const roof = bare(new LatheGeometry(v([0.142, -0.155], [0.15, -0.14], [0.118, -0.115], [0.07, -0.085], [0.045, -0.05], [0.022, -0.035], [0.001, -0.02]), 8));
  const foot = bare(new LatheGeometry(v([0.001, -0.47], [0.024, -0.45], [0.05, -0.42], [0.112, -0.4], [0.128, -0.385], [0.112, -0.365], [0.001, -0.365]), 8));
  const bars = Array.from({ length: 4 }, (_, i) => { const a = Math.PI / 4 + (i * Math.PI) / 2; return bare(new CylinderGeometry(0.0125, 0.0125, 0.23, 5)).rotateX(0.09).rotateY(Math.PI / 2 - a).translate(Math.cos(a) * 0.112, -0.26, Math.sin(a) * 0.112); });
  const ring = bare(new TorusGeometry(0.03, 0.01, 5, 10));
  const frame = part(mergeGeometries([roof, foot, ...bars, ring]), 'lanterna');
  const flame = part(bare(new SphereGeometry(0.1, 12, 9)).scale(1, 1.18, 1), 'luar-vivo');
  flame.position.y = -0.262;
  const light = new PointLight(GLOW, 4, 7.5, 1);
  light.position.set(0, -0.26, 0);
  const body = new Group().add(frame, flame, light), links: Mesh[] = [0, 1, 2].map(() => part(bare(new SphereGeometry(0.021, 6, 5)), 'corrente')), object = new Group().add(body, ...links);
  owner.add(object);

  const at = new Vector3(), was = new Vector3(), anchor = new Vector3(), last = new Vector3(), speed = new Vector3(), flow = new Vector3(), heart = new Vector3(), way = new Vector3(), step = new Vector3(), tilt = new Quaternion();
  let fresh = true, swell = 0;
  const hang = () => { hand.updateWorldMatrix(true, false); return anchor.copy(HOLD).applyMatrix4(hand.matrixWorld); };
  return {
    object, light, heart,
    update(dt, time, power, pour) {
      hang();
      if (fresh || anchor.distanceTo(last) > 2.5) { at.copy(anchor).addScaledVector(UP, -CHAIN); speed.set(0, 0, 0); flow.set(0, 0, 0); last.copy(anchor); fresh = false; }
      if (dt > 0) {
        // Pêndulo por posição: anda solto e depois volta ao comprimento da corrente. Passos curtos, para um golpe rápido não o jogar longe.
        flow.lerp(step.copy(anchor).sub(last).divideScalar(dt), 1 - Math.exp(-dt * 9));
        const n = Math.max(1, Math.ceil(dt / 0.006)), h = dt / n;
        for (let i = 1; i <= n; i++) {
          was.copy(at);
          speed.y -= 9.8 * h;
          speed.sub(step.copy(speed).addScaledVector(flow, -WAKE).multiplyScalar(1 - Math.exp(-DRAG * h)));
          at.addScaledVector(speed, h);
          step.copy(last).lerp(anchor, i / n);
          way.copy(at).sub(step).normalize();
          // Não atravessa a mão: a corrente não dobra para cima.
          if (way.y > 0.35) way.setY(0.35).normalize();
          at.copy(step).addScaledVector(way, CHAIN);
          speed.copy(at).sub(was).divideScalar(h);
        }
        last.copy(anchor);
      }
      way.copy(at).sub(anchor).normalize();
      // Do mundo para o dono: ela some e aparece com ele.
      owner.updateWorldMatrix(true, false);
      const inner = owner.worldToLocal(step.copy(at)), pin = owner.worldToLocal(was.copy(anchor));
      body.position.copy(inner);
      body.quaternion.setFromUnitVectors(DOWN, inner.sub(pin).normalize()).multiply(tilt.setFromAxisAngle(UP, 0.4));
      links.forEach((l, i) => l.position.copy(pin).lerp(body.position, (i + 0.35) / links.length));
      swell += (pour - swell) * (1 - Math.exp(-dt * 22));
      const live = 0.94 + 0.06 * flutter(time, 3.1), size = (0.6 + 0.42 * power + 0.42 * swell) * live;
      flame.scale.set(size, size * (1 + 0.16 * swell), size);
      light.intensity = (1.5 + 1.3 * power + 3.4 * swell) * live;
      heart.copy(at).addScaledVector(way, 0.26);
    },
    reset() { fresh = true; swell = 0; },
  };
}
