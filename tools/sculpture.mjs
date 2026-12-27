/**
 * O que toda escultura do jogo passa antes de virar bicho: ler, soldar, tirar triângulos, saber a cor de cada ponto, alisar os pesos das juntas e gravar um arquivo leve, sem textura, com
 * um material por parte do corpo. Quem são as juntas e do que é feita cada parte, cada bicho diz no arquivo dele (`rig-*.mjs`). Precisa do ffmpeg, só para ler a cor da textura.
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { MeshoptSimplifier } from 'meshoptimizer';

/** `place` leva um ponto do arquivo à medida do jogo: z para a frente, y para cima. `turn` faz o mesmo com uma direção. */
export async function sculpture(file, { place, turn, faces = 20000 }) {
  await MeshoptSimplifier.ready;
  const d = await new NodeIO().read(file), p = d.getRoot().listMeshes()[0].listPrimitives()[0], a = p.getAttribute('POSITION').getArray(), nn = p.getAttribute('NORMAL').getArray(), uv = p.getAttribute('TEXCOORD_0').getArray(), index = p.getIndices().getArray();
  const color = join(tmpdir(), 'escultura-cor.jpg'), N = 512;
  writeFileSync(color, d.getRoot().listTextures()[0].getImage());
  const rgb = execFileSync('ffmpeg', ['-v', 'error', '-i', color, '-vf', `scale=${N}:${N}:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 26 });
  let low = Infinity; for (let i = 1; i < a.length; i += 3) low = Math.min(low, a[i]);
  // Solda por posição: a textura cortava a pele em pedaços.
  const key = new Map(), at = new Uint32Array(a.length / 3), P = [], M = [], C = [], pos = new Float32Array(3), nor = new Float32Array(3);
  for (let i = 0; i < at.length; i++) {
    pos.set(place(a[i * 3], a[i * 3 + 1], a[i * 3 + 2], low)); nor.set(turn(nn[i * 3], nn[i * 3 + 1], nn[i * 3 + 2]));
    const k = `${Math.round(pos[0] * 2e3)},${Math.round(pos[1] * 2e3)},${Math.round(pos[2] * 2e3)}`; let v = key.get(k);
    if (v === undefined) { key.set(k, (v = P.length / 3)); P.push(...pos); M.push(0, 0, 0); C.push(0, 0, 0, 0); }
    at[i] = v;
    const px = (Math.min(N - 1, Math.floor(uv[i * 2 + 1] * N)) * N + Math.min(N - 1, Math.floor(uv[i * 2] * N))) * 3;
    for (let c = 0; c < 3; c++) { M[v * 3 + c] += nor[c]; C[v * 4 + c] += rgb[px + c]; }
    C[v * 4 + 3]++;
  }
  let idx = new Uint32Array(index.length); for (let i = 0; i < index.length; i++) idx[i] = at[index[i]];
  idx = idx.filter((_, i, l) => { const t = i - (i % 3); return l[t] !== l[t + 1] && l[t + 1] !== l[t + 2] && l[t] !== l[t + 2]; });
  const [less, error] = MeshoptSimplifier.simplify(idx, new Float32Array(P), 3, faces * 3, 0.02), n = P.length / 3;
  // Quem é vizinho de quem, e a que distância.
  const used = new Uint8Array(n), near = Array.from({ length: n }, () => new Map());
  for (let i = 0; i < less.length; i += 3) for (let k = 0; k < 3; k++) { const x = less[i + k], y = less[i + ((k + 1) % 3)], l = Math.hypot(P[x * 3] - P[y * 3], P[x * 3 + 1] - P[y * 3 + 1], P[x * 3 + 2] - P[y * 3 + 2]); near[x].set(y, l); near[y].set(x, l); used[x] = 1; }
  return { P, M, C, idx: less, error, n, used, near, V: (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]] };
}

/** Alisa os pesos um pouco, para a pele dobrar sem quina. */
export function soften({ n, used, near }, joints, weights, passes = 3) {
  for (let pass = 0; pass < passes; pass++) {
    const all = Array.from({ length: n }, () => new Map());
    for (let i = 0; i < n; i++) if (used[i]) { const add = (j, f) => { for (let k = 0; k < 4; k++) if (weights[j * 4 + k]) all[i].set(joints[j * 4 + k], (all[i].get(joints[j * 4 + k]) ?? 0) + weights[j * 4 + k] * f); }; add(i, 1); for (const j of near[i].keys()) add(j, 1 / near[i].size); }
    for (let i = 0; i < n; i++) if (used[i]) { const w = [...all[i]].sort((x, y) => y[1] - x[1]).slice(0, 4), sum = w.reduce((s, x) => s + x[1], 0); for (let k = 0; k < 4; k++) { joints[i * 4 + k] = w[k]?.[0] ?? 0; weights[i * 4 + k] = (w[k]?.[1] ?? 0) / sum; } }
  }
}

/** Reparte as faces por material. `of(cor, centro, pontos)` diz do que é feita cada uma; a cor vem de 0 a 255. */
export function sort({ P, C, idx }, of) {
  const parts = new Map();
  for (let i = 0; i < idx.length; i += 3) { const t = [idx[i], idx[i + 1], idx[i + 2]], c = [0, 1, 2].map((k) => t.reduce((s, v) => s + C[v * 4 + k] / C[v * 4 + 3], 0) / 3), m = of(c, [0, 1, 2].map((k) => t.reduce((s, v) => s + P[v * 3 + k], 0) / 3), t); (parts.get(m) ?? parts.set(m, []).get(m)).push(...t); }
  return parts;
}

export async function store(out, name, { M, V }, parts, joints, weights, bones) {
  const doc = new Document(), buf = doc.createBuffer(), mesh = doc.createMesh(name), acc = (type, array, norm = false) => doc.createAccessor().setType(type).setArray(array).setNormalized(norm).setBuffer(buf);
  for (const [m, tri] of parts) {
    const map = new Map(), order = [], ix = Uint16Array.from(tri, (v) => { let k = map.get(v); if (k === undefined) { map.set(v, (k = order.length)); order.push(v); } return k; }), pick = (T, size, f) => { const a = new T(order.length * size); order.forEach((v, i) => { const r = f(v); for (let k = 0; k < size; k++) a[i * size + k] = r[k]; }); return a; };
    mesh.addPrimitive(doc.createPrimitive().setMaterial(doc.createMaterial(m)).setIndices(acc('SCALAR', ix)).setAttribute('POSITION', acc('VEC3', pick(Float32Array, 3, V))).setAttribute('NORMAL', acc('VEC3', pick(Int8Array, 3, (v) => { const l = Math.hypot(M[v * 3], M[v * 3 + 1], M[v * 3 + 2]) || 1; return [0, 1, 2].map((k) => Math.round((M[v * 3 + k] / l) * 127)); }), true))
      .setAttribute('JOINTS_0', acc('VEC4', pick(Uint8Array, 4, (v) => joints.subarray(v * 4, v * 4 + 4)))).setAttribute('WEIGHTS_0', acc('VEC4', pick(Uint8Array, 4, (v) => { const w = [...weights.subarray(v * 4, v * 4 + 4)].map((x) => Math.round(x * 255)); w[0] += 255 - w.reduce((s, x) => s + x, 0); return w; }), true)));
    console.log(m, tri.length / 3, 'faces', order.length, 'pontos');
  }
  doc.createScene().addChild(doc.createNode(name).setMesh(mesh)); mesh.setExtras({ bones });
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  const bytes = await new NodeIO().registerExtensions([KHRMeshQuantization]).writeBinary(doc);
  writeFileSync(out, bytes);
  return bytes.length;
}
