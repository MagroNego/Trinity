/** Página controlada por tools/fight.mjs: a luta, quadro a quadro, com o jogador automático no controle. */
import { createBot } from './bot';
import { createGame, type Game } from './game';
import type { Orders } from './rules';

declare global { interface Window { game: Game; advance: (seconds: number, orders?: Orders) => string; until: (what: string, limit: number) => number; shot: () => string; fightReady: boolean } }
const params = new URLSearchParams(location.search), canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const game = await createGame(canvas, Number(params.get('w') ?? 1920), Number(params.get('h') ?? 1080));
const bot = createBot();
window.game = game;
/** Sem `orders`, joga sozinho. Passos de 1/60 s; só o fim é desenhado. */
window.advance = (seconds, orders) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) { game.step(1 / 60, orders ? { ...orders, attack: orders.attack && i === 0, dash: orders.dash && i === 0 } : bot(game.fight)); game.follow(1 / 60); }
  return `${game.fight.stage} ${game.fight.wave} vida ${game.fight.hero.life}`;
};
/** Joga até acontecer algo: um tipo de evento, ou `estado:varrida` para o que a valquíria está fazendo. */
window.until = (what, limit) => {
  let t = 0;
  for (; t < limit; t += 1 / 60) {
    game.step(1 / 60, bot(game.fight));
    game.follow(1 / 60);
    if (what.startsWith('estado:') ? game.fight.boss?.state === what.slice(7) : game.fight.events.some((e) => e.type === what)) return t;
  }
  return -1;
};
window.shot = () => { for (let i = 0; i < 2; i++) game.engine.render(); return canvas.toDataURL('image/png'); };
window.fightReady = true;
