/**
 * Captura imagens 1080p e, com --video, os quadros da câmera andando (codificados com ffmpeg).
 * Desenha quadro a quadro: o vídeo mostra o movimento, NÃO mede desempenho.
 *
 * Uso: node tools/capture.mjs [--video | --only-video] [--sizes p,m,g] [--seconds 10] [--out saida]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { open } from './browser.mjs';

const args = process.argv.slice(2);
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const out = opt('--out', 'saida');
const FPS = 60, SECONDS = Number(opt('--seconds', 10));
mkdirSync(out, { recursive: true });

const s = await open();
const page = await s.browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.error('[página]', m.text().slice(0, 2000)); });
page.on('pageerror', (e) => console.error('[erro]', e.message));
await page.goto(`${s.url}capture.html`);
await page.waitForFunction(() => window.ready, null, { timeout: 60_000 });
const shot = async (o) => Buffer.from((await page.evaluate((x) => window.capture(x), o)).split(',')[1], 'base64');

if (!args.includes('--only-video')) writeFileSync(join(out, 'comparativo.png'), Buffer.from((await page.evaluate(() => window.compare())).split(',')[1], 'base64'));
if (!args.includes('--only-video')) for (const size of ['p', 'm', 'g']) {
  writeFileSync(join(out, `celula-${size}.png`), await shot({ size }));
  writeFileSync(join(out, `oclusao-${size}.png`), await shot({ size, hidden: true }));
}
if (args.includes('--video') || args.includes('--only-video')) for (const size of opt('--sizes', 'p,m,g').split(',')) {
  const file = join(out, `camera-${size}.mp4`);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < FPS * SECONDS; i++) {
    const png = await shot({ size, t: i / FPS });
    if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  console.log(file);
}
await s.close();
