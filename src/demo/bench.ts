/** Página de tools/bench.mjs. A imagem tem sempre 1920x1080 pixels, seja qual for a janela. */
import { summarize, type Summary } from '../engine';
import { CELL_OPTIONS, createDemoScene, parseMood } from './scene';
import { routeAt, ROUTE_SECONDS } from './walker';

export interface BenchResult { cell: string; mood: string; interval: Summary; cpu: Summary; gpu: Summary | null }
declare global { interface Window { bench: (key: string, mood: string, seconds: number, warmup: number) => Promise<BenchResult>; benchInfo: { gpu: string; width: number; height: number } } }

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const demo = await createDemoScene(canvas, 1920, 1080), { engine } = demo;
const gl = engine.renderer.getContext();
const info = gl.getExtension('WEBGL_debug_renderer_info');

window.bench = (key, mood, seconds, warmup) => new Promise((resolve) => {
  const option = CELL_OPTIONS.find((o) => o.key === key)!;
  engine.setCell(option.cell);
  demo.setMood(parseMood(mood));
  demo.restart();
  const start = performance.now();
  let measuring = false;
  const interval: number[] = [], cpu: number[] = [];
  let last = 0, counted = false;
  const loop = (now: number) => {
    const t = (now - start) / 1000;
    if (!measuring && t >= warmup) { measuring = true; engine.stats.reset(); }
    const dt = last ? (now - last) / 1000 : 1 / 60;
    if (measuring && counted) interval.push(now - last);
    counted = measuring;
    last = now;
    // O tempo de CPU inclui o jogo de teste: controle, animação e pés.
    const before = performance.now();
    demo.step(Math.min(dt, 0.05), routeAt(t % ROUTE_SECONDS));
    demo.follow(dt);
    engine.render();
    if (measuring) cpu.push(performance.now() - before);
    if (t < warmup + seconds) return void requestAnimationFrame(loop);
    const gpu = engine.stats.gpu.samples.summary();
    resolve({ mood, cell: `${option.label} ${option.cell.width}x${option.cell.height}`, interval: summarize(interval), cpu: summarize(cpu), gpu: gpu.count ? gpu : null });
  };
  requestAnimationFrame(loop);
});
window.benchInfo = {
  gpu: String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)),
  width: gl.drawingBufferWidth, height: gl.drawingBufferHeight,
};
