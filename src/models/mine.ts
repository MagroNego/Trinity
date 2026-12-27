/** Uma mina a partir da grade dela: chão batido, paredes de rocha viva no fundo, beira baixa na frente, escoras, trilho e raízes. */
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, CylinderGeometry, Group, Mesh, MeshBasicMaterial, TubeGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Mine, Zone } from '../world/mina';
import { cluster } from './dragon';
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

export interface MineSpots { readonly pillars: readonly (readonly [i: number, j: number, r: number])[]; readonly props: readonly (readonly [i: number, j: number])[]; readonly rail: readonly (readonly [i: number, j: number])[]; readonly root: readonly [i: number, j: number]; readonly chest: readonly [i: number, j: number]; readonly plug: readonly [i: number, j: number]; readonly veins: readonly (readonly [i: number, j: number, size: number])[]; readonly chests: Readonly<Record<string, readonly [i: number, j: number]>> }
/** Uma parte que se abre depois: o que há lá dentro, e o que a tapa enquanto isso. */
export interface Part { inside: Group; plug: Group }
/** Tudo na grade da mina, com a origem no canto dela. `lids` são as tampas das arcas, e `parts`, o que só aparece quando se abre. */
export function mineWorks(burrow: Mine, { props, rail, root, chest, plug, veins, chests, pillars }: MineSpots): { object: Group; lids: Record<string, Group>; parts: Record<Zone, Part> } {
  const g = new Group(), k = new Kit(), add = (material: string, geometry: BufferGeometry, to: Group = g) => { const m = new Mesh(geometry, plain(material)); to.add(m); return m; };
  const parts = Object.fromEntries((['fundo', 'mina-parede', 'mina-veio'] as const).map((z) => [z, { inside: new Group(), plug: new Group() }])) as Record<Zone, Part>;
  const mesh = (all: number[]) => { const b = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(all), 3)); b.computeVertexNormals(); return b; };
  /** O chão e as paredes de cada parte, e a parede que tapa cada passagem escondida. */
  const lay = new Map<Zone | null, { floor: number[]; stone: number[]; kit: Kit }>(), cover = new Map<Zone, { stone: number[]; kit: Kit }>(), of = (z: Zone | null) => { let o = lay.get(z); if (!o) lay.set(z, (o = { floor: [], stone: [], kit: z ? new Kit() : k })); return o; };
  const lid0 = (z: Zone) => { let o = cover.get(z); if (!o) cover.set(z, (o = { stone: [], kit: new Kit() })); return o; };
  for (const [i, j] of burrow.digs()) {
    const zone = burrow.zone(i, j), here = of(zone);
    here.floor.push(i, 0, j, i, 0, j + 1, i + 1, 0, j + 1, i, 0, j, i + 1, 0, j + 1, i + 1, 0, j);
    /** Parede deste lado? A da própria parte, ou a que tapa a parte vizinha; a raiz tapa a descida, e ali não há pedra. */
    const wall = (a: number, b: number) => { if (!burrow.has(a, b)) return here; const next = burrow.zone(a, b); return next && next !== zone && next !== 'fundo' ? lid0(next) : null; };
    let w = wall(i, j - 1); if (w) rock(w.stone, 'x', j, i, WALL);
    if ((w = wall(i - 1, j))) rock(w.stone, 'z', i, j, WALL);
    // Na frente, só a beira: por ali a câmera olha.
    if ((w = wall(i, j + 1))) w.kit.box('pedra-mina', i, -0.5, j + 0.94, i + 1, LIP * (0.5 + 0.7 * wild(i * 7 + j)), j + 1.3);
    if ((w = wall(i + 1, j))) w.kit.box('pedra-mina', i + 0.94, -0.5, j, i + 1.3, LIP * (0.5 + 0.7 * wild(j * 5 + i)), j + 1);
  }
  for (const [z, { floor, stone }] of lay) { const to = z ? parts[z].inside : g; add('chao-mina', mesh(floor), to); add('pedra-mina', mesh(stone), to); }
  for (const [z, { stone, kit }] of cover) { add('pedra-mina', mesh(stone), parts[z].plug); const lip = kit.build(); if (lip.length) parts[z].plug.add(...lip); }
  // Na parede falsa, uma racha e um fio de cristal: quem olha, vê.
  for (const [x, z] of [[21, 23], [-46, 8]] as const) {
    const part = parts[x > 0 ? 'mina-parede' : 'mina-veio'].plug, line = [[0.42, 0.08, -0.6], [0.4, 0.6, -0.2], [0.42, 1.0, -0.42], [0.38, 1.45, 0.08], [0.36, 2.05, 0.36]] as const;
    add('escuro', mergeGeometries([bare(new TubeGeometry(new CatmullRomCurve3(line.map(([a, b, c]) => new Vector3(x + a, b, z + c))), 16, 0.05, 5)), bare(new TubeGeometry(new CatmullRomCurve3([new Vector3(x + 0.42, 0.98, z - 0.4), new Vector3(x + 0.42, 0.7, z + 0.2), new Vector3(x + 0.44, 0.25, z + 0.66)]), 10, 0.04, 5))]), part);
    add('adamantita', mergeGeometries([...cluster(0.42, 4, 5).map((o) => o.rotateZ(-0.9).translate(x + 0.36, 0.86, z - 0.3)), ...cluster(0.24, 9, 4).map((o) => o.rotateZ(-0.8).translate(x + 0.38, 0.34, z + 0.55))]), part);
  }
  // Trilho: dormentes e duas barras, trecho a trecho.
  for (let n = 0; n + 1 < rail.length; n++) {
    const [ax, az] = rail[n]!, [bx, bz] = rail[n + 1]!, long = Math.hypot(bx - ax, bz - az), turn = Math.atan2(-(bz - az), bx - ax);
    k.within(turn, ax, az, (b) => { for (let s = 0.2; s < long; s += 0.55) b.box('viga', s, 0.005, -0.58, s + 0.17, 0.045, 0.58); for (const z of [-0.34, 0.34]) b.box('ferragem', 0, 0.045, z - 0.03, long, 0.1, z + 0.03); });
  }
  // Escoras: dois esteios e a travessa, um pórtico em cada ponto.
  for (const [i, j] of props) {
    const side = burrow.has(i, j + 1) && burrow.has(i, j - 1) ? 'z' : 'x', deep = burrow.zone(i, j);
    (deep ? of(deep).kit : k).within(side === 'x' ? 0 : Math.PI / 2, i + 0.5, j + 0.5, (b) => { for (const x of [-1.32, 1.32]) b.box('viga', x - 0.13, 0, -0.13, x + 0.13, 2.05, 0.13); b.box('viga', -1.62, 2.05, -0.16, 1.62, 2.32, 0.16); });
  }
  // Uma vagoneta tombada e outra cheia de pedra.
  const cart = (x: number, z: number, turn: number, tip: number) => { const c = new Group(), q = new Kit(); q.box('tabua', -0.7, 0.32, -0.45, 0.7, 0.42, 0.45); for (const s of [-1, 1]) { q.box('tabua', -0.74, 0.32, s * 0.45 - 0.05, 0.74, 0.92, s * 0.45 + 0.05); q.box('tabua', s * 0.7 - 0.05, 0.32, -0.45, s * 0.7 + 0.05, 0.92, 0.45); q.box('ferragem', -0.78, 0.6, s * 0.51 - 0.02, 0.78, 0.68, s * 0.51 + 0.02); } for (const [a, b] of [[-0.45, -0.38], [0.45, -0.38], [-0.45, 0.38], [0.45, 0.38]] as const) q.box('ferragem', a - 0.16, 0, b - 0.05, a + 0.16, 0.32, b + 0.05); c.add(...q.build()); c.position.set(x, tip ? 0.42 : 0.06, z); c.rotation.set(0, turn, tip); g.add(c); return c; };
  cart(25.4, 34.8, 0.5, 1.35);
  const full = cart(6, 35.4, 1.3, 0);
  for (const [x, z, i] of [[-0.3, 0, 3], [0.25, 0.1, 5]] as const) { const r = rocks(i, 0.3, 1); r.position.set(x, 0.75, z); full.add(r); }
  for (const [x, z, s, i] of [[9.6, 2.4, 0.9, 2], [-1.6, 9.6, 0.8, 6], [27, 29.4, 0.5, 8], [1.4, 36.4, 0.5, 9], [12, 11.4, 0.45, 10], [41.4, 35.2, 0.5, 12]] as const) { const o = rocks(i, s, 3); o.position.set(x, 0, z); g.add(o); }
  // Pilares de rocha no ninho: é neles que ele bate a cabeça.
  for (const [n, [x, z]] of pillars.entries()) for (const [y, s] of [[0, 1.75], [1.2, 1.45], [2.3, 1.1]] as const) { const o = rocks(n * 3 + Math.round(y * 5), s, 2); o.position.set(x + 0.1 * Math.sin(y * 7 + n), y, z); parts.fundo.inside.add(o); }
  // O veio: cachos de cristal rente às paredes.
  add('adamantita', mergeGeometries(veins.flatMap(([x, z, size], n) => cluster(size, n * 1.9, 7).map((o) => o.translate(x, 0, z)))), parts.fundo.inside);

  // As raízes: descem pelas paredes da última sala, juntam-se num nó e saem todas para o mesmo lado.
  const wood: BufferGeometry[] = [], sap: BufferGeometry[] = [], limb = (points: readonly (readonly [number, number, number])[], r0: number, r1: number, vein = false) => {
    const curve = new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z))), N = 26, S = 8, t = new TubeGeometry(curve, N, 1, S), p = t.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const f = Math.floor(i / (S + 1)) / N, c = curve.getPoint(f), r = (r0 + (r1 - r0) * f) * (1 + 0.16 * Math.sin(f * 19 + r0 * 40)); p.setXYZ(i, c.x + (p.getX(i) - c.x) * r, c.y + (p.getY(i) - c.y) * r, c.z + (p.getZ(i) - c.z) * r); }
    t.computeVertexNormals();
    wood.push(bare(t));
    if (vein) sap.push(bare(new TubeGeometry(new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x + 0.05, y + (r0 + r1) * 0.48, z + 0.05))), 24, 0.045, 5)));
  };
  const [rx, rz] = [root[0], root[1] - 1.6];
  for (const [i, from] of ([[-3.8, 2.2, 0.2], [0.4, 2.3, 0.1], [4.6, 2.3, 0.1], [9.4, 2.2, 0.2], [-3.9, 2.1, 5], [13.6, 1.8, 1.4]] as const).entries()) limb([from, [(from[0] + rx) / 2, 1.1 + 0.4 * wild(i), (from[2] + rz) / 2 + 0.3], [rx + 0.8 * Math.cos(i), 0.5, rz + 0.8 * Math.sin(i)]], 0.34, 0.46, i % 2 === 0);
  for (const [i, to] of ([[-1.4, 13.8], [0.8, 14.9], [3.4, 14.8], [-3.2, 12.6], [5.6, 14.9]] as const).entries()) limb([[rx, 0.6, rz], [rx + (to[0] - rx) * 0.3 + Math.sin(i * 2), 0.42, rz + 3], [rx + (to[0] - rx) * 0.7 - Math.sin(i), 0.2, rz + 7.5], [to[0], 0.02, to[1]]], 0.52 - 0.05 * i, 0.16, i < 3);
  for (let i = 0; i < 9; i++) { const a = i * 0.7; limb([[rx + 1.5 * Math.cos(a), 0, rz + 1.5 * Math.sin(a)], [rx + 0.9 * Math.cos(a + 1.2), 1.1 + 0.5 * wild(i), rz + 0.9 * Math.sin(a + 1.2)], [rx + 1.6 * Math.cos(a + 2.6), 0.1, rz + 1.6 * Math.sin(a + 2.6)]], 0.3, 0.26, i % 3 === 0); }
  add('tronco', mergeGeometries(wood));
  add('raiz-viva', mergeGeometries(sap));

  // A raiz que tapava a descida: um novelo de lado a lado do corredor.
  const [px, pz] = plug, knot: BufferGeometry[] = [];
  for (let i = 0; i < 9; i++) { const a = -1.9 + (i % 5) * 0.95, b = 1.9 - ((i * 3) % 5) * 0.9, c = new CatmullRomCurve3([new Vector3(px + 0.5 * wild(i), 0.05 + 0.25 * i, pz + a), new Vector3(px - 0.5 + wild(i + 9), 0.4 + 1.5 * wild(i + 3), pz), new Vector3(px + 0.4 * wild(i + 5), 0.1 + 0.22 * ((i * 5) % 9), pz + b)]); knot.push(bare(new TubeGeometry(c, 14, 0.16 + 0.12 * wild(i + 2), 7))); }
  add('tronco', mergeGeometries(knot), parts.fundo.plug);

  // As arcas: a do nicho, e as que se acham.
  const lids: Record<string, Group> = {}, box = (id: string, [cx, cz]: readonly [number, number], to: Group, wood: string, metal: string) => {
    const base = new Kit(), top = new Kit(), lid = new Group();
    base.box(wood, cx - 0.52, 0, cz - 1.1, cx + 0.52, 0.46, cz - 0.48);
    for (const x of [-0.36, 0.28]) base.box(metal, cx + x, 0, cz - 0.49, cx + x + 0.09, 0.47, cz - 0.45);
    lid.position.set(cx, 0.46, cz - 1.1);
    top.box(wood, -0.54, 0, 0, 0.54, 0.14, 0.64);
    for (const x of [-0.36, 0.28]) top.box(metal, x, -0.01, 0.03, x + 0.09, 0.16, 0.66);
    lid.add(...top.build());
    to.add(lid, ...base.build(), new Mesh(bare(new CylinderGeometry(0.9, 0.9, 0.02, 18).translate(cx, 0.01, cz - 0.8)), plain('escuro')));
    lids[id] = lid;
  };
  box('mina', chest, g, 'movel', 'gente-ouro');
  // As de baixo têm o ferro trocado por cristal.
  for (const [id, at] of Object.entries(chests)) box(id, at, parts[id === 'mina-ninho' ? 'fundo' : (id as Zone)].inside, 'movel', id === 'mina-parede' ? 'gente-ouro' : 'adamantita');
  for (const [z, { kit }] of lay) (z ? parts[z].inside : g).add(...kit.build());
  g.add(...Object.values(parts).flatMap((p) => [p.inside, p.plug]));
  return { object: g, lids, parts };
}
