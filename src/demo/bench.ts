/** Página de tools/bench.mjs. A imagem tem sempre 1920x1080 pixels, seja qual for a janela. */
import { type AsciiEngine, summarize, type Summary } from '../engine';
import { createBot } from '../game/bot';
import { createGame, type Game } from '../game/game';
import { PROFILES, type Quality } from '../game/graphics';
import { isRealm } from '../game/realms';
import { CELL_OPTIONS, createDemoScene, parseMood } from './scene';
import { density } from '../models/density';
import { Land } from '../world/land';
import { routeAt, ROUTE_SECONDS } from './walker';

export interface BenchResult { cell: string; mood: string; interval: Summary; cpu: Summary; gpu: Summary | null }
declare global { interface Window { bench: (key: string, mood: string, seconds: number, warmup: number) => Promise<BenchResult>; benchInfo: { gpu: string; width: number; height: number } } }

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const demo = await createDemoScene(canvas, 1920, 1080);
const gl = demo.engine.renderer.getContext();
const info = gl.getExtension('WEBGL_debug_renderer_info');

/**
 * A luta, jogada pelo robô: a última onda e depois o chefe, sem parar. Só é montada se for medida. Roda num perfil gráfico do
 * jogo, com a célula e a resolução dele: é o que o jogador vê. `luta:equilibrado` muda o perfil; `luta:cinema:andar9`, o lugar.
 */
/** O passeio: corre pelo Bosque aberto, do lago ao moinho e de volta, com o terreno sendo montado em volta. É onde um engasgo apareceria. */
const WALK = [[8, 5], [4, 20], [-7, 40], [-8.4, 60], [8, 82], [40, 98], [56, 120], [60, 142], [66, 160], [60, 142], [56, 120], [40, 98], [8, 82], [-8.4, 60], [-7, 40], [4, 20]] as const;
let game: Game | null = null;
async function fight(quality: Quality, place: string, walk = false): Promise<{ engine: AsciiEngine; step: (dt: number) => void }> {
  if (!game) {
    const own = document.createElement('canvas');
    canvas.after(own);
    canvas.style.display = 'none';
    // A mata entra na grade do primeiro perfil medido: trocar no meio pediria montar tudo de novo.
    density.dense = PROFILES[quality].dense;
    game = await createGame(own, 1920, 1080);
  }
  const g = game, bot = createBot(), { scale } = PROFILES[quality];
  if (!isRealm(place)) throw new Error(`Lugar desconhecido: ${place}`);
  g.travel(place);
  g.setGraphics(PROFILES[quality]);
  g.resize(Math.round(1920 * scale), Math.round(1080 * scale));
  if (walk) {
    const { hero, place: { land, camps } } = g.fight;
    if (!(land instanceof Land)) throw new Error(`Não é terra aberta: ${place}`);
    for (const c of camps ?? []) g.fight.woken.add(c.id);
    let next = 0;
    return { engine: g.engine, step(dt) {
      const [u, v] = WALK[next]!, to = land.at(u, v), dx = to.x - hero.x, dz = to.z - hero.z, d = Math.hypot(dx, dz);
      if (d < 1.5) next = (next + 1) % WALK.length;
      g.step(dt, { x: dx / (d || 1), z: dz / (d || 1) });
      g.follow(dt);
    } };
  }
  g.skipTo(2);
  return { engine: g.engine, step(dt) {
    if ((g.fight.stage === 'vitoria' && g.fight.since > 3) || g.fight.stage === 'derrota') g.skipTo(2);
    g.step(dt, bot(g.fight));
    g.follow(dt);
  } };
}

window.bench = async (key, mood, seconds, warmup) => {
  const option = CELL_OPTIONS.find((o) => o.key === key)!, [kind, quality = 'cinema', place = kind === 'passeio' ? 'bosque' : 'lua'] = mood.split(':'), played = kind === 'luta' || kind === 'passeio';
  if (played && !(quality in PROFILES)) throw new Error(`Perfil desconhecido: ${quality}`);
  const luta = played ? await fight(quality as Quality, place, kind === 'passeio') : null, engine = luta?.engine ?? demo.engine;
  if (!luta) { engine.setCell(option.cell); demo.setMood(parseMood(mood)); demo.restart(); }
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
      const { cellWidth, cellHeight } = engine.layers.scenery.options, { width, height } = engine.renderer.domElement;
      resolve({ mood, cell: `${cellWidth}x${cellHeight} em ${width}x${height}`, interval: summarize(interval), cpu: summarize(cpu), gpu: gpu.count ? gpu : null });
    };
    requestAnimationFrame(loop);
  });
};
window.benchInfo = {
  gpu: String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)),
  width: gl.drawingBufferWidth, height: gl.drawingBufferHeight,
};
