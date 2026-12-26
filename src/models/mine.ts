/** Uma mina a partir da grade dela: chão batido, paredes de rocha viva no fundo, beira baixa na frente, escoras, trilho e raízes. */
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, CylinderGeometry, Group, Mesh, MeshBasicMaterial, TubeGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Burrow } from '../world/burrow';
import { haze } from '../world/land';
import { Kit } from './kit';
import { rocks } from './nature';

const plain = (name: string) => Object.assign(new MeshBasicMaterial(), { name });
const bare = (g: BufferGeometry) => { const n = (g.index ? g.toNonIndexed() : g).deleteAttribute('uv') as BufferGeometry; n.clearGroups(); return n; };
const wild = (n: number) => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };
/** Altura da parede do fundo: baixa o bastante para não esconder o corredor de trás. */
const WALL = 2.3, LIP = 0.34;

/** Rocha de um lado de uma célula: uma folha amassada, contínua de uma célula para a outra. */
function rock(out: number[], along: 'x' | 'z', line: number, from: number, high: number): void {
  const N = 4, M = 5, at = (a: number, b: number) => {
    const s = from + a / N, y = (b / M) * high, bump = (haze(s * 1.3 + (along === 'x' ? 40 : 0), y * 1.5 + line * 3.7, 2) - 0.35) * 0.5 + (haze(s * 3.7, y * 4 + line, 5) - 0.5) * 0.16, d = line - 0.12 + bump * (b === 0 ? 0.6 : 1);
    return along === 'x' ? [s, y, d] : [d, y, s];
  };
  for (let a = 0; a < N; a++) for (let b = 0; b < M; b++) { const p = at(a, b), q = at(a + 1, b), r = at(a + 1, b + 1), t = at(a, b + 1); if (along === 'x') out.push(...p!, ...q!, ...r!, ...p!, ...r!, ...t!); else out.push(...q!, ...p!, ...t!, ...q!, ...t!, ...r!); }
  // O alto da rocha, que entra no escuro.
  for (let a = 0; a < N; a++) { const p = at(a, M), q = at(a + 1, M), back = 0.75; const r = along === 'x' ? [q[0]!, q[1]!, line - back] : [line - back, q[1]!, q[2]!], t = along === 'x' ? [p[0]!, p[1]!, line - back] : [line - back, p[1]!, p[2]!]; if (along === 'x') out.push(...p!, ...q!, ...r, ...p!, ...r, ...t); else out.push(...q!, ...p!, ...t, ...q!, ...t, ...r); }
}

export interface MineSpots { readonly props: readonly (readonly [i: number, j: number])[]; readonly rail: readonly (readonly [i: number, j: number])[]; readonly root: readonly [i: number, j: number]; readonly chest: readonly [i: number, j: number] }
/** Tudo na grade da mina, com a origem no canto dela. `lid` é a tampa da arca. */
export function mineWorks(burrow: Burrow, { props, rail, root, chest }: MineSpots): { object: Group; lid: Group } {
  const g = new Group(), floor: number[] = [], stone: number[] = [], k = new Kit(), add = (material: string, geometry: BufferGeometry) => { const m = new Mesh(geometry, plain(material)); g.add(m); return m; };
  for (const [i, j] of burrow.floor()) {
    floor.push(i, 0, j, i, 0, j + 1, i + 1, 0, j + 1, i, 0, j, i + 1, 0, j + 1, i + 1, 0, j);
    if (!burrow.open(i, j - 1)) rock(stone, 'x', j, i, WALL);
    if (!burrow.open(i - 1, j)) rock(stone, 'z', i, j, WALL);
    // Na frente, só a beira: por ali a câmera olha.
    if (!burrow.open(i, j + 1)) k.box('pedra-mina', i, -0.5, j + 0.94, i + 1, LIP * (0.5 + 0.7 * wild(i * 7 + j)), j + 1.3);
    if (!burrow.open(i + 1, j)) k.box('pedra-mina', i + 0.94, -0.5, j, i + 1.3, LIP * (0.5 + 0.7 * wild(j * 5 + i)), j + 1);
  }
  const mesh = (all: number[]) => { const b = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(all), 3)); b.computeVertexNormals(); return b; };
  add('chao-mina', mesh(floor));
  add('pedra-mina', mesh(stone));
  // Trilho: dormentes e duas barras, trecho a trecho.
  for (let n = 0; n + 1 < rail.length; n++) {
    const [ax, az] = rail[n]!, [bx, bz] = rail[n + 1]!, long = Math.hypot(bx - ax, bz - az), turn = Math.atan2(-(bz - az), bx - ax);
    k.within(turn, ax, az, (b) => { for (let s = 0.2; s < long; s += 0.55) b.box('viga', s, 0.005, -0.58, s + 0.17, 0.045, 0.58); for (const z of [-0.34, 0.34]) b.box('ferragem', 0, 0.045, z - 0.03, long, 0.1, z + 0.03); });
  }
  // Escoras: dois esteios e a travessa, um pórtico em cada ponto.
  for (const [i, j] of props) {
    const side = burrow.open(i, j + 1) && burrow.open(i, j - 1) ? 'z' : 'x';
    k.within(side === 'x' ? 0 : Math.PI / 2, i + 0.5, j + 0.5, (b) => { for (const x of [-1.32, 1.32]) b.box('viga', x - 0.13, 0, -0.13, x + 0.13, 2.05, 0.13); b.box('viga', -1.62, 2.05, -0.16, 1.62, 2.32, 0.16); });
  }
  // Uma vagoneta tombada e outra cheia de pedra.
  const cart = (x: number, z: number, turn: number, tip: number) => { const c = new Group(), q = new Kit(); q.box('tabua', -0.7, 0.32, -0.45, 0.7, 0.42, 0.45); for (const s of [-1, 1]) { q.box('tabua', -0.74, 0.32, s * 0.45 - 0.05, 0.74, 0.92, s * 0.45 + 0.05); q.box('tabua', s * 0.7 - 0.05, 0.32, -0.45, s * 0.7 + 0.05, 0.92, 0.45); q.box('ferragem', -0.78, 0.6, s * 0.51 - 0.02, 0.78, 0.68, s * 0.51 + 0.02); } for (const [a, b] of [[-0.45, -0.38], [0.45, -0.38], [-0.45, 0.38], [0.45, 0.38]] as const) q.box('ferragem', a - 0.16, 0, b - 0.05, a + 0.16, 0.32, b + 0.05); c.add(...q.build()); c.position.set(x, tip ? 0.42 : 0.06, z); c.rotation.set(0, turn, tip); g.add(c); return c; };
  cart(25.4, 34.8, 0.5, 1.35);
  const full = cart(6, 35.4, 1.3, 0);
  for (const [x, z, i] of [[-0.3, 0, 3], [0.25, 0.1, 5]] as const) { const r = rocks(i, 0.3, 1); r.position.set(x, 0.75, z); full.add(r); }
  for (const [x, z, s, i] of [[9.6, 2.4, 0.9, 2], [-1.6, 9.6, 0.8, 6], [27, 29.4, 0.5, 8], [1.4, 36.4, 0.5, 9], [12, 11.4, 0.45, 10], [41.4, 35.2, 0.5, 12]] as const) { const o = rocks(i, s, 3); o.position.set(x, 0, z); g.add(o); }
  g.add(...k.build());

  // As raízes: descem pelas paredes da última sala, juntam-se num nó e saem todas para o mesmo lado.
  const wood: BufferGeometry[] = [], veins: BufferGeometry[] = [], limb = (points: readonly (readonly [number, number, number])[], r0: number, r1: number, vein = false) => {
    const curve = new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z))), N = 26, S = 8, t = new TubeGeometry(curve, N, 1, S), p = t.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const f = Math.floor(i / (S + 1)) / N, c = curve.getPoint(f), r = (r0 + (r1 - r0) * f) * (1 + 0.16 * Math.sin(f * 19 + r0 * 40)); p.setXYZ(i, c.x + (p.getX(i) - c.x) * r, c.y + (p.getY(i) - c.y) * r, c.z + (p.getZ(i) - c.z) * r); }
    t.computeVertexNormals();
    wood.push(bare(t));
    if (vein) veins.push(bare(new TubeGeometry(new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x + 0.05, y + (r0 + r1) * 0.48, z + 0.05))), 24, 0.045, 5)));
  };
  const [rx, rz] = [root[0], root[1] - 1.6];
  for (const [i, from] of ([[-3.8, 2.2, 0.2], [0.4, 2.3, 0.1], [4.6, 2.3, 0.1], [9.4, 2.2, 0.2], [-3.9, 2.1, 5], [13.6, 1.8, 1.4]] as const).entries()) limb([from, [(from[0] + rx) / 2, 1.1 + 0.4 * wild(i), (from[2] + rz) / 2 + 0.3], [rx + 0.8 * Math.cos(i), 0.5, rz + 0.8 * Math.sin(i)]], 0.34, 0.46, i % 2 === 0);
  for (const [i, to] of ([[-1.4, 13.8], [0.8, 14.9], [3.4, 14.8], [-3.2, 12.6], [5.6, 14.9]] as const).entries()) limb([[rx, 0.6, rz], [rx + (to[0] - rx) * 0.3 + Math.sin(i * 2), 0.42, rz + 3], [rx + (to[0] - rx) * 0.7 - Math.sin(i), 0.2, rz + 7.5], [to[0], 0.02, to[1]]], 0.52 - 0.05 * i, 0.16, i < 3);
  for (let i = 0; i < 9; i++) { const a = i * 0.7; limb([[rx + 1.5 * Math.cos(a), 0, rz + 1.5 * Math.sin(a)], [rx + 0.9 * Math.cos(a + 1.2), 1.1 + 0.5 * wild(i), rz + 0.9 * Math.sin(a + 1.2)], [rx + 1.6 * Math.cos(a + 2.6), 0.1, rz + 1.6 * Math.sin(a + 2.6)]], 0.3, 0.26, i % 3 === 0); }
  add('tronco', mergeGeometries(wood));
  add('raiz-viva', mergeGeometries(veins));

  // A arca, no nicho.
  const box = new Kit(), lid = new Group(), top = new Kit(), [cx, cz] = chest;
  box.box('movel', cx - 0.52, 0, cz - 1.1, cx + 0.52, 0.46, cz - 0.48);
  for (const x of [-0.36, 0.28]) box.box('gente-ouro', cx + x, 0, cz - 0.49, cx + x + 0.09, 0.47, cz - 0.45);
  lid.position.set(cx, 0.46, cz - 1.1);
  top.box('movel', -0.54, 0, 0, 0.54, 0.14, 0.64);
  for (const x of [-0.36, 0.28]) top.box('gente-ouro', x, -0.01, 0.03, x + 0.09, 0.16, 0.66);
  lid.add(...top.build());
  g.add(lid, ...box.build(), new Mesh(bare(new CylinderGeometry(0.9, 0.9, 0.02, 18).translate(cx, 0.01, cz - 0.8)), plain('escuro')));
  return { object: g, lid };
}
