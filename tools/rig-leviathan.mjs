/**
 * Da escultura do leviatã para `assets/models/leviata.glb`. Uso: node tools/rig-leviathan.mjs <escultura.glb>. De onde veio a escultura está em assets/CREDITOS.md.
 * O corpo é uma linha: cada ponto obedece à junta do trecho em que está, com uma passagem macia de uma para a outra. Só a mandíbula e as duas nadadeiras saem dela.
 */
import { fileURLToPath } from 'node:url';
import { sculpture, soften, sort, store } from './sculpture.mjs';

/** Na medida do jogo: 15 unidades de ponta a ponta, com o meio do corpo em zero. */
const SCALE = 15, OUT = fileURLToPath(new URL('../assets/models/leviata.glb', import.meta.url));
const body = await sculpture(process.argv[2], { place: (x, y, z) => [x * SCALE, y * SCALE, z * SCALE], turn: (x, y, z) => [x, y, z] }), { P, n, used } = body;
/** Do focinho à ponta da cauda: onde cada trecho começa, no eixo do corpo. O tronco é a raiz de tudo. */
const LINE = [['head', 5.0], ['neck', 4.1], ['chest', 3.0], ['trunk', 0.8], ['tail0', -1.0], ['tail1', -2.8], ['tail2', -4.4], ['tail3', -9]], NAMES = [...LINE.map(([b]) => b), 'jaw', 'finL', 'finR'], J = 8, SOFT = 0.75;
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A linha da boca: acima dela, os dentes de cima; abaixo, a mandíbula. */
const lip = (z) => (z < 6 ? -0.02 : -0.05 - 0.33 * (z - 6));
const joints = new Uint8Array(n * 4), weights = new Float32Array(n * 4), own = new Uint8Array(n);
for (let i = 0; i < n; i++) if (used[i]) {
  const [x, y, z] = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], w = new Map(), wide = Math.abs(x);
  let rest = 1;
  for (let b = 0; b < LINE.length; b++) { const here = b === LINE.length - 1 ? 1 : step(LINE[b][1] - SOFT, LINE[b][1] + SOFT, z); if (rest * here > 1e-3) w.set(b, rest * here); rest *= 1 - here; }
  const fin = z > 1.6 && z < 4.6 && y < 0.9 ? Math.max(step(1.15, 1.7, wide) * step(2.7, 3.1, z), step(1.5, 1.9, wide)) : 0, jaw = z > 5.2 ? step(-0.045, 0.045, lip(z) - y) * step(5.2, 5.6, z) : 0;
  for (const [b, t] of [[J, jaw], [x > 0 ? J + 1 : J + 2, fin]]) if (t > 0) { for (const [k, v] of w) w.set(k, v * (1 - t)); w.set(b, t); }
  const top = [...w].sort((p, q) => q[1] - p[1]).slice(0, 4), sum = top.reduce((s, v) => s + v[1], 0);
  own[i] = top[0][0];
  top.forEach(([b, v], k) => { joints[i * 4 + k] = b; weights[i * 4 + k] = v / sum; });
}
soften(body, joints, weights, 1);
const parts = sort(body, ([r, g, b], [x, y, z], t) => {
  const lum = (r * 0.3 + g * 0.59 + b * 0.11) / 255, red = (r - g) / (r + 1), who = NAMES[own[t[0]]];
  // Por dentro da boca, e as membranas, tudo é vermelho; quem decide é o lugar.
  if (red > 0.24) return z > 5.2 ? 'leviata-boca' : 'leviata-membrana';
  // Osso, só nos espinhos e nos dentes. O alto da cabeça é couro: claro ali, em letra, lia como caveira.
  if (z > 6.1 && ((who !== 'jaw' && y < 0.02 && y > lip(z) - 0.02 && lum > 0.12) || (who === 'jaw' && y > lip(z) - 0.42 && y < lip(z) + 0.05 && z > 6.6 && lum > 0.3))) return 'leviata-osso';
  if (lum > 0.42 && red > -0.08 && z < 5.5 && y > 0.2) return 'leviata-osso';
  return red > 0.015 && y < 0.25 && lum < 0.6 ? 'leviata-ventre' : 'leviata-couro';
});
const size = await store(OUT, 'leviata', body, parts, joints, weights, NAMES);
// Onde ficam os olhos: a face de fora da cabeça, embaixo da crista.
let eye = 0; for (let i = 0; i < n; i++) if (used[i] && Math.abs(P[i * 3 + 1] - 0.4) < 0.08 && Math.abs(P[i * 3 + 2] - 6.55) < 0.12) eye = Math.max(eye, Math.abs(P[i * 3]));
console.log('faces', body.idx.length / 3, 'erro', body.error.toFixed(4), (size / 1024).toFixed(0), 'KB', 'olho em x', eye.toFixed(2));
