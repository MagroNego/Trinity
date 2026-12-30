/**
 * A maquete do mapa: a mesma descrição de que a terra é feita, em miniatura. O chão tem relevo, água e estradas; a mata é de árvores de brinquedo; e cada
 * lugar é o modelo dele no jogo, encolhido menos do que o chão, para se reconhecer de longe. Nenhum material novo: só os que a terra já usa.
 */
import { RAW } from '../game/life';
import { gatherOf } from '../world/gather';
import { hut, rooted } from './amparo';
import { boilerHouse, gasLamp, glassMarket, terrace } from './city';
import { BOILERS, MARKET, TERRACES } from '../world/cidade';
import { BoxGeometry, BufferAttribute, BufferGeometry, ConeGeometry, CylinderGeometry, Euler, Group, IcosahedronGeometry, Matrix4, Mesh, MeshBasicMaterial, type Object3D, Quaternion, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FIELDS } from '../world/bosque';
import { haze, type Land, type Mark } from '../world/land';
import { bridge, house } from './buildings';
import { camp } from './camp';
import { bareTree, brokenBridge, cisternHouse, mineMouth, skyRope, wheat, windmill } from './countryside';
import { babel } from './haven';
import { rocks } from './nature';
import { bed, FRUITS, plot } from './plots';
import { pillar } from './tower';

/** Um metro da terra, em unidades da maquete. A terra inteira cabe na tela com a mesma escala de letras do jogo. */
export const TINY = 0.06;
/** Quanto o relevo é exagerado na maquete: visto de tão longe, na medida certa ele sumiria. */
const LOFT = 1.5;
/** Lado de um quadradinho do chão, em metros. */
const STEP = 1.5;
/** Quanto a beirada desce, e quanto o morro mais alto sobe, em unidades da maquete. */
const DEEP = 0.62, PEAK = 1.25;

const plain = (name: string) => Object.assign(new MeshBasicMaterial(), { name });
const bare = (g: BufferGeometry) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); n.clearGroups(); return n; };
const wild = (x: number, y = 0, k = 0) => { const s = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Junta tudo o que há dentro de `g` numa malha por material, menos o que está em `apart`, que é juntado à parte, em cada um. */
function fuse(g: Object3D, apart: readonly Object3D[] = []): void {
  const by = new Map<string, BufferGeometry[]>(), old: Mesh[] = [], back = new Matrix4();
  g.updateMatrixWorld(true);
  back.copy(g.matrixWorld).invert();
  const walk = (o: Object3D): void => {
    if (apart.includes(o) || !o.visible) return;
    if ((o as Mesh).isMesh) { const m = o as Mesh, name = (m.material as MeshBasicMaterial).name, own = bare(m.geometry.clone()).applyMatrix4(new Matrix4().multiplyMatrices(back, m.matrixWorld)); old.push(m); const l = by.get(name); if (l) l.push(own); else by.set(name, [own]); }
    for (const c of o.children) walk(c);
  };
  walk(g);
  for (const m of old) { if (m.children.length) { const stay = new Group(); stay.position.copy(m.position); stay.quaternion.copy(m.quaternion); stay.scale.copy(m.scale); stay.add(...m.children); m.parent?.add(stay); } m.removeFromParent(); }
  for (const [name, all] of by) g.add(new Mesh(mergeGeometries(all), plain(name)));
  for (const o of apart) fuse(o);
}

/** Um sólido feito de triângulos soltos, com a normal de cada face. */
class Soup {
  readonly at: number[] = [];
  tri(a: readonly number[], b: readonly number[], c: readonly number[]): void { this.at.push(...a, ...b, ...c); }
  quad(a: readonly number[], b: readonly number[], c: readonly number[], d: readonly number[]): void { this.tri(a, b, c); this.tri(a, c, d); }
  build(): BufferGeometry { const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(this.at), 3)); g.computeVertexNormals(); return g; }
}

export interface Diorama {
  readonly object: Group;
  /** Cada lugar, pelo nome dele: o mapa o acende, e o esconde se ele é segredo. */
  readonly marks: ReadonlyMap<string, Group>;
  /** Do chão da terra para a maquete, com a altura do relevo ali. */
  spot(x: number, z: number, up?: number): Vector3;
  /** O contrário, no plano: um ponto da maquete no chão da terra. */
  ground(x: number, z: number): { x: number; z: number };
  /** As pás giram e o fogo das fogueiras acesas balança. */
  update(time: number, lit: (id: string) => boolean): void;
}

/** A base da peça de um lugar de caça, na escala de antes de encolher: meia largura e altura; e a altura da peça, sem a base. */
export const PIECE = { wide: 2.3, high: 0.42, tall: 5.4 } as const;
export function diorama(land: Land): Diorama {
  const { bounds: b, origin } = land.def, object = new Group(), marks = new Map<string, Group>(), at = (u: number, v: number) => { const p = land.at(u, v); return [(p.x - origin.x) * TINY, (p.z - origin.z) * TINY] as const; };
  const rainy = land.def.streams.find((s) => s.id === 'riacho-vila')?.bed;
  /** Do lado de lá do riacho da vila, a grama é a da chuva. */
  const wet = (u: number, v: number) => { if (!rainy) return false; for (let i = 0; i < rainy.length - 1; i++) { const [u1, v1] = rainy[i]!, [u0, v0] = rainy[i + 1]!; if (u >= u0 && u <= u1) return v > v0 + ((v1 - v0) * (u - u0)) / (u1 - u0); } return false; };
  /** A borda é rasgada, e não cortada a régua. */
  const inside = (u: number, v: number) => Math.min(u - b.u0, b.u1 - u, v - b.v0, b.v1 - v) - 1.5 - 7 * haze(u * 0.11, v * 0.11, 21);
  const block = (u: number, v: number) => { let k = 0; for (const c of land.def.blocks) if (c.half[0] > 5) k = Math.max(k, smooth(1.35, 0.55, Math.hypot((u - c.at[0]) / c.half[0], (v - c.at[1]) / c.half[1]))); return k; };
  const rise = (u: number, v: number): number => {
    const p = land.at(u, v), shore = land.shore(p.x, p.z), rock = land.rock(u, v).away, hill = 0.2 * haze(u * 0.032, v * 0.032, 9) + 0.07 * haze(u * 0.1, v * 0.1, 10), dip = 0.085 * smooth(1.4, -0.4, shore);
    const cliff = rock < 0 ? PEAK * (0.45 + 0.55 * smooth(0, 16, -rock)) * smooth(0, 2.4, -rock) * (0.72 + 0.5 * haze(u * 0.16, v * 0.16, 5)) : 0;
    return hill + LOFT * TINY * (land.relief?.rough(p.x, p.z) ?? 0) - dip + cliff + 0.5 * block(u, v) * (0.75 + 0.5 * haze(u * 0.3, v * 0.3, 6));
  };

  // ---------------------------------------------------------------------------------------------------------- o chão
  const wide = Math.round((b.u1 - b.u0) / STEP), tall = Math.round((b.v1 - b.v0) / STEP), corner = (i: number, j: number) => { const u = b.u0 + i * STEP, v = b.v0 + j * STEP, [x, z] = at(u, v); return [x, heights[j * (wide + 1) + i]!, z] as const; };
  const heights = new Float32Array((wide + 1) * (tall + 1)), solid = new Uint8Array(wide * tall), soils = new Map<string, Soup>(), soil = (name: string) => { let s = soils.get(name); if (!s) soils.set(name, (s = new Soup())); return s; };
  for (let j = 0; j <= tall; j++) for (let i = 0; i <= wide; i++) heights[j * (wide + 1) + i] = rise(b.u0 + i * STEP, b.v0 + j * STEP);
  for (let j = 0; j < tall; j++) for (let i = 0; i < wide; i++) if (inside(b.u0 + (i + 0.5) * STEP, b.v0 + (j + 0.5) * STEP) > 0) solid[j * wide + i] = 1;
  const full = (i: number, j: number) => i >= 0 && j >= 0 && i < wide && j < tall && !!solid[j * wide + i];
  for (let j = 0; j < tall; j++) for (let i = 0; i < wide; i++) {
    if (!full(i, j)) continue;
    const u = b.u0 + (i + 0.5) * STEP, v = b.v0 + (j + 0.5) * STEP, p = land.at(u, v), road = land.roads.near(p.x, p.z), shore = land.shore(p.x, p.z);
    const name = land.rock(u, v).away < 0 || block(u, v) > 0.25 ? 'rocha' : shore < 0.15 ? 'agua-parada' : land.snow(p.x, p.z) > 0 ? (road.edge < 1.1 ? 'neve-pisada' : 'nevado') : road.edge < 1.1 ? 'terra' : FIELDS.some(([a, c, w, d]) => Math.abs(u - a) < w / 2 && Math.abs(v - c) < d / 2) ? 'terra' : wet(u, v) ? 'grama-chuva' : 'grama-outono';
    soil(name).quad(corner(i, j), corner(i, j + 1), corner(i + 1, j + 1), corner(i + 1, j));
    // A terra é um torrão arrancado: por baixo da grama, pedra, até uma ponta irregular.
    const drop = (a: readonly number[], c: readonly number[]) => { const low = (q: readonly number[]) => [q[0]!, -DEEP * (0.55 + 0.9 * haze(q[0]! * 1.7 + 40, q[2]! * 1.7 + 40, 31)), q[2]!]; soil('rocha').quad(a, low(a), low(c), c); };
    if (!full(i, j + 1)) drop(corner(i, j + 1), corner(i + 1, j + 1));
    if (!full(i + 1, j)) drop(corner(i + 1, j + 1), corner(i + 1, j));
    if (!full(i - 1, j)) drop(corner(i, j), corner(i, j + 1));
    if (!full(i, j - 1)) drop(corner(i + 1, j), corner(i, j));
  }
  for (const [name, s] of soils) object.add(Object.assign(new Mesh(s.build(), plain(name)), { name: `chao:${name}` }));

  // ---------------------------------------------------------------------------------------------------------- a mata
  const leaves = new Map<string, BufferGeometry[]>(), leaf = (name: string, g: BufferGeometry) => { const l = leaves.get(name); if (l) l.push(g); else leaves.set(name, [g]); }, m = new Matrix4(), q = new Quaternion();
  const blob = [new IcosahedronGeometry(1, 1), new IcosahedronGeometry(1, 0)].map((g, k) => { const p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const n = 0.86 + 0.26 * wild(Math.round(p.getX(i) * 9), Math.round(p.getY(i) * 9), k + Math.round(p.getZ(i) * 9)); p.setXYZ(i, p.getX(i) * n, p.getY(i) * n, p.getZ(i) * n); } g.computeVertexNormals(); return bare(g); });
  /** Uma árvore aqui taparia uma estrada ou um riacho que passa por trás dela? */
  const hides = (u: number, v: number) => { for (let k = 0; k <= 7; k += 1.75) { const p = land.at(u, v - k); if (land.roads.near(p.x, p.z).edge < 2.2 || land.shore(p.x, p.z) < 1.6) return true; } return false; };
  const trunk = bare(new CylinderGeometry(0.016, 0.024, 0.13, 5)), put = (g: BufferGeometry, x: number, y: number, z: number, sx: number, sy = sx, turn = 0) => g.clone().applyMatrix4(m.compose(new Vector3(x, y, z), q.setFromEuler(new Euler(0, turn, 0)), new Vector3(sx, sy, sx)));
  const taken = land.marks.map((k) => { const p = land.from(k.x, k.z); return [p.u, p.v, k.kind === 'pouso' ? 6 : k.kind === 'saida' || k.kind === 'coleta' ? 9 : 14] as const; }), PITCH = 5;
  for (let v = b.v0 + 3; v < b.v1 - 3; v += PITCH) for (let u = b.u0 + 3; u < b.u1 - 3; u += PITCH) {
    const n = wild(u, v, 1), a = u + PITCH * 0.7 * (wild(u, v, 2) - 0.5), c = v + PITCH * 0.7 * (wild(u, v, 3) - 0.5), p = land.at(a, c), shut = land.shut(p.x, p.z) > 0, white = land.snow(p.x, p.z) > 0, wood = shut ? 1 : land.def.wood(a, c);
    if (inside(a, c) < 1 || wood < 0.24 + 0.2 * n || hides(a, c) || land.rock(a, c).away < 1.5 || block(a, c) > 0.05 || taken.some(([x, y, r]) => Math.hypot(x - a, y - c) < r)) continue;
    const [x, z] = at(a, c), y = rise(a, c), size = 0.078 + 0.05 * wild(u, v, 4), kind = white ? 'pinheiro-nevado' : wet(a, c) ? 'folha' : (['folha-outono', 'folha-rubra', 'folha-outono', 'folha'] as const)[Math.floor(wild(u, v, 5) * 4)]!;
    leaf('tronco', put(trunk, x, y + 0.055, z, 1));
    leaf(kind, put(blob[0]!, x, y + 0.11 + size * 0.62, z, size, size * (0.95 + 0.4 * wild(u, v, 6)), n * 6));
    if (n > 0.35) leaf(kind, put(blob[1]!, x + size * 0.62 * Math.sin(n * 31), y + 0.09 + size * 0.34, z + size * 0.62 * Math.cos(n * 31), size * 0.68, size * 0.62, n * 9));
  }
  // O trigo, em touceiras alinhadas.
  for (const [cu, cv, w, d] of FIELDS) for (let u = cu - w / 2 + 0.8; u < cu + w / 2; u += 1.5) for (let v = cv - d / 2 + 0.8; v < cv + d / 2; v += 1.7) { const [x, z] = at(u, v); leaf('trigo', put(bare(new ConeGeometry(0.036, 0.13, 5)), x, rise(u, v) + 0.06, z, 1, 0.8 + 0.4 * wild(u, v))); }
  for (const [name, all] of leaves) object.add(Object.assign(new Mesh(mergeGeometries(all), plain(name)), { name: `mata:${name}` }));

  // -------------------------------------------------------------------------------------------------------- os lugares
  const spot = (x: number, z: number, up = 0) => { const p = land.from(x, z); return new Vector3((x - origin.x) * TINY, rise(p.u, p.v) + up, (z - origin.z) * TINY); };
  /** De frente para quem olha: a mesma direção em que as construções do jogo são postas. */
  const FRONT = Math.PI / 4, turning: ((time: number) => void)[] = [], /** O que gira ou balança em cada lugar, e por isso continua solto. */ moving = new Map<string, readonly Object3D[]>(), fires: { id: string; burn(time: number, lit: number): void }[] = [];
  const stand = (mark: Pick<Mark, 'id' | 'x' | 'z'>, size: number, ...parts: Object3D[]): Group => {
    const g = new Group();
    g.position.copy(spot(mark.x, mark.z));
    g.rotation.y = FRONT;
    g.scale.setScalar(size);
    g.add(...parts);
    marks.set(mark.id, g);
    object.add(g);
    return g;
  };
  const move = <T extends Object3D>(o: T, x: number, z: number, turn = 0, size = 1, y = 0): T => { o.position.set(x, y, z); o.rotation.y = turn; o.scale.multiplyScalar(size); return o; };
  const build: Partial<Record<Mark['kind'], (k: Mark) => void>> = {
    moinho(k) { const w = windmill(); stand(k, 0.2, w.object); if (k.id === 'moinho') { moving.set(k.id, w.moving); turning.push((t) => w.turn(t * 0.35)); } else w.turn(0.95); },
    vila(k) {
      // A cidade é a torre do relógio, o mercado de vidro e a fila de casas: miúda, porque é muita coisa.
      if (k.id === 'cidade') {
        const hall = boilerHouse(BOILERS.wide, BOILERS.deep, BOILERS.tower), all = [move(hall.object, 0, -4), move(glassMarket(MARKET.wide, MARKET.deep).object, 20, -3), move(terrace(TERRACES[0]!), -18, -3), move(terrace(TERRACES[1]!), -26, -3), move(terrace(TERRACES[6]!), -15, 14), move(terrace(TERRACES[7]!), 15, 14)];
        hall.clock(17.6);
        for (const o of all) o.traverse((c) => { if ('isLight' in c) c.visible = false; });
        stand(k, 0.085, ...all);
        return;
      }
      // O Amparo é a árvore do meio, mais duas, e as casas de palha: é das árvores que se lembra.
      if (k.id === 'amparo') { stand(k, 0.2, ...([[0, -0.6, 1.5, 1], [-5, 1.6, 1.1, 2], [4.6, 2.4, 1.1, 8]] as const).map(([x, z, s, seed]) => { const r = rooted(seed, s); r.bloom.visible = false; return move(r.object, x, z); }), ...([[-5.4, -4.4, 0.3, 2], [4.4, -4.6, -0.3, 2.2]] as const).map(([x, z, turn, wide], i) => move(hut(wide, i).object, x, z, turn))); return; }
      stand(k, 0.2, ...([[-6.6, -2.2, 0.15, 1], [-2.2, -4.6, 0, 1.1], [2.8, -4.2, -0.1, 1], [6.1, -0.6, -0.25, 1], [-4.4, 2.6, 0.2, 0.95], [4.2, 3, -0.15, 1]] as const).map(([x, z, turn, s], i) => { const h = house({ width: 3.4, length: 3.2, walls: 2.4 + 0.3 * (i % 3), roof: 1.7 }); h.light.visible = i % 2 === 0; return move(h.object, x, z, turn, s); }));
    },
    // O Refúgio inteiro cabe na torre dele: é ela que se vê de longe.
    torre(k) { const p = land.from(k.x, k.z); stand({ id: k.id, ...land.at(p.u + 7.6, p.v - 10) }, 0.125, babel(5.4, 5).object); },
    templo(k) { stand(k, 0.2, ...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2 + 0.3; return move(pillar([3.4, 2.1, 3.6, 1.2, 3.2, 2.6, 0.9, 3.5, 1.7][i]!, 0.42, i % 3 !== 0), Math.sin(a) * 3.1, Math.cos(a) * 3.1); })); },
    lago(k) {
      // A queda: uma lâmina d'água que desce do paredão até o lago.
      const sheet = new Soup(), foam = new Soup(), n = 7;
      // Fios de espuma por cima da água escura: a queda se lê pelas linhas, e não por um clarão.
      for (let s = 0; s < 6; s++) { const x = -1.05 + s * 0.42 + 0.1 * wild(s), w = 0.05 + 0.07 * wild(s, 3), top = 5.3 - 0.9 * wild(s, 5), low = 0.2 + 1.6 * wild(s, 7) * (s % 2); foam.quad([x - w, top, 0.12], [x - w * 1.5, low, 0.62], [x + w * 1.5, low, 0.62], [x + w, top, 0.12]); }
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI, r = 1.1 + 0.4 * wild(i); foam.quad([Math.cos(a) * r - 0.2, 0.06, 0.7 + Math.sin(a) * 0.9], [Math.cos(a) * r - 0.2, 0.06, 0.95 + Math.sin(a) * 0.9], [Math.cos(a) * r + 0.2, 0.06, 0.95 + Math.sin(a) * 0.9], [Math.cos(a) * r + 0.2, 0.06, 0.7 + Math.sin(a) * 0.9]); }
      for (let i = 0; i < n; i++) { const y0 = 5.4 * (1 - i / n), y1 = 5.4 * (1 - (i + 1) / n), z0 = 0.5 * Math.sin((i / n) * 1.57), z1 = 0.5 * Math.sin(((i + 1) / n) * 1.57); sheet.quad([-1.25, y0, z0], [-1.35, y1, z1], [1.35, y1, z1], [1.25, y0, z0]); }
      stand({ id: k.id, ...land.at(21, -5.4) }, 0.2, new Mesh(sheet.build(), plain('agua-parada')), new Mesh(foam.build(), plain('passagem-luz')));
    },
    masmorra(k) {
      if (k.id === 'mina') stand(k, 0.15, mineMouth());
      else if (k.id === 'cisterna') stand(k, 0.24, cisternHouse());
      else {
        // O pomar está no céu: a corda sobe, e lá em cima há uma ilha com uma árvore.
        const isle = new Group().add(move(rocks(5, 1.5, 3), 0, 0, 0, 1, 7.7), new Mesh(mergeGeometries([[0, 9.7, 0, 1.25], [0.9, 9.3, 0.3, 0.8], [-0.8, 9.35, -0.2, 0.85]].map(([x, y, z, r]) => put(blob[0]!, x!, y!, z!, r!))), plain('folha-rubra')));
        stand(k, 0.19, skyRope(), isle);
        moving.set(k.id, [isle]);
        turning.push((t) => { isle.position.y = 0.18 * Math.sin(t * 0.7); });
      }
    },
    pouso(k) {
      const c = camp(3);
      c.burn(k.x, 1);
      c.light.removeFromParent();
      const fire = c.flames, g = stand(k, 0.34, c.object);
      fuse(fire);
      fuse(g, [fire]);
      fires.push({ id: k.id, burn: (t, lit) => { fire.visible = lit > 0; fire.scale.set(1, 1 + 0.16 * Math.sin(t * 9 + k.x) * Math.sin(t * 5.3 + k.z), 1); fire.rotation.y = 0.5 * Math.sin(t * 1.7 + k.x); } });
    },
    // Uma base redonda, como a de uma peça de tabuleiro: quem monta o mapa põe em cima dela o bicho dali.
    ronda(k) { stand(k, 0.2, new Mesh(bare(new CylinderGeometry(PIECE.wide, PIECE.wide + 0.22, PIECE.high, 28)).translate(0, PIECE.high / 2, 0), plain('muro-claro')), new Mesh(bare(new CylinderGeometry(PIECE.wide - 0.3, PIECE.wide - 0.3, 0.06, 28)).translate(0, PIECE.high + 0.02, 0), plain('terra'))); },
    // O que se colhe ali: três pés diferentes, maiores do que são, para se saber de longe o que há.
    coleta(k) { const g = gatherOf(k.id); if (!g) return; const all = [...new Set(g.nodes.map((n) => n.grows[0]!))].slice(0, 4); stand(k, 0.24, ...all.map((r, i) => { const { up, left } = plot(r, i); return move(new Group().add(...(FRUITS.has(r) ? [up, left] : [up])), ([-1.5, 1.4, -0.2, 0.3] as const)[i]!, ([-0.4, -0.6, 1.2, -1.9] as const)[i]!, i * 1.7, RAW[r].stuff === 'arvore' ? 1 : 1.7); })); },
    lar(k) { const h = house({ width: 3.6, length: 3, walls: 2.3, roof: 1.6, skin: 'tabua' }); h.light.removeFromParent(); stand(k, 0.24, move(h.object, 0, -0.6), ...[-2.6, -0.2, 2.2].map((x) => move(bed(), x, 2))); },
    arvore(k) { stand(k, 0.2, bareTree()); },
    seara(k) { stand(k, 0.2, wheat(7, 6)); },
    poste(k) { const l = gasLamp(0, 1); l.light.removeFromParent(); stand(k, 0.42, l.object); },
    dom(k) { stand(k, 0.24, new Mesh(bare(new ConeGeometry(0.7, 2.6, 5)).translate(0, 1.6, 0), plain('passagem-luz'))); },
    saida(k) {
      // A escadaria: degraus que sobem até dois pilares, um inteiro e um quebrado.
      const steps = Array.from({ length: 8 }, (_, i) => bare(new BoxGeometry(4.4 - 0.2 * i, 0.5 + 0.5 * i, 0.8)).translate(0, (0.5 + 0.5 * i) / 2, -0.8 * i));
      stand(k, 0.2, new Mesh(mergeGeometries(steps), plain('muro-claro')), move(pillar(7.4, 0.42, false), 1.7, -6), move(pillar(5.2, 0.42, true), -1.7, -6));
    },
  };
  for (const k of land.marks) build[k.kind]?.(k);
  // O que não se mexe em cada lugar vira uma malha por material: solta, a maquete tinha mais de mil peças, e cada uma é um pedido à placa por passada.
  for (const [id, g] of marks) { const kind = land.marks.find((k) => k.id === id)!.kind; if (kind !== 'pouso') fuse(g, moving.get(id)); }
  // As pontes, um pouco maiores do que a conta manda: são elas que dizem por onde se passa.
  const spans = new Group();
  for (const k of land.bridges) { const o = k.gap ? brokenBridge(k.length, k.width * 1.5, k.gap) : bridge(k.length, k.width * 1.5); o.position.copy(spot(k.x, k.z, 0.05)); o.rotation.y = Math.atan2(-k.dz, k.dx); o.scale.setScalar(TINY * 1.35); spans.add(o); }
  fuse(spans);
  object.add(spans);

  return {
    object, marks, spot,
    ground: (x, z) => ({ x: x / TINY + origin.x, z: z / TINY + origin.z }),
    update(time, lit) { for (const f of turning) f(time); for (const f of fires) f.burn(time, lit(f.id) ? 1 : 0); },
  };
}
