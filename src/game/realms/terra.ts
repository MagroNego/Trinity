/**
 * O chão de uma terra aberta, montado em pedaços em volta do jogador e desmontado quando fica para trás. No máximo um pedaço por quadro: o
 * que pesa é o que está na tela, e não o tamanho do mapa.
 */
import { BufferAttribute, BufferGeometry, Matrix4, Mesh, MeshBasicMaterial, type Object3D, Shape, ShapeGeometry, Vector2 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiEngine } from '../../engine';
import { trail } from '../../demo/props';
import { waterLayer } from '../../demo/scene';
import { BANK, BOTTOM, drift, LEVEL } from '../../models/river';
import { crag, stockUp } from '../../models/crag';
import { natureLayer } from '../../models/nature';
import { spans } from '../../world/crags';
import { CHUNK, hash, type Land, type Plant, type PlantKind, STONY } from '../../world/land';
import { byName, FACING } from './common';
import { drape, HILLSHADE } from './drape';

/** Do que cada coisa que nasce é feita: um modelo é sorteado pela semente da planta. */
export type Nursery = Readonly<Record<PlantKind, readonly Object3D[]>>;
export interface TerrainOptions { ground: string; /** Do que é a pedra dos penhascos, fora da neve e nela. */ stone: readonly [string, string]; water: string; nursery: Nursery; /** O chão e o que nasce onde é neve. */ white?: { ground: string; nursery: Nursery }; foam?: (x: number, z: number) => number }

const plain = (name: string) => Object.assign(new MeshBasicMaterial(), { name });
const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Malha da água e do corte da margem, e o quadrado grande do chão seco, em metros. */
const FINE = 0.25, TILE = 1;
/** Num raso o fundo está sempre tão perto quanto a esta distância da margem; e quanta espuma ele levanta. */
const SHALLOW = 0.5, RIFFLE = 0.09;
const LEAF = /folha|pinheiro/;
/** Quantas árvores perdem as folhas quando o outono termina. */
const BARE = 0.64;
/** Até onde se monta e a partir de onde se desmonta, do meio da tela, em metros. */
export const LOAD = 27, DROP = 46;
/** Até onde o morro e a mata já ficam calculados, sem montar nada: é onde nascem os bichos que ainda não se veem, e eles também esbarram em árvore. */
const SCOUT = 58;

/** Quanto de um quadro a montagem do terreno pode gastar, em milésimos de segundo. */
const SLICE = 1.6;
interface Cut { ground: BufferGeometry; water: BufferGeometry | null; bank: BufferGeometry | null }
/** Faz de uma vez um trabalho que sabe parar no meio. */
function whole<T>(job: Generator<void, T>): T { for (;;) { const step = job.next(); if (step.done) return step.value; } }
/** O chão, a água e o barranco de um pedaço. Longe da água é um quadrado só; perto dela, a margem é cortada na linha certa. */
export const carve = (land: Land, i: number, j: number, foam?: (x: number, z: number) => number): Cut => whole(carving(land, i, j, foam));
/** Parte o chão de um pedaço em dois, pela linha onde `field` passa de zero: o lado de cá e o de lá. Só recorta fino perto da linha. */
export function* cleave(soil: Float32Array, field: (x: number, z: number) => number): Generator<void, [number[], number[]]> {
  const near: number[] = [], far: number[] = [], stack: number[][] = [];
  for (let i = 0; i < soil.length; i += 9) stack.push([soil[i]!, soil[i + 2]!, soil[i + 3]!, soil[i + 5]!, soil[i + 6]!, soil[i + 8]!]);
  const put = (to: number[], ...p: readonly (readonly [number, number])[]) => { for (let k = 1; k + 1 < p.length; k++) for (const [x, z] of [p[0]!, p[k]!, p[k + 1]!]) to.push(x, 0, z); };
  for (let done = 0; stack.length; done++) {
    if (done % 90 === 89) yield;
    const t = stack.pop()!, p = [[t[0]!, t[1]!], [t[2]!, t[3]!], [t[4]!, t[5]!]] as [number, number][], f = p.map(([x, z]) => field(x, z)), long = p.map(([x, z], k) => { const [a, b] = p[(k + 1) % 3]!; return Math.hypot(a - x, b - z); }), most = Math.max(...long), low = Math.min(...f), high = Math.max(...f);
    // Longe da linha o triângulo é de um lado só. `4` é o quanto o campo muda por metro, no pior caso.
    if (low > most * 4 || (most < 0.9 && low >= 0)) { put(far, ...p); continue; }
    if (high < -most * 4 || (most < 0.9 && high <= 0)) { put(near, ...p); continue; }
    if (most >= 0.9) { const k = long.indexOf(most), [a, b, c] = [p[k]!, p[(k + 1) % 3]!, p[(k + 2) % 3]!], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; stack.push([...a, ...m, ...c], [...m, ...b, ...c]); continue; }
    const here: [number, number][] = [], there: [number, number][] = [];
    for (let k = 0; k < 3; k++) {
      const n = (k + 1) % 3;
      (f[k]! < 0 ? here : there).push(p[k]!);
      if (f[k]! < 0 !== f[n]! < 0) { const q = f[k]! / (f[k]! - f[n]!), cut: [number, number] = [p[k]![0] + (p[n]![0] - p[k]![0]) * q, p[k]![1] + (p[n]![1] - p[k]![1]) * q]; here.push(cut); there.push(cut); }
    }
    put(near, ...here);
    put(far, ...there);
  }
  return [near, far];
}
/** Só os pontos, ainda no plano: para quem ainda vai recortar antes de deitar. */
const loose = (all: readonly number[]): BufferGeometry => new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(all), 3));
/** O chão deitado no morro: a altura e a luz de cada ponta. As pontas inteiras se repetem em quatro quadrados, e são contadas uma vez só. */
function* laying(land: Land, all: readonly number[] | Float32Array): Generator<void, BufferGeometry> {
  const n = all.length / 3, position = new Float32Array(all), normal = new Float32Array(all.length), known = new Map<number, readonly [number, number, number, number]>();
  for (let k = 0; k < n; k++) {
    if (k % 260 === 259) yield;
    const x = position[k * 3]!, z = position[k * 3 + 2]!, key = Math.round(x * 64) * 1048573 + Math.round(z * 64);
    let e = known.get(key);
    if (!e) { const s = land.slope(x, z), sx = s.x * HILLSHADE, sz = s.z * HILLSHADE, l = Math.hypot(sx, 1, sz); known.set(key, (e = [land.rise(x, z), -sx / l, 1 / l, -sz / l])); }
    position[k * 3 + 1] = e[0];
    normal.set([e[1], e[2], e[3]], k * 3);
  }
  return new BufferGeometry().setAttribute('position', new BufferAttribute(position, 3)).setAttribute('normal', new BufferAttribute(normal, 3));
}
/** O mesmo trabalho, com pausas: perto da água ele não cabe num quadro. */
export function* carving(land: Land, i: number, j: number, foam: (x: number, z: number) => number = () => 0, raw = false): Generator<void, Cut> {
  const x0 = i * CHUNK, z0 = j * CHUNK, soil: number[] = [], wet: number[] = [], flow: number[] = [], shoal: number[] = [], index: number[] = [], side: number[] = [], ids = new Map<number, number>();
  const slab = (a: number, b: number, c: number, d: number) => soil.push(a, 0, b, a, 0, d, c, 0, d, a, 0, b, c, 0, d, c, 0, b);
  const tiles = CHUNK / TILE, coarse = new Float32Array((tiles + 1) ** 2);
  let near = Infinity;
  for (let b = 0; b <= tiles; b++) for (let a = 0; a <= tiles; a++) near = Math.min(near, (coarse[b * (tiles + 1) + a] = land.shore(x0 + a * TILE, z0 + b * TILE)));
  const { relief } = land, hilly = !!relief && !relief.plain(i, j);
  // No morro cada metro tem a sua altura: o quadrado grande é partido, e cada ponta sobe para onde o chão está.
  if (near > 1.1 && hilly) { for (let b = 0; b < tiles; b++) { for (let a = 0; a < tiles; a++) slab(x0 + a * TILE, z0 + b * TILE, x0 + (a + 1) * TILE, z0 + (b + 1) * TILE); if (b % 5 === 4) yield; } return { ground: raw ? loose(soil) : yield* laying(land, soil), water: null, bank: null }; }
  const flat = (all: readonly number[]) => new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(all), 3)).setAttribute('normal', new BufferAttribute(new Float32Array(all.length).map((_, k) => (k % 3 === 1 ? 1 : 0)), 3));
  if (near > 1.1) { slab(x0, z0, x0 + CHUNK, z0 + CHUNK); return { ground: flat(soil), water: null, bank: null }; }

  const n = Math.round(CHUNK / FINE), field = new Float32Array((n + 1) ** 2).fill(9), per = TILE / FINE;
  const dry = (a: number, b: number) => Math.min(coarse[b * (tiles + 1) + a]!, coarse[b * (tiles + 1) + a + 1]!, coarse[(b + 1) * (tiles + 1) + a]!, coarse[(b + 1) * (tiles + 1) + a + 1]!) > 1.1;
  for (let b = 0; b < tiles; b++) for (let a = 0, from = -1; a <= tiles; a++) {
    const plainTile = a < tiles && dry(a, b);
    if (plainTile && hilly) { slab(x0 + a * TILE, z0 + b * TILE, x0 + (a + 1) * TILE, z0 + (b + 1) * TILE); continue; }
    if (plainTile && from < 0) from = a;
    if (!plainTile && from >= 0) { slab(x0 + from * TILE, z0 + b * TILE, x0 + a * TILE, z0 + (b + 1) * TILE); from = -1; }
    if (a < tiles && !plainTile) for (let q = b * per; q <= (b + 1) * per; q++) for (let p = a * per; p <= (a + 1) * per; p++) if (field[q * (n + 1) + p] === 9) field[q * (n + 1) + p] = land.shore(x0 + p * FINE, z0 + q * FINE) || 1e-6;
    if (a === tiles && b % 3 === 2) yield;
  }
  const vertex = (key: number, x: number, z: number) => {
    let id = ids.get(key);
    if (id !== undefined) return id;
    ids.set(key, (id = wet.length / 3));
    wet.push(x, LEVEL, z);
    const s = land.streams.near(x, z), deep = Math.max(0, -land.shore(x, z)), raso = land.shallow(x, z);
    shoal.push(deep + (Math.min(deep, SHALLOW) - deep) * raso);
    // No raso a corrente quebra em cima das pedras: uns flocos brancos, e mais onde ele acaba.
    flow.push(s.across, s.along, smooth(-0.12, 0.12, -s.edge) * (0.45 + 0.55 * smooth(-0.8, 0.1, land.pondEdge(x, z))), Math.max(foam(x, z), RIFFLE * raso * smooth(0.1, 0.5, deep)));
    return id;
  };
  const corners = [[0, 0], [0, 1], [1, 1], [1, 0]] as const;
  for (let q = 0; q < n; q++) for (let p = 0; p < n; p++) {
    if (p === 0) yield;
    if (dry(Math.floor(p / per), Math.floor(q / per))) continue;
    const v = corners.map(([a, b]) => field[(q + b) * (n + 1) + p + a]!), X = x0 + p * FINE, Z = z0 + q * FINE;
    if (v.every((k) => k > 0)) { slab(X, Z, X + FINE, Z + FINE); continue; }
    const pool: number[] = [], shore: [number, number][] = [];
    let into: [number, number] | null = null, out: [number, number] | null = null;
    corners.forEach(([a, b], k) => {
      const m = (k + 1) % 4, [c, d] = corners[m]!, here = v[k]!, next = v[m]!;
      if (here < 0) pool.push(vertex(((q + b) * (n + 1) + p + a) * 3, X + a * FINE, Z + b * FINE)); else shore.push([X + a * FINE, Z + b * FINE]);
      if (here < 0 === next < 0) return;
      const t = here / (here - next), x = X + (a + (c - a) * t) * FINE, z = Z + (b + (d - b) * t) * FINE;
      pool.push(vertex(((q + Math.min(b, d)) * (n + 1) + p + Math.min(a, c)) * 3 + (a === c ? 1 : 2), x, z));
      shore.push([x, z]);
      if (here < 0) out = [x, z]; else into = [x, z];
    });
    for (let k = 1; k + 1 < pool.length; k++) index.push(pool[0]!, pool[k]!, pool[k + 1]!);
    for (let k = 1; k + 1 < shore.length; k++) { const [a, b, c] = [shore[0]!, shore[k]!, shore[k + 1]!]; soil.push(a[0], 0, a[1], b[0], 0, b[1], c[0], 0, c[1]); }
    if (!into || !out) continue;
    // O barranco desce da linha da margem para dentro da água.
    const foot = ([x, z]: [number, number]): [number, number] => { const e = 0.06, gx = land.shore(x + e, z) - land.shore(x - e, z), gz = land.shore(x, z + e) - land.shore(x, z - e), l = Math.hypot(gx, gz) || 1; return [x - (gx / l) * BANK, z - (gz / l) * BANK]; };
    const a = out as [number, number], b = into as [number, number], c = foot(a), d = foot(b);
    side.push(a[0], 0, a[1], b[0], 0, b[1], c[0], BOTTOM, c[1], b[0], 0, b[1], d[0], BOTTOM, d[1], c[0], BOTTOM, c[1]);
  }
  const water = wet.length ? flat(wet).setIndex(index).setAttribute('flow', new BufferAttribute(new Float32Array(flow), 4)).setAttribute('shoal', new BufferAttribute(new Float32Array(shoal), 1)) : null;
  const bank = side.length ? new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(side), 3)) : null;
  bank?.computeVertexNormals();
  return { ground: !hilly ? flat(soil) : raw ? loose(soil) : yield* laying(land, soil), water, bank };
}

/** Só a copa é um objeto à parte; o tronco entra na malha do pedaço. */
interface Tree { leaves: Mesh; plant: Plant; /** Altura do chão dela. */ y: number; hide: number; /** De 0 a 1: em que altura da queda ela perde as folhas. Acima de 1, nunca. */ turn: number }
interface Piece { objects: Object3D[]; own: BufferGeometry[]; trees: Tree[] }

export class Terrain {
  /** O que está montado agora; é a mesma lista que liga e desliga o lugar inteiro. */
  private readonly pieces = new Map<string, Piece>();
  /** O pedaço que está sendo montado. */
  private job: Generator<void, void> | null = null;
  constructor(private readonly engine: AsciiEngine, readonly land: Land, private readonly look: TerrainOptions, private readonly roots: Object3D[]) {
    if (land.crags.length) stockUp();
    // As estradas são finas e não pesam: entram inteiras, cada trecho com o seu contorno.
    land.def.roads.forEach((r, i) => {
      const points = r.points.map(([u, v, half]) => { const p = land.at(u, v); return [p.x, p.z, half] as const; }), [ox, oz] = points[0]!;
      const m = new Mesh(new ShapeGeometry(new Shape(trail(points.map(([x, z, h]) => [x - ox, z - oz, h] as const), 4 + i).map((p) => new Vector2(p.x, -p.y)))).rotateX(-Math.PI / 2).deleteAttribute('uv') as BufferGeometry, plain(r.material));
      const lift = 0.0006 * (i + 1);
      if (land.relief) m.geometry = drape(m.geometry, land, { x: ox, y: 0, z: oz, turn: 0 }, 0.018);
      m.position.set(ox, lift, oz);
      roots.push(engine.add(m, { material: byName, castShadow: false }));
    });
    // Ciscos apagados descendo com a corrente, um grupo por trecho de rio: dizem para onde a água vai.
    for (const s of land.def.streams) for (let a = 1; a + 1 < s.bed.length; a++) {
      const bed = [a - 1, a, a + 1].map((k) => { const [u, v, half, speed] = s.bed[k]!, p = land.at(u, v); return [p.x, p.z, half, speed] as const; });
      if (Math.hypot(bed[0]![0] - bed[2]![0], bed[0]![1] - bed[2]![1]) < 14) continue;
      const float = drift(bed, { from: 0.5, to: 1.5, lanes: 3, colors: ['#6fb3ab', '#9fdccf', '#e2f7f0'] });
      roots.push(float);
      engine.scene.add(float);
    }
  }
  get count(): number { return this.pieces.size; }
  /** Quanto as folhas já terminaram de cair, de 0 a 1. */
  private fallen = 0;
  shed(k: number): void {
    if (Math.abs(k - this.fallen) < 0.002 && k !== 1) return;
    if (k === this.fallen) return;
    this.fallen = k;
    for (const { trees } of this.pieces.values()) for (const t of trees) t.leaves.visible = t.turn >= k;
  }

  /** Monta um pedaço, com uma pausa a cada pouco de trabalho. */
  private *build(i: number, j: number): Generator<void, void> {
    // A inclinação na beira olha para os vizinhos: o morro deles também é calculado antes, em fatias.
    if (this.land.relief) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) yield* this.land.relief.warm(i + a, j + b);
    const { land, look, engine } = this, piece: Piece = { objects: [], own: [], trees: [] }, { ground, water, bank } = yield* carving(land, i, j, look.foam, true);
    let soil = ground;
    yield;
    const add = (g: BufferGeometry, material: string, options: Parameters<AsciiEngine['add']>[1]) => { piece.own.push(g); piece.objects.push(engine.add(new Mesh(g, plain(material)), options)); };
    // Onde a neve começa, o chão do pedaço é de dois tipos, com a beira rasgada; no resto, de um só.
    const { white } = look, mid = land.snow((i + 0.5) * CHUNK, (j + 0.5) * CHUNK);
    // No barranco e no paredão a terra não para: ali se vê a pedra, em faces.
    const hilly = !!land.relief && !land.relief.plain(i, j);
    if (hilly) {
      // Debaixo das pedras de um morro o chão sobe escondido: ali ele continua sendo relva, e não rocha lisa.
      const at = land.from((i + 0.5) * CHUNK, (j + 0.5) * CHUNK), crags = land.crags.filter((c) => spans(c, at.u, at.v, CHUNK));
      const [grass, bare] = yield* cleave(ground.getAttribute('position').array as Float32Array, (x, z) => (crags.length && crags.some((c) => { const p = land.from(x, z); return spans(c, p.u, p.v, 1); }) ? -9 : land.steep(x, z) - STONY + 0.12 * Math.sin(x * 2.3 + z * 1.1) * Math.sin(z * 2.9 - x * 0.7)));
      if (bare.length) { const g = (yield* laying(land, bare)).deleteAttribute('normal'); g.computeVertexNormals(); add(g, look.stone[land.snow((i + 0.5) * CHUNK, (j + 0.5) * CHUNK) > 0 ? 1 : 0], { material: byName, castShadow: true }); }
      ground.dispose();
      soil = white && Math.abs(mid) <= CHUNK * 1.4 ? loose(grass) : yield* laying(land, grass);
    }
    if (!white || mid < -CHUNK * 1.4) add(soil, look.ground, { material: byName, castShadow: false });
    else if (mid > CHUNK * 1.4) add(soil, white.ground, { material: byName, castShadow: false });
    else {
      const parts = yield* cleave(soil.getAttribute('position').array as Float32Array, (x, z) => land.snow(x, z)), flat = (all: number[]) => new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(all), 3)).setAttribute('normal', new BufferAttribute(new Float32Array(all.length).map((_, k) => (k % 3 === 1 ? 1 : 0)), 3));
      soil.dispose();
      for (const [k, p] of parts.entries()) if (p.length) add(hilly ? yield* laying(land, p) : flat(p), k ? white.ground : look.ground, { material: byName, castShadow: false });
    }
    if (water) add(water, look.water, { material: byName, castShadow: false, layer: 'detail' });
    if (bank) add(bank, 'margem', { material: byName, castShadow: false, layer: waterLayer });
    // A copa é um objeto só dela, porque some quando tapa o jogador. O resto vira uma malha por material.
    const small = new Map<string, BufferGeometry[]>(), at = new Matrix4(), turn = new Matrix4();
    yield;
    const plants = yield* land.sowing(i, j);
    yield;
    let n = 0;
    for (const p of plants) {
      if (++n % 6 === 0) yield;
      const cold = !!white && land.snow(p.x, p.z) > (p.kind === 'arvore' ? -6 + (p.seed % 9) : 0), kinds = (cold ? white.nursery : look.nursery)[p.kind], model = kinds[p.seed % (kinds.length || 1)];
      if (!model) continue;
      if (p.kind === 'arvore') {
        const leaves = model.children.find((c) => LEAF.test(((c as Mesh).material as MeshBasicMaterial).name))!.clone() as Mesh, fall = cold ? 2 : hash(p.x, p.z, 9) / BARE;
        leaves.position.set(p.x, land.rise(p.x, p.z), p.z);
        leaves.rotation.y = p.turn;
        leaves.scale.setScalar(p.size);
        leaves.visible = fall >= this.fallen;
        piece.objects.push(engine.add(leaves, { material: byName, layer: natureLayer }));
        piece.trees.push({ leaves, plant: p, y: leaves.position.y, hide: 0, turn: fall });
      }
      at.makeTranslation(p.x, land.rise(p.x, p.z), p.z).multiply(turn.makeRotationY(p.turn)).multiply(new Matrix4().makeScale(p.size, p.size, p.size));
      model.traverse((o) => {
        const m = o as Mesh;
        if (!m.isMesh || (p.kind === 'arvore' && LEAF.test((m.material as MeshBasicMaterial).name))) return;
        const name = `${p.solid || p.kind === 'moita' ? 1 : 0}|${(m.material as MeshBasicMaterial).name}`, list = small.get(name) ?? [];
        list.push((m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(at));
        small.set(name, list);
      });
    }
    // O penhasco vem com o pedaço em que está o meio da beira dele.
    for (const c of land.crags) {
      const p = land.at(c.u, c.v);
      if (Math.floor(p.x / CHUNK) !== i || Math.floor(p.z / CHUNK) !== j) continue;
      yield;
const cold = land.snow(p.x, p.z) > 0, whole = yield* crag(c), base = new Matrix4().makeTranslation(p.x, land.rise(p.x, p.z), p.z).multiply(turn.makeRotationY(FACING));
      whole.updateMatrixWorld(true);
      const meshes: Mesh[] = [];
      whole.traverse((o) => { if ((o as Mesh).isMesh) meshes.push(o as Mesh); });
      for (const m of meshes) {
        const own = (m.material as MeshBasicMaterial).name, rock = own === 'penhasco';
        // Na neve não há mato nem relva: em cima da rocha fica a neve.
        if (cold && !rock) continue;
        const name = `1|${rock ? look.stone[cold ? 1 : 0] : own === 'arbusto' ? 'folha-outono' : own}`, list = small.get(name) ?? [];
        list.push((m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld).applyMatrix4(base));
        small.set(name, list);
        yield;
      }
    }
    for (const [name, list] of small) { yield; const [casts, material] = name.split('|') as [string, string]; add(mergeGeometries(list), material, { material: byName, layer: natureLayer, castShadow: casts === '1' }); for (const g of list) g.dispose(); }
    this.pieces.set(`${i},${j}`, piece);
    this.roots.push(...piece.objects);
  }
  /** O pedaço mais perto que ainda não foi calculado, se houver. */
  private scout(ci: number, cj: number, far: (i: number, j: number) => number): Generator<void, void> | null {
    if (this.known === `${ci},${cj}`) return null;
    const { land } = this, span = Math.ceil(SCOUT / CHUNK);
    let best: { i: number; j: number; d: number } | null = null;
    for (let i = ci - span; i <= ci + span; i++) for (let j = cj - span; j <= cj + span; j++) { const d = far(i, j); if (d < SCOUT && (!best || d < best.d) && !land.sown(i, j)) best = { i, j, d }; }
    // Tudo sabido em volta: só volta a procurar quando ele mudar de pedaço.
    if (!best) { this.known = `${ci},${cj}`; return null; }
    const { i, j } = best;
    return (function* () { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) yield* land.relief!.warm(i + a, j + b); yield* land.sowing(i, j); })();
  }
  private known = '';
  private drop(key: string, piece: Piece): void {
    for (const o of piece.objects) this.engine.remove(o);
    for (const g of piece.own) g.dispose();
    const gone = new Set(piece.objects);
    for (let i = this.roots.length - 1; i >= 0; i--) if (gone.has(this.roots[i]!)) this.roots.splice(i, 1);
    this.pieces.delete(key);
  }

  /** Monta o que falta em volta de um ponto: tudo de uma vez ao chegar, e um pedaço por chamada ao andar. */
  around(x: number, z: number, all = false): void {
    // Um olhar para fora da terra, como a maquete do mapa, não desmonta o chão dela.
    const { bounds } = this.land.def, own = this.land.from(x, z);
    if (own.u < bounds.u0 - DROP || own.u > bounds.u1 + DROP || own.v < bounds.v0 - DROP || own.v > bounds.v1 + DROP) return;
    const span = Math.ceil(LOAD / CHUNK), ci = Math.floor(x / CHUNK), cj = Math.floor(z / CHUNK), missing: { i: number; j: number; d: number }[] = [];
    // Do ponto até o quadrado, e não até o meio dele.
    const far = (i: number, j: number) => Math.hypot(Math.max(i * CHUNK - x, 0, x - (i + 1) * CHUNK), Math.max(j * CHUNK - z, 0, z - (j + 1) * CHUNK));
    for (let i = ci - span; i <= ci + span; i++) for (let j = cj - span; j <= cj + span; j++) { const d = far(i, j); if (d < LOAD && !this.pieces.has(`${i},${j}`)) missing.push({ i, j, d }); }
    missing.sort((a, b) => a.d - b.d);
    if (all) {
      if (this.job) { whole(this.job); this.job = null; }
      for (const m of missing) if (!this.pieces.has(`${m.i},${m.j}`)) whole(this.build(m.i, m.j));
    } else {
      // Andando, um pedaço por vez e uma fatia por quadro: ele fica pronto bem antes de aparecer na tela.
      if (!this.job && missing[0]) this.job = this.build(missing[0].i, missing[0].j);
      if (!this.job && this.land.relief) this.job = this.scout(ci, cj, far);
      for (const until = performance.now() + SLICE; this.job && performance.now() < until; ) if (this.job.next().done) this.job = null;
    }
    for (const [key, piece] of this.pieces) { const [i, j] = key.split(',').map(Number) as [number, number]; if (far(i, j) > DROP) this.drop(key, piece); }
  }

  /** Uma copa entre a câmera e o jogador se desfaz em letras, e volta quando ele sai de trás. `u` é o lado e `v`, para quem olha. */
  part(x: number, z: number, dt: number): void {
    // A árvore que está mais no alto que ele tapa mais longe.
    const me = this.land.from(x, z), foot = this.land.rise(x, z), k = Number.isFinite(dt) ? 1 - Math.exp(-dt * 7) : 1;
    for (const { trees } of this.pieces.values()) for (const t of trees) {
      const at = this.land.from(t.plant.x, t.plant.z), side = Math.abs(at.u - me.u), near = at.v - me.v, tall = 4.4 * t.plant.size, want = near > 0.2 && near < (tall + t.y - foot) * 1.45 && side < 1.1 + 0.26 * tall ? 1 : 0;
      if (Math.abs(want - t.hide) < 0.004) { if (t.hide !== want) { t.hide = want; this.engine.look(t.leaves, { vanish: want }); } continue; }
      t.hide += (want - t.hide) * k;
      this.engine.look(t.leaves, { vanish: t.hide });
    }
  }
}
