/**
 * O experimento do personagem: ele andando pelo Bosque, sem inimigos, sem menus e sem combate. Nada daqui entra no jogo: a página do jogo não
 * importa este arquivo. `?capuz` começa com ele na cabeça; `?celula=4x6` escolhe o tamanho da letra do corpo.
 */
import { cellFor, PROFILES } from '../game/graphics';
import { createGame } from '../game/game';
import { density } from '../models/density';
import { EMBROIDERY, embroidery } from '../models/noble/noble';
import { bosqueLand } from '../world/bosque';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!, guide = document.querySelector<HTMLElement>('#guia')!, wait = document.querySelector<HTMLElement>('#espera')!, query = new URLSearchParams(location.search);
/** A letra do corpo dele, da que o jogo usa hoje à mais miúda. Sem escolha, ela acompanha o tamanho dele na tela: longe, a miúda; perto, a média. */
const CELLS = [{ width: 5, height: 8 }, { width: 4, height: 6 }, { width: 3, height: 5 }] as const, asked = CELLS.findIndex((c) => `${c.width}x${c.height}` === query.get('celula'));
const ZOOM = { least: 0.6, most: 3.4 } as const;

async function start() {
  density.dense = true;
  const size = () => [Math.max(1, Math.round(innerWidth * devicePixelRatio)), Math.max(1, Math.round(innerHeight * devicePixelRatio))] as const;
  const game = await createGame(canvas, ...size(), 'nobre'), { engine, demo, fight } = game, { hood, pull } = demo.hero, graphics = { ...PROFILES.cinema };
  game.setGraphics(graphics);
  game.travel('bosque');
  // Só o lugar e ele: ninguém espera pelo caminho, e o templo não fecha.
  Object.assign(fight, { place: { ...fight.place, camps: [], rounds: [], waves: [], arena: { x: 9e5, z: 9e5, r: 1 } }, kit: 'nove' });
  const arms = pull.flatMap((c) => [demo.animator.addOverlay(c, 'DEF-shoulderL', 0), demo.animator.addOverlay(c, 'DEF-neck', 0)]);
  let cell = asked, slow = false, told = 9, shown = -1, level = 2;
  const { camera } = engine, fit = () => (cell >= 0 ? cell : camera.pixelsPerUnit < EMBROIDERY[0] ? 2 : 1);
  const letters = () => engine.setCell(cellFor(graphics, game.closeness, engine.layers.scenery.options.cellWidth), CELLS[(shown = fit())]!);
  letters();
  game.closeness = 1.7;
  // Na estrada, em campo aberto. O enquadramento largo da cachoeira fica de fora: aqui o que interessa é ele.
  const home = bosqueLand.at(-6, 40);
  Object.assign(fight.hero, { x: home.x, z: home.z, heading: 0.6 });
  Object.assign(game.worlds.now, { views: [] });
  if (hood && query.has('capuz')) hood.want = true;
  const say = () => { guide.innerHTML = `<b>WASD</b> anda    <b>Shift</b> corre    <b>C</b> ${slow ? 'passo normal' : 'passo lento'}    <b>H</b> ${hood?.want ? 'tira o capuz' : 'põe o capuz'}\n<b>roda do mouse</b> aproxima    <b>V</b> de perto    <b>G</b> letra do corpo: ${cell < 0 ? 'conforme a distância' : `${CELLS[cell]!.width}x${CELLS[cell]!.height}`}    <b>J</b> esconde isto`; guide.classList.remove('some'); told = 9; };
  const held = new Set<string>();
  addEventListener('keydown', (e) => {
    if (e.repeat) return;
    held.add(e.code);
    if (e.code === 'KeyH' && hood) { hood.want = !hood.want; say(); }
    else if (e.code === 'KeyG') { cell = cell + 1 < CELLS.length ? cell + 1 : -1; letters(); say(); }
    else if (e.code === 'KeyC') { slow = !slow; say(); }
    else if (e.code === 'KeyV') game.closeness = game.closeness > 2.4 ? 1.7 : 3;
    else if (e.code === 'KeyJ') { if (guide.classList.contains('some')) say(); else guide.classList.add('some'); }
    else if (!/^(Key[WASD]|Arrow|Shift)/.test(e.code)) return;
    if (/^Arrow/.test(e.code)) e.preventDefault();
  });
  addEventListener('keyup', (e) => held.delete(e.code));
  addEventListener('blur', () => held.clear());
  addEventListener('wheel', (e) => { game.closeness = Math.min(ZOOM.most, Math.max(ZOOM.least, game.closeness * Math.exp(-Math.sign(e.deltaY) * 0.1))); }, { passive: true });
  addEventListener('resize', () => game.resize(...size()));
  const down = (...codes: string[]) => (codes.some((c) => held.has(c)) ? 1 : 0);
  const step = (dt: number) => {
    const right = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft'), up = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown'), way = engine.camera.groundDirection(right, up), k = slow ? 0.34 : 1;
    for (const [i, a] of arms.entries()) a.weight = (hood?.reach ?? 0) * (i < 2 ? 1 - (hood?.up ?? 0) : hood?.up ?? 0);
    fight.hero.life = fight.might.life;
    game.step(dt, { x: way.x * k, z: way.z * k, run: held.has('ShiftLeft') || held.has('ShiftRight') });
  };
  /** A letra e o bordado conforme o tamanho dele na tela. Fazer isto refaz a grade: só quando muda. */
  const dress = () => {
    const to = EMBROIDERY.filter((p) => camera.pixelsPerUnit >= p).length as 0 | 1 | 2;
    if (to !== level) engine.materials.retune('nb-bordado', embroidery((level = to) as 0 | 1 | 2));
    if (fit() !== shown) letters();
  };
  let last = performance.now();
  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    game.follow(dt);
    dress();
    engine.render();
    if ((told -= dt) < 0) guide.classList.add('some');
    requestAnimationFrame(loop);
  };
  say();
  game.follow(Infinity);
  engine.render();
  wait.classList.add('fim');
  Object.assign(window, { heroi: { game, step, dress, letters: (i: number) => { cell = i; letters(); } } });
  requestAnimationFrame(loop);
}
start().catch((e: unknown) => { wait.textContent = `Não abriu: ${e instanceof Error ? e.message : String(e)}`; throw e; });
