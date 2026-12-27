/** O Pomar Suspenso: ilhas de terra arrancada, com raízes penduradas, pontes de tábua e pedras que andam no ar. Nas medidas da tela dele. */
import { BufferAttribute, BufferGeometry, BoxGeometry, CatmullRomCurve3, CylinderGeometry, Group, Mesh, MeshBasicMaterial, type Object3D, PlaneGeometry, SphereGeometry, TubeGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from '../engine';
import { haze } from '../world/land';
import { edgeOf, type IsleDef, ORCHARD, pomar, SLAB, SPAN } from '../world/pomar';
import { chestBox } from './countryside';
import { Kit } from './kit';

export const ORCHARD_MATERIALS: Record<string, AsciiMaterialDef> = {
  'terra-solta': { glyphs: '.:;=+xosS8#', color: '#a5806a', ink: [0.12, 0.98], gamma: 1.2, variety: 0.8, fill: 0.3, shade: 1, contour: 0.6, crease: 0.35, pattern: { kind: 'stones', size: [0.8, 0.42], strength: 0.6, relief: 0.8, grain: 0.5, tint: '#6a5566' } },
  // A copa: laje cinza-rosada, uma peça por pedra, para se ver onde uma acaba e a outra começa.
  'laje-copa': { glyphs: '.,:;=+xos', color: '#a3929b', ink: [0.1, 0.9], gamma: 1.5, variety: 0.55, fill: 0.32, shade: 1, contour: 1, crease: 0.9, detail: { size: [1.15, 1.15, 1.15], strength: 0.55 } },
  cesto: { glyphs: '=x#', color: '#b98a55', ink: [0.36, 1], variety: 0.1, contour: 1, crease: 0.4 },
  'fruta-pomar': { glyphs: 'o08', color: '#d4503c', core: '#ffb48f', ink: [0.5, 1], variety: 0.2, contour: 0.8, crease: 0, glow: 0.25 },
  // Nuvem é tom: letra só na crista que pega sol. Com letra em tudo, virava uma parede de sinais iguais.
  'mar-nuvem': { glyphs: ' .:~', color: '#b697a6', ink: [0.34, 1], gamma: 2.4, variety: 0.2, fill: 0.86, shade: 0.4, contour: 0, crease: 0, detail: { size: [1.7, 1.1, 1.7], strength: 0.34, flow: [0.05, 0, 0.02] } },
};
const plain = (name: string) => Object.assign(new MeshBasicMaterial(), { name });
const bare = (g: BufferGeometry) => { const n = (g.index ? g.toNonIndexed() : g).deleteAttribute('uv') as BufferGeometry; n.clearGroups(); return n; };
const wild = (n: number) => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };
const mesh = (all: number[], name: string) => { const b = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(all), 3)); b.computeVertexNormals(); return new Mesh(b, plain(name)); };
/** Da tela para os eixos do modelo, que já sai virado: x é `u`, z é `v`. */
const N = 56;

/** Uma ilha, com a origem no meio do chão dela. */
function isle(def: IsleDef): Group {
  const g = new Group(), top: number[] = [], rock: number[] = [], roots: BufferGeometry[] = [], deep = def.r * 0.95 + 0.8, seed = def.at[0] * 3.1 + def.at[1];
  const ring = (k: number, a: number) => {
    // De cima para baixo a terra estreita, com barrigas e reentrâncias; a ponta sai do meio.
    const f = k / 6, r = edgeOf(def, a) * (1 - f) ** 0.62 * (1 + 0.24 * (haze(Math.cos(a) * 2.2 + seed, f * 3 + Math.sin(a) * 2.2, 3) - 0.5) * (f > 0 ? 1 : 0)), y = -deep * f - (f > 0 ? 0.3 * haze(a * 2, f * 5, 7) : 0);
    return new Vector3(Math.cos(a) * r + 0.35 * f * Math.sin(seed), y, Math.sin(a) * r);
  };
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, b = ((i + 1) / N) * Math.PI * 2;
    top.push(0, 0, 0, ...ring(0, b), ...ring(0, a));
    for (let k = 0; k < 6; k++) rock.push(...ring(k, a), ...ring(k, b), ...ring(k + 1, b), ...ring(k, a), ...ring(k + 1, b), ...ring(k + 1, a));
  }
  // Raízes que ficaram no ar.
  for (let i = 0; i < Math.round(def.r * 2.4); i++) {
    const a = wild(seed + i) * Math.PI, p = ring(1 + (i % 3), a), l = 0.7 + 1.7 * wild(seed + i * 3), out = new Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(0.3 * wild(i + seed));
    roots.push(bare(new TubeGeometry(new CatmullRomCurve3([p.clone().multiplyScalar(0.96), p.clone().add(out).setY(p.y - l * 0.5), p.clone().add(out.clone().multiplyScalar(0.4 + 1.4 * wild(i * 7))).setY(p.y - l)]), 7, 0.035 + 0.03 * wild(i), 5)));
  }
  g.add(mesh(top, 'grama-outono'), mesh(rock, 'terra-solta'), new Mesh(mergeGeometries(roots), plain('tronco')));
  return g;
}

/** Uma laje solta: prisma de seis lados, terra e raiz por baixo, um tufo ou dois na beira. A racha só aparece quando ela vai cair. */
function slab(n: number): { group: Group; crack: Mesh } {
  const R = ORCHARD.crown.gap / Math.sqrt(3) - 0.06, group = new Group(), lumps: BufferGeometry[] = [], tufts: BufferGeometry[] = [], cracks: BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) { const a = wild(n * 5 + i) * 6.28, far = R * 0.5 * wild(n + i * 3), r = 0.5 + 0.7 * wild(n * 3 + i); lumps.push(bare(new SphereGeometry(r, 7, 5).scale(1, 0.9, 1)).translate(Math.cos(a) * far, -0.7 - 0.4 * r, Math.sin(a) * far)); }
  for (let i = 0; i < 9; i++) { const k = Math.floor(wild(n * 11 + i) * 6), a = (k * Math.PI) / 3 + 0.5 + 0.35 * (wild(n + i) - 0.5), far = R * 0.84; tufts.push(bare(new SphereGeometry(0.13 + 0.12 * wild(i + n * 2), 6, 4).scale(1.3, 0.7, 1)).translate(Math.sin(a) * far, 0.03, Math.cos(a) * far)); }
  for (let i = 0; i < 5; i++) {
    let a = (i / 5) * 6.28 + wild(n + i), x = 0, z = 0;
    for (let q = 0; q < 4; q++) { const l = 0.55; a += 1.1 * (wild(n * 13 + i * 4 + q) - 0.5); cracks.push(bare(new BoxGeometry(0.11 - 0.018 * q, 0.02, l + 0.08).rotateY(a)).translate(x + (Math.sin(a) * l) / 2, 0.012, z + (Math.cos(a) * l) / 2)); x += Math.sin(a) * l; z += Math.cos(a) * l; }
  }
  const crack = new Mesh(mergeGeometries(cracks), plain('escuro'));
  crack.visible = false;
  // O chão pisado é a face de cima, na altura zero.
  group.add(new Mesh(bare(new CylinderGeometry(R, R * 0.93, 0.62, 6)).translate(0, -0.31, 0), plain('laje-copa')), new Mesh(mergeGeometries(lumps), plain('terra-solta')), new Mesh(mergeGeometries(tufts), plain('grama-outono')), crack);
  return { group, crack };
}
/** Um cesto de vime mais alto que gente, cheio até a boca. */
function basket(r: number, n: number): Mesh[] {
  const h = r * 1.25, hoops = [0.12, 0.5, 0.9].map((k) => bare(new CylinderGeometry(r * (0.82 + 0.2 * k) + 0.05, r * (0.82 + 0.2 * k) + 0.05, 0.1, 20)).translate(0, h * k, 0)), ribs = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 6.28; return bare(new CylinderGeometry(0.04, 0.04, h, 5)).translate(Math.cos(a) * r * 0.95, h / 2, Math.sin(a) * r * 0.95); });
  const fruit = Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, far = r * 0.82 * Math.sqrt((i + 0.5) / 16); return bare(new SphereGeometry(r * (0.2 + 0.05 * wild(n + i)), 9, 7)).translate(Math.cos(a) * far, h + r * 0.16 * (1 - far / r), Math.sin(a) * far); });
  return [new Mesh(mergeGeometries([bare(new CylinderGeometry(r, r * 0.82, h, 20)).translate(0, h / 2, 0), ...hoops, ...ribs]), plain('cesto')), new Mesh(mergeGeometries(fruit), plain('fruta-pomar'))];
}

export interface OrchardWorks {
  object: Group; /** Cada pedra que anda, na ordem de `pomar.drifts`. */ drifts: Group[];
  /** As tampas das arcas de cima, pelo nome. */ lids: Record<string, Object3D>;
  /** Põe lajes, nós e pontes de raiz como as regras dizem. */ pose(time: number, dt: number): void;
}
export function orchardWorks(): OrchardWorks {
  const object = new Group();
  for (const def of ORCHARD.isles) { const o = isle(def); o.position.set(def.at[0], def.y, def.at[1]); object.add(o); }
  // As pontes: tábuas soltas entre duas cordas, que cedem no meio. As partidas acabam com tábuas penduradas.
  for (const s of pomar.spans) {
    if (s.knot) continue;
    const du = s.to[0] - s.from[0], dv = s.to[1] - s.from[1], l = Math.hypot(du, dv), k = new Kit(), steps = Math.round(l / 0.24), turn = Math.atan2(-dv, du);
    k.within(turn, s.from[0], s.from[1], (b) => {
      for (let i = 0; i < steps; i++) { const f = (i + 0.5) / steps, y = s.y0 + (s.y1 - s.y0) * f, x = f * l, skew = 0.1 * (wild(i * 3 + l) - 0.5); b.box(i % 4 === 1 ? 'viga' : 'tabua', x - 0.1, y - 0.07, -SPAN + skew, x + 0.1, y - 0.005, SPAN + skew); }
      for (const z of [-SPAN, SPAN]) for (let i = 0; i <= 4; i++) { const f = i / 4, y = s.y0 + (s.y1 - s.y0) * f; b.box('viga', f * l - 0.05, y - 0.25, z - 0.05, f * l + 0.05, y + 0.72, z + 0.05); if (i < 4) for (let q = 0; q < 5; q++) { const h = (i + q / 5) / 4, yy = s.y0 + (s.y1 - s.y0) * h + 0.62 - 0.12 * Math.sin((q + 0.5) / 5 * Math.PI); b.box('linho', h * l, yy, z - 0.025, h * l + l / 20 + 0.02, yy + 0.05, z + 0.025); } }
    });
    object.add(...k.build());
  }
  // As pedras que andam: um caco de chão com a luz do dom por baixo.
  const drifts = pomar.drifts.map((d, i) => {
    const g = isle({ id: `pedra-${i}`, at: [d.from[0], d.from[1]], r: d.r, y: d.y }), glow = new Mesh(bare(new SphereGeometry(d.r * 0.42, 10, 7).scale(1, 0.6, 1).translate(0, -d.r * 0.95 - 0.75, 0)), plain('raiz-viva'));
    g.add(glow);
    object.add(g);
    return g;
  });
  ORCHARD.baskets.forEach(([u, v, r], i) => { const g = new Group().add(...basket(r, i * 17)), p = pomar.at(u, v); g.position.set(u, pomar.floor(p.x, p.z), v); object.add(g); });
  const lids: Record<string, Object3D> = {};
  for (const [id, [u, v]] of Object.entries(ORCHARD.chests)) { const { object: box, lid } = chestBox(), p = pomar.at(u, v); box.position.set(u, pomar.floor(p.x, p.z), v - 0.8); object.add(box); lids[id] = lid; }
  // As lajes da copa.
  const { crown } = ORCHARD, slabs = pomar.slabs.map((s, i) => { const o = slab(i * 3 + 1); o.group.position.set(s.u, crown.y, s.v); object.add(o.group); return o; });
  // Uma raiz grossa enrolada na beira; partida, ela se estende até a outra ilha, e vira ponte.
  const roots = pomar.spans.filter((s) => s.knot).map((s) => {
    const [ku, kv] = ORCHARD.knots[s.knot as keyof typeof ORCHARD.knots], du = s.to[0] - s.from[0], dv = s.to[1] - s.from[1], l = Math.hypot(du, dv), coil: BufferGeometry[] = [], strands: BufferGeometry[] = [];
    for (let k = 0; k < 3; k++) coil.push(bare(new TubeGeometry(new CatmullRomCurve3(Array.from({ length: 26 }, (_, i) => { const a = i * 0.62 + k * 2.1, r = 0.62 - 0.012 * i; return new Vector3(Math.cos(a) * r * 0.75, 0.12 + 0.045 * i + 0.1 * Math.sin(a * 1.7 + k), Math.sin(a) * r); })), 60, 0.1, 6)));
    for (let k = 0; k < 9; k++) { const off = (k - 4) * (SPAN / 4.4); strands.push(bare(new TubeGeometry(new CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => new Vector3((i / 8) * l, (s.y1 - s.y0) * (i / 8) - 0.12 + 0.06 * Math.sin(i * 1.9 + k), off + 0.13 * Math.sin(i * 1.3 + k * 2.2)))), 26, 0.1 + 0.03 * wild(k), 6))); }
    const knot = new Group().add(new Mesh(mergeGeometries(coil), plain('tronco')), new Mesh(bare(new SphereGeometry(0.27, 12, 9)).translate(0, 1.42, 0), plain('raiz-viva'))), way = new Group().add(new Mesh(mergeGeometries(strands), plain('tronco'))), p = pomar.at(ku, kv);
    knot.position.set(ku, pomar.floor(p.x, p.z), kv);
    way.position.set(s.from[0], s.y0, s.from[1]);
    way.rotation.y = Math.atan2(-dv, du);
    object.add(knot, way);
    return { id: s.knot!, knot, way, out: 0 };
  });
  return {
    object, drifts, lids,
    pose(time, dt) {
      pomar.slabs.forEach((s, i) => {
        const { group, crack } = slabs[i]!, k = Math.min(1, s.t / SLAB.rise), shake = s.state === 'racha' ? 0.05 : 0;
        group.visible = s.state !== 'fora' || s.t < 2.2;
        crack.visible = s.state === 'racha' || s.state === 'fora';
        // Cada uma respira no seu tempo; rachada, treme; solta, cai girando; e volta de baixo, assentando.
        const y = s.state === 'fora' ? -5.5 * s.t * s.t : s.state === 'volta' ? -7 * (1 - k) ** 3 : 0.035 * Math.sin(time * 0.9 + i * 1.7) - (s.state === 'racha' ? 0.12 * (s.t / SLAB.crack) : 0);
        group.position.set(s.u + shake * Math.sin(time * 61 + i), crown.y + y, s.v + shake * Math.cos(time * 53 + i));
        group.rotation.set(s.state === 'fora' ? 0.32 * s.t * (i % 2 ? 1 : -1) : 0, 0, s.state === 'fora' ? 0.24 * s.t * (i % 3 ? 1 : -1) : 0);
      });
      for (const r of roots) { const open = pomar.broken.has(r.id); r.out = open ? (dt === 0 ? 1 : Math.min(1, r.out + dt * 1.1)) : 0; r.knot.visible = !open; r.way.visible = open; r.way.scale.x = Math.max(0.02, r.out * r.out * (3 - 2 * r.out)); }
    },
  };
}

/** Lado de um pedaço do mar de nuvens. O fundo é o mesmo pedaço repetido, e anda de pedaço em pedaço atrás da câmera. */
export const HEAP = 40;
export function cloudSea(): Group {
  const g = new Group(), puffs: BufferGeometry[] = [];
  for (let i = 0; i < 46; i++) {
    // Cada monte é um cacho: um corpo achatado e lóbulos menores em volta e por cima dele.
    const r = 1.9 + 3 * wild(i * 3 + 5) ** 2, x = HEAP * (wild(i * 3 + 11) - 0.5), z = HEAP * (wild(i * 3 + 12) - 0.5), y = 1.5 * wild(i + 77) - 0.6, lobe = (dx: number, dy: number, dz: number, size: number) => puffs.push(bare(new SphereGeometry(1, 14, 10).scale(size * 1.25, size * 0.82, size * 1.1)).translate(x + dx, y + dy, z + dz));
    lobe(0, 0, 0, r);
    for (let q = 0; q < 6; q++) { const a = (q / 6) * 6.28 + wild(i * 7 + q), far = r * (0.75 + 0.4 * wild(i * 5 + q)); lobe(Math.cos(a) * far * 1.2, r * (0.1 + 0.45 * wild(i * 11 + q)), Math.sin(a) * far, r * (0.34 + 0.24 * wild(i * 13 + q))); }
  }
  // Por baixo dos montes, uma camada rasa: entre uma nuvem e outra se vê mais nuvem, e não um buraco preto.
  const haze = new PlaneGeometry(HEAP, HEAP, 20, 20).rotateX(-Math.PI / 2), at = haze.getAttribute('position');
  for (let i = 0; i < at.count; i++) { const x = (at.getX(i) / HEAP) * Math.PI * 2, z = (at.getZ(i) / HEAP) * Math.PI * 2; at.setY(i, -2.4 + 0.9 * Math.sin(x * 2 + Math.sin(z)) * Math.cos(z * 3) + 0.6 * Math.sin(z * 2 + 1)); }
  haze.computeVertexNormals();
  puffs.push(bare(haze));
  const piece = new Mesh(mergeGeometries(puffs), plain('mar-nuvem'));
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const p = piece.clone(); p.position.set(i * HEAP, 0, j * HEAP); g.add(p); }
  return g;
}
