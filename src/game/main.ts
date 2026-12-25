/** A página do jogo: relógio, menus e a passagem de um capítulo a outro. `?capitulo=vila` pula o título; `?onda=3` vai direto à valquíria. */
import mono from '../../assets/fonts/jetbrains-mono-latin-500.woff2?inline';
import gothic from '../../assets/fonts/pirata-one-latin-400.woff2?inline';
import { createGame, type Game } from './game';
import { loadJourney, might, saveJourney } from './journey';
import { type RealmId, REALMS } from './realms';
import type { Orders } from './rules';
import { Cinema } from './ui/cinema';
import { freshTally, Hud } from './ui/hud';
import { Input } from './ui/input';
import { archCenter, Menu, type ScreenName } from './ui/menu';
import { LOOKS } from './ui/paint';
import { load, save } from './ui/settings';
import { FACE, Skin } from './ui/skin';
import css from './ui/ui.css?inline';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!, ui = document.querySelector<HTMLElement>('#ui')!, boot = document.querySelector<HTMLElement>('#boot')!;
const style = document.createElement('style');
style.textContent = `@font-face { font-family: "Pirata One"; src: url(${gothic}) format("woff2"); }\n@font-face { font-family: "Letra do mundo"; src: url(${mono}) format("woff2"); }\n${css}`;
document.head.append(style);

const settings = load(), journey = loadJourney();
const size = () => {
  const r = (devicePixelRatio || 1) * settings.graphics.scale;
  canvas.style.width = `${innerWidth}px`;
  canvas.style.height = `${innerHeight}px`;
  return [Math.max(2, Math.round(innerWidth * r)), Math.max(2, Math.round(innerHeight * r))] as const;
};
const STILL: Orders = { x: 0, z: 0 };
/** Quanto cada lugar fica no fundo do título. */
const SCENE_TIME = 15;

async function start(): Promise<Game> {
  const [game] = await Promise.all([createGame(canvas, ...size()), document.fonts.load(`40px ${FACE}`), document.fonts.load('16px "Letra do mundo"')]), { engine, fight } = game;
  const skin = new Skin(engine, ui), input = new Input(settings), hud = new Hud(settings), cinema = new Cinema(skin);
  ui.append(hud.root);
  hud.resize(skin);
  fight.might = might(journey);
  let playing = false, tally = freshTally(), over = false, lens = 0, shape = size().join();
  const applied = () => { game.setGraphics(settings.graphics, lens); const s = size(); if (s.join() !== shape) { shape = s.join(); game.resize(...s); } };
  const setLens = (v: number) => { lens = v; applied(); };

  // ----------------------------------------------------------------------------------------------- o fundo dos menus
  const view = { x: 0.76, y: 0.54, zoom: 235 };
  let backdrop: RealmId = 'vila', since = 0, waiting = 0;
  /** A interface toma as cores do lugar que está na tela. */
  const wear = (id: RealmId) => { skin.look = LOOKS[id]; document.documentElement.style.setProperty('--lugar', `rgb(${skin.look.accent.map((v) => Math.round(v * 255)).join(' ')})`); };
  const pose = (id: RealmId) => { backdrop = id; game.travel(id); game.pose(); wear(id); since = 0; };
  const look = (screen: ScreenName, at: number) => {
    if (playing) return;
    if (screen === 'capitulos') {
      // O herói fica no meio do arco aberto.
      Object.assign(view, { x: archCenter(at), y: 0.56, zoom: 215 });
      clearTimeout(waiting);
      // Passando depressa pelas cartas, só a que ficar é montada.
      waiting = window.setTimeout(() => { if (menu.now !== 'capitulos') return; if (backdrop !== REALMS[at]!.id) pose(REALMS[at]!.id); requestAnimationFrame(() => requestAnimationFrame(() => menu.ready())); }, 180);
    } else Object.assign(view, screen === 'titulo' ? { x: 0.76, y: 0.54, zoom: 235 } : { x: 0.83, y: 0.54, zoom: 215 });
  };

  // ------------------------------------------------------------------------------------------------------- a partida
  const closeMenu = () => { menu.close(); input.menu = false; input.release(); setLens(0); };
  const enter = (id: RealmId) => {
    game.travel(id);
    wear(id);
    settings.reached = id;
    save(settings);
    playing = true;
    over = false;
    closeMenu();
    cinema.clear();
    cinema.chapter(REALMS.find((r) => r.id === id)!);
  };
  const toTitle = () => { playing = over = false; cinema.clear(); input.menu = true; lens = 1; pose(REALMS.find((r) => r.id === settings.reached)?.id ?? 'vila'); applied(); menu.open('titulo'); };
  const pause = () => { if (!playing || cinema.busy || menu.now) return; input.menu = true; input.release(); setLens(1); menu.open('pausa'); };
  const menu = new Menu(ui, settings, input, {
    look, apply: applied, tally: () => tally,
    where() { const r = REALMS.find((o) => o.id === game.worlds.id)!, { stage, wave: n, place } = fight; return `${r.name}  ·  ${fight.boss ? fight.boss.guard.name : stage === 'onda' || stage === 'pausa' ? `onda ${n + 1} de ${place.waves.length}` : stage === 'passagem' ? 'a passagem está aberta' : 'a caminho'}`; },
    hero: () => game.spot(),
    start(id) { void cinema.cross(LOOKS[id], () => { tally = freshTally(); enter(id); }); },
    resume: closeMenu,
    retry() { void cinema.cross(skin.look, () => { if (over && fight.stage === 'vitoria') tally = freshTally(); over = false; cinema.clear(); game.retry(); closeMenu(); }); },
    leave() { void cinema.cross(LOOKS[settings.reached ?? 'vila'], toTitle); },
  });
  game.onCross = (to) => { void cinema.cross(LOOKS[to], () => enter(to)); };
  input.onPause = pause;
  input.onDevice = (pad) => { hud.pad = pad; menu.setPad(pad); };
  addEventListener('blur', pause);
  addEventListener('resize', () => { applied(); skin.resize(); hud.resize(skin); });

  const query = new URLSearchParams(location.search), wave = query.get('onda'), chapter = REALMS.find((r) => r.id === (query.get('capitulo') ?? (wave === null ? '' : 'lua')));
  if (chapter) { game.travel(chapter.id); wear(chapter.id); playing = true; closeMenu(); if (wave !== null) game.skipTo(Number(wave)); } else toTitle();

  // ------------------------------------------------------------------------------------------------------- o relógio
  let last = performance.now(), shown = 0, drawn = 1, stats = '';
  const play = (dt: number) => {
    // Com o fim na tela, a cena segue viva, mas ninguém manda no herói.
    let first = menu.now ? (input.release(), STILL) : input.orders((x, y) => engine.camera.groundDirection(x, y), (x, y) => game.under(x, y));
    // Passos curtos: numa máquina lenta, nem a investida nem a janela do golpe são puladas.
    do {
      const part = Math.min(dt, 1 / 50);
      game.step(part, first);
      hud.react(fight.events, tally);
      for (const e of fight.events) {
        if (e.type === 'chefe') cinema.letterbox(true);
        else if (e.type === 'pouso') { if (fight.stage === 'descida') cinema.boss(fight.boss!.guard); }
        else if (e.type === 'queda') tally.falls++;
        // Guardado a cada queda: fechar a página no meio da luta não perde nada.
        else if (e.type === 'despojo') { journey.coins += e.coins; journey.sparks += e.sparks; if (e.loot) journey.bag[e.loot] += e.count; saveJourney(journey); }
      }
      first = { x: first.x, z: first.z, holding: first.holding, look: first.look };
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
      if (menu.now === 'titulo' && since > SCENE_TIME && !cinema.busy) { const i = REALMS.findIndex((r) => r.id === backdrop); const { id } = REALMS[(i + 1) % REALMS.length]!; void cinema.cross(LOOKS[id], () => { if (!playing) pose(id); }); }
    }
    // As letras da interface andam a 30 quadros: mais que isso ninguém vê, e a luta fica com o resto.
    drawn += dt;
    if (drawn > 1 / 31) {
      const part = drawn;
      drawn = 0;
      skin.time += part;
      for (const c of [skin.veil, skin.fine, skin.top]) c.clear();
      menu.paint(skin, now, part);
      cinema.paint(now, part);
      for (const c of [skin.veil, skin.fine, skin.top]) c.flush();
      if (playing && !menu.now) hud.paint(skin.time);
    }
    hud.root.classList.toggle('fora', !playing || !!menu.now || cinema.wide);
    document.body.classList.toggle('mira', playing && !menu.now);
    engine.render();
    if (now - shown > 500) {
      shown = now;
      const f = engine.stats.interval.summary(), g = engine.stats.gpu.samples.summary();
      stats = settings.stats ? `quadro p50 ${f.p50.toFixed(1)}  p95 ${f.p95.toFixed(1)}  p99 ${f.p99.toFixed(1)} ms${g.count ? `\nGPU p50 ${g.p50.toFixed(1)}  p95 ${g.p95.toFixed(1)}  p99 ${g.p99.toFixed(1)} ms` : ''}` : '';
    }
    if (playing) hud.update(fight, dt, stats, journey);
  };
  requestAnimationFrame(loop);
  boot.classList.add('on');
  return game;
}

export const game = await start().catch((e: unknown) => {
  boot.textContent = `Falhou ao iniciar: ${e instanceof Error ? e.message : e}`;
  throw e;
});
