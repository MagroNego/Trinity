/** Página de tools/bench.mjs. A imagem tem sempre 1920x1080 pixels, seja qual for a janela. */
import { summarize, type Summary } from '../engine';
import { CELL_OPTIONS, createStage1 } from './stage1';

export interface BenchResult { cell: string; interval: Summary; cpu: Summary; gpu: Summary | null }
declare global { interface Window { bench: (key: string, seconds: number, warmup: number) => Promise<BenchResult>; benchInfo: { gpu: string; width: number; height: number } } }

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const { engine, walkCamera } = await createStage1(canvas, 1920, 1080, CELL_OPTIONS[0]!.cell);
const gl = engine.renderer.getContext();
const info = gl.getExtension('WEBGL_debug_renderer_info');

window.bench = (key, seconds, warmup) => new Promise((resolve) => {
  const option = CELL_OPTIONS.find((o) => o.key === key)!;
  engine.setCell(option.cell);
  const start = performance.now();
  let measuring = false;
  const interval: number[] = [], cpu: number[] = [];
  let last = 0;
  const loop = (now: number) => {
    const t = (now - start) / 1000;
    if (!measuring && t >= warmup) { measuring = true; engine.stats.reset(); last = 0; }
    if (measuring && last) interval.push(now - last);
    last = now;
    walkCamera(t);
    const before = performance.now();
    engine.render();
    if (measuring) cpu.push(performance.now() - before);
    if (t < warmup + seconds) return void requestAnimationFrame(loop);
    const gpu = engine.stats.gpu.samples.summary();
    resolve({ cell: `${option.label} ${option.cell.width}x${option.cell.height}`, interval: summarize(interval), cpu: summarize(cpu), gpu: gpu.count ? gpu : null });
  };
  requestAnimationFrame(loop);
});
window.benchInfo = {
  gpu: String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)),
  width: gl.drawingBufferWidth, height: gl.drawingBufferHeight,
};
