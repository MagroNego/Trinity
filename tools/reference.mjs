/**
 * Diagnóstico: grava o conteúdo do passe de cena (cor, normal, bordas), que nunca aparece
 * na imagem final. Serve para comparar o que a engine viu com o que ela desenhou.
 * Uso: node tools/reference.mjs [--size m] [--out saida]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { open } from './browser.mjs';
const args = process.argv.slice(2);
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const out = opt('--out', 'saida'), size = opt('--size', 'm');
mkdirSync(out, { recursive: true });
const s = await open();
const page = await s.browser.newPage();
await page.goto(`${s.url}capture.html`);
await page.waitForFunction(() => window.ready);
const images = await page.evaluate((size) => {
  window.capture({ size });
  const { engine } = window.stage;
  const result = {};
  for (const [name, layer] of Object.entries(engine.layers)) {
    const rt = layer.gbuffer.target, w = rt.width, h = rt.height;
    const color = new Uint16Array(w * h * 4), nd = new Float32Array(w * h * 4);
    engine.renderer.readRenderTargetPixels(rt, 0, 0, w, h, color, undefined, 0);
    engine.renderer.readRenderTargetPixels(rt, 0, 0, w, h, nd, undefined, 1);
    const half = (x) => { const e = (x >> 10) & 31, f = x & 1023; return (x & 0x8000 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + f / 1024) : 2 ** -14 * (f / 1024)); };
    const make = (fn) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d'), im = g.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { im.data.set([...fn((y * w + x) * 4), 255], ((h - 1 - y) * w + x) * 4); }
      g.putImageData(im, 0, 0); return c.toDataURL();
    };
    result[`${name}-cor`] = make((i) => [0, 1, 2].map((k) => 255 * Math.pow(Math.max(0, half(color[i + k])), 1 / 2.2)));
    const edge = new Uint8Array(w * h * 4);
    engine.renderer.readRenderTargetPixels(layer.edges, 0, 0, w, h, edge);
    result[`${name}-bordas`] = make((i) => [edge[i], edge[i + 1], 40 * (nd[i + 3] > 0)]);
    result[`${name}-normal`] = make((i) => (nd[i + 3] > 0 ? [0, 1, 2].map((k) => 127 + 127 * nd[i + k]) : [0, 0, 0]));
  }
  return result;
}, size);
for (const [name, url] of Object.entries(images)) writeFileSync(join(out, `ref-${name}.png`), Buffer.from(url.split(',')[1], 'base64'));
await s.close();
