/** Página de tools/bench.mjs. A imagem tem sempre 1920x1080 pixels, seja qual for a janela. */
import { type AsciiEngine, summarize, type Summary } from '../engine';
import { createBot } from '../game/bot';
import { createGame, type Game } from '../game/game';
import { CELL_OPTIONS, createDemoScene, parseMood } from './scene';
import { routeAt, ROUTE_SECONDS } from './walker';

export interface BenchResult { cell: string; mood: string; interval: Summary; cpu: Summary; gpu: Summary | null }
declare global { interface Window { bench: (key: string, mood: string, seconds: number, warmup: number) => Promise<BenchResult>; benchInfo: { gpu: string; width: number; height: number } } }

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const demo = await createDemoScene(canvas, 1920, 1080);
const gl = demo.engine.renderer.getContext();
const info = gl.getExtension('WEBGL_debug_renderer_info');

/** A luta, jogada pelo robô: a última onda e depois a valquíria, sem parar. Só é montada se for medida. */
let game: Game | null = null;
async function fight(): Promise<{ engine: AsciiEngine; step: (dt: number) => void }> {
  if (!game) {
    const own = document.createElement('canvas');
    canvas.after(own);
    canvas.style.display = 'none';
    game = await createGame(own, 1920, 1080);
  }
  const g = game, bot = createBot();
  g.skipTo(2);
  return { engine: g.engine, step(dt) {
    if ((g.fight.stage === 'vitoria' && g.fight.since > 3) || g.fight.stage === 'derrota') g.skipTo(2);
    g.step(dt, bot(g.fight));
    g.follow(dt);
  } };
}

window.bench = async (key, mood, seconds, warmup) => {
  const option = CELL_OPTIONS.find((o) => o.key === key)!, luta = mood === 'luta' ? await fight() : null, engine = luta?.engine ?? demo.engine;
  engine.setCell(option.cell);
  if (!luta) { demo.setMood(parseMood(mood)); demo.restart(); }
  return new Promise((resolve) => {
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
      // O tempo de CPU inclui o jogo de teste: controle, regras, animação e pés.
      const before = performance.now();
      if (luta) luta.step(Math.min(dt, 0.05));
      else { demo.step(Math.min(dt, 0.05), routeAt(t % ROUTE_SECONDS)); demo.follow(dt); }
      engine.render();
      if (measuring) cpu.push(performance.now() - before);
      if (t < warmup + seconds) return void requestAnimationFrame(loop);
      const gpu = engine.stats.gpu.samples.summary();
      resolve({ mood, cell: `${option.label} ${option.cell.width}x${option.cell.height}`, interval: summarize(interval), cpu: summarize(cpu), gpu: gpu.count ? gpu : null });
    };
    requestAnimationFrame(loop);
  });
};
window.benchInfo = {
  gpu: String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)),
  width: gl.drawingBufferWidth, height: gl.drawingBufferHeight,
};
