/** O capuz: dobrado nas costas, sobe por trás da cabeça e cobre o cabelo. É uma malha só, entre duas formas. */
import { BufferAttribute, BufferGeometry, MathUtils, Matrix4, Mesh, MeshBasicMaterial, type Object3D, type SkinnedMesh, Sphere, Vector3 } from 'three';
import { inset, normals } from './cloth';

const ACROSS = 30, DEEP = 11, TIME = 0.62;
/** Quanto do arco ele fecha, a partir do alto, para cada lado: até o queixo. */
const ARC = 2.35;

export interface Hood {
  /** Onde ele está: 0 nas costas, 1 na cabeça. */
  readonly up: number;
  /** Está indo, ou já está, para a cabeça. */
  want: boolean;
  /** Quanto o braço está no gesto de puxá-lo, de 0 a 1. */
  readonly reach: number;
  update(dt: number): void;
}

/** `cover` recebe quanto do cabelo o capuz já esconde. */
export function hood(root: Object3D, skin: SkinnedMesh, { cloth, lining, trim, slim }: { cloth: string; lining: string; trim: string; slim: { head: number; torso: number } }, cover: (k: number) => void): Hood {
  const find = (name: string) => { const b = root.getObjectByName(name)!; return { b, rest: skin.skeleton.boneInverses[skin.skeleton.bones.indexOf(b as never)]!.clone().multiply(skin.bindMatrix), now: new Matrix4() }; };
  const head = find('DEF-head'), chest = find('DEF-spine003'), W = ACROSS + 1, H = DEEP + 1, pivot = 1.569;
  const at = (i: number, j: number) => ({ a: ((i / ACROSS) * 2 - 1) * ARC, k: j === 0 ? 0 : j === 1 ? 0.045 : 0.045 + ((j - 1) / (DEEP - 1)) * 0.955 });
  const worn: Vector3[] = [], fallen: Vector3[] = [];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const { a, k } = at(i, j), top = Math.cos(a), low = Math.max(0, -top);
    // Na cabeça: a beira avança por cima da testa em ponta, os lados descem até o ombro e o fundo cai em bico atrás.
    const full = Math.sin(Math.min(1, k * 1.15) * Math.PI) ** 0.8, width = (0.118 + 0.02 * full) * (1 - 0.8 * k ** 3) * (1 + 0.2 * low * (1 - k)), rise = (0.16 + 0.012 * full) * (1 - 0.78 * k ** 1.9);
    // A cabeça pende para a frente: a boca recua no alto e avança no queixo, para ficar a prumo. Atrás o alto desce e o baixo encosta na nuca.
    worn.push(new Vector3(Math.sin(a) * width, 1.712 + top * rise - 0.085 * low - 0.07 * k ** 1.7, 0.106 - 0.042 * Math.max(0, top) * (1 - k) + 0.045 * low * (1 - k) - 0.27 * k ** 0.9 + 0.075 * k * low - 0.03 * k ** 2 * Math.max(0, top)));
    // Nas costas: a boca vira um U deitado em volta da nuca, e o resto pende em dobras.
    const round = Math.sin(a * 0.62), deep = Math.cos(a * 0.62), sag = Math.sin(k * Math.PI);
    fallen.push(new Vector3(round * (0.168 - 0.075 * k) * (1 + 0.1 * sag), 1.5 - 0.035 * deep - 0.2 * k * (0.35 + 0.65 * deep) + 0.012 * Math.cos(a * 5) * sag, 0.035 - 0.185 * deep - 0.075 * sag * deep - 0.02 * k));
  }
  // O que veste a cabeça encolhe com ela, e o que pousa nas costas, com o tronco: as mesmas contas da roupa.
  for (const p of worn) { p.y -= pivot; p.multiplyScalar(slim.head); p.y += pivot; }
  for (const p of fallen) { p.x *= (1 + slim.torso) / 2; p.z *= (1 + slim.torso) / 2; }
  const outer = new BufferAttribute(new Float32Array(W * H * 3), 3), inner = new BufferAttribute(new Float32Array(W * H * 3), 3), face: number[] = [], edge: number[] = [], back: number[] = [];
  for (let j = 0; j < DEEP; j++) for (let i = 0; i < ACROSS; i++) { const a = j * W + i, quad = [a, a + 1, a + W, a + 1, a + W + 1, a + W]; (j === 0 ? edge : face).push(...quad); back.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
  const named = (name: string) => Object.assign(new MeshBasicMaterial(), { name }), ball = new Sphere(new Vector3(0, 1.7, 0), 1.2);
  const outerNormal = new BufferAttribute(new Float32Array(W * H * 3), 3), innerNormal = new BufferAttribute(new Float32Array(W * H * 3), 3), whole = [...face, ...edge];
  const front = new BufferGeometry().setAttribute('position', outer).setAttribute('normal', outerNormal).setIndex(whole);
  front.addGroup(0, face.length, 0); front.addGroup(face.length, edge.length, 1);
  const behind = new BufferGeometry().setAttribute('position', inner).setAttribute('normal', innerNormal).setIndex(back);
  front.boundingSphere = behind.boundingSphere = ball;
  root.add(new Mesh(front, [named(cloth), named(trim)]), new Mesh(behind, named(lining)));
  const back4 = new Matrix4(), p = new Vector3(), q = new Vector3();
  let t = 0;
  const shape = () => {
    back4.copy(root.matrixWorld).invert();
    for (const s of [head, chest]) s.now.multiplyMatrices(back4, s.b.matrixWorld).multiply(s.rest);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      // A beira vai na frente; o fundo chega depois.
      const { k } = at(i, j), e = MathUtils.smootherstep(t * 1.32 - 0.32 * k, 0, 1), hump = Math.sin(e * Math.PI), at0 = j * W + i;
      p.copy(fallen[at0]!).applyMatrix4(chest.now);
      q.copy(worn[at0]!).applyMatrix4(head.now);
      p.lerp(q, e);
      p.y += 0.1 * hump; p.z -= 0.1 * hump;
      outer.setXYZ(at0, p.x, p.y, p.z);
    }
    outer.needsUpdate = true;
    normals(outer, whole, outerNormal);
    inset(outer, outerNormal, 0.012, inner);
    normals(inner, back, innerNormal);
  };
  const self: { want: boolean; up: number; reach: number; update(dt: number): void } = {
    want: false, up: 0, reach: 0,
    update(dt) {
      t = MathUtils.clamp(t + (self.want ? dt : -dt) / TIME, 0, 1);
      self.up = t;
      self.reach = Math.sin(t * Math.PI) ** 0.7;
      cover(t);
      root.updateWorldMatrix(true, true);
      shape();
    },
  };
  self.update(0);
  return self;
}
