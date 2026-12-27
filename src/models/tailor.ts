/**
 * Veste o manequim: separa o corpo por peça de roupa, dá folga a cada uma e costura armadura e acessórios. Tudo vira uma
 * malha só, que dobra com o esqueleto: um personagem custa um desenho por material, tenha quantas peças tiver.
 * Medidas em metros, na pose de repouso do modelo: de pé, braços abertos, de frente para +z, com a esquerda em +x.
 */
import {
  BoxGeometry, BufferGeometry, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, Matrix4, Mesh, MeshBasicMaterial, type Object3D,
  Raycaster, Shape, SkinnedMesh, Sphere, SphereGeometry, Uint16BufferAttribute, Vector3,
} from 'three';
import type { AsciiMaterialDef } from 'glifo3d';
import { type Cape, cape, type CapeOptions } from './cape';
import { type Plume, plume, type PlumeOptions } from './plume';

export interface Slim { torso: number; limb: number; head: number; /** Quanto a perna é mais comprida; os ossos têm de ser também. */ legs?: number }
export interface Outfit {
  materials: Record<string, AsciiMaterialDef>;
  /** Que material cobre um ponto do corpo, pelo osso que mais o move e pelo lugar dele. */
  garment(bone: string, x: number, y: number, z: number): string;
  /** Folga de cada material sobre o corpo: é o degrau dela que aparece na silhueta. */
  ease: Readonly<Record<string, number>>;
  /** Proporções do corpo: muda o ponto no lugar. Os ossos não mudam. */
  shape?(at: Vector3, bone: string): void;
  /** Afina o corpo já vestido, com tudo que foi costurado nele: a grossura do tronco e dos membros, e o tamanho da cabeça. */
  slim?: Slim;
  /** Costura as peças. */
  wear(tailor: Tailor): void;
  cape?: CapeOptions;
  /** Penacho do elmo, ou o cabelo solto. */
  plume?: PlumeOptions;
}

export interface Dressed {
  body: SkinnedMesh;
  /** O pano das costas, se a roupa tiver. Chame `update` a cada quadro, depois do corpo. */
  cape: Cape | null;
  plume: Plume | null;
  /** Passa o tempo do pano e do penacho; `reset` depois de teletransportar. */
  update(dt: number): void;
  reset(): void;
}

interface Band { material: string; center: Vector3; normal: Vector3; width: number; lift: number; reach: number; /** Afunila ou alarga a borda de baixo. */ flare?: number }

/** Quem costura. Cada peça entra na malha do corpo com o peso dos ossos. */
export class Tailor {
  private readonly pieces: { material: string; geometry: BufferGeometry }[] = [];
  private readonly solids: Mesh[];

  constructor(private readonly skin: SkinnedMesh) {
    const g = new BufferGeometry().setAttribute('position', skin.geometry.getAttribute('position')).setIndex(skin.geometry.getIndex());
    this.solids = [new Mesh(g, new MeshBasicMaterial({ side: DoubleSide }))];
  }

  private id(bone: string): number {
    const i = this.skin.skeleton.bones.findIndex((b) => b.name === bone);
    if (i < 0) throw new Error(`O humanoide não tem o osso ${bone}`);
    return i;
  }

  /** Onde a junta fica na pose de repouso. */
  joint(bone: string): Vector3 {
    return new Vector3().setFromMatrixPosition(this.skin.skeleton.boneInverses[this.id(bone)]!.clone().multiply(this.skin.bindMatrix).invert());
  }

  /** Peça dura, presa a um osso só. */
  rigid(bone: string, material: string, ...geometries: readonly BufferGeometry[]): void {
    const i = this.id(bone);
    for (const geometry of geometries) {
      const n = geometry.getAttribute('position').count, bones = new Uint16Array(n * 4), weight = new Float32Array(n * 4);
      for (let k = 0; k < n; k++) { bones[k * 4] = i; weight[k * 4] = 1; }
      this.pieces.push({ material, geometry: geometry.setAttribute('skinIndex', new Uint16BufferAttribute(bones, 4)).setAttribute('skinWeight', new Float32BufferAttribute(weight, 4)) });
    }
  }

  /**
   * Faixa que contorna o corpo num plano: cinto, punho, friso. Mede o corpo com raios a partir de `center` e copia o peso
   * dos ossos de onde encostou: assim ela dobra junto com a pele.
   */
  band({ material, center, normal, width, lift, reach, flare = 0 }: Band): void {
    const N = 28, g = this.skin.geometry, u = Math.abs(normal.z) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 0, 1), v = new Vector3().crossVectors(normal, u).normalize(), ray = new Raycaster();
    u.crossVectors(v, normal).normalize();
    ray.far = reach;
    const hits = Array.from({ length: N }, (_, i) => {
      const a = (i / N) * Math.PI * 2, way = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a));
      ray.set(center, way);
      const hit = ray.intersectObjects(this.solids, false).pop(); // a camada de fora
      if (!hit) throw new Error(`Acessório "${material}": o corpo não está onde se esperava`);
      return { way, far: hit.distance, vertex: hit.face!.a };
    });
    // Esticada: passa reto por cima dos vãos, como uma correia.
    let far = hits.map((h) => h.far);
    for (let k = 0; k < 4; k++) far = far.map((d, i) => Math.max(d, (far[(i + 1) % N]! + far[(i + N - 1) % N]!) / 2));
    const position: number[] = [], index: number[] = [], bones: number[] = [], weight: number[] = [];
    // Quatro cantos por ponto; as faces de cima, de fora e de baixo não dividem vértice, para as quinas ficarem vivas.
    const corner = (i: number, out: number, up: number) => {
      const h = hits[i % N]!, p = center.clone().addScaledVector(h.way, far[i % N]! + out + (up < 0 ? flare : 0)).addScaledVector(normal, (up * width) / 2);
      position.push(p.x, p.y, p.z);
      for (let k = 0; k < 4; k++) { bones.push(g.getAttribute('skinIndex').getComponent(h.vertex, k)); weight.push(g.getAttribute('skinWeight').getComponent(h.vertex, k)); }
    };
    for (const [a, b] of [[[-0.02, 1], [lift, 1]], [[lift, 1], [lift, -1]], [[lift, -1], [-0.02, -1]]] as [number, number][][]) {
      const start = position.length / 3;
      for (let i = 0; i <= N; i++) { corner(i, ...a!); corner(i, ...b!); }
      for (let i = 0; i < N; i++) { const k = start + i * 2; index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    }
    this.sew(material, position, index, bones, weight);
  }

  /** Pano ou placas da cintura para baixo, aberto na frente. Cada lado acompanha a coxa dele. `from` e `to`: 0 é a cintura, 1 o joelho. */
  skirt(material: string, from: number, to: number, { lift = 0, gap = 0.05, flare = 1 }: { lift?: number; gap?: number; flare?: number } = {}): void {
    const AROUND = 34, ROWS = 7, hips = this.id('DEF-hips'), left = this.id('DEF-thighL'), right = this.id('DEF-thighR');
    const position: number[] = [], bones: number[] = [], weight: number[] = [], index: number[] = [];
    for (let r = 0; r <= ROWS; r++) for (let i = 0; i <= AROUND; i++) {
      const t = from + ((to - from) * r) / ROWS, open = gap + 0.34 * t * Math.min(1, gap / 0.05), a = open + (i / AROUND) * (Math.PI * 2 - open * 2), fold = 0.012 * t * Math.cos(a * 9);
      const x = Math.sin(a) * (0.172 + 0.075 * t * flare + fold + lift), z = Math.cos(a) * (0.138 + 0.085 * t * flare + fold + lift) - 0.004;
      position.push(x, 1.0 - 0.47 * t, z);
      const leg = 0.85 * Math.min(1, t * 1.6), side = Math.min(1, Math.max(0, 0.5 + x / 0.16));
      bones.push(hips, left, right, 0);
      weight.push(1 - leg, leg * side, leg * (1 - side), 0);
      if (r && i) { const c = r * (AROUND + 1) + i, b = c - AROUND - 1; index.push(b - 1, c - 1, b, b, c - 1, c); }
    }
    this.sew(material, position, index, bones, weight);
  }

  private readonly reliefs = new Map<string, Relief>();
  /**
   * Costura um desenho plano por cima do corpo, visto de um lado: cada ponto cai na pele que está mais para fora ali e dobra com ela. `front` e
   * `back` leem x e y; `left` e `right`, z e y; `top`, x e z. `only` limita a pele que conta: para bordar a manga sem pegar o tronco, por exemplo.
   */
  inlay(material: string, side: Side, triangles: readonly (readonly [number, number])[], lift: number, only = /./): void {
    const key = `${side}${only}`, g = this.skin.geometry;
    let r = this.reliefs.get(key);
    if (!r) this.reliefs.set(key, (r = new Relief(g, side, (i) => { let top = 0; const w = g.getAttribute('skinWeight'); for (let k = 1; k < 4; k++) if (w.getComponent(i, k) > w.getComponent(i, top)) top = k; return only.test(this.skin.skeleton.bones[g.getAttribute('skinIndex').getComponent(i, top)]!.name); })));
    const position: number[] = [], normal: number[] = [], bones: number[] = [], weight: number[] = [];
    for (let t = 0; t + 2 < triangles.length; t += 3) {
      const at = [0, 1, 2].map((k) => r!.at(...triangles[t + k]!));
      if (at.some((h) => !h)) continue;
      for (const h of at) {
        const n = h!.normal;
        position.push(h!.point.x + n.x * lift, h!.point.y + n.y * lift, h!.point.z + n.z * lift);
        normal.push(n.x, n.y, n.z);
        for (let k = 0; k < 4; k++) { bones.push(g.getAttribute('skinIndex').getComponent(h!.vertex, k)); weight.push(g.getAttribute('skinWeight').getComponent(h!.vertex, k)); }
      }
    }
    this.pieces.push({ material, geometry: new BufferGeometry().setAttribute('position', new Float32BufferAttribute(position, 3)).setAttribute('normal', new Float32BufferAttribute(normal, 3)).setAttribute('skinIndex', new Uint16BufferAttribute(bones, 4)).setAttribute('skinWeight', new Float32BufferAttribute(weight, 4)) });
  }

  private sew(material: string, position: number[], index: number[], bones: number[], weight: number[]): void {
    const g = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(position, 3)).setIndex(index);
    g.setAttribute('skinIndex', new Uint16BufferAttribute(bones, 4));
    g.setAttribute('skinWeight', new Float32BufferAttribute(weight, 4));
    g.computeVertexNormals();
    this.pieces.push({ material, geometry: g });
  }

  /** @internal */
  get sewn(): readonly { material: string; geometry: BufferGeometry }[] { return this.pieces; }
}

export type Side = 'front' | 'back' | 'left' | 'right' | 'top';
/** Uma foto do corpo por um dos lados: em cada quadradinho, a pele mais para fora. */
class Relief {
  private static readonly CELL = 0.004;
  private readonly cells = new Map<number, { depth: number; a: number; b: number; c: number; u: number; v: number }>();
  private readonly way: number;
  private readonly axes: readonly [number, number, number];
  constructor(private readonly g: BufferGeometry, side: Side, wanted: (vertex: number) => boolean) {
    this.axes = side === 'front' || side === 'back' ? [0, 1, 2] : side === 'top' ? [0, 2, 1] : [2, 1, 0];
    this.way = side === 'back' || side === 'right' ? -1 : 1;
    const p = g.getAttribute('position'), index = g.getIndex()!, { CELL } = Relief, [i, j, k] = this.axes, ok = Array.from({ length: p.count }, (_, n) => wanted(n));
    for (let t = 0; t < index.count; t += 3) {
      const a = index.getX(t), b = index.getX(t + 1), c = index.getX(t + 2);
      if (!ok[a] || !ok[b] || !ok[c]) continue;
      const [ax, ay, az] = [p.getComponent(a, i), p.getComponent(a, j), p.getComponent(a, k)], [bx, by, bz] = [p.getComponent(b, i), p.getComponent(b, j), p.getComponent(b, k)], [cx, cy, cz] = [p.getComponent(c, i), p.getComponent(c, j), p.getComponent(c, k)];
      const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (Math.abs(area) < 1e-9) continue;
      for (let x = Math.floor(Math.min(ax, bx, cx) / CELL); x <= Math.max(ax, bx, cx) / CELL; x++) for (let y = Math.floor(Math.min(ay, by, cy) / CELL); y <= Math.max(ay, by, cy) / CELL; y++) {
        const px = (x + 0.5) * CELL, py = (y + 0.5) * CELL, u = ((px - ax) * (cy - ay) - (cx - ax) * (py - ay)) / area, v = ((bx - ax) * (py - ay) - (px - ax) * (by - ay)) / area;
        if (u < -0.05 || v < -0.05 || u + v > 1.05) continue;
        const depth = (az + (bz - az) * u + (cz - az) * v) * this.way, key = x * 4096 + y, old = this.cells.get(key);
        if (!old || depth > old.depth) this.cells.set(key, { depth, a, b, c, u, v });
      }
    }
  }
  /** A pele em (x, y), ou a mais perto dela até 3 cm. */
  at(x: number, y: number): { point: Vector3; normal: Vector3; vertex: number } | null {
    const { CELL } = Relief, cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
    let hit = this.cells.get(cx * 4096 + cy);
    for (let r = 1; !hit && r < 8; r++) for (let dx = -r; dx <= r && !hit; dx++) for (const dy of Math.abs(dx) === r ? Array.from({ length: 2 * r + 1 }, (_, n) => n - r) : [-r, r]) { hit = this.cells.get((cx + dx) * 4096 + cy + dy); if (hit) break; }
    if (!hit) return null;
    const n = this.g.getAttribute('normal'), { a, b, c, u, v } = hit, [i, j, k] = this.axes, point = new Vector3().setComponent(i, x).setComponent(j, y).setComponent(k, hit.depth * this.way);
    const normal = new Vector3().fromBufferAttribute(n, a).multiplyScalar(1 - u - v).addScaledVector(new Vector3().fromBufferAttribute(n, b), u).addScaledVector(new Vector3().fromBufferAttribute(n, c), v).normalize();
    return { point, normal, vertex: u > 0.5 ? b : v > 0.5 ? c : a };
  }
}

const NAMES = ['position', 'normal', 'skinIndex', 'skinWeight'] as const;

/** Junta as malhas do modelo numa só, com os ossos da primeira. */
function gather(humanoid: Object3D): SkinnedMesh {
  const skins: SkinnedMesh[] = [];
  humanoid.traverse((o) => { if ((o as SkinnedMesh).isSkinnedMesh) skins.push(o as SkinnedMesh); });
  const [skin] = skins;
  if (!skin) throw new Error('O modelo não tem malha com ossos');
  const data = { position: [] as number[], normal: [] as number[], skinIndex: [] as number[], skinWeight: [] as number[] }, index: number[] = [];
  for (const s of skins) {
    const g = s.geometry, start = data.position.length / 3, same = s.skeleton.bones.map((b) => skin.skeleton.bones.indexOf(b));
    for (const name of NAMES) {
      const a = g.getAttribute(name), size = name === 'position' || name === 'normal' ? 3 : 4;
      for (let i = 0; i < a.count; i++) for (let k = 0; k < size; k++) data[name].push(name === 'skinIndex' ? same[a.getComponent(i, k)]! : a.getComponent(i, k));
    }
    for (const i of g.getIndex()!.array) index.push(start + i);
  }
  const g = new BufferGeometry().setIndex(index);
  for (const name of NAMES) g.setAttribute(name, name === 'skinIndex' ? new Uint16BufferAttribute(data[name], 4) : new Float32BufferAttribute(data[name], name === 'skinWeight' ? 4 : 3));
  const one = new SkinnedMesh(g, skin.material);
  one.name = 'corpo';
  skin.parent!.add(one);
  one.position.copy(skin.position);
  one.quaternion.copy(skin.quaternion);
  one.scale.copy(skin.scale);
  one.bind(skin.skeleton, skin.bindMatrix);
  for (const s of skins) s.removeFromParent();
  return one;
}

/**
 * Aproxima cada ponto do eixo do osso que o move: o tronco, do meio do corpo; braço e perna, da linha entre as juntas. Os ossos ficam onde
 * estão, então as poses e os golpes são os mesmos.
 */
function thin(g: BufferGeometry, bones: readonly string[], joint: (name: string) => Vector3, { torso, limb, head, legs = 1 }: Slim): void {
  const p = g.getAttribute('position'), index = g.getAttribute('skinIndex'), weight = g.getAttribute('skinWeight'), sum = new Vector3(), v = new Vector3();
  const next: Readonly<Record<string, string>> = { 'DEF-thigh': 'DEF-shin', 'DEF-shin': 'DEF-foot', 'DEF-upper_arm': 'DEF-forearm', 'DEF-forearm': 'DEF-hand' };
  const move = bones.map((name): ((v: Vector3) => Vector3) => {
    if (/head/.test(name)) { const at = joint(name); return (o) => o.sub(at).multiplyScalar(head).add(at); }
    if (/hips|spine|neck/.test(name)) return (o) => o.set(o.x * torso, o.y, o.z * torso);
    if (/shoulder/.test(name)) return (o) => o.set(o.x * (1 + torso) / 2, o.y, o.z * torso);
    const side = name.slice(-1), to = next[name.slice(0, -1)];
    if (!to) return (o) => o;
    const a = joint(name), b = joint(`${to}${side}`), along = b.sub(a), long = along.lengthSq(), on = new Vector3(), stretch = /thigh|shin/.test(name) ? legs : 1;
    return (o) => { const k = Math.min(1, Math.max(0, on.copy(o).sub(a).dot(along) / long)); return o.sub(on.copy(a).addScaledVector(along, k)).multiplyScalar(limb).add(on.copy(a).addScaledVector(along, k * stretch)); };
  });
  for (let i = 0; i < p.count; i++) {
    sum.set(0, 0, 0);
    for (let k = 0; k < 4; k++) { const w = weight.getComponent(i, k); if (w > 0) sum.addScaledVector(move[index.getComponent(i, k)]!(v.fromBufferAttribute(p, i)), w); }
    p.setXYZ(i, sum.x, sum.y, sum.z);
  }
}

/** Veste o manequim. Chamar antes de `engine.add`. O nome do material na malha é a chave em `outfit.materials`. */
export function dress(humanoid: Object3D, outfit: Outfit): Dressed {
  const body = gather(humanoid), names = Object.keys(outfit.materials), g = body.geometry, { bones } = body.skeleton;
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), skin = g.getAttribute('skinIndex'), weight = g.getAttribute('skinWeight'), index = g.getIndex()!;
  const piece = new Uint8Array(p.count), key = (i: number) => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
  // Vértices no mesmo lugar andam juntos, ou a malha abriria nas quinas.
  const out = new Map<string, Vector3>(), chief: string[] = [];
  for (let i = 0; i < p.count; i++) {
    let top = 0;
    for (let k = 1; k < 4; k++) if (weight.getComponent(i, k) > weight.getComponent(i, top)) top = k;
    const bone = (chief[i] = bones[skin.getComponent(i, top)]!.name), name = outfit.garment(bone, p.getX(i), p.getY(i), p.getZ(i));
    piece[i] = names.indexOf(name);
    if (!names.includes(name)) throw new Error(`A roupa usa "${name}", que não está nos materiais dela`);
    const k = key(i), sum = out.get(k) ?? new Vector3();
    out.set(k, sum.add(new Vector3(n.getX(i), n.getY(i), n.getZ(i))));
  }
  const moved = p.clone(), at = new Vector3();
  for (let i = 0; i < p.count; i++) {
    const v = out.get(key(i))!.clone().normalize().multiplyScalar(outfit.ease[names[piece[i]!]!] ?? 0);
    at.fromBufferAttribute(p, i);
    if (at.y < 0.12) v.y = Math.max(0, v.y); // a sola não desce: afundaria no chão
    outfit.shape?.(at, chief[i]!);
    moved.setXYZ(i, at.x + v.x, at.y + v.y, at.z + v.z);
  }
  g.setAttribute('position', moved);
  const tailor = new Tailor(body);
  outfit.wear(tailor);

  // Uma malha só: o corpo e tudo que foi costurado, com os triângulos juntos por material.
  const data = Object.fromEntries(NAMES.map((name) => [name, [...g.getAttribute(name).array]])) as Record<(typeof NAMES)[number], number[]>, parts: number[][] = names.map(() => []);
  for (let t = 0; t < index.count; t += 3) {
    const [a, b, c] = [index.getX(t), index.getX(t + 1), index.getX(t + 2)];
    parts[piece[a] === piece[b] || piece[a] === piece[c] ? piece[a]! : piece[b]!]!.push(a, b, c);
  }
  for (const { material, geometry } of tailor.sewn) {
    const list = parts[names.indexOf(material)];
    if (!list) throw new Error(`A roupa usa "${material}", que não está nos materiais dela`);
    const start = data.position.length / 3, count = geometry.getAttribute('position').count;
    for (const name of NAMES) for (const v of geometry.getAttribute(name).array) data[name].push(v);
    const own = geometry.getIndex();
    for (let i = 0; i < (own?.count ?? count); i++) list.push(start + (own ? own.getX(i) : i));
  }
  const whole = new BufferGeometry().setIndex(parts.flat()), materials: MeshBasicMaterial[] = [];
  for (const name of NAMES) whole.setAttribute(name, name === 'skinIndex' ? new Uint16BufferAttribute(data[name], 4) : new Float32BufferAttribute(data[name], name === 'skinWeight' ? 4 : 3));
  if (outfit.slim) thin(whole, bones.map((b) => b.name), (name) => tailor.joint(name), outfit.slim);
  let start = 0;
  parts.forEach((list, i) => {
    if (!list.length) return;
    whole.addGroup(start, list.length, materials.length);
    materials.push(Object.assign(new MeshBasicMaterial(), { name: names[i]! }));
    start += list.length;
  });
  body.geometry = whole;
  body.material = materials;
  // Folgada: vale também caído no chão e com os braços abertos.
  whole.boundingSphere = new Sphere(new Vector3(0, 0.95, 0), 1.9);
  body.boundingSphere = whole.boundingSphere.clone();
  const cloth = outfit.cape ? cape(humanoid, body, outfit.cape) : null, tuft = outfit.plume ? plume(humanoid, body, outfit.plume) : null, loose = [cloth, tuft].filter((o) => o !== null);
  return { body, cape: cloth, plume: tuft, update(dt) { for (const o of loose) o.update(dt); }, reset() { for (const o of loose) o.reset(); } };
}

export const box = (x: number, y: number, z: number, w: number, h: number, d: number) => new BoxGeometry(w, h, d).deleteAttribute('uv').translate(x, y, z) as BufferGeometry;
export const ball = (x: number, y: number, z: number, w: number, h: number, d: number) => new SphereGeometry(1, 12, 9).deleteAttribute('uv').scale(w, h, d).translate(x, y, z) as BufferGeometry;
/** Meia casca, aberta embaixo. `cut` é até onde ela desce, de 0 (só o alto) a 1 (a esfera toda). */
export const dome = (x: number, y: number, z: number, r: number, [w, h, d]: readonly [number, number, number] = [1, 1, 1], cut = 0.52) =>
  new SphereGeometry(r, 16, 7, 0, Math.PI * 2, 0, Math.PI * cut).deleteAttribute('uv').scale(w, h, d).translate(x, y, z) as BufferGeometry;
/** O friso na borda de uma `dome` com as mesmas medidas. */
export const rim = (x: number, y: number, z: number, r: number, [w, h, d]: readonly [number, number, number] = [1, 1, 1], cut = 0.52, width = 0.09) =>
  new SphereGeometry(r * 1.045, 16, 2, 0, Math.PI * 2, Math.PI * (cut - width), Math.PI * width).deleteAttribute('uv').scale(w, h, d).translate(x, y, z) as BufferGeometry;

/** Viseira em bico: uma chapa que dá a volta no rosto e avança em quilha no meio. `rows`: altura, raio e quanto a quilha avança. */
export function visor(rows: readonly (readonly [y: number, r: number, keel: number])[], half = 1.45): BufferGeometry {
  const N = 14, position: number[] = [], index: number[] = [];
  rows.forEach(([y, r, keel], j) => {
    for (let i = 0; i <= N; i++) {
      const a = (i / N - 0.5) * 2 * half;
      position.push(Math.sin(a) * r * 0.93, y, Math.cos(a) * r * 1.04 + keel * Math.max(0, 1 - Math.abs(a) / 0.95));
      if (i && j) { const c = j * (N + 1) + i, b = c - N - 1; index.push(b - 1, c - 1, b, b, c - 1, c); }
    }
  });
  const g = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(position, 3)).setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Altura, meia largura, meia profundidade e quanto a frente avança em bico. */
export type Ring = readonly [y: number, wide: number, deep: number, beak: number];
/** O ponto da casca a `a` radianos da frente, na altura `y`, com `lift` metros de folga. */
function onShell(rows: readonly Ring[], a: number, y: number, lift = 0): [number, number, number] {
  let j = 1;
  while (j < rows.length - 1 && y > rows[j]![0]) j++;
  const p = rows[j - 1]!, q = rows[j]!, k = (y - p[0]) / (q[0] - p[0]), [wide, deep, beak] = [1, 2, 3].map((c) => p[c]! + (q[c]! - p[c]!) * k) as [number, number, number];
  return [Math.sin(a) * (wide + lift), y, Math.cos(a) * (deep + lift) + beak * Math.max(0, 1 - Math.abs(a) / 1.15)];
}
function sheet(rows: number, cols: number, at: (i: number, j: number) => readonly [number, number, number]): BufferGeometry {
  const position: number[] = [], index: number[] = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    position.push(...at(i / (cols - 1), j));
    if (i && j) { const c = j * cols + i, b = c - cols; index.push(b - 1, b, c - 1, b, c, c - 1); }
  }
  const g = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(position, 3)).setIndex(index);
  g.computeVertexNormals();
  return g;
}
/** Casca fechada em volta de um eixo em pé, dos anéis de baixo para os de cima. */
export const shell = (rows: readonly Ring[], around = 25): BufferGeometry => sheet(rows.length, around, (i, j) => onShell(rows, (i * 2 - 1) * Math.PI, rows[j]![0]));
/** Um recorte colado na casca: em cada altura, de que ângulo a que ângulo ele vai. */
export const patch = (rows: readonly Ring[], cut: readonly (readonly [y: number, from: number, to: number])[], lift = 0.004): BufferGeometry => sheet(cut.length, 9, (i, j) => { const [y, from, to] = cut[j]!; return onShell(rows, from + (to - from) * i, y, lift); });

/** Pena: uma folha comprida que sai de `from` na direção `way`, com a face para `front`. */
export function feather(from: Vector3, way: Vector3, front: Vector3, length: number, width: number, thick = 0.014): BufferGeometry {
  const s = new Shape();
  s.moveTo(-width * 0.22, 0);
  s.lineTo(-width * 0.5, length * 0.35);
  s.lineTo(-width * 0.42, length * 0.75);
  s.lineTo(0, length);
  s.lineTo(width * 0.42, length * 0.68);
  s.lineTo(width * 0.5, length * 0.3);
  s.lineTo(width * 0.22, 0);
  s.closePath();
  const y = way.clone().normalize(), z = front.clone().addScaledVector(y, -front.dot(y)).normalize(), g = new ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }).deleteAttribute('uv').translate(0, 0, -thick / 2);
  g.clearGroups();
  return g.applyMatrix4(new Matrix4().makeBasis(y.clone().cross(z), y, z).setPosition(from)) as BufferGeometry;
}

/** Asa em leque: as penas saem de `from` e vão de `first` a `last`; `size` dá o comprimento da primeira e o da última. */
export function wing(from: Vector3, first: Vector3, last: Vector3, front: Vector3, size: readonly [number, number], count: number, width: number): BufferGeometry[] {
  return Array.from({ length: count }, (_, i) => {
    const k = count > 1 ? i / (count - 1) : 0, way = first.clone().normalize().lerp(last.clone().normalize(), k).normalize();
    // Cada pena um pouco à frente da outra: é o degrau que as separa no desenho.
    return feather(from.clone().addScaledVector(front, 0.016 * i).addScaledVector(way, 0.03), way, front, size[0] + (size[1] - size[0]) * k ** 0.8, width);
  });
}
