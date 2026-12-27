/**
 * Junta os sons gravados do jogo num arquivo só, `assets/som/trinity.som`, seguindo `assets/som/receita.json`.
 *   node tools/pack-sound.mjs <pasta com os originais, cada um chamado <id>.mp3>
 *
 * A receita diz, de cada som, que tomadas ele tem, onde cada uma começa e acaba, quanto sobe, e onde as músicas e os fundos dão a volta.
 * A emenda da volta já sai pronta daqui: os últimos `x` segundos antes de `b` se misturam com os que vêm antes de `a`. Os originais não ficam
 * no repositório, e o arquivo não é uma pasta de sons: a licença deles permite usá-los no jogo, e não distribuí-los soltos (`assets/CREDITOS.md`).
 * Precisa do ffmpeg com libopus.
 */
import { execFile } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { rootOf } from './browser.mjs';

const run = promisify(execFile), root = rootOf(import.meta.url), from = process.argv[2];
if (!from) throw new Error('Diga onde estão os originais: node tools/pack-sound.mjs <pasta>');
const recipe = JSON.parse(readFileSync(join(root, 'assets/som/receita.json'), 'utf8'));
const LIMIT = 'alimiter=limit=0.89:attack=0.6:release=45:level=disabled', TAIL = 0.25;

const encode = async (id, filter, channels, rate, times = 1) => {
  const file = join(from, `${id}.mp3`);
  if (!existsSync(file)) throw new Error(`falta o original ${file}`);
  const { stdout } = await run('ffmpeg', ['-v', 'error', ...Array.from({ length: times }, () => ['-i', file]).flat(), '-filter_complex', filter, '-map', '[o]', '-ac', String(channels), '-ar', '48000', '-c:a', 'libopus', '-b:a', rate, '-map_metadata', '-1', '-fflags', '+bitexact', '-f', 'ogg', '-'],
    { encoding: 'buffer', maxBuffer: 1 << 28 });
  return stdout;
};
const take = ({ id, de, ate, db }) => encode(id, `[0:a]atrim=${de}:${ate},asetpts=PTS-STARTPTS,volume=${db}dB,afade=t=in:d=0.002,afade=t=out:st=${Math.max(0, ate - de - 0.03).toFixed(4)}:d=0.03,${LIMIT}[o]`, 1, '72k');
// Duas entradas do mesmo arquivo: repartida em duas dentro do filtro, a emenda perde quase toda a música.
const loop = ({ id, a, b, x, db }, rate) => encode(id, `[0:a]atrim=0:${b},asetpts=PTS-STARTPTS[r];[1:a]atrim=${(a - x).toFixed(4)}:${(a + TAIL).toFixed(4)},asetpts=PTS-STARTPTS[s];[r][s]acrossfade=d=${x}:c1=qsin:c2=qsin,volume=${db}dB,${LIMIT}[o]`, 2, rate, 2);

const jobs = [];
for (const [name, takes] of Object.entries(recipe.sons)) takes.forEach((t, i) => jobs.push({ kind: 'sons', name, i, go: () => take(t) }));
for (const [name, t] of Object.entries(recipe.fundos)) jobs.push({ kind: 'fundos', name, t, go: () => loop(t, '112k') });
for (const [name, t] of Object.entries(recipe.musicas)) jobs.push({ kind: 'musicas', name, t, go: () => loop(t, '104k') });
const line = jobs.values();
await Promise.all(Array.from({ length: Math.min(4, cpus().length) }, async () => { for (const j of line) j.bytes = await j.go(); }));

const index = { sons: {}, fundos: {}, musicas: {} };
let at = 0;
for (const j of jobs) {
  const place = [at, j.bytes.length];
  if (j.kind === 'sons') (index.sons[j.name] ??= []).push(place); else index[j.kind][j.name] = [...place, j.t.a, j.t.b];
  at += j.bytes.length;
}
/** O mesmo embaralho de `src/game/audio/pack.ts`: quem abrir o arquivo num tocador não acha sons soltos lá dentro. */
const veil = (bytes, start) => { for (let i = 0; i < bytes.length; i++) { const k = start + i; bytes[i] ^= (Math.imul(k ^ (k >>> 7), 0x9e3779b1) >>> 24) & 255; } return bytes; };
const head = Buffer.from(JSON.stringify(index)), size = Buffer.alloc(8);
size.write('TRI1', 'latin1');
size.writeUInt32LE(head.length, 4);
const out = Buffer.concat([size, veil(Buffer.concat([head, ...jobs.map((j) => j.bytes)]), 0)]);
writeFileSync(join(root, 'assets/som/trinity.som'), out);
const total = (kind) => (jobs.filter((j) => j.kind === kind).reduce((n, j) => n + j.bytes.length, 0) / 1e6).toFixed(2);
console.log(`assets/som/trinity.som  ${(out.length / 1e6).toFixed(1)} MB  (${jobs.length} trechos: sons ${total('sons')}, fundos ${total('fundos')}, músicas ${total('musicas')})`);
