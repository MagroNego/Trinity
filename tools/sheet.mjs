/**
 * Folhas de silhueta: recortes 1:1 do personagem, sem ampliar.
 *   andar.png  oito momentos de uma passada     girar.png  oito direções, parado
 * Uso: node tools/sheet.mjs [--out saida] [--from 1.2]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { open } from './browser.mjs';
const args = process.argv.slice(2);
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const out = opt('--out', 'saida');
mkdirSync(out, { recursive: true });
const s = await open();
const page = await s.browser.newPage();
page.on('console', (m) => { if (m.type() === 'error') console.error('[página]', m.text().slice(0, 2000)); });
page.on('pageerror', (e) => console.error('[erro]', e.message));
await page.goto(`${s.url}capture.html`);
await page.waitForFunction(() => window.ready, null, { timeout: 60_000 });
const sheets = await page.evaluate((from) => {
  const { demo } = window, canvas = document.querySelector('#view'), W = 270, H = 440;
  const sheet = (n, prepare) => {
    const c = Object.assign(document.createElement('canvas'), { width: W * 4, height: H * Math.ceil(n / 4) });
    const g = c.getContext('2d');
    for (let i = 0; i < n; i++) {
      const label = prepare(i);
      demo.follow(Infinity);
      demo.engine.render();
      g.drawImage(canvas, 960 - W / 2, 540 - H / 2 - 5, W, H, (i % 4) * W, Math.floor(i / 4) * H, W, H);
      g.fillStyle = '#7d8290'; g.font = '13px monospace';
      g.fillText(label, (i % 4) * W + 8, Math.floor(i / 4) * H + 18);
    }
    return c.toDataURL();
  };
  return {
    andar: sheet(8, (i) => { const t = from + i / 6; demo.playRoute(t); return `${t.toFixed(2)} s`; }),
    girar: sheet(8, (i) => {
      demo.walker.place(0.2, 1.6, (i * Math.PI) / 4);
      demo.humanoid.position.set(0.2, 0, 1.6);
      demo.humanoid.rotation.y = demo.walker.heading;
      demo.animator.reset();
      return `${i * 45} graus`;
    }),
  };
}, Number(opt('--from', 1.4)));
for (const [name, url] of Object.entries(sheets)) writeFileSync(join(out, `${name}.png`), Buffer.from(url.split(',')[1], 'base64'));
await s.close();
