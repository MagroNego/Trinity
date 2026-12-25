/** A página do jogo: teclado, mouse, relógio e painel. `?onda=3` começa na valquíria. */
import { createGame, type Game } from './game';
import { createHud } from './hud';
import type { Orders } from './rules';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!, hero = document.querySelector('#hero')!;
const size = () => {
  const r = devicePixelRatio || 1;
  canvas.style.width = `${innerWidth}px`;
  canvas.style.height = `${innerHeight}px`;
  return [Math.round(innerWidth * r), Math.round(innerHeight * r)] as const;
};
const MOVES: Record<string, readonly [number, number]> = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const ACTIONS: Record<string, 'attack' | 'dash' | 'crescente' | 'constelacao' | 'lua'> = { KeyJ: 'attack', Space: 'dash', ShiftLeft: 'dash', KeyK: 'dash', KeyQ: 'crescente', KeyE: 'constelacao', KeyR: 'lua' };

async function start(): Promise<Game> {
  const game = await createGame(canvas, ...size()), { engine, fight } = game, hud = createHud(), held = new Set<string>(), pressed = new Set<(typeof ACTIONS)[string]>();
  const wave = new URLSearchParams(location.search).get('onda');
  if (wave !== null) game.skipTo(Number(wave));
  addEventListener('resize', () => { game.resize(...size()); });
  addEventListener('blur', () => held.clear());
  addEventListener('keyup', (e) => held.delete(e.code));
  addEventListener('keydown', (e) => {
    if (e.code in MOVES || e.code in ACTIONS) e.preventDefault();
    if (e.repeat) return;
    if (e.code in MOVES) held.add(e.code);
    if (e.code in ACTIONS) pressed.add(ACTIONS[e.code]!);
    if (e.code === 'Enter' && (fight.stage === 'derrota' || fight.stage === 'vitoria')) game.retry();
  });
  addEventListener('mousedown', (e) => { if (e.button === 0) pressed.add('attack'); if (e.button === 2) pressed.add('dash'); });
  addEventListener('contextmenu', (e) => e.preventDefault());

  const orders = (): Orders => {
    let x = 0, y = 0;
    for (const code of held) { x += MOVES[code]![0]; y += MOVES[code]![1]; }
    // Direções da tela viram direções do chão.
    const d = engine.camera.groundDirection(x, y), o: Orders = { x: d.x, z: d.z };
    for (const a of pressed) o[a] = true;
    pressed.clear();
    return o;
  };

  let last = performance.now(), shown = 0, stats = '';
  const loop = (now: number) => {
    requestAnimationFrame(loop);
    let dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    // Passos curtos: numa máquina lenta, nem a investida nem a janela do golpe são puladas.
    let first = orders();
    do { const part = Math.min(dt, 1 / 50); game.step(part, first); first = { x: first.x, z: first.z }; dt -= part; game.follow(part); } while (dt > 0.001);
    engine.render();
    if (now - shown > 500) {
      shown = now;
      const f = engine.stats.interval.summary(), g = engine.stats.gpu.samples.summary();
      stats = `quadro p50 ${f.p50.toFixed(1)}  p95 ${f.p95.toFixed(1)}  p99 ${f.p99.toFixed(1)} ms${g.count ? `\nGPU p50 ${g.p50.toFixed(1)}  p95 ${g.p95.toFixed(1)}  p99 ${g.p99.toFixed(1)} ms` : ''}`;
    }
    hud.update(fight, stats);
  };
  requestAnimationFrame(loop);
  return game;
}

export const game = await start().catch((e: unknown) => {
  hero.textContent = `Falhou ao iniciar: ${e instanceof Error ? e.message : e}`;
  throw e;
});
