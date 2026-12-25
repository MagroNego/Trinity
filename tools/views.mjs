/**
 * Câmeras fixas (perto, jogo, construcao, ampla, cachoeira, lago), para comparar antes e depois.
 *
 * Uso: node tools/views.mjs                 imagens 1080p em saida/cameras
 *      node tools/views.mjs --flicker       troca de glifos com a câmera andando e o relógio parado
 *      node tools/views.mjs --flicker --clock  o contrário: câmera parada, fogo e água andando; separa por material
 *      node tools/views.mjs --time          tempo por quadro, só para comparar na MESMA máquina
 *      opções: [--out pasta] [--views perto,jogo] [--moods "dia;noite"] [--frames N]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { open } from './browser.mjs';

const args = process.argv.slice(2);
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const MOODS = { dia: 'shadows', noite: 'night,lamps,torch,shadows', cajado: 'night,lamps,staff,shadows', chuva: 'night,lamps,torch,shadows,fog,rain' };
const names = opt('--views', 'perto,jogo,construcao,ampla,cachoeira,lago').split(','), moods = opt('--moods', 'dia;noite').split(';');
const out = opt('--out', 'saida/cameras'), flicker = args.includes('--flicker'), clock = args.includes('--clock'), time = args.includes('--time');
const jobs = moods.flatMap((mood) => names.map((name) => ({ name, mood })));

const s = await open({ args: ['--ignore-gpu-blocklist'] });
const newPage = async (size) => {
  const page = await s.browser.newPage();
  let told = 0;
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/ReadPixels|404/.test(m.text()) && told++ < 2) console.error('[página]', m.text().slice(0, 1200)); });
  page.on('pageerror', (e) => console.error('[erro]', e.message));
  await page.goto(`${s.url}capture.html?w=${size[0]}&h=${size[1]}`);
  await page.waitForFunction(() => window.ready, null, { timeout: 60_000 });
  return page;
};
/** `lanes` páginas dividem o trabalho; medindo tempo, uma só. */
const run = async (lanes, size, work) => {
  const queue = [...jobs];
  await Promise.all(Array.from({ length: lanes }, async () => {
    const page = await newPage(size);
    for (let j = queue.shift(); j; j = queue.shift()) await work(page, { ...j, parts: MOODS[j.mood] ?? j.mood });
  }));
};

if (time) {
  const frames = Number(opt('--frames', 12)), rows = [];
  await run(1, [1920, 1080], async (page, j) => {
    const r = await page.evaluate(({ j, frames }) => {
      window.view(j.name, j.parts, 2);
      const { demo } = window, { engine } = demo, gl = engine.renderer.getContext(), px = new Uint8Array(4), ms = [];
      for (let i = 0; i < frames; i++) {
        engine.camera.target.x += 0.013;
        demo.step(1 / 60, { seconds: 0, want: { x: 1, z: 0 } });
        const t = performance.now();
        engine.render();
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); // espera a GPU terminar
        ms.push(performance.now() - t);
      }
      const at = (p) => ms.sort((a, b) => a - b)[Math.min(ms.length - 1, Math.ceil(p * ms.length) - 1)];
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      return { gpu: gl.getParameter(info.UNMASKED_RENDERER_WEBGL), p50: at(0.5), max: at(1) };
    }, { j, frames });
    rows.push({ câmera: j.name, cena: j.mood, 'p50 ms': +r.p50.toFixed(1), 'máx ms': +r.max.toFixed(1) });
    if (rows.length === 1) console.log(r.gpu);
  });
  console.table(rows);
} else if (flicker) {
  const frames = Number(opt('--frames', 24)), rows = [];
  await run(3, [960, 540], async (page, j) => {
    const r = await page.evaluate(({ j, frames, clock }) => {
      window.view(j.name, j.parts, 2);
      const { engine } = window.demo, prev = {}, sums = {}, names = Object.fromEntries(engine.materials.all.map((m) => [m.id, m.name]));
      for (let f = 0; f < frames; f++) {
        // Na velocidade de caminhada, em diagonal na tela: passa por todas as sobras de alinhamento.
        if (clock) window.demo.wait(1 / 60);
        else { engine.camera.target.x += 1.09 / 60; engine.camera.target.z += 0.4 / 60; }
        engine.render();
        for (const [name, l] of Object.entries(engine.layers)) {
          if (!l.cols || (name === 'detail' && !l.active)) continue;
          const w = l.cols, h = l.rows, data = new Uint8Array(w * h * 4), x0 = engine.frames[name].x.cell, y0 = engine.frames[name].y.cell, p = prev[name];
          engine.renderer.readRenderTargetPixels(l.target, 0, 0, w, h, data, undefined, 0);
          if (p) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const px = x + x0 - p.x0, py = y + y0 - p.y0;
            if (px < 0 || py < 0 || px >= p.w || py >= p.h) continue;
            const i = (y * w + x) * 4, k = (py * p.w + px) * 4;
            if (!data[i + 1] && !p.data[k + 1]) continue;
            const s = (sums[clock ? names[data[i + 2]] ?? '?' : name] ??= [0, 0]);
            s[0]++;
            if (data[i] !== p.data[k] || data[i + 1] !== p.data[k + 1]) s[1]++;
          }
          prev[name] = { data, x0, y0, w, h };
        }
      }
      return Object.fromEntries(Object.entries(sums).map(([k, [n, c]]) => [k, `${((100 * c) / n).toFixed(4)}%`]));
    }, { j, frames, clock });
    rows.push({ câmera: j.name, cena: j.mood, ...r });
  });
  rows.sort((a, b) => (a.cena + a.câmera).localeCompare(b.cena + b.câmera));
  if (clock) for (const { câmera, cena, ...by } of rows) console.log(`${câmera} ${cena}: ${Object.entries(by).filter(([, v]) => parseFloat(v) > 0).sort((a, b) => parseFloat(b[1]) - parseFloat(a[1])).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  else console.table(rows);
} else {
  mkdirSync(out, { recursive: true });
  await run(3, [1920, 1080], async (page, j) => {
    const url = await page.evaluate((j) => window.view(j.name, j.parts), j);
    writeFileSync(join(out, `${j.name}-${j.mood}.png`), Buffer.from(url.split(',')[1], 'base64'));
  });
  console.log(jobs.map((j) => join(out, `${j.name}-${j.mood}.png`)).join('\n'));
}
await s.close();
