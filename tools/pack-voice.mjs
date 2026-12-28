/**
 * Junta as falas gravadas da Lua num arquivo só, `assets/som/voz.som`, no mesmo formato embaralhado de `trinity.som`.
 *   node tools/pack-voice.mjs <pasta>
 *
 * A pasta traz os originais e um `cortes.json`: { "<nome da fala>": { "de": "bloco0.mp3", "a": 1.2, "b": 3.4 } }, em segundos. O nome de cada fala é
 * `voiceKey` (`src/game/talk.ts`): sai do texto em inglês, e mudar o texto muda o nome. Cada corte perde o silêncio das pontas e sai no mesmo volume dos
 * outros. Os originais não ficam no repositório (`assets/CREDITOS.md`). Precisa do ffmpeg com libopus.
 */
import { execFile } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { rootOf } from './browser.mjs';

const run = promisify(execFile), root = rootOf(import.meta.url), from = process.argv[2];
if (!from) throw new Error('Diga onde estão os originais: node tools/pack-voice.mjs <pasta>');
const cuts = JSON.parse(readFileSync(join(from, 'cortes.json'), 'utf8')), names = Object.keys(cuts).sort();
/** O silêncio das pontas sai, e fica um respiro curto. O volume é nivelado pela fala, e não pelo pico. */
const TRIM = 'silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.09,areverse', LIMIT = 'alimiter=limit=0.84:attack=1:release=60:level=disabled';
const loud = async (file, chain) => { const { stderr } = await run('ffmpeg', ['-hide_banner', '-i', file, '-af', `${chain},volumedetect`, '-f', 'null', '-']); return Number(/mean_volume: (-?[\d.]+)/.exec(stderr)[1]); };
const MEAN = -20.5;
const parts = {}, line = names.values();
await Promise.all(Array.from({ length: Math.min(4, cpus().length) }, async () => {
  for (const name of line) {
    const { de, a, b } = cuts[name], file = join(from, de), chain = `atrim=${a}:${b},asetpts=PTS-STARTPTS,${TRIM}`, gain = Math.max(-9, Math.min(12, MEAN - (await loud(file, chain))));
    const { stdout } = await run('ffmpeg', ['-v', 'error', '-i', file, '-af', `${chain},volume=${gain.toFixed(2)}dB,afade=t=in:d=0.004,${LIMIT}`, '-ac', '1', '-ar', '48000', '-c:a', 'libopus', '-b:a', '40k', '-application', 'voip', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-f', 'ogg', '-'], { encoding: 'buffer', maxBuffer: 1 << 26 });
    // A duração está no último granulo do Ogg, em amostras de 48 kHz.
    const last = stdout.lastIndexOf('OggS'), long = Number(stdout.readBigUInt64LE(last + 6)) / 48000;
    parts[name] = { bytes: stdout, long };
  }
}));
const falas = {};
let at = 0;
for (const name of names) { const { bytes, long } = parts[name]; falas[name] = [at, bytes.length, Math.round(long * 100) / 100]; at += bytes.length; }
const veil = (bytes, start) => { for (let i = 0; i < bytes.length; i++) { const k = start + i; bytes[i] ^= (Math.imul(k ^ (k >>> 7), 0x9e3779b1) >>> 24) & 255; } return bytes; };
const head = Buffer.from(JSON.stringify({ falas })), size = Buffer.alloc(8);
size.write('TRI1', 'latin1');
size.writeUInt32LE(head.length, 4);
const out = Buffer.concat([size, veil(Buffer.concat([head, ...names.map((n) => parts[n].bytes)]), 0)]);
writeFileSync(join(root, 'assets/som/voz.som'), out);
const all = names.map((n) => parts[n].long);
console.log(`assets/som/voz.som  ${(out.length / 1e6).toFixed(2)} MB  (${names.length} falas, ${Math.round(all.reduce((a, b) => a + b, 0))} s, da mais curta de ${Math.min(...all).toFixed(2)} s à mais longa de ${Math.max(...all).toFixed(2)} s)`);
