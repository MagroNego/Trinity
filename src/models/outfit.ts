/** Acessórios do personagem, por código. Medidas em metros, na pose de repouso do modelo (de pé, braços abertos, de frente para +Z). */
import {
  BoxGeometry, BufferGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, type Object3D,
  Raycaster, SkinnedMesh, SphereGeometry, TorusGeometry, Uint16BufferAttribute, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const named = (name: string) => Object.assign(new MeshBasicMaterial(), { name });

interface Band { material: string; center: Vector3; normal: Vector3; width: number; lift: number; reach: number }

/**
 * Faixa que contorna o corpo num plano: cinto, alça, punho. Mede o corpo com raios a partir de `center` e copia
 * o peso dos ossos de onde encostou: assim ela dobra junto com a pele.
 */
function band(skins: readonly SkinnedMesh[], { material, center, normal, width, lift, reach }: Band): SkinnedMesh {
  const N = 32, bodies = skins.map((s) => {
    const g = new BufferGeometry().setAttribute('position', s.geometry.getAttribute('position')).setIndex(s.geometry.getIndex());
    return new Mesh(g, new MeshBasicMaterial({ side: DoubleSide }));
  });
  const u = new Vector3(0, 0, 1), v = new Vector3().crossVectors(normal, u).normalize(), ray = new Raycaster();
  ray.far = reach;
  const hits = Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2, way = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a));
    ray.set(center, way);
    const hit = ray.intersectObjects(bodies, false).pop(); // a camada de fora
    if (!hit) throw new Error(`Acessório "${material}": o corpo não está onde se esperava`);
    return { way, far: hit.distance, skin: skins[bodies.indexOf(hit.object as never)]!, vertex: hit.face!.a };
  });
  // Esticada: passa reto por cima dos vãos, como uma correia.
  let far = hits.map((h) => h.far);
  for (let k = 0; k < 4; k++) far = far.map((d, i) => Math.max(d, (far[(i + 1) % N]! + far[(i + N - 1) % N]!) / 2));

  const position: number[] = [], index: number[] = [], bones: number[] = [], weight: number[] = [];
  // Quatro cantos por ponto; as faces de cima, de fora e de baixo não dividem vértice, para as quinas ficarem vivas.
  const corner = (i: number, out: number, up: number) => {
    const h = hits[i % N]!, p = center.clone().addScaledVector(h.way, far[i % N]! + out).addScaledVector(normal, (up * width) / 2), g = h.skin.geometry;
    position.push(p.x, p.y, p.z);
    for (let k = 0; k < 4; k++) { bones.push(g.getAttribute('skinIndex').getComponent(h.vertex, k)); weight.push(g.getAttribute('skinWeight').getComponent(h.vertex, k)); }
  };
  for (const [a, b] of [[[-0.02, 1], [lift, 1]], [[lift, 1], [lift, -1]], [[lift, -1], [-0.02, -1]]] as [number, number][][]) {
    const start = position.length / 3;
    for (let i = 0; i <= N; i++) { corner(i, ...a!); corner(i, ...b!); }
    for (let i = 0; i < N; i++) { const k = start + i * 2; index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(position, 3)).setIndex(index);
  g.setAttribute('skinIndex', new Uint16BufferAttribute(bones, 4));
  g.setAttribute('skinWeight', new Float32BufferAttribute(weight, 4));
  g.computeVertexNormals();
  const { skeleton, bindMatrix, parent } = skins[0]!, mesh = new SkinnedMesh(g, named(material));
  parent!.add(mesh);
  mesh.position.copy(skins[0]!.position);
  mesh.quaternion.copy(skins[0]!.quaternion);
  mesh.scale.copy(skins[0]!.scale);
  mesh.bind(skeleton, bindMatrix);
  return mesh;
}

/** Peça dura, presa a um osso só. */
function rigid(skin: SkinnedMesh, boneName: string, material: string, geometry: BufferGeometry): Mesh {
  const i = skin.skeleton.bones.findIndex((b) => b.name === boneName);
  if (i < 0) throw new Error(`O humanoide não tem o osso ${boneName}`);
  const mesh = new Mesh(geometry.applyMatrix4(skin.skeleton.boneInverses[i]!.clone().multiply(skin.bindMatrix)), named(material));
  skin.skeleton.bones[i]!.add(mesh);
  return mesh;
}

const box = (x: number, y: number, z: number, w: number, h: number, d: number) => new BoxGeometry(w, h, d).translate(x, y, z);

/** Cinto com fivela, alça com bolsa, canos das botas, punhos, ombreira e o capuz caído nas costas. */
export function accessories(skins: readonly SkinnedMesh[]): Object3D[] {
  const skin = skins[0]!, { bones, boneInverses } = skin.skeleton;
  /** Onde a junta fica na pose de repouso, no espaço da malha. */
  const joint = (name: string) => new Vector3().setFromMatrixPosition(boneInverses[bones.findIndex((b) => b.name === name)]!.clone().multiply(skin.bindMatrix).invert());
  const up = new Vector3(0, 1, 0), all: Object3D[] = [];
  all.push(band(skins, { material: 'correia', center: new Vector3(0, 1.02, 0), normal: up, width: 0.075, lift: 0.02, reach: 0.3 }));
  all.push(band(skins, { material: 'correia', center: new Vector3(-0.02, 1.26, 0), normal: new Vector3(0.86, -0.51, 0).normalize(), width: 0.055, lift: 0.016, reach: 0.34 }));
  for (const side of ['L', 'R'] as const) {
    const shin = joint(`DEF-shin${side}`), foot = joint(`DEF-foot${side}`), arm = joint(`DEF-forearm${side}`), hand = joint(`DEF-hand${side}`);
    all.push(band(skins, { material: 'bolsa', center: shin.clone().lerp(foot, (shin.y - 0.38) / (shin.y - foot.y)), normal: up, width: 0.075, lift: 0.024, reach: 0.12 }));
    all.push(band(skins, { material: 'bolsa', center: arm.clone().lerp(hand, 0.62), normal: hand.clone().sub(arm).normalize(), width: 0.06, lift: 0.018, reach: 0.12 }));
  }
  all.push(rigid(skin, 'DEF-hips', 'metal', box(0, 1.02, 0.165, 0.075, 0.075, 0.03)));
  all.push(rigid(skin, 'DEF-hips', 'bolsa', box(-0.215, 0.925, 0.03, 0.085, 0.15, 0.16)));
  all.push(rigid(skin, 'DEF-hips', 'correia', box(-0.22, 0.975, 0.03, 0.095, 0.065, 0.175)));
  // Duas placas sobrepostas. De braço baixo, o alto do braço da pose de repouso vira o lado de fora.
  const shoulder = joint('DEF-upper_armR'), plate = (away: number, r: number) =>
    new SphereGeometry(r, 14, 6, 0, Math.PI * 2, 0, Math.PI * 0.52).deleteAttribute('uv').scale(0.85, 1, 1.05).translate(shoulder.x - away, shoulder.y - 0.005, shoulder.z);
  all.push(rigid(skin, 'DEF-upper_armR', 'metal', mergeGeometries([plate(0.03, 0.115), plate(0.115, 0.095)])));
  const collar = new TorusGeometry(0.1, 0.04, 8, 18).deleteAttribute('uv').rotateX(Math.PI / 2 + 0.28).scale(1.05, 1, 1).translate(0, 1.525, -0.005);
  const hood = new SphereGeometry(0.12, 14, 9).deleteAttribute('uv').scale(1.05, 0.72, 0.72).rotateX(0.5).translate(0, 1.5, -0.125);
  all.push(rigid(skin, 'DEF-spine003', 'capa', mergeGeometries([collar, hood])));
  all.push(rigid(skin, 'DEF-spine003', 'metal', new CylinderGeometry(0.03, 0.03, 0.025, 10).deleteAttribute('uv').rotateX(Math.PI / 2).translate(0.03, 1.485, 0.11)));
  return all;
}
