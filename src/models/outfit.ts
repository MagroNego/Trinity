/** Acessórios do personagem, por código. Medidas em metros, na pose de repouso do modelo (de pé, braços abertos, de frente para +Z). */
import {
  BoxGeometry, BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, type Object3D,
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
  return bind(skins[0]!, g, material);
}

/** Malha nova que dobra com os mesmos ossos do corpo. */
function bind(skin: SkinnedMesh, geometry: BufferGeometry, material: string): SkinnedMesh {
  const mesh = new SkinnedMesh(geometry, named(material));
  skin.parent!.add(mesh);
  mesh.position.copy(skin.position);
  mesh.quaternion.copy(skin.quaternion);
  mesh.scale.copy(skin.scale);
  mesh.bind(skin.skeleton, skin.bindMatrix);
  return mesh;
}

/** Saia do casaco, da cintura até acima do joelho, aberta na frente. Cada lado acompanha a coxa dele. */
function skirt(skin: SkinnedMesh, material: string, from: number, to: number, lift = 0): SkinnedMesh {
  const AROUND = 34, ROWS = 7, id = (name: string) => skin.skeleton.bones.findIndex((b) => b.name === name), hips = id('DEF-hips'), left = id('DEF-thighL'), right = id('DEF-thighR');
  const position: number[] = [], bones: number[] = [], weight: number[] = [], index: number[] = [];
  for (let r = 0; r <= ROWS; r++) for (let i = 0; i <= AROUND; i++) {
    const t = from + ((to - from) * r) / ROWS, gap = 0.05 + 0.34 * t, a = gap + (i / AROUND) * (Math.PI * 2 - gap * 2), fold = 0.012 * t * Math.cos(a * 9);
    const x = Math.sin(a) * (0.172 + 0.075 * t + fold + lift), z = Math.cos(a) * (0.138 + 0.085 * t + fold + lift) - 0.004;
    position.push(x, 1.0 - 0.47 * t, z);
    const leg = 0.85 * Math.min(1, t * 1.6), side = Math.min(1, Math.max(0, 0.5 + x / 0.16));
    bones.push(hips, left, right, 0);
    weight.push(1 - leg, leg * side, leg * (1 - side), 0);
    if (r && i) { const c = r * (AROUND + 1) + i, b = c - AROUND - 1; index.push(b - 1, c - 1, b, b, c - 1, c); }
  }
  const g = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(position, 3)).setIndex(index);
  g.setAttribute('skinIndex', new Uint16BufferAttribute(bones, 4));
  g.setAttribute('skinWeight', new Float32BufferAttribute(weight, 4));
  g.computeVertexNormals();
  return bind(skin, g, material);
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
const ball = (x: number, y: number, z: number, w: number, h: number, d: number) => new SphereGeometry(1, 12, 9).deleteAttribute('uv').scale(w, h, d).translate(x, y, z);

/** Casaco com saia, cinto, alça da espada, canos das botas, braçadeiras, ombreiras, gola com capuz, cabelo e barba. */
export function accessories(skins: readonly SkinnedMesh[]): Object3D[] {
  const skin = skins[0]!, { bones, boneInverses } = skin.skeleton;
  /** Onde a junta fica na pose de repouso, no espaço da malha. */
  const joint = (name: string) => new Vector3().setFromMatrixPosition(boneInverses[bones.findIndex((b) => b.name === name)]!.clone().multiply(skin.bindMatrix).invert());
  const up = new Vector3(0, 1, 0), all: Object3D[] = [];
  all.push(skirt(skin, 'gibao', 0, 0.93), skirt(skin, 'barra', 0.93, 1, 0.004));
  all.push(band(skins, { material: 'correia', center: new Vector3(0, 1.02, 0), normal: up, width: 0.075, lift: 0.026, reach: 0.3 }));
  all.push(band(skins, { material: 'correia', center: new Vector3(0.02, 1.26, 0), normal: new Vector3(-0.86, -0.51, 0).normalize(), width: 0.05, lift: 0.016, reach: 0.34 }));
  for (const side of ['L', 'R'] as const) {
    const shin = joint(`DEF-shin${side}`), foot = joint(`DEF-foot${side}`), arm = joint(`DEF-forearm${side}`), hand = joint(`DEF-hand${side}`), along = hand.clone().sub(arm).normalize();
    all.push(band(skins, { material: 'bolsa', center: shin.clone().lerp(foot, (shin.y - 0.41) / (shin.y - foot.y)), normal: up, width: 0.075, lift: 0.024, reach: 0.12 }));
    // Braçadeira: couro com um aro claro em cada ponta.
    for (const t of [0.18, 0.86]) all.push(band(skins, { material: 'correia', center: arm.clone().lerp(hand, t), normal: along, width: 0.036, lift: 0.014, reach: 0.12 }));
  }
  all.push(rigid(skin, 'DEF-hips', 'metal', box(0, 1.02, 0.172, 0.075, 0.075, 0.03)));
  all.push(rigid(skin, 'DEF-hips', 'bolsa', box(-0.225, 0.93, 0.03, 0.085, 0.14, 0.15)));
  all.push(rigid(skin, 'DEF-hips', 'correia', box(-0.23, 0.975, 0.03, 0.095, 0.05, 0.165)));
  // Duas placas sobrepostas em cada ombro. De braço baixo, o alto do braço da pose de repouso vira o lado de fora.
  for (const s of [-1, 1]) {
    const shoulder = joint(`DEF-upper_arm${s < 0 ? 'R' : 'L'}`), plate = (away: number, r: number) =>
      new SphereGeometry(r, 14, 6, 0, Math.PI * 2, 0, Math.PI * 0.52).deleteAttribute('uv').scale(0.85, 1, 1.05).translate(shoulder.x + s * away, shoulder.y - 0.005, shoulder.z);
    all.push(rigid(skin, `DEF-upper_arm${s < 0 ? 'R' : 'L'}`, 'couro', plate(0.115, 0.092)), rigid(skin, `DEF-upper_arm${s < 0 ? 'R' : 'L'}`, 'metal', plate(0.03, 0.11)));
  }
  const collar = new TorusGeometry(0.1, 0.04, 8, 18).deleteAttribute('uv').rotateX(Math.PI / 2 + 0.28).scale(1.05, 1, 1).translate(0, 1.5, -0.005);
  all.push(rigid(skin, 'DEF-spine003', 'capa', mergeGeometries([collar, ball(0, 1.47, -0.13, 0.126, 0.085, 0.085)])));
  // Broche em forma de folha, que fecha a capa.
  all.push(rigid(skin, 'DEF-spine003', 'metal', ball(0, 1.455, 0.115, 0.024, 0.042, 0.016)));
  // Cabelo até os ombros: massa atrás, duas mechas ao lado do rosto e o alto repartido.
  const hair = [
    ball(0, 1.76, -0.03, 0.105, 0.085, 0.108), ball(0, 1.66, -0.075, 0.108, 0.13, 0.062), ball(0, 1.55, -0.085, 0.112, 0.085, 0.05),
    ...[-1, 1].flatMap((s) => [ball(s * 0.088, 1.66, 0.012, 0.026, 0.115, 0.048), ball(s * 0.092, 1.555, -0.005, 0.03, 0.07, 0.045), ball(s * 0.045, 1.795, 0.052, 0.05, 0.03, 0.05)]),
  ];
  all.push(rigid(skin, 'DEF-head', 'cabelo', mergeGeometries(hair)));
  all.push(rigid(skin, 'DEF-head', 'barba', mergeGeometries([ball(0, 1.602, 0.078, 0.058, 0.036, 0.046), ball(0, 1.655, 0.114, 0.034, 0.011, 0.014)])));
  return all;
}
