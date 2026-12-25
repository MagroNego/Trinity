/** Montante: a espada de duas mãos, por código, e as duas maneiras de levá-la: no ombro ou nas costas. */
import { AnimationClip, BoxGeometry, type BufferGeometry, CylinderGeometry, Group, Matrix4, type Object3D, Quaternion, QuaternionKeyframeTrack, SphereGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { part } from './lamps';

export const SWORD_MATERIALS: Record<string, AsciiMaterialDef> = {
  lamina: { glyphs: '#%8H$=+~', color: '#dbe4ea', ink: [0.62, 1], variety: 0.1, contour: 0.9, crease: 0 },
  latao: { glyphs: '@8%#0o=+', color: '#b9a26c', ink: [0.5, 1], variety: 0.1, contour: 0.8, crease: 0 },
  cabo: { glyphs: '#%HX=+', color: '#7d5b42', ink: [0.45, 1], variety: 0.1, contour: 0, crease: 0 },
};

const box = (x: number, y: number, w: number, h: number, d: number) => new BoxGeometry(w, h, d).deleteAttribute('uv').translate(x, y, 0) as BufferGeometry;
/** Trecho de lâmina, de seção em losango: `low` e `high` são as larguras embaixo e em cima. */
const blade = (y0: number, low: number, y1: number, high: number, thick = 0.4) => new CylinderGeometry(high / 2, low / 2, y1 - y0, 4, 1).deleteAttribute('uv').scale(1, 1, thick).translate(0, (y0 + y1) / 2, 0) as BufferGeometry;

/** Origem onde a mão da frente segura; +y vai para a ponta, e as guardas abrem em x. Tem 1,6 m ao todo. */
export function greatsword(): Group {
  const steel = [blade(0.09, 0.062, 0.27, 0.062), blade(0.27, 0.088, 1.12, 0.072), blade(1.12, 0.072, 1.28, 0.004)];
  // Ganchos de aparar, no fim da parte sem fio: é o que faz um montante parecer um montante.
  for (const s of [-1, 1]) steel.push(new CylinderGeometry(0.002, 0.03, 0.09, 4).deleteAttribute('uv').rotateZ(s * -0.95).translate(s * 0.066, 0.285, 0) as BufferGeometry);
  const fittings = [new SphereGeometry(0.04, 10, 7).deleteAttribute('uv').scale(1, 1.05, 0.8).translate(0, -0.3, 0) as BufferGeometry, box(0, 0.078, 0.09, 0.045, 0.045)];
  // Guarda comprida, com as pontas caídas para a lâmina.
  for (const s of [-1, 1]) fittings.push(new CylinderGeometry(0.016, 0.022, 0.2, 6).deleteAttribute('uv').rotateZ(s * -1.4).translate(s * 0.12, 0.09, 0) as BufferGeometry, new SphereGeometry(0.026, 8, 6).deleteAttribute('uv').translate(s * 0.225, 0.107, 0) as BufferGeometry);
  return new Group().add(part(mergeGeometries(steel), 'lamina'), part(mergeGeometries(fittings), 'latao'), part(new CylinderGeometry(0.021, 0.025, 0.34, 8).translate(0, -0.11, 0), 'cabo'));
}

/** Osso de onde o braço direito levanta. */
export const SWORD_ARM = 'DEF-shoulderR';
/** O espelho da pegada da mão esquerda: o meio dos dedos fechados e a direção do cabo, no osso da mão. */
const GRIP = new Vector3(-0.041, 0.114, 0.002), HANDLE = new Vector3(-0.187, 0.234, 0.954).normalize();

/** Põe o montante na mão direita. */
export function holdSword(humanoid: Object3D, sword: Object3D): void {
  // O chato da lâmina deita no ombro: assim a câmera, que olha de cima, vê a largura dela.
  sword.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), HANDLE).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 0.5));
  sword.position.copy(GRIP);
  humanoid.getObjectByName('DEF-handR')!.add(sword);
}

/** Prende o montante nas costas, por cima da capa: o cabo no ombro direito, a ponta para o quadril esquerdo. */
export function sheatheSword(humanoid: Object3D, sword: Object3D): void {
  const chest = humanoid.getObjectByName('DEF-spine003')!, way = new Vector3(0.44, -0.89, -0.1).normalize();
  const rest = new Matrix4().makeTranslation(0, 1.315, -0.005); // o osso, na pose de repouso, fica em pé
  sword.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), way);
  sword.position.set(-0.2, 1.6, -0.27).applyMatrix4(rest.invert());
  chest.add(sword);
}

/**
 * A pose de carregar no ombro, para `WalkAnimator.addOverlay(clipe, SWORD_ARM)`. `idle` é o clipe parado, de onde
 * sai a pose de partida, e `fist`, um em que a mão esquerda segura algo: os dedos dela, espelhados, fecham a direita.
 */
export function shoulderCarry(humanoid: Object3D, idle: AnimationClip, fist: AnimationClip): AnimationClip {
  const bone = (name: string) => humanoid.getObjectByName(name)!, first = (clip: AnimationClip, name: string) => {
    const track = clip.tracks.find((t) => t.name === `${name}.quaternion`);
    return track ? new Quaternion().fromArray(track.values as unknown as number[]) : bone(name).quaternion.clone();
  };
  // Mundo de cada osso na pose parada, do quadril à mão, com a raiz do personagem na origem.
  const chain: Object3D[] = [];
  for (let o: Object3D | null = bone('DEF-handR'); o && o !== humanoid; o = o.parent) chain.unshift(o);
  const pose = new Map(chain.map((o) => [o.name, first(idle, o.name)])), world = (upTo: string) => {
    const m = new Matrix4(), one = new Vector3(1, 1, 1);
    for (const o of chain) {
      const move = idle.tracks.find((t) => t.name === `${o.name}.position`), p = move ? new Vector3().fromArray(move.values as unknown as number[]) : o.position;
      m.multiply(new Matrix4().compose(p, pose.get(o.name)!, o.scale.lengthSq() ? o.scale : one));
      if (o.name === upTo) break;
    }
    return m;
  };
  const at = (name: string) => new Vector3().setFromMatrixPosition(world(name)), facing = (name: string) => new Quaternion().setFromRotationMatrix(world(name));
  /** Gira um osso, no mundo, sem mexer nos de cima. */
  const rotate = (name: string, by: Quaternion) => {
    const parent = chain[chain.findIndex((o) => o.name === name) - 1]!.name;
    pose.set(name, facing(parent).invert().multiply(by).multiply(facing(name)));
  };
  const [upper, lower, hand] = ['DEF-upper_armR', 'DEF-forearmR', 'DEF-handR'] as const;
  // Mais em pé que os 35° de onde a câmera olha: senão, de costas, a lâmina apontaria para ela e sumiria.
  const grip = new Vector3(-0.25, 1.07, 0.15), blade = new Vector3(-0.03, 0.46, -0.28).normalize(), pole = new Vector3(-0.75, -0.3, -0.6);
  const shoulder = at(upper), long = shoulder.distanceTo(at(lower)), short = at(lower).distanceTo(at(hand));
  for (let i = 0; i < 12; i++) {
    // A mão: o cabo na direção da lâmina, e as costas dela seguindo o antebraço.
    rotate(hand, new Quaternion().setFromUnitVectors(HANDLE.clone().applyQuaternion(facing(hand)), blade));
    const flat = (v: Vector3) => v.addScaledVector(blade, -v.dot(blade)).normalize(), arm = flat(at(hand).sub(at(lower))), palm = flat(new Vector3(0, 1, 0).applyQuaternion(facing(hand)));
    rotate(hand, new Quaternion().setFromAxisAngle(blade, Math.atan2(blade.dot(palm.clone().cross(arm)), palm.dot(arm))));
    const wrist = grip.clone().sub(GRIP.clone().applyQuaternion(facing(hand))), reach = wrist.clone().sub(shoulder), far = Math.min(reach.length(), (long + short) * 0.995), way = reach.normalize();
    const along = (far * far + long * long - short * short) / (2 * far), out = Math.sqrt(Math.max(0, long * long - along * along)), side = pole.clone().addScaledVector(way, -pole.dot(way)).normalize();
    const elbow = shoulder.clone().addScaledVector(way, along).addScaledVector(side, out), keep = facing(hand);
    rotate(upper, new Quaternion().setFromUnitVectors(at(lower).sub(shoulder).normalize(), elbow.clone().sub(shoulder).normalize()));
    rotate(lower, new Quaternion().setFromUnitVectors(at(hand).sub(at(lower)).normalize(), wrist.sub(at(lower)).normalize()));
    rotate(hand, keep.multiply(facing(hand).invert()));
  }
  const still = (name: string, q: Quaternion) => new QuaternionKeyframeTrack(`${name}.quaternion`, [0, 1], [...q.toArray(), ...q.toArray()]);
  const tracks = [SWORD_ARM, upper, lower, hand].map((name) => still(name, pose.get(name)!));
  bone(hand).traverse((o) => {
    if (o.name === hand || !o.name.endsWith('R') || !bone(`${o.name.slice(0, -1)}L`)) return;
    const q = first(fist, `${o.name.slice(0, -1)}L`);
    tracks.push(still(o.name, q.set(q.x, -q.y, -q.z, q.w)));
  });
  return new AnimationClip('Montante no ombro', 1, tracks);
}
