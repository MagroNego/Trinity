/** A Cisterna Afogada: salão de colunas, tanque com rampas, rodas de comporta, balsa e portão. Tudo na grade dela, com a origem no canto. */
import { BufferAttribute, BufferGeometry, CylinderGeometry, Group, LatheGeometry, Mesh, MeshBasicMaterial, TorusGeometry, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from '../engine';
import { CISTERN, type Cistern, PIT } from '../world/cisterna';
import { Kit } from './kit';

export const CISTERN_MATERIALS: Record<string, AsciiMaterialDef> = {
  'piso-cisterna': { glyphs: `.,'\`:;=+ox`, color: '#7d93a0', ink: [0.1, 0.8], gamma: 1.7, variety: 0.7, shade: 1, fill: 0.3, mirror: 0.3, contour: 0, pattern: { kind: 'cells', size: [0.98, 0.98], strength: 0.95, relief: 0.6, grain: 0.35, tint: '#5f7686' } },
  'muro-cisterna': { glyphs: '.:;=+oxsS#', color: '#8597a4', ink: [0.1, 0.92], gamma: 1.25, variety: 0.6, fill: 0.34, shade: 1, contour: 0.5, crease: 0.4, pattern: { kind: 'stones', size: [0.72, 0.31], strength: 0.65, relief: 0.6, grain: 0.3, tint: '#617789' } },
  'agua-funda': { glyphs: ' .,~=', color: '#0a4452', core: '#dff8ff', ink: [0.3, 0.9], fill: 0.92, gamma: 2, variety: 0, contour: 0, mirror: 0.85, water: { waves: 0.35, mirror: 0.9, current: '#9fdcec', speed: 0.25, clear: { stone: '#4a6a76', sand: '#2c3f48', sky: 0 } } },
  limo: { glyphs: `.,;:"*`, color: '#5f8f62', ink: [0.2, 0.8], variety: 0.9, contour: 0, crease: 0 },
};
/** Altura da parede do fundo. */
const WALL = 3;
/** Parede com chão atrás dela não pode esconder quem passa lá: quanto mais perto o chão, mais baixa. A câmera olha na diagonal. */
export function wallAt(c: { has(i: number, j: number): boolean }, i: number, j: number, most = WALL): number {
  for (let d = 1; d <= 4; d++) for (const [a, b] of [[0, 0], [1, 0], [0, 1]] as const) if (c.has(i - d - a, j - d - b)) return Math.min(most, Math.max(0.55, d * 0.85 - 0.3));
  return most;
}
const plain = (name: string) => Object.assign(new MeshBasicMaterial(), { name });
const bare = (g: BufferGeometry) => { const n = (g.index ? g.toNonIndexed() : g).deleteAttribute('uv') as BufferGeometry; n.clearGroups(); return n; };
const wild = (n: number) => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

export interface CisternWorks {
  object: Group; lid: Group;
  /** Põe tudo onde a água manda: a altura dela, a balsa, o giro das rodas e o portão, de 0 a 1. */
  pose(gate: number, spin: number): void;
}

export function cisternWorks(c: Cistern): CisternWorks {
  const object = new Group(), k = new Kit(), stone: number[] = [], add = (material: string, ...all: BufferGeometry[]) => { const m = new Mesh(all.length > 1 ? mergeGeometries(all) : all[0]!, plain(material)); object.add(m); return m; };
  const quad = (out: number[], a: Vector3, b: Vector3, d: Vector3, e: Vector3) => out.push(...a, ...b, ...d, ...a, ...d, ...e);
  const mesh = (all: number[]) => { const b = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(all), 3)); b.computeVertexNormals(); return b; };
  // O chão, célula por célula, na altura dele. Entre duas alturas, o degrau vira parede do lado que a câmera vê.
  const floor: number[] = [], wet = (i: number, j: number) => c.has(i, j) && (within(i, j, CISTERN.tank) || within(i, j, CISTERN.canal)), low = (x: number, z: number, i: number, j: number) => { const e = 1e-3; return wetFloor(c, Math.min(i + 1 - e, Math.max(i + e, x)), Math.min(j + 1 - e, Math.max(j + e, z))); };
  for (const [i, j] of c.digs()) {
    // A parte de baixo se desenha à parte, em `depths.ts`.
    if (i < 4 && c.floor(c.def.origin.x + i + 0.5, c.def.origin.z + j + 0.5) < 0) continue;
    const y = [low(i, j, i, j), low(i, j + 1, i, j), low(i + 1, j + 1, i, j), low(i + 1, j, i, j)] as const;
    quad(floor, v(i, y[0], j), v(i, y[1], j + 1), v(i + 1, y[2], j + 1), v(i + 1, y[3], j));
    // Paredes de trás, com um rodapé e uma cimalha.
    for (const back of [c.has(i, j - 1) ? null : 'x', c.has(i - 1, j) ? null : 'z'] as const) {
      if (!back) continue;
      const foot = Math.min(y[0], back === 'x' ? y[3] : y[1]), tall = wallAt(c, i, j);
      if (back === 'x') { quad(stone, v(i, foot, j), v(i + 1, foot, j), v(i + 1, tall, j), v(i, tall, j)); quad(stone, v(i, tall, j), v(i + 1, tall, j), v(i + 1, tall, j - 0.5), v(i, tall, j - 0.5)); if (tall === WALL) k.box('muro-cisterna', i, 2.42, j, i + 1, 2.62, j + 0.12); }
      else { quad(stone, v(i, foot, j + 1), v(i, foot, j), v(i, tall, j), v(i, tall, j + 1)); quad(stone, v(i, tall, j + 1), v(i, tall, j), v(i - 0.5, tall, j), v(i - 0.5, tall, j + 1)); if (tall === WALL) k.box('muro-cisterna', i, 2.42, j, i + 0.12, 2.62, j + 1); }
    }
    // Degrau para o tanque: a parede dele, vista de frente, e a beira de pedra clara.
    if (wet(i, j)) {
      if (c.has(i, j - 1) && !wet(i, j - 1) && Math.min(y[0], y[3]) < -0.02) quad(stone, v(i, y[0], j), v(i + 1, y[3], j), v(i + 1, 0, j), v(i, 0, j));
      if (c.has(i - 1, j) && !wet(i - 1, j) && !within(i - 1, j, CISTERN.drain) && Math.min(y[0], y[1]) < -0.02) quad(stone, v(i, y[1], j + 1), v(i, y[0], j), v(i, 0, j), v(i, 0, j + 1));
      // Os lados das rampas, de pedra até o fundo.
      if (wet(i, j - 1)) { const o = low(i, j, i, j - 1), p = low(i + 1, j, i, j - 1); if (o > y[0] + 0.02 || p > y[3] + 0.02) quad(stone, v(i, y[0], j), v(i + 1, y[3], j), v(i + 1, p, j), v(i, o, j)); }
      if (wet(i - 1, j)) { const o = low(i, j, i - 1, j), p = low(i, j + 1, i - 1, j); if (o > y[0] + 0.02 || p > y[1] + 0.02) quad(stone, v(i, y[1], j + 1), v(i, y[0], j), v(i, o, j), v(i, p, j + 1)); }
    } else {
      const lip = (x0: number, z0: number, x1: number, z1: number) => k.box('muro-cisterna', x0, -0.5, z0, x1, 0.09, z1);
      if (wet(i, j + 1) && !ramped(i, j + 1)) lip(i, j + 0.72, i + 1, j + 1); if (wet(i, j - 1) && !ramped(i, j - 1)) lip(i, j, i + 1, j + 0.28);
      if (wet(i + 1, j) && !ramped(i + 1, j)) lip(i + 0.72, j, i + 1, j + 1); if (wet(i - 1, j) && !ramped(i - 1, j)) lip(i, j, i + 0.28, j + 1);
    }
    // Na frente, só a beira: por ali a câmera olha.
    if (!c.has(i, j + 1)) k.box('muro-cisterna', i, PIT - 0.2, j + 1, i + 1, 0.3, j + 1.35);
    if (!c.has(i + 1, j)) k.box('muro-cisterna', i + 1, PIT - 0.2, j, i + 1.35, 0.3, j + 1);
  }
  add('piso-cisterna', mesh(floor));
  add('muro-cisterna', mesh(stone));

  // Colunas: base quadrada no fundo, fuste torneado e o capitel que se perde no escuro.
  const shaft = new LatheGeometry([[0.5, PIT + 0.35], [0.42, PIT + 0.5], [0.4, 1], [0.38, 2.7], [0.46, 2.82], [0.6, 3.05], [0.62, 3.2]].map(([r, y]) => new Vector2(r!, y!)), 14);
  for (const [i, j] of CISTERN.pillars) { add('muro-cisterna', bare(shaft.clone().translate(i, 0, j))); k.box('muro-cisterna', i - 0.62, PIT, j - 0.62, i + 0.62, PIT + 0.36, j + 0.62); k.box('muro-cisterna', i - 0.7, 3.2, j - 0.7, i + 0.7, 3.42, j + 0.7); }
  // Limo na linha da água alta, no pé das paredes do tanque e nas colunas.
  for (let n = 0; n < 46; n++) { const [i, j, w, d] = CISTERN.tank, side = wild(n) < 0.5, x = side ? i + 0.03 : i + w * wild(n * 3), z = side ? j + d * wild(n * 5) : j + 0.03; if (!side && x > 9 && x < 12) continue; const r = 0.12 + 0.22 * wild(n * 7); k.box('limo', x - (side ? 0 : r), -0.62 - 0.3 * wild(n * 9), z - (side ? r : 0), x + (side ? 0.03 : r), -0.1, z + (side ? r : 0.03)); }

  // As rodas: um pilar baixo, o eixo e o volante de ferro, virado para quem olha.
  const wheels = CISTERN.wheels.map(([i, j]) => {
    const w = new Group(), rim = [bare(new TorusGeometry(0.62, 0.075, 8, 26)), bare(new CylinderGeometry(0.13, 0.13, 0.24, 10).rotateX(Math.PI / 2))];
    for (let s = 0; s < 6; s++) rim.push(bare(new CylinderGeometry(0.035, 0.035, 0.62, 6).translate(0, 0.31, 0).rotateZ((s * Math.PI) / 3)));
    for (let s = 0; s < 6; s++) rim.push(bare(new CylinderGeometry(0.05, 0.05, 0.2, 6).rotateX(Math.PI / 2).translate(0.62 * Math.sin((s * Math.PI) / 3), 0.62 * Math.cos((s * Math.PI) / 3), 0.1)));
    const m = new Mesh(mergeGeometries(rim), plain('gente-ouro'));
    w.add(m);
    w.position.set(i, 1.1, j - 0.86);
    object.add(w);
    k.box('muro-cisterna', i - 0.5, 0, j - 1.6, i + 0.5, 1.5, j - 1.05); k.box('ferragem', i - 0.1, 1, j - 1.1, i + 0.1, 1.2, j - 0.8);
    // O cano que some na parede.
    k.box('ferragem', i - 0.16, 0, j - 2.3, i + 0.16, 0.34, j - 1.5);
    return w;
  });

  // A balsa: tábuas sobre três toras.
  const raft = new Group(), planks = new Kit(), [ri, rj, rw, rd] = CISTERN.raft;
  for (let n = 0; n < 9; n++) planks.box('tabua', ri + 0.04 + (n * rw) / 9, -0.1, rj + 0.04, ri - 0.03 + ((n + 1) * rw) / 9, 0, rj + rd - 0.04);
  for (const z of [0.3, 1, 1.7]) planks.box('viga', ri + 0.05, -0.34, rj + z - 0.13, ri + rw - 0.05, -0.1, rj + z + 0.13);
  for (const x of [0.12, rw - 0.12]) for (const z of [0.12, rd - 0.12]) planks.box('ferragem', ri + x - 0.05, 0, rj + z - 0.05, ri + x + 0.05, 0.22, rj + z + 0.05);
  raft.add(...planks.build());
  object.add(raft);

  // O portão de ferro, que sobe para dentro da verga.
  const [gi, gj, gw] = CISTERN.gate, gate = new Group(), bars = new Kit();
  for (let n = 0; n <= 8; n++) bars.box('ferragem', gi + 0.1 + (n * (gw - 0.2)) / 8 - 0.045, 0, gj + 0.42, gi + 0.1 + (n * (gw - 0.2)) / 8 + 0.045, 2.1, gj + 0.52);
  for (const y of [0.35, 1.2, 2]) bars.box('ferragem', gi, y, gj + 0.38, gi + gw, y + 0.1, gj + 0.56);
  gate.add(...bars.build());
  object.add(gate);
  for (const x of [gi - 0.02, gi + gw - 0.3]) k.box('muro-cisterna', x, 0, gj + 0.2, x + 0.32, 2.5, gj + 0.8);
  k.box('muro-cisterna', gi - 0.02, 2.3, gj + 0.2, gi + gw + 0.02, 2.75, gj + 0.8);

  // A arca.
  const [cx, cz] = CISTERN.chest, lid = new Group(), top = new Kit();
  k.box('movel', cx - 0.52, 0, cz - 1.1, cx + 0.52, 0.46, cz - 0.48);
  for (const x of [-0.36, 0.28]) k.box('gente-ouro', cx + x, 0, cz - 0.49, cx + x + 0.09, 0.47, cz - 0.45);
  lid.position.set(cx, 0.46, cz - 1.1);
  top.box('movel', -0.54, 0, 0, 0.54, 0.14, 0.64);
  for (const x of [-0.36, 0.28]) top.box('gente-ouro', x, -0.01, 0.03, x + 0.09, 0.16, 0.66);
  lid.add(...top.build());
  // A escada por onde se entra.
  const [di, dj] = CISTERN.door;
  for (let n = 0; n < 5; n++) k.box('piso-cisterna', di + 0.1 + n * 0.32, 0, dj - 1.2, di + 0.1 + (n + 1) * 0.32, 0.2 * (n + 1), dj + 1.2);
  object.add(lid, ...k.build());

  // A água: uma folha por tanque, que sobe e desce. A distância até a parede dá a profundidade.
  const sheets = [CISTERN.tank, CISTERN.canal].map((r) => waterSheet(r));
  object.add(...sheets.map((s) => s.mesh));
  return {
    object, lid,
    pose(open, spin) {
      const y = c.surface;
      for (const s of sheets) { s.mesh.position.y = y; s.deepen(y - PIT); }
      raft.position.y = Math.max(PIT + 0.34, y + 0.13) + (c.full ? 0.012 * Math.sin(spin * 40) : 0);
      for (const w of wheels) w.rotation.z = -c.level * Math.PI * 3;
      gate.position.y = 2.05 * open * open * (3 - 2 * open);
    },
  };
}
const within = (i: number, j: number, [a, b, w, d]: readonly [number, number, number, number]) => i >= a && i < a + w && j >= b && j < b + d;
const ramped = (i: number, j: number) => CISTERN.ramps.some((r) => within(i, j, r.at));
/** O chão de verdade, sem contar a balsa: embaixo dela o canal é fundo. */
const wetFloor = (c: Cistern, i: number, j: number) => (within(Math.floor(i), Math.floor(j), CISTERN.raft) ? PIT : c.depth(i, j));

/** Uma folha de água, que sobe e desce. */
export function waterSheet([i, j, w, d]: readonly [number, number, number, number]) {
  const N = 2, nx = w * N, nz = d * N, position: number[] = [], flow: number[] = [], edge: number[] = [], index: number[] = [];
  for (let b = 0; b <= nz; b++) for (let a = 0; a <= nx; a++) { const x = a / N, z = b / N; position.push(i + x, 0, j + z); flow.push(z + x * 0.2, x, 0.55, 0); edge.push(Math.min(x, z, w - x, d - z)); }
  for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) { const p = b * (nx + 1) + a; index.push(p, p + nx + 1, p + nx + 2, p, p + nx + 2, p + 1); }
  const n = position.length / 3, shoal = new BufferAttribute(new Float32Array(n), 1), g = new BufferGeometry().setIndex(index);
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3)).setAttribute('normal', new BufferAttribute(new Float32Array(n * 3).map((_, q) => (q % 3 === 1 ? 1 : 0)), 3)).setAttribute('flow', new BufferAttribute(new Float32Array(flow), 4)).setAttribute('shoal', shoal);
  let was = -1;
  return {
    mesh: new Mesh(g, plain('agua-funda')),
    /** `deep` metros de água: rasa, o fundo aparece inteiro; cheia, só na beira. */
    deepen(deep: number): void { if (Math.abs(deep - was) < 0.004) return; was = deep; for (let q = 0; q < n; q++) shoal.setX(q, Math.min(0.25 + edge[q]! * 1.4, deep * 2.6)); shoal.needsUpdate = true; },
  };
}
