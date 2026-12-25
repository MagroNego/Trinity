/** A página do jogo: relógio, menus e a passagem de um capítulo a outro. `?capitulo=vila` pula o título; `?onda=3` vai direto à valquíria. */
import font from '../../assets/fonts/anton-latin-400.woff2?inline';
import { createGame, type Game } from './game';
import { type RealmId, REALMS } from './realms';
import { Cinema } from './ui/cinema';
import { freshTally, Hud } from './ui/hud';
import { Input } from './ui/input';
import { Menu, type ScreenName } from './ui/menu';
import { load, save } from './ui/settings';
import css from './ui/ui.css?inline';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!, ui = document.querySelector<HTMLElement>('#ui')!, boot = document.querySelector<HTMLElement>('#boot')!;
const style = document.createElement('style');
style.textContent = `@font-face { font-family: Anton; src: url(${font}) format("woff2"); }\n${css}`;
document.head.append(style);

const settings = load();
const size = () => {
  const r = (devicePixelRatio || 1) * settings.graphics.scale;
  canvas.style.width = `${innerWidth}px`;
  canvas.style.height = `${innerHeight}px`;
  return [Math.max(2, Math.round(innerWidth * r)), Math.max(2, Math.round(innerHeight * r))] as const;
};
const STILL = { x: 0, z: 0 };
/** Quanto cada lugar fica no fundo do título. */
const SCENE_TIME = 15;

async function start(): Promise<Game> {
  const game = await createGame(canvas, ...size()), { engine, fight } = game;
  const input = new Input(settings), hud = new Hud(settings), cinema = new Cinema(ui);
  ui.prepend(hud.root);
  let playing = false, tally = freshTally(), over = false, lens = 0, shape = size().join();
  const applied = () => { game.setGraphics(settings.graphics, lens); const s = size(); if (s.join() !== shape) { shape = s.join(); game.resize(...s); } };
  const setLens = (v: number) => { lens = v; applied(); };

  // ----------------------------------------------------------------------------------------------- o fundo dos menus
  const view = { x: 0.71, y: 0.55, zoom: 235 };
  let backdrop: RealmId = 'vila', since = 0, waiting = 0;
  const pose = (id: RealmId) => { backdrop = id; game.travel(id); game.pose(); since = 0; };
  const look = (screen: ScreenName, at: number) => {
    if (playing) return;
    if (screen === 'capitulos') {
      // A janela da carta aberta ocupa 3,2 partes de 6,2; o herói fica no meio dela.
      Object.assign(view, { x: 0.05 + 0.9 * ((at + 1.6) / 6.2), y: 0.47, zoom: 205 });
      clearTimeout(waiting);
      // Passando depressa pelas cartas, só a que ficar é montada.
      waiting = window.setTimeout(() => { if (menu.now !== 'capitulos') return; if (backdrop !== REALMS[at]!.id) pose(REALMS[at]!.id); requestAnimationFrame(() => requestAnimationFrame(() => menu.ready())); }, 180);
    } else Object.assign(view, screen === 'titulo' ? { x: 0.71, y: 0.55, zoom: 235 } : { x: 0.81, y: 0.45, zoom: 215 });
  };

  // ------------------------------------------------------------------------------------------------------- a partida
  const closeMenu = () => { menu.close(); input.menu = false; input.release(); hud.root.classList.remove('fora'); setLens(0); };
  const enter = (id: RealmId) => {
    game.travel(id);
    settings.reached = id;
    save(settings);
    playing = true;
    over = false;
    closeMenu();
    cinema.clear();
    cinema.chapter(REALMS.find((r) => r.id === id)!);
  };
  const toTitle = () => { playing = over = false; cinema.clear(); hud.root.classList.add('fora'); input.menu = true; lens = 1; pose(REALMS.find((r) => r.id === settings.reached)?.id ?? 'vila'); applied(); menu.open('titulo'); };
  const pause = () => { if (!playing || cinema.busy || menu.now) return; input.menu = true; input.release(); hud.root.classList.add('fora'); setLens(1); menu.open('pausa'); };
  const menu = new Menu(ui, settings, input, {
    look, apply: applied, tally: () => tally,
    start(id) { void cinema.cross(() => { tally = freshTally(); enter(id); }); },
    resume: closeMenu,
    retry() { void cinema.cross(() => { if (over && fight.stage === 'vitoria') tally = freshTally(); over = false; cinema.clear(); game.retry(); closeMenu(); }); },
    leave() { void cinema.cross(toTitle); },
  });
  game.onCross = (to) => { void cinema.cross(() => enter(to)); };
  input.onPause = pause;
  input.onDevice = (pad) => { hud.pad = pad; menu.setPad(pad); };
  addEventListener('blur', pause);
  addEventListener('resize', applied);

  const query = new URLSearchParams(location.search), wave = query.get('onda'), chapter = REALMS.find((r) => r.id === (query.get('capitulo') ?? (wave === null ? '' : 'lua')));
  if (chapter) { game.travel(chapter.id); playing = true; closeMenu(); if (wave !== null) game.skipTo(Number(wave)); } else toTitle();

  // ------------------------------------------------------------------------------------------------------- o relógio
  let last = performance.now(), shown = 0, stats = '';
  const play = (dt: number) => {
    // Com o fim na tela, a cena segue viva, mas ninguém manda no herói.
    let first = menu.now ? (input.release(), STILL) : input.orders((x, y) => engine.camera.groundDirection(x, y));
    // Passos curtos: numa máquina lenta, nem a investida nem a janela do golpe são puladas.
    do {
      const part = Math.min(dt, 1 / 50);
      game.step(part, first);
      hud.react(fight.events, tally);
      for (const e of fight.events) {
        if (e.type === 'chefe') cinema.letterbox(true);
        else if (e.type === 'pouso') { if (fight.stage === 'descida') cinema.boss(); }
        else if (e.type === 'queda') tally.falls++;
      }
      first = { x: first.x, z: first.z };
      dt -= part;
      game.follow(part);
      if (fight.stage !== 'vitoria' && fight.stage !== 'derrota') tally.time += part;
    } while (dt > 0.001);
    const { stage } = fight;
    if (stage === 'chefe' && fight.since > 1.2 && fight.since < 2) cinema.letterbox(false);
    if (stage === 'vitoria' && fight.since < 3) cinema.letterbox(true);
    if (!over && ((stage === 'derrota' && fight.since > 1.6) || (stage === 'vitoria' && fight.since > 4.4))) {
      over = true;
      cinema.letterbox(false);
      input.menu = true;
      hud.root.classList.add('fora');
      setLens(1);
      menu.open(stage);
    }
  };
  const loop = (now: number) => {
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    input.poll(dt);
    // Com a cortina fechada, a luta espera.
    if (playing && (!menu.now || over)) play(cinema.busy && fight.stage !== 'travessia' ? 0.001 : dt);
    else if (!playing) {
      since += dt;
      game.idle(dt);
      game.frame(view.x, view.y, view.zoom, dt);
      if (menu.now === 'titulo' && since > SCENE_TIME && !cinema.busy) { const i = REALMS.findIndex((r) => r.id === backdrop); void cinema.cross(() => { if (!playing) pose(REALMS[(i + 1) % REALMS.length]!.id); }); }
    }
    menu.update(now);
    engine.render();
    if (now - shown > 500) {
      shown = now;
      const f = engine.stats.interval.summary(), g = engine.stats.gpu.samples.summary();
      stats = settings.stats ? `quadro p50 ${f.p50.toFixed(1)}  p95 ${f.p95.toFixed(1)}  p99 ${f.p99.toFixed(1)} ms${g.count ? `\nGPU p50 ${g.p50.toFixed(1)}  p95 ${g.p95.toFixed(1)}  p99 ${g.p99.toFixed(1)} ms` : ''}` : '';
    }
    if (playing) hud.update(fight, dt, stats);
  };
  requestAnimationFrame(loop);
  boot.classList.add('on');
  return game;
}

export const game = await start().catch((e: unknown) => {
  boot.textContent = `Falhou ao iniciar: ${e instanceof Error ? e.message : e}`;
  throw e;
});
