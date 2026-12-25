/**
 * Folha de um golpe, para conferir a pose de perto.
 *   node tools/moves.mjs <quem> "<clipe>" 0,0.1,0.2 [--heading 0.35] [--zoom 205] [--night] [--size 330x460] [--out arquivo.png]
 * Clipes que não são golpe: parado, andar, correr, girar (aí os números são ângulos).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { open } from './browser.mjs';

const args = process.argv.slice(2), [who, clip, times] = args;
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d), out = opt('--out', `saida/golpes/${who}-${clip}.png`), [width, height] = opt('--size', '330x460').split('x').map(Number);
const s = await open({ args: ['--ignore-gpu-blocklist'] });
const page = await s.browser.newPage();
page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/ReadPixels|404/.test(m.text())) console.error('[página]', m.text().slice(0, 1200)); });
page.on('pageerror', (e) => console.error('[erro]', e.message));
await page.goto(`${s.url}studio.html${args.includes('--run') ? `?corrida=${opt('--run')}` : ''}`);
await page.waitForFunction(() => window.studioReady, null, { timeout: 60_000 });
if (!clip) console.log((await page.evaluate((w) => window.clips(w), who)).join('\n'));
else {
  const url = await page.evaluate((o) => window.sheet(o), { who, clip, times: times.split(',').map(Number), heading: Number(opt('--heading', 0.35)), zoom: Number(opt('--zoom', 205)), night: args.includes('--night'), width, height });
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
  console.log(out);
}
await s.close();
