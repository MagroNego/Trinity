/**
 * Mede cintilação: com a cena parada e a câmera andando, que fração das células troca de
 * glifo em relação à MESMA célula de mundo do quadro anterior. O ideal é 0%.
 *
 * Uso: node tools/stability.mjs [--frames 90] [--size m] [--all]
 */
import { open } from './browser.mjs';
const args = process.argv.slice(2);
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const frames = Number(opt('--frames', 90)), size = opt('--size', 'm');
// Sem --all, compara só a linha de base com a engine (cerca de 20 s sem GPU).
const all = args.includes('--all');

const s = await open();
const page = await s.browser.newPage();
await page.goto(`${s.url}capture.html`);
await page.waitForFunction(() => window.ready);
const result = await page.evaluate(({ frames, size, all }) => {
  const { engine } = window.stage;
  const run = (snap, history) => {
    window.capture({ size, t: 0 });
    engine.camera.snap = snap;
    for (const l of Object.values(engine.layers)) { l.useHistory = history; l.invalidateHistory(); }
    const total = { scenery: [0, 0], character: [0, 0] }, prev = {}, worst = { scenery: 0, character: 0 };
    for (let f = 0; f < frames; f++) {
      window.stage.walkCamera(f / 60);
      engine.render();
      const frame = engine.camera.align(1920, 1080, engine.layers.scenery.options.cellWidth, engine.layers.scenery.options.cellHeight);
      for (const [name, l] of Object.entries(engine.layers)) {
        const w = l.cols, h = l.rows, data = new Uint8Array(w * h * 4);
        engine.renderer.readRenderTargetPixels(l.target, 0, 0, w, h, data, undefined, 0);
        const ox = frame.x.cell * l.options.ratio, oy = frame.y.cell * l.options.ratio;
        const p = prev[name];
        let changed = 0, seen = 0;
        if (p) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const px = x + ox - p.ox, py = y + oy - p.oy;
          if (px < 0 || py < 0 || px >= w || py >= h) continue;
          const i = (y * w + x) * 4, j = (py * w + px) * 4;
          if (!data[i + 1] && !p.data[j + 1]) continue; // vazia nos dois quadros
          seen++;
          if (data[i] !== p.data[j] || data[i + 1] !== p.data[j + 1]) changed++;
        }
        total[name][0] += changed; total[name][1] += seen;
        if (seen) worst[name] = Math.max(worst[name], changed / seen);
        prev[name] = { data, ox, oy };
      }
    }
    engine.camera.snap = true;
    return Object.fromEntries(Object.entries(total).map(([k, [c, n]]) => [k, { trocas: c, celulas: n, media: `${((c / n) * 100).toFixed(4)}%`, piorQuadro: `${(worst[k] * 100).toFixed(3)}%` }]));
  };
  const out = { 'sem alinhar, sem histórico': run(false, false) };
  if (all) {
    out['sem alinhar, com histórico'] = run(false, true);
    out['alinhada, sem histórico'] = run(true, false);
  }
  out['alinhada, com histórico (engine)'] = run(true, true);
  return out;
}, { frames, size, all });
console.log(`${frames} quadros, célula ${size}`);
for (const [k, v] of Object.entries(result)) for (const [layer, r] of Object.entries(v)) console.log(k.padEnd(34), layer.padEnd(10), JSON.stringify(r));
await s.close();
