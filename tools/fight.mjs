/**
 * Imagens da luta, com o jogador automático no controle.
 *   node tools/fight.mjs <pasta> "nome:onda:passos" …      [--size 1920x1080]
 * `onda` é 0 a 2, 3 é a valquíria e `-` é o começo do caminho. `passos`, separados por vírgula: um número avança segundos;
 * um nome joga até aquilo acontecer (golpe, investida, acerto, morte, constelacao, lua, impacto-lua, estado:varrida…).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { open } from './browser.mjs';

const args = process.argv.slice(2), at = args.indexOf('--size'), [w, h] = (at < 0 ? '1920x1080' : args.splice(at, 2)[1]).split('x').map(Number), [out, ...jobs] = args;
mkdirSync(out, { recursive: true });
const s = await open({ args: ['--ignore-gpu-blocklist'] });
await Promise.all([0, 1, 2].map(async () => {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const [name, wave, ...rest] = job.split(':'), page = await s.browser.newPage();
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/ReadPixels|404/.test(m.text())) console.error(`[${name}]`, m.text().slice(0, 1200)); });
    const broken = new Promise((_, fail) => page.on('pageerror', (e) => fail(new Error(`[${name}] ${e.message}`))));
    broken.catch(() => {});
    await page.goto(`${s.url}play.html?w=${w}&h=${h}`);
    await Promise.race([broken, page.waitForFunction(() => window.fightReady, null, { timeout: 60_000 })]);
    if (wave !== '-') await page.evaluate((n) => window.game.skipTo(n), Number(wave));
    for (const step of rest.join(':').split(',')) {
      const r = await page.evaluate((x) => (Number.isNaN(Number(x)) ? window.until(x, 60) : window.advance(Number(x))), step);
      console.log(name, step, typeof r === 'number' ? r.toFixed(2) : r);
    }
    writeFileSync(join(out, `${name}.png`), Buffer.from((await page.evaluate(() => window.shot())).split(',')[1], 'base64'));
    await page.close();
  }
}));
await s.close();
