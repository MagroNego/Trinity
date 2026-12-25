/**
 * Mede quanto o CENÁRIO troca de glifo sozinho: personagem andando, câmera parada e tempo
 * correndo. Água e neblina têm de mudar; o que incomoda é o vaivém, o glifo que troca e volta ao
 * anterior no quadro seguinte.
 *
 * Uso: node tools/stability-weather.mjs [--frames 60] [--moods "limpo;shadows;night,lamps;fog;tudo"]
 */
import { open } from './browser.mjs';
const args = process.argv.slice(2);
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const frames = Number(opt('--frames', 60)), moods = opt('--moods', 'limpo;shadows;night,lamps;fog;tudo').split(';');

const s = await open();
// Meia tela em cada lado basta: a fração é a mesma e roda quatro vezes mais rápido sem GPU.
const rows = await Promise.all(moods.map(async (mood) => {
  const page = await s.browser.newPage();
  await page.goto(`${s.url}capture.html?w=960&h=540&mood=${mood}`);
  await page.waitForFunction(() => window.ready);
  return page.evaluate(({ frames, mood }) => {
    const { demo } = window, { engine } = demo, layer = engine.layers.scenery;
    engine.camera.pixelsPerUnit = 140;
    demo.playRoute(3);
    demo.follow(Infinity);
    engine.camera.target.x += 0.5;
    engine.camera.target.z += 0.5;
    const sums = {}, past = [];
    for (let f = 0; f < frames; f++) {
      demo.playRoute(3 + f / 60);
      engine.render();
      const now = new Uint8Array(layer.cols * layer.rows * 4);
      engine.renderer.readRenderTargetPixels(layer.target, 0, 0, layer.cols, layer.rows, now, undefined, 0);
      const [a, b] = past;
      if (a && b) for (let i = 0; i < now.length; i += 4) {
        if (!now[i + 1]) continue;
        const sum = (sums[engine.materials.all[now[i + 2]].name] ??= [0, 0, 0]);
        sum[0]++;
        if (now[i] !== b[i]) { sum[1]++; if (now[i] === a[i]) sum[2]++; }
      }
      past.push(now);
      if (past.length > 2) past.shift();
    }
    const pct = (x, n) => `${((100 * x) / n).toFixed(2)}%`;
    return { mood, parts: Object.entries(sums).filter(([, v]) => v[0] > 40 * frames).map(([k, [n, c, back]]) => ({ material: k, 'troca por quadro': pct(c, n), 'vaivém': pct(back, n) })) };
  }, { frames, mood });
}));
for (const { mood, parts } of rows) { console.log(`\n${mood}`); console.table(parts); }
await s.close();
