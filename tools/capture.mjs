/**
 * Captura imagens 1080p e vídeos (codificados com ffmpeg).
 * Desenha quadro a quadro: o vídeo mostra o movimento, NÃO mede desempenho.
 *
 * Uso: node tools/capture.mjs                  imagens do personagem andando
 *      node tools/capture.mjs --video          percurso completo em vídeo
 *      node tools/capture.mjs --sizes p,m,g    comparação da Etapa 1; com --video, câmera andando
 *      opções: [--seconds N] [--out saida]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { open } from './browser.mjs';

const args = process.argv.slice(2);
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const out = opt('--out', 'saida');
const FPS = 60;
mkdirSync(out, { recursive: true });

const s = await open();
const page = await s.browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/ReadPixels|404/.test(m.text())) console.error('[página]', m.text().slice(0, 2000)); });
page.on('pageerror', (e) => console.error('[erro]', e.message));
await page.goto(`${s.url}capture.html`);
await page.waitForFunction(() => window.ready, null, { timeout: 60_000 });
const shot = async (o) => Buffer.from((await page.evaluate((x) => window.capture(x), o)).split(',')[1], 'base64');

const sizes = args.includes('--sizes') ? opt('--sizes').split(',') : null;
/** Em fila, sem dividir em trechos: a escolha do glifo depende de todos os quadros anteriores. */
const video = async (file, seconds, frame) => {
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < FPS * seconds; i++) if (!ff.stdin.write(await shot(frame(i / FPS)))) await new Promise((r) => ff.stdin.once('drain', r));
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  console.log(file);
};

if (args.includes('--video')) {
  if (!sizes) await video(join(out, 'percurso.mp4'), Number(opt('--seconds', 14.5)), (t) => ({ mode: 'route', t }));
  for (const size of sizes ?? []) await video(join(out, `camera-${size}.mp4`), Number(opt('--seconds', 10)), (t) => ({ size, t }));
} else if (sizes) {
  writeFileSync(join(out, 'comparativo.png'), Buffer.from((await page.evaluate(() => window.compare())).split(',')[1], 'base64'));
  for (const size of sizes) {
    writeFileSync(join(out, `celula-${size}.png`), await shot({ size }));
    writeFileSync(join(out, `oclusao-${size}.png`), await shot({ size, hidden: true }));
  }
} else {
  for (const [name, t] of [['andando', 2.35], ['girando', 6.9], ['atras-da-pedra', 12.87]]) {
    // Alguns quadros antes, para o histórico estar como no jogo.
    for (let k = 12; k >= 0; k--) await page.evaluate((o) => window.draw(o), { mode: 'route', t: t - k / FPS, snap: k === 12 });
    writeFileSync(join(out, `${name}.png`), await shot({ mode: 'route', t }));
  }
}
await s.close();
