/** O que o jogo precisa saber sobre o esqueleto de `assets/models/humanoide.glb`. */
import { BoxGeometry, Mesh, MeshBasicMaterial, type Object3D, type SkinnedMesh, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef, LegBones } from 'glifo3d';
import { type Cape, cape } from './cape';
import { accessories } from './outfit';

const leg = (side: 'L' | 'R'): LegBones => ({ thigh: `DEF-thigh${side}`, shin: `DEF-shin${side}`, foot: `DEF-foot${side}`, toe: `DEF-toe${side}` });
/** Nomes dos ossos, já sem os pontos que o GLTFLoader remove. */
export const HUMANOID_LEGS = [leg('L'), leg('R')] as const;

/** Quem antecipa a curva. */
export const HUMANOID_TORSO = { spine: 'DEF-spine001', head: 'DEF-head' } as const;

/** Osso de onde o braço esquerdo levanta no clipe `Idle_Torch_Loop`. */
export const TORCH_ARM = 'DEF-shoulderL';

/** Medidos na pose do clipe, no espaço do osso da mão: o meio dos dedos fechados e a direção do cabo. */
const GRIP = new Vector3(0.041, 0.114, 0.002), HANDLE = new Vector3(0.187, 0.234, 0.954).normalize();

/** Põe um objeto na mão esquerda: a origem dele nos dedos, o +y ao longo do cabo. */
export function holdInHand(humanoid: Object3D, object: Object3D): void {
  object.position.copy(GRIP);
  object.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), HANDLE);
  humanoid.getObjectByName('DEF-handL')!.add(object);
}

/**
 * Roupa do humanoide; o nome do material na malha é a chave daqui. Duas famílias só: o verde-cinza da capa e os
 * couros. Aço, pele e lâmina são o que clareia.
 */
export const CLOTHES_MATERIALS: Record<string, AsciiMaterialDef> = {
  pele: { glyphs: '0Oo8Q9Cesc=~', color: '#dcb594', ink: [0.5, 1], gamma: 0.9, variety: 0.2, crease: 0.4 },
  cabelo: { glyphs: '%#&8SsJ}{"~', color: '#6b4f3f', ink: [0.4, 1], variety: 0.4, contour: 0.9, crease: 0.2 },
  barba: { glyphs: '%#&8s"', color: '#6b4f3f', ink: [0.45, 0.95], variety: 0.3, contour: 0, crease: 0 },
  olho: { glyphs: '#@', color: '#3a2a26', ink: [0.5, 1], variety: 0, contour: 0, crease: 0 },
  // Casaco de couro batido, com a saia aberta na frente.
  gibao: { glyphs: '8&%S$B3Z5Xaxos=+:', color: '#8a6e58', ink: [0.36, 0.92], gamma: 0.95, variety: 0.3, crease: 0.3 },
  malha: { glyphs: '8&@0QOoec=~:', color: '#9aa4ad', ink: [0.4, 1], variety: 0.5, crease: 0.2 },
  calca: { glyphs: 'HNMW%#XZx=+!i:', color: '#5d5a58', ink: [0.3, 0.72], variety: 0.3, crease: 0.5 },
  couro: { glyphs: '@#%&8DBX=+', color: '#6f5443', ink: [0.34, 0.9], variety: 0.3, crease: 0.4 },
  // Mais finas que duas células: com contorno seriam só riscos. Quem as mostra é a cor.
  correia: { glyphs: '#%&8X=+', color: '#b08d62', ink: [0.5, 1], variety: 0.1, contour: 0, crease: 0 },
  bolsa: { glyphs: '@#%&8X=+', color: '#97785a', ink: [0.45, 1], variety: 0.1, contour: 0, crease: 0 },
  barra: { glyphs: '#%&8X=+', color: '#a59a7c', ink: [0.45, 0.95], variety: 0.1, contour: 0, crease: 0 },
  metal: { glyphs: '@8&%S$0X=+', color: '#9ba5ae', ink: [0.45, 1], gamma: 0.9, variety: 0.1, contour: 0.9, crease: 0 },
  capa: { glyphs: '8&%S$B3Z5Xaxos=+:', color: '#6d8474', ink: [0.34, 0.98], variety: 0.3, crease: 0.4 },
};

/** Que peça cobre um ponto do corpo, pelo osso que mais o move e pelo lugar na pose de repouso (de braços abertos). */
function garment(bone: string, x: number, y: number, z: number): string {
  // A câmera olha de cima: com a linha do cabelo mais baixa, a testa toda viraria cabelo e o rosto sumiria.
  if (/head/.test(bone)) return y > 1.8 || (z < -0.01 && y > 1.6) ? 'cabelo' : 'pele';
  if (/neck/.test(bone)) return y > 1.53 ? 'pele' : 'malha';
  if (/shoulder|upper_arm|forearm/.test(bone)) return Math.abs(x) < 0.17 ? 'gibao' : Math.abs(x) < 0.5 ? 'malha' : 'couro';
  if (/spine|hips/.test(bone)) return 'gibao';
  if (/thigh/.test(bone)) return y > 0.9 ? 'gibao' : 'calca';
  if (/shin/.test(bone)) return y > 0.4 ? 'calca' : 'couro';
  if (/foot|toe/.test(bone)) return 'couro';
  return 'pele';
}
/** Folga de cada peça sobre o corpo, em metros: é o degrau dela que aparece na silhueta. */
const EASE: Record<string, number> = { cabelo: 0.02, gibao: 0.014, couro: 0.012, malha: 0.012, calca: 0.004 };

/**
 * Veste o manequim: separa a malha por peça de roupa, engorda um pouco cada uma e põe os acessórios. Chamar antes de
 * `engine.add`. Devolve a capa, que o jogo atualiza a cada quadro depois do corpo.
 */
export function dress(humanoid: Object3D): Cape {
  const names = Object.keys(CLOTHES_MATERIALS);
  humanoid.traverse((o) => {
    const mesh = o as SkinnedMesh;
    if (!mesh.isSkinnedMesh) return;
    const g = (mesh.geometry = mesh.geometry.clone()), p = g.getAttribute('position'), n = g.getAttribute('normal'), skin = g.getAttribute('skinIndex'), weight = g.getAttribute('skinWeight'), index = g.getIndex()!;
    const bones = mesh.skeleton.bones, piece = new Uint8Array(p.count), key = (i: number) => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
    // Vértices no mesmo lugar andam juntos, ou a malha abriria nas quinas.
    const out = new Map<string, Vector3>();
    for (let i = 0; i < p.count; i++) {
      let top = 0;
      for (let k = 1; k < 4; k++) if (weight.getComponent(i, k) > weight.getComponent(i, top)) top = k;
      piece[i] = names.indexOf(garment(bones[skin.getComponent(i, top)]!.name, p.getX(i), p.getY(i), p.getZ(i)));
      const k = key(i), sum = out.get(k) ?? new Vector3();
      out.set(k, sum.add(new Vector3(n.getX(i), n.getY(i), n.getZ(i))));
    }
    const moved = p.clone();
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), v = out.get(key(i))!.clone().normalize().multiplyScalar(EASE[names[piece[i]!]!] ?? 0);
      if (y < 0.12) v.y = Math.max(0, v.y); // a sola não desce: afundaria no chão
      moved.setXYZ(i, p.getX(i) + v.x, y + v.y, p.getZ(i) + v.z);
    }
    const parts: number[][] = names.map(() => []);
    for (let t = 0; t < index.count; t += 3) {
      const [a, b, c] = [index.getX(t), index.getX(t + 1), index.getX(t + 2)];
      parts[piece[a] === piece[b] || piece[a] === piece[c] ? piece[a]! : piece[b]!]!.push(a, b, c);
    }
    g.setAttribute('position', moved);
    g.setIndex(parts.flat());
    g.clearGroups();
    const materials: MeshBasicMaterial[] = [];
    let start = 0;
    parts.forEach((list, i) => {
      if (!list.length) return;
      g.addGroup(start, list.length, materials.length);
      materials.push(Object.assign(new MeshBasicMaterial(), { name: names[i]! }));
      start += list.length;
    });
    mesh.material = materials;
  });
  addEyes(humanoid);
  const skins: SkinnedMesh[] = [];
  humanoid.traverse((o) => { if ((o as SkinnedMesh).isSkinnedMesh) skins.push(o as SkinnedMesh); });
  accessories(skins);
  return cape(humanoid, skins[0]!);
}

/** Dois pontos escuros presos ao osso da cabeça. Sem eles, de frente e de costas o personagem é quase igual. */
function addEyes(humanoid: Object3D): void {
  const skins: SkinnedMesh[] = [];
  humanoid.traverse((o) => { if ((o as SkinnedMesh).isSkinnedMesh) skins.push(o as SkinnedMesh); });
  const { skeleton, bindMatrix } = skins[0]!, head = skeleton.bones.findIndex((b) => /head$/i.test(b.name));
  if (head < 0) throw new Error('O humanoide não tem um osso de cabeça');
  // Medidas na pose de repouso; a inversa do osso leva para o espaço dele.
  const eyes = mergeGeometries([-0.034, 0.034].map((x) => new BoxGeometry(0.03, 0.026, 0.02).translate(x, 1.705, 0.112)));
  eyes.applyMatrix4(skeleton.boneInverses[head]!.clone().multiply(bindMatrix));
  skeleton.bones[head]!.add(new Mesh(eyes, Object.assign(new MeshBasicMaterial(), { name: 'olho' })));
}
