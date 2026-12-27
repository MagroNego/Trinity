/**
 * Da escultura do dragão (GLB com uma malha e uma textura) para `assets/models/dragao.glb`: menos triângulos, um material por parte do corpo e a quem cada ponto obedece no esqueleto.
 * Uso: node tools/rig-dragon.mjs <escultura.glb>. Precisa do ffmpeg, só para ler a cor da textura. De onde veio a escultura está em assets/CREDITOS.md.
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { MeshoptSimplifier } from 'meshoptimizer';

/** Lê a escultura e devolve as posições já na medida do jogo: z para a frente, y para cima, chão em zero, 7.75 unidades de ponta a ponta. */
const SCALE = 7.75;
async function read(file) {
  const d = await new NodeIO().read(file), p = d.getRoot().listMeshes()[0].listPrimitives()[0], a = p.getAttribute('POSITION').getArray(), n = p.getAttribute('NORMAL').getArray(), uv = p.getAttribute('TEXCOORD_0').getArray(), index = p.getIndices().getArray();
  const pos = new Float32Array(a.length), nor = new Float32Array(a.length);
  let low = Infinity; for (let i = 1; i < a.length; i += 3) low = Math.min(low, a[i]);
  for (let i = 0; i < a.length; i += 3) { pos[i] = -a[i + 2] * SCALE; pos[i + 1] = (a[i + 1] - low) * SCALE; pos[i + 2] = a[i] * SCALE; nor[i] = -n[i + 2]; nor[i + 1] = n[i + 1]; nor[i + 2] = n[i]; }
  return { pos, nor, uv, index, image: d.getRoot().listTextures()[0].getImage() };
}

const COLOR = join(tmpdir(), 'dragao-cor.jpg'), OUT = fileURLToPath(new URL('../assets/models/dragao.glb', import.meta.url));
await MeshoptSimplifier.ready;
const { pos, nor, uv, index, image } = await read(process.argv[2]);
writeFileSync(COLOR, image); const N = 512, rgb = execFileSync('ffmpeg', ['-v', 'error', '-i', COLOR, '-vf', `scale=${N}:${N}:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 26 });
for (let i = 2; i < pos.length; i += 3) pos[i] -= 0.95;
// solda por posição
const key = new Map(), at = new Uint32Array(pos.length / 3), P = [], M = [], C = [];
for (let i = 0; i < at.length; i++) { const k = `${Math.round(pos[i * 3] * 2e3)},${Math.round(pos[i * 3 + 1] * 2e3)},${Math.round(pos[i * 3 + 2] * 2e3)}`; let v = key.get(k); if (v === undefined) { key.set(k, (v = P.length / 3)); P.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); M.push(0, 0, 0); C.push(0, 0, 0, 0); } at[i] = v; for (let c = 0; c < 3; c++) M[v * 3 + c] += nor[i * 3 + c]; const px = (Math.min(N - 1, Math.floor(uv[i * 2 + 1] * N)) * N + Math.min(N - 1, Math.floor(uv[i * 2] * N))) * 3; for (let c = 0; c < 3; c++) C[v * 4 + c] += rgb[px + c]; C[v * 4 + 3]++; }
let idx = new Uint32Array(index.length); for (let i = 0; i < index.length; i++) idx[i] = at[index[i]];
idx = idx.filter((_, i, a) => { const t = i - (i % 3); return a[t] !== a[t + 1] && a[t + 1] !== a[t + 2] && a[t] !== a[t + 2]; });
const [low, err] = MeshoptSimplifier.simplify(idx, new Float32Array(P), 3, 20000 * 3, 0.02); idx = low;
const n = P.length / 3, V = (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
// as juntas, medidas na planta (z já com o meio do corpo em zero)
const S = [[0.75, 2.65, 0.8], [2.05, 3.1, 0.15], [2.75, 0.2, 1.05]], H = [[0.55, 1.75, -0.4], [0.8, 1.15, 0], [0.85, 0.62, -0.7], [0.85, 0.08, -0.4]], side = (p, s) => [p[0] * s, p[1], p[2]];
const BONES = [
  ['chest', [0, 2.35, 0.1], [0, 2.75, 1.0], 0.75], ['hips', [0, 2.0, -0.75], [0, 2.3, -0.1], 0.6], ['neck', [0, 2.95, 1.15], [0, 3.6, 1.8], 0.45], ['head', [0, 3.65, 2.0], [0, 3.15, 2.85], 0.6],
  ['tail0', [0, 1.7, -1.05], [0.05, 1.35, -2.25], 0.4], ['tail1', [0.05, 1.35, -2.25], [0.4, 1.05, -3.35], 0.35], ['tail2', [0.4, 1.05, -3.35], [2.02, 1.27, -4.83], 0.35],
  ...[1, -1].flatMap((s) => [[`upper${s}`, side(S[0], s), side(S[1], s), 0.45], [`fore${s}`, side(S[1], s), side(S[2], s), 0.4], [`hand${s}`, side([2.75, 0.12, 0.95], s), side([2.8, 0.05, 1.3], s), 0.5], [`thigh${s}`, side(H[0], s), side(H[1], s), 0.4], [`shin${s}`, side(H[1], s), side(H[2], s), 0.3], [`hock${s}`, side(H[2], s), side(H[3], s), 0.25], [`foot${s}`, side(H[3], s), side([0.92, 0.05, -0.1], s), 0.3]]),
];
const seg = (p, a, b) => { const d = b.map((v, i) => v - a[i]), t = Math.min(1, Math.max(0, d.reduce((s, v, i) => s + v * (p[i] - a[i]), 0) / d.reduce((s, v) => s + v * v, 0))); return Math.hypot(...p.map((v, i) => v - a[i] - d[i] * t)); };
// vizinhos
const used = new Uint8Array(n), near = Array.from({ length: n }, () => new Map());
for (let i = 0; i < idx.length; i += 3) for (let k = 0; k < 3; k++) { const a = idx[i + k], b = idx[i + ((k + 1) % 3)], d = Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]); near[a].set(b, d); near[b].set(a, d); used[a] = 1; }
const dist = BONES.map(([, a, b]) => Float32Array.from({ length: n }, (_, i) => (used[i] ? seg(V(i), a, b) : 99)));
const seeds = BONES.map(() => []);
for (let i = 0; i < n; i++) if (used[i]) { let best = 0; for (let b = 1; b < BONES.length; b++) if (dist[b][i] / BONES[b][3] < dist[best][i] / BONES[best][3]) best = b; if (dist[best][i] < BONES[best][3]) seeds[best].push(i); }
const geo = seeds.map((from, b) => { const g = new Float32Array(n).fill(9); const heap = from.map((i) => [0, i]); for (const i of from) g[i] = 0; const buckets = Array.from({ length: 400 }, () => []); buckets[0] = from.slice(); for (let k = 0; k < 400; k++) for (const i of buckets[k]) { if (g[i] < k * 0.02 - 0.0201) continue; for (const [j, d] of near[i]) { const v = g[i] + d; if (v < g[j] - 1e-6) { g[j] = v; const c = Math.min(399, Math.floor(v / 0.02)); buckets[Math.max(c, k)].push(j); } } } return g; });
const joints = new Uint8Array(n * 4), weights = new Float32Array(n * 4), own = new Uint8Array(n);
for (let i = 0; i < n; i++) if (used[i]) { const w = geo.map((g, b) => [b, 1 / (g[i] + 0.1) ** 3]).sort((x, y) => y[1] - x[1]).slice(0, 4), sum = w.reduce((s, x) => s + x[1], 0); own[i] = w[0][0]; w.forEach(([b, v], k) => { joints[i * 4 + k] = b; weights[i * 4 + k] = v / sum; }); }
// alisa os pesos um pouco, para a pele dobrar sem quina
for (let pass = 0; pass < 3; pass++) { const all = Array.from({ length: n }, () => new Map()); for (let i = 0; i < n; i++) if (used[i]) { const add = (j, f) => { for (let k = 0; k < 4; k++) if (weights[j * 4 + k]) all[i].set(joints[j * 4 + k], (all[i].get(joints[j * 4 + k]) ?? 0) + weights[j * 4 + k] * f); }; add(i, 1); for (const j of near[i].keys()) add(j, 1 / near[i].size); } for (let i = 0; i < n; i++) if (used[i]) { const w = [...all[i]].sort((x, y) => y[1] - x[1]).slice(0, 4), sum = w.reduce((s, x) => s + x[1], 0); for (let k = 0; k < 4; k++) { joints[i * 4 + k] = w[k]?.[0] ?? 0; weights[i * 4 + k] = (w[k]?.[1] ?? 0) / sum; } } }
// a mandíbula: o que fica embaixo da linha da boca obedece a uma junta só dela
BONES.push(['jaw', [0, 3.25, 2.3], [0, 2.98, 2.85], 0.2]); const J = BONES.length - 1;
for (let i = 0; i < n; i++) if (used[i] && own[i] === 3 && P[i * 3 + 2] > 2.28) { const line = 3.27 - 0.42 * (P[i * 3 + 2] - 2.3), t = Math.min(1, Math.max(0, (line - P[i * 3 + 1]) / 0.05 + 0.5)) * Math.min(1, (P[i * 3 + 2] - 2.28) / 0.12); if (t <= 0) continue; const w = [[J, t], ...[0, 1, 2].map((k) => [joints[i * 4 + k], weights[i * 4 + k] * (1 - t)])], sum = w.reduce((x, y) => x + y[1], 0); w.forEach(([b, v], k) => { joints[i * 4 + k] = b; weights[i * 4 + k] = v / sum; }); }
// de que é feita cada face: a cor da escultura diz o que é vela, e a parte do corpo diz o resto
const name = (b) => BONES[b][0], parts = new Map();
for (let i = 0; i < idx.length; i += 3) { const t = [idx[i], idx[i + 1], idx[i + 2]], c = [0, 1, 2].map((k) => t.reduce((s, v) => s + C[v * 4 + k] / C[v * 4 + 3], 0) / 3), lum = (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255, red = (c[0] - c[1]) / (c[0] + 1), who = name(own[t[0]]), p = [0, 1, 2].map((k) => t.reduce((s, v) => s + P[v * 3 + k], 0) / 3);
  const arm = /upper|fore|hand/.test(who), limbs = BONES.filter(([b]) => /upper|fore|hand/.test(b)).map(([, x, y]) => seg(p, x, y)), off = Math.min(...limbs), m = (arm && off > (p[1] < 0.55 ? 0.5 : 0.3)) || (/chest|hips/.test(who) && Math.abs(p[0]) > 0.62 && red > 0.2) || (red > 0.3 && arm) ? 'dragao-asa' : who === 'head' && Math.abs(p[0]) > 0.26 && p[2] < 2.42 ? 'dragao-chifre' : arm ? 'dragao-braco' : lum < 0.27 && /chest|neck|hips/.test(who) ? 'dragao-ventre' : 'dragao-escama';
  (parts.get(m) ?? parts.set(m, []).get(m)).push(...t); }
const doc = new Document(), buf = doc.createBuffer(), mesh = doc.createMesh('dragao'); let bytes = 0;
for (const [m, tri] of parts) { const map = new Map(), order = [], ix = Uint16Array.from(tri, (v) => { let k = map.get(v); if (k === undefined) { map.set(v, (k = order.length)); order.push(v); } return k; }), pick = (T, size, f) => { const a = new T(order.length * size); order.forEach((v, i) => { const r = f(v); for (let k = 0; k < size; k++) a[i * size + k] = r[k]; }); return a; };
  const acc = (type, array, norm = false) => doc.createAccessor().setType(type).setArray(array).setNormalized(norm).setBuffer(buf);
  const prim = doc.createPrimitive().setMaterial(doc.createMaterial(m)).setIndices(acc('SCALAR', ix)).setAttribute('POSITION', acc('VEC3', pick(Float32Array, 3, V))).setAttribute('NORMAL', acc('VEC3', pick(Int8Array, 3, (v) => { const l = Math.hypot(M[v * 3], M[v * 3 + 1], M[v * 3 + 2]) || 1; return [0, 1, 2].map((k) => Math.round((M[v * 3 + k] / l) * 127)); }), true))
    .setAttribute('JOINTS_0', acc('VEC4', pick(Uint8Array, 4, (v) => joints.subarray(v * 4, v * 4 + 4)))).setAttribute('WEIGHTS_0', acc('VEC4', pick(Uint8Array, 4, (v) => { const w = [...weights.subarray(v * 4, v * 4 + 4)].map((x) => Math.round(x * 255)); w[0] += 255 - w.reduce((s, x) => s + x, 0); return w; }), true));
  mesh.addPrimitive(prim); console.log(m, tri.length / 3, 'faces', order.length, 'pontos'); }
doc.createScene().addChild(doc.createNode('dragao').setMesh(mesh)); mesh.setExtras({ bones: BONES.map((b) => b[0]) });
doc.createExtension(KHRMeshQuantization).setRequired(true);
const out = await new NodeIO().registerExtensions([KHRMeshQuantization]).writeBinary(doc); writeFileSync(OUT, out); console.log('faces', idx.length / 3, 'erro', err.toFixed(4), (out.length / 1024).toFixed(0), 'KB', seeds.map((s, b) => `${name(b)}:${s.length}`).join(' '));
