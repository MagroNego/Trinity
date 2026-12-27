/**
 * Da escultura do dragão (GLB com uma malha e uma textura) para `assets/models/dragao.glb`: menos triângulos, um material por parte do corpo e a quem cada ponto obedece no esqueleto.
 * Uso: node tools/rig-dragon.mjs <escultura.glb>. Precisa do ffmpeg, só para ler a cor da textura. De onde veio a escultura está em assets/CREDITOS.md.
 */
import { fileURLToPath } from 'node:url';
import { sculpture, soften, sort, store } from './sculpture.mjs';

/** Na medida do jogo: chão em zero, 7.75 unidades de ponta a ponta, e o meio do corpo em zero. */
const SCALE = 7.75, OUT = fileURLToPath(new URL('../assets/models/dragao.glb', import.meta.url));
const body = await sculpture(process.argv[2], { place: (x, y, z, low) => [-z * SCALE, (y - low) * SCALE, Math.fround(x * SCALE) - 0.95], turn: (x, y, z) => [-z, y, x] }), { P, n, used, near, V } = body;
// as juntas, medidas na planta (z já com o meio do corpo em zero)
const S = [[0.75, 2.65, 0.8], [2.05, 3.1, 0.15], [2.75, 0.2, 1.05]], H = [[0.55, 1.75, -0.4], [0.8, 1.15, 0], [0.85, 0.62, -0.7], [0.85, 0.08, -0.4]], side = (p, s) => [p[0] * s, p[1], p[2]];
const BONES = [
  ['chest', [0, 2.35, 0.1], [0, 2.75, 1.0], 0.75], ['hips', [0, 2.0, -0.75], [0, 2.3, -0.1], 0.6], ['neck', [0, 2.95, 1.15], [0, 3.6, 1.8], 0.45], ['head', [0, 3.65, 2.0], [0, 3.15, 2.85], 0.6],
  ['tail0', [0, 1.7, -1.05], [0.05, 1.35, -2.25], 0.4], ['tail1', [0.05, 1.35, -2.25], [0.4, 1.05, -3.35], 0.35], ['tail2', [0.4, 1.05, -3.35], [2.02, 1.27, -4.83], 0.35],
  ...[1, -1].flatMap((s) => [[`upper${s}`, side(S[0], s), side(S[1], s), 0.45], [`fore${s}`, side(S[1], s), side(S[2], s), 0.4], [`hand${s}`, side([2.75, 0.12, 0.95], s), side([2.8, 0.05, 1.3], s), 0.5], [`thigh${s}`, side(H[0], s), side(H[1], s), 0.4], [`shin${s}`, side(H[1], s), side(H[2], s), 0.3], [`hock${s}`, side(H[2], s), side(H[3], s), 0.25], [`foot${s}`, side(H[3], s), side([0.92, 0.05, -0.1], s), 0.3]]),
];
const seg = (p, a, b) => { const d = b.map((v, i) => v - a[i]), t = Math.min(1, Math.max(0, d.reduce((s, v, i) => s + v * (p[i] - a[i]), 0) / d.reduce((s, v) => s + v * v, 0))); return Math.hypot(...p.map((v, i) => v - a[i] - d[i] * t)); };
const dist = BONES.map(([, a, b]) => Float32Array.from({ length: n }, (_, i) => (used[i] ? seg(V(i), a, b) : 99)));
const seeds = BONES.map(() => []);
for (let i = 0; i < n; i++) if (used[i]) { let best = 0; for (let b = 1; b < BONES.length; b++) if (dist[b][i] / BONES[b][3] < dist[best][i] / BONES[best][3]) best = b; if (dist[best][i] < BONES[best][3]) seeds[best].push(i); }
const geo = seeds.map((from, b) => { const g = new Float32Array(n).fill(9); const heap = from.map((i) => [0, i]); for (const i of from) g[i] = 0; const buckets = Array.from({ length: 400 }, () => []); buckets[0] = from.slice(); for (let k = 0; k < 400; k++) for (const i of buckets[k]) { if (g[i] < k * 0.02 - 0.0201) continue; for (const [j, d] of near[i]) { const v = g[i] + d; if (v < g[j] - 1e-6) { g[j] = v; const c = Math.min(399, Math.floor(v / 0.02)); buckets[Math.max(c, k)].push(j); } } } return g; });
const joints = new Uint8Array(n * 4), weights = new Float32Array(n * 4), own = new Uint8Array(n);
for (let i = 0; i < n; i++) if (used[i]) { const w = geo.map((g, b) => [b, 1 / (g[i] + 0.1) ** 3]).sort((x, y) => y[1] - x[1]).slice(0, 4), sum = w.reduce((s, x) => s + x[1], 0); own[i] = w[0][0]; w.forEach(([b, v], k) => { joints[i * 4 + k] = b; weights[i * 4 + k] = v / sum; }); }
soften(body, joints, weights);
// a mandíbula: o que fica embaixo da linha da boca obedece a uma junta só dela
BONES.push(['jaw', [0, 3.25, 2.3], [0, 2.98, 2.85], 0.2]); const J = BONES.length - 1;
for (let i = 0; i < n; i++) if (used[i] && own[i] === 3 && P[i * 3 + 2] > 2.28) { const line = 3.27 - 0.42 * (P[i * 3 + 2] - 2.3), t = Math.min(1, Math.max(0, (line - P[i * 3 + 1]) / 0.05 + 0.5)) * Math.min(1, (P[i * 3 + 2] - 2.28) / 0.12); if (t <= 0) continue; const w = [[J, t], ...[0, 1, 2].map((k) => [joints[i * 4 + k], weights[i * 4 + k] * (1 - t)])], sum = w.reduce((x, y) => x + y[1], 0); w.forEach(([b, v], k) => { joints[i * 4 + k] = b; weights[i * 4 + k] = v / sum; }); }
// de que é feita cada face: a cor da escultura diz o que é vela, e a parte do corpo diz o resto
const name = (b) => BONES[b][0], parts = sort(body, (c, p, t) => {
  const lum = (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255, red = (c[0] - c[1]) / (c[0] + 1), who = name(own[t[0]]), arm = /upper|fore|hand/.test(who), off = Math.min(...BONES.filter(([b]) => /upper|fore|hand/.test(b)).map(([, x, y]) => seg(p, x, y)));
  return (arm && off > (p[1] < 0.55 ? 0.5 : 0.3)) || (/chest|hips/.test(who) && Math.abs(p[0]) > 0.62 && red > 0.2) || (red > 0.3 && arm) ? 'dragao-asa' : who === 'head' && Math.abs(p[0]) > 0.26 && p[2] < 2.42 ? 'dragao-chifre' : arm ? 'dragao-braco' : lum < 0.27 && /chest|neck|hips/.test(who) ? 'dragao-ventre' : 'dragao-escama';
});
const size = await store(OUT, 'dragao', body, parts, joints, weights, BONES.map((b) => b[0]));
console.log('faces', body.idx.length / 3, 'erro', body.error.toFixed(4), (size / 1024).toFixed(0), 'KB', seeds.map((s, b) => `${name(b)}:${s.length}`).join(' '));
