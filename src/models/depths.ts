/** O fundo da Cisterna: galerias de pedra verde, conchas onde alguém morou, luz de medusa, e a nascente com a bacia e as duas comportas. Na grade dela, na altura do fundo do tanque. */
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, DoubleSide, Group, LatheGeometry, Mesh, MeshBasicMaterial, PointLight, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from '../engine';
import { BASIN, CISTERN, CISTERN_ZONES, type Cistern, type CisternZone, PIT, POOL } from '../world/cisterna';
import { wallAt, waterSheet } from './cistern';
import { chestBox } from './countryside';
import { Kit } from './kit';
import type { LightSource } from './lamps';

export const DEPTH_MATERIALS: Record<string, AsciiMaterialDef> = {
  'piso-fundo': { glyphs: `.,'\`:;=+ox`, color: '#6fa39a', ink: [0.1, 0.84], gamma: 1.6, variety: 0.7, shade: 1, fill: 0.3, mirror: 0.22, contour: 0, pattern: { kind: 'cells', size: [1.5, 1.5], strength: 0.9, relief: 0.6, grain: 0.4, tint: '#4d7f86' } },
  'muro-fundo': { glyphs: '.:;=+oxsS#', color: '#7ba6a0', ink: [0.1, 0.94], gamma: 1.2, variety: 0.6, fill: 0.34, shade: 1, contour: 0.5, crease: 0.4, pattern: { kind: 'stones', size: [1.1, 0.46], strength: 0.65, relief: 0.7, grain: 0.35, tint: '#4f7a80' } },
  concha: { glyphs: '.:;=+oxs', color: '#d9b093', ink: [0.12, 0.95], gamma: 1.5, variety: 0.25, shade: 1, contour: 1, crease: 0.8 },
  coral: { glyphs: '+x*%', color: '#e4705c', core: '#ffc2a4', ink: [0.45, 1], variety: 0.2, contour: 0.9, crease: 0.1, glow: 0.25 },
  medusa: { glyphs: ':=o0', color: '#8d7fe0', core: '#efe8ff', ink: [0.5, 1], variety: 0, contour: 0.7, crease: 0, glow: 1 },
};
const plain = (name: string) => Object.assign(new MeshBasicMaterial({ side: DoubleSide }), { name });
const bare = (g: BufferGeometry) => { const n = (g.index ? g.toNonIndexed() : g).deleteAttribute('uv') as BufferGeometry; n.clearGroups(); return n; };
const wild = (n: number) => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const within = (i: number, j: number, [a, b, w, d]: readonly [number, number, number, number]) => i >= a && i < a + w && j >= b && j < b + d;
const TALL = 2.5;

/** Uma medusa num fio de coral, acesa por dentro: é o lampião deles. */
export function jellyLamp(power = 12, reach = 9): LightSource {
  const object = new Group(), light = new PointLight('#a99bff', power, reach, 1.2), stem = bare(new TubeGeometry(new CatmullRomCurve3([v(0, 0, 0), v(0.06, 0.5, 0.03), v(-0.05, 1, 0), v(0.02, 1.42, 0)]), 12, 0.05, 6)), threads = Array.from({ length: 7 }, (_, i) => { const a = i * 0.9; return bare(new TubeGeometry(new CatmullRomCurve3([v(Math.cos(a) * 0.2, 1.62, Math.sin(a) * 0.2), v(Math.cos(a) * 0.26, 1.35, Math.sin(a) * 0.26), v(Math.cos(a) * 0.18, 1.08 - 0.12 * (i % 3), Math.sin(a) * 0.18)]), 7, 0.018, 4)); });
  object.add(new Mesh(stem, plain('coral')), new Mesh(mergeGeometries([bare(new SphereGeometry(0.3, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.56).scale(1, 0.8, 1).translate(0, 1.6, 0)), ...threads]), plain('medusa')), light);
  light.position.set(0, 1.62, 0);
  return { object, light, set(on) { light.visible = on; }, burn(t) { light.intensity = power * (0.84 + 0.16 * Math.sin(t * 1.1 + object.position.x)); } };
}
/** Uma vieira aberta, do tamanho de uma casa pequena: uma valva em pé, aberta em leque, e a outra deitada na frente. Quem olha vê o lado de dentro. */
function shell(x: number, z: number, r: number, n: number): { shell: BufferGeometry[]; coral: BufferGeometry[]; pearl: BufferGeometry } {
  const RIBS = 11, N = RIBS * 6, M = 7, SPAN = 1.32, valve = (deep: number): BufferGeometry => {
    const at = (a: number, b: number) => {
      // As costelas saem do pé e se abrem até a beira, que é recortada por elas.
      const u = (a / N) * 2 - 1, t = b / M, ang = u * SPAN, wave = Math.cos(u * RIBS * Math.PI), far = r * 1.5 * t * (1 + 0.05 * wave * t) * (1 - 0.12 * u * u);
      return v(Math.sin(ang) * far, Math.cos(ang) * far, -deep * r * Math.sin(Math.PI * 0.62 * t) - 0.085 * r * wave * t);
    }, out: number[] = [];
    for (let a = 0; a < N; a++) for (let b = 0; b < M; b++) out.push(...at(a, b), ...at(a + 1, b + 1), ...at(a, b + 1), ...at(a, b), ...at(a + 1, b), ...at(a + 1, b + 1));
    const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(out), 3));
    g.computeVertexNormals();
    return g;
  }, turn = Math.PI / 4 + 0.5 * (wild(n * 7) - 0.5), put = (g: BufferGeometry) => g.rotateY(turn).translate(x, 0, z);
  const bits = Array.from({ length: 9 }, (_, i) => { const a = turn + Math.PI + (wild(n * 9 + i) - 0.5) * 3.4, far = r * (0.35 + 0.8 * wild(n + i * 3)), h = 0.35 + 0.6 * wild(n * 5 + i); return bare(new ConeGeometry(0.08, h, 5).rotateZ(0.6 * (wild(i + n) - 0.5)).translate(x + Math.sin(a) * far, h / 2, z + Math.cos(a) * far)); });
  return {
    shell: [put(valve(0.5).rotateX(-0.2).translate(0, 0.06, -r * 0.35)), put(valve(-0.26).rotateX(Math.PI / 2 - 0.1).translate(0, 0.12, -r * 0.35))].map(bare),
    coral: bits, pearl: bare(put(new SphereGeometry(r * 0.16, 12, 9).translate(0, r * 0.3, r * 0.22))),
  };
}

export interface DepthWorks {
  object: Group; lids: Record<string, Group>; parts: Record<CisternZone, { inside: Group; plug: Group }>;
  /** Põe a água da bacia e as comportas onde as regras mandam. */
  pose(time: number): void;
}
export function depthWorks(c: Cistern): DepthWorks {
  const object = new Group(), parts = Object.fromEntries(Object.keys(CISTERN_ZONES).map((z) => [z, { inside: new Group(), plug: new Group() }])) as DepthWorks['parts'];
  type Lay = { floor: number[]; stone: number[]; kit: Kit; to: Group };
  const lays = new Map<string, Lay>(), lay = (id: string, to: Group): Lay => { let o = lays.get(id); if (!o) lays.set(id, (o = { floor: [], stone: [], kit: new Kit(), to })); return o; }, main = lay('', object);
  const quad = (out: number[], a: Vector3, b: Vector3, d: Vector3, e: Vector3) => out.push(...a, ...b, ...d, ...a, ...d, ...e), mesh = (all: number[]) => { const b = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(all), 3)); b.computeVertexNormals(); return b; };
  const pool = (i: number, j: number) => CISTERN.pools.some((r) => within(i, j, r)), basin = (i: number, j: number) => within(i, j, CISTERN.basin);
  for (const [i, j] of c.digs()) {
    if (!c.deep(i, j) || basin(i, j)) continue;
    const zone = c.zone(i, j), here = zone ? lay(zone, parts[zone].inside) : main, y = pool(i, j) ? POOL : PIT;
    quad(here.floor, v(i, y, j), v(i, y, j + 1), v(i + 1, y, j + 1), v(i + 1, y, j));
    /** Parede deste lado? A da própria parte, ou a que tapa a sala escondida do lado. O ralo dá para o tanque, e ali não há pedra. */
    const wall = (a: number, b: number): Lay | null => { if (!c.has(a, b)) return here; const next = c.zone(a, b); return next && next !== zone ? lay(`tapa ${next}`, parts[next].plug) : null; }, tall = PIT + Math.min(TALL + 0.6, wallAt(c, i, j) + 0.3);
    let w = wall(i, j - 1);
    if (w) { quad(w.stone, v(i, PIT, j), v(i + 1, PIT, j), v(i + 1, tall, j), v(i, tall, j)); quad(w.stone, v(i, tall, j), v(i + 1, tall, j), v(i + 1, tall, j - 0.5), v(i, tall, j - 0.5)); }
    if ((w = wall(i - 1, j))) { quad(w.stone, v(i, PIT, j + 1), v(i, PIT, j), v(i, tall, j), v(i, tall, j + 1)); quad(w.stone, v(i, tall, j + 1), v(i, tall, j), v(i - 0.5, tall, j), v(i - 0.5, tall, j + 1)); }
    if ((w = wall(i, j + 1))) w.kit.box('muro-fundo', i, PIT - 0.6, j + 1, i + 1, PIT + 0.24 + 0.1 * wild(i * 3 + j), j + 1.35);
    if ((w = wall(i + 1, j)) && !within(i, j, CISTERN.drain)) w.kit.box('muro-fundo', i + 1, PIT - 0.6, j, i + 1.35, PIT + 0.24 + 0.1 * wild(j * 5 + i), j + 1);
    // A beira dos espelhos d'água.
    if (y !== PIT) { if (!pool(i, j - 1)) quad(main.stone, v(i, y, j), v(i + 1, y, j), v(i + 1, PIT, j), v(i, PIT, j)); if (!pool(i - 1, j)) quad(main.stone, v(i, y, j + 1), v(i, y, j), v(i, PIT, j), v(i, PIT, j + 1)); }
    // A borda da bacia: um degrau baixo, que não esconde ninguém.
    const lip = (x0: number, z0: number, x1: number, z1: number) => main.kit.box('muro-fundo', x0, PIT - 0.3, z0, x1, PIT + 0.1, z1);
    if (basin(i, j + 1)) lip(i, j + 0.66, i + 1, j + 1); if (basin(i, j - 1)) lip(i, j, i + 1, j + 0.34); if (basin(i + 1, j)) lip(i + 0.66, j, i + 1, j + 1); if (basin(i - 1, j)) lip(i, j, i + 0.34, j + 1);
  }
  const [bi, bj, bw, bd] = CISTERN.basin, low = BASIN.low - 0.5;
  // O poço da nascente: paredes que descem, e o fundo escuro com a boca por onde a água vem.
  quad(main.stone, v(bi, low, bj), v(bi + bw, low, bj), v(bi + bw, PIT, bj), v(bi, PIT, bj));
  quad(main.stone, v(bi, low, bj + bd), v(bi, low, bj), v(bi, PIT, bj), v(bi, PIT, bj + bd));
  quad(main.floor, v(bi, low, bj), v(bi, low, bj + bd), v(bi + bw, low, bj + bd), v(bi + bw, low, bj));

  // Colunas, com coral no pé e no meio do fuste.
  const shaft = new LatheGeometry([[0.62, 0], [0.62, 0.3], [0.46, 0.4], [0.4, 1.2], [0.42, 2.2], [0.56, 2.5], [0.64, 2.6], [0.64, 2.8]].map(([r, y]) => new Vector2(r!, PIT + y!)), 12), stones: BufferGeometry[] = [], corals: BufferGeometry[] = [], shells: BufferGeometry[] = [], pearls: BufferGeometry[] = [];
  for (const [n, [i, j]] of CISTERN.deepPillars.entries()) {
    stones.push(bare(shaft.clone().translate(i, 0, j)));
    for (let k = 0; k < 9; k++) { const a = wild(n * 11 + k) * 6.28, h = 0.25 + 0.55 * wild(n * 3 + k), y = k < 6 ? 0 : 0.5 + 0.9 * wild(n + k * 5), r = k < 6 ? 0.66 : 0.42; corals.push(bare(new ConeGeometry(0.06 + 0.03 * wild(k), h, 5).rotateZ(-0.5 - 0.4 * wild(k + n)).rotateY(a).translate(i + Math.cos(a) * r, PIT + y + h * 0.4, j - Math.sin(a) * r))); }
  }
  for (const [n, [i, j, r]] of CISTERN.shells.entries()) { const s = shell(i, j, r, n); pearls.push(s.pearl.translate(0, PIT, 0)); shells.push(...s.shell.map((g) => g.translate(0, PIT, 0))); corals.push(...s.coral.map((g) => g.translate(0, PIT, 0))); }
  object.add(new Mesh(mergeGeometries(stones), plain('muro-fundo')), new Mesh(mergeGeometries(corals), plain('coral')), new Mesh(mergeGeometries(shells), plain('concha')), new Mesh(mergeGeometries(pearls), plain('medusa')));

  // Algas compridas rente às paredes de trás.
  const weeds: BufferGeometry[] = [];
  for (const [i, j] of c.digs()) { if (!c.deep(i, j) || c.zone(i, j) || basin(i, j) || c.has(i, j - 1) || wild(i * 13 + j * 7) > 0.34) continue; for (let k = 0; k < 3; k++) { const x = i + 0.2 + 0.3 * k, h = 0.7 + 1.1 * wild(i + k * 9); weeds.push(bare(new TubeGeometry(new CatmullRomCurve3([v(x, PIT, j + 0.14), v(x + 0.12, PIT + h * 0.4, j + 0.2), v(x - 0.1, PIT + h * 0.75, j + 0.16), v(x + 0.06, PIT + h, j + 0.22)]), 8, 0.045, 4))); } }
  object.add(new Mesh(mergeGeometries(weeds), plain('limo')));

  // O arco do ralo, visto do tanque: a pedra por cima da passagem, e a grade que alguém arrancou.
  const [di, dj, , dd] = CISTERN.drain, mouth = new Kit();
  mouth.box('muro-cisterna', di + 0.55, PIT + 1.95, dj - 0.1, di + 1.04, PIT + 2.5, dj + dd + 0.1);
  for (const z of [dj - 0.05, dj + dd - 0.27]) mouth.box('muro-cisterna', di + 0.55, PIT, z, di + 1.04, PIT + 2.1, z + 0.32);
  const arch: BufferGeometry[] = [], middle = dj + dd / 2;
  for (let k = 0; k < 9; k++) { const a = -0.1 + (k / 8) * (Math.PI + 0.2); arch.push(bare(new CylinderGeometry(0.3, 0.3, 0.5, 6).rotateZ(Math.PI / 2).translate(di + 1.02, PIT + 0.75 + Math.sin(a) * 1.55, middle + Math.cos(a) * 1.62))); }
  object.add(new Mesh(mergeGeometries(arch), plain('concha')), new Mesh(mergeGeometries([0, 1, 2, 3, 4, 5, 6].map((k) => bare(new ConeGeometry(0.07, 0.5 + 0.3 * wild(k), 5).rotateX(Math.PI).translate(di + 1.12, PIT + 2.1 - 0.12 * Math.abs(k - 3), middle - 1.2 + 0.4 * k)))), plain('coral')));
  for (let n = 0; n < 5; n++) mouth.within(0.5 + 0.1 * n, di + 1.9 + 0.12 * n, dj + dd + 0.4 + 0.22 * n, (b) => b.box('ferragem', -0.9, PIT + 0.03, -0.04, 0.9, PIT + 0.1, 0.04));

  // As comportas: o volante de coral num pilar baixo, e o cano que desce para a bacia.
  const wheels = CISTERN.sluices.map(([i, j]) => {
    const w = new Group(), rim = [bare(new TorusGeometry(0.72, 0.09, 8, 26)), bare(new CylinderGeometry(0.16, 0.16, 0.28, 10).rotateX(Math.PI / 2))];
    for (let s = 0; s < 5; s++) rim.push(bare(new CylinderGeometry(0.05, 0.05, 0.72, 6).translate(0, 0.36, 0).rotateZ((s * Math.PI * 2) / 5)), bare(new SphereGeometry(0.1, 8, 6).translate(0.72 * Math.sin((s * Math.PI * 2) / 5), 0.72 * Math.cos((s * Math.PI * 2) / 5), 0.08)));
    w.add(new Mesh(mergeGeometries(rim), plain('gente-ouro')));
    w.position.set(i, PIT + 1.2, j - 0.8);
    object.add(w);
    mouth.box('muro-fundo', i - 0.55, PIT, j - 1.65, i + 0.55, PIT + 1.6, j - 1.05);
    mouth.box('ferragem', i - 0.12, PIT + 1.1, j - 1.1, i + 0.12, PIT + 1.32, j - 0.76);
    return w;
  });
  object.add(...mouth.build());

  // As paredes falsas: uma racha com coral saindo por ela.
  for (const [zone, { face }] of Object.entries(CISTERN_ZONES) as [CisternZone, { face: readonly [number, number] }][]) {
    const x = face[0], z = face[1], north = zone === 'cis-ralo', line = [[-0.5, 0.1], [-0.18, 0.55], [-0.36, 0.95], [0.1, 1.4], [0.34, 1.9]] as const, to = (a: number, y: number, out: number) => (north ? v(x + a, PIT + y, Math.floor(z) + out) : v(Math.floor(x) + out, PIT + y, z + a));
    parts[zone].plug.add(new Mesh(mergeGeometries([bare(new TubeGeometry(new CatmullRomCurve3(line.map(([a, y]) => to(a, y, 0.04))), 16, 0.055, 5)), bare(new TubeGeometry(new CatmullRomCurve3([to(-0.34, 0.95, 0.04), to(0.2, 0.7, 0.04), to(0.62, 0.24, 0.04)]), 10, 0.045, 5))]), plain('escuro')));
    parts[zone].plug.add(new Mesh(mergeGeometries([0, 1, 2, 3, 4].map((k) => bare(new ConeGeometry(0.07, 0.34 - 0.03 * k, 5).rotateX(north ? 0.9 : 0).rotateZ(north ? 0 : -0.9).translate(...to(-0.36 + 0.17 * k, 0.86 + 0.13 * ((k * 3) % 4), 0.14).toArray())))), plain('coral')));
  }

  // As arcas.
  const lids: Record<string, Group> = {};
  for (const [id, [i, j]] of Object.entries(CISTERN.chests)) { const box = chestBox(); box.object.position.set(i, PIT, j - 0.8); (id in parts ? parts[id as CisternZone].inside : object).add(box.object); lids[id] = box.lid; }
  for (const { floor, stone, kit, to } of lays.values()) { if (floor.length) to.add(new Mesh(mesh(floor), plain('piso-fundo'))); if (stone.length) to.add(new Mesh(mesh(stone), plain('muro-fundo'))); const lip = kit.build(); if (lip.length) to.add(...lip); }
  object.add(...Object.values(parts).flatMap((p) => [p.inside, p.plug]));

  const water = waterSheet(CISTERN.basin), shallow = CISTERN.pools.map((r) => waterSheet(r));
  for (const s of shallow) { s.mesh.position.y = PIT - 0.07; s.deepen(PIT - 0.07 - POOL); }
  object.add(water.mesh, ...shallow.map((s) => s.mesh));
  return {
    object, lids, parts,
    pose(time) {
      const k = c.pool * c.pool * (3 - 2 * c.pool), y = BASIN.low + (BASIN.high - BASIN.low) * k;
      water.mesh.position.y = y + 0.015 * Math.sin(time * 1.4) * k;
      water.deepen(y - low);
      wheels.forEach((w, i) => { w.rotation.z = -c.turned(i) * Math.PI * 2.4; });
    },
  };
}
