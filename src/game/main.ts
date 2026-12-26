/** A página do jogo: relógio, menus e a passagem de um capítulo a outro. `?capitulo=vila` pula o título; `?onda=3` vai direto à valquíria. */
import mono from '../../assets/fonts/jetbrains-mono-latin-500.woff2?inline';
import gothic from '../../assets/fonts/pirata-one-latin-400.woff2?inline';
import type { NeighborId } from './folk';
import { PROFILES, type Quality } from './graphics';
import { createGame, type Game } from './game';
import { CHEST, loadJourney, might, openChest, saveJourney } from './journey';
import { Sound } from './audio/sound';
import { cardOf, type RealmId, REALMS } from './realms';
import { floorOf, FLOORS } from './tower';
import type { Orders } from './rules';
import { Cinema } from './ui/cinema';
import { freshTally, Hud } from './ui/hud';
import { Input } from './ui/input';
import { archCenter, Menu, type ScreenName } from './ui/menu';
import { LOOKS } from './ui/paint';
import { load, save, ZOOM } from './ui/settings';
import { FACE, Skin } from './ui/skin';
import { Spoils } from './ui/spoils';
import css from './ui/ui.css?inline';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!, ui = document.querySelector<HTMLElement>('#ui')!, boot = document.querySelector<HTMLElement>('#boot')!;
const style = document.createElement('style');
style.textContent = `@font-face { font-family: "Pirata One"; src: url(${gothic}) format("woff2"); }\n@font-face { font-family: "Letra do mundo"; src: url(${mono}) format("woff2"); }\n${css}`;
document.head.append(style);

const settings = load(), journey = loadJourney();
/** O que o programa pede ao abrir: rodar fora do navegador e com que perfil de imagem. */
const asked = new URLSearchParams(location.search), profile = asked.get('perfil');
if (profile && profile in PROFILES && (settings.quality === 'sua' ? false : settings.quality !== profile)) { settings.quality = profile as Quality; settings.graphics = { ...PROFILES[profile as Quality] }; }
const size = () => {
  const r = (devicePixelRatio || 1) * settings.graphics.scale;
  canvas.style.width = `${innerWidth}px`;
  canvas.style.height = `${innerHeight}px`;
  return [Math.max(2, Math.round(innerWidth * r)), Math.max(2, Math.round(innerHeight * r))] as const;
};
const STILL: Orders = { x: 0, z: 0 };
/** O título: ele descansa na laje do lago, com a queda atrás. Onde ele fica na tela, e o zoom. */
const TITLE = { x: 0.745, y: 0.6, zoom: 204 } as const;

async function start(): Promise<Game> {
  const [game] = await Promise.all([createGame(canvas, ...size(), settings.body), document.fonts.load(`40px ${FACE}`), document.fonts.load('16px "Letra do mundo"')]), { engine, fight } = game;
  // Placa que recusa um shader deixa a tela vazia, sem erro nenhum à vista. Melhor parar e dizer qual foi.
  engine.renderer.debug.onShaderError = (gl, program, _, fragment) => {
    const name = /#define SHADER_NAME (.*)/.exec(gl.getShaderSource(fragment) ?? '')?.[1] ?? '?', log = (gl.getProgramInfoLog(program) || gl.getShaderInfoLog(fragment) || 'sem detalhe').trim().slice(0, 300);
    boot.classList.remove('on');
    boot.textContent = `A sua placa de vídeo recusou uma parte do desenho (${name}).\nMande esta tela para quem fez o jogo:\n\n${log}`;
    console.error(name, log);
  };
  const skin = new Skin(engine, ui), input = new Input(settings), hud = new Hud(settings), cinema = new Cinema(skin);
  const spoils = new Spoils();
  hud.root.prepend(spoils.root);
  ui.append(hud.root);
  hud.resize(skin);
  fight.might = might(journey);
  let playing = false, tally = freshTally(), over = false, lens = 0, shape = size().join();
  const sound = new Sound(settings.sound);
  // O navegador só deixa tocar depois do primeiro toque de alguém.
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => sound.wake(), { capture: true });
  // No programa não há essa regra: a música já entra com o título.
  if (asked.has('programa')) sound.wake();
  const side = (at: { x: number; z: number }) => (game.spot(at)[0] - 0.5) * 1.6;
  const applied = () => { sound.level(settings.sound); game.closeness = settings.zoom; game.setGraphics(settings.graphics, lens); const s = size(); if (s.join() !== shape) { shape = s.join(); game.resize(...s); } };
  const setLens = (v: number) => { lens = v; applied(); };

  // ----------------------------------------------------------------------------------------------- o fundo dos menus
  const view = { ...TITLE };
  let backdrop: RealmId = 'vila', since = 0, waiting = 0;
  /** A interface toma as cores do lugar que está na tela. */
  const wear = (id: RealmId) => { sound.scene(id); skin.look = LOOKS[id]; document.documentElement.style.setProperty('--lugar', `rgb(${skin.look.accent.map((v) => Math.round(v * 255)).join(' ')})`); };
  const pose = (id: RealmId) => { backdrop = id; game.travel(id); game.pose(); wear(id); since = 0; };
  const look = (screen: ScreenName, at: number) => {
    if (playing) {
      // No equipamento a câmera chega perto dele, como chega de quem conversa.
      if (screen === 'equipamento') facing = { x: fight.hero.x, z: fight.hero.z }; else if (screen === 'pausa') facing = null;
      return;
    }
    if (screen === 'capitulos') {
      // O herói fica no meio do arco aberto.
      Object.assign(view, { x: archCenter(at), y: 0.56, zoom: 215 });
      clearTimeout(waiting);
      // Passando depressa pelas cartas, só a que ficar é montada.
      waiting = window.setTimeout(() => { if (menu.now !== 'capitulos') return; if (backdrop !== REALMS[at]!.id) pose(REALMS[at]!.id); requestAnimationFrame(() => requestAnimationFrame(() => menu.ready())); }, 180);
    } else Object.assign(view, screen === 'titulo' ? TITLE : { x: 0.83, y: 0.54, zoom: 215 });
  };

  // ------------------------------------------------------------------------------------------------------- a partida
  const closeMenu = () => { facing = null; menu.close(); input.menu = false; input.release(); setLens(0); };
  const enter = (id: RealmId) => {
    game.travel(id);
    wear(id);
    const chapter = REALMS.find((r) => r.id === id);
    if (chapter) { settings.reached = chapter.id; save(settings); }
    playing = true;
    over = false;
    closeMenu();
    cinema.clear();
    cinema.chapter(cardOf(id));
  };
  const toTitle = () => { playing = over = false; cinema.clear(); input.menu = true; lens = 1; pose('bosque'); applied(); menu.open('titulo'); };
  /** Com quem ele fala agora. */
  let facing: { x: number; z: number } | null = null;
  const talk = (id: string) => {
    if (menu.now || cinema.busy) return;
    if (id === 'arca') { if (openChest(journey, 'casa')) { saveJourney(journey); sound.play('compra'); hud.tell(`${CHEST.coins} moedas e ${CHEST.sparks} centelhas`); } return; }
    if (id === 'lua') { const to = settings.reached ?? 'bosque'; void cinema.cross(LOOKS[to], () => { tally = freshTally(); enter(to); }); return; }
    facing = fight.place.folk!.find((p) => p.id === id)!;
    input.menu = true;
    input.release();
    menu.talk(id as NeighborId);
  };
  const pause = () => { if (!playing || cinema.busy || menu.now) return; input.menu = true; input.release(); setLens(1); menu.open('pausa'); };
  const menu = new Menu(ui, settings, input, {
    look, apply: applied, sound: (name) => sound.play(name), tally: () => tally, journey, ending: () => (floorOf(game.worlds.id) ? 'O topo é seu' : 'A lua venceu'), resting: () => fight.stage === 'refugio',
    changed() { saveJourney(journey); fight.might = might(journey); if (fight.stage === 'refugio') fight.hero.life = fight.might.life; else fight.hero.life = Math.min(fight.hero.life, fight.might.life); },
    where() { const r = cardOf(game.worlds.id), { stage, wave: n, place } = fight; return `${r.name}  ·  ${fight.boss ? fight.boss.guard.name : stage === 'onda' || stage === 'pausa' ? `onda ${n + 1} de ${place.waves.length}` : stage === 'passagem' ? 'a passagem está aberta' : stage === 'refugio' ? 'ninguém luta aqui' : 'a caminho'}`; },
    hero: () => game.spot(facing ?? undefined), body: () => game.body(), show: (item, x, y) => game.showcase(item, x, y),
    start(id) { void cinema.cross(LOOKS[id], () => { tally = freshTally(); enter(id); }); },
    resume: closeMenu,
    retry() { void cinema.cross(skin.look, () => { if (over && fight.stage === 'vitoria') tally = freshTally(); over = false; cinema.clear(); game.retry(); closeMenu(); }); },
    leave() { void cinema.cross(LOOKS[settings.reached ?? 'vila'], toTitle); },
  });
  game.onCross = (to) => {
    // Vencido um capítulo, a passagem dá no refúgio; de lá se segue para o próximo.
    const next = REALMS.find((r) => r.id === to), place = next ? 'refugio' : to, n = floorOf(to);
    // De um andar ao outro se sobe pela escada de fora.
    if (n > 1 && floorOf(game.worlds.id)) { void cinema.cross(LOOKS[to], () => { climbing = to; wear(to); game.ascend(n); cinema.clear(); cinema.letterbox(true); cinema.aside(`${PRESS()} para seguir`); }); return; }
    void cinema.cross(LOOKS[place], () => { if (next) { settings.reached = next.id; save(settings); } enter(place); });
  };
  /** O andar para onde ele está subindo. */
  let climbing: RealmId | null = null;
  const PRESS = () => (hud.pad ? '(A)' : 'clique ou espaço');
  const arrive = () => { const to = climbing; if (!to || cinema.busy) return; void cinema.cross(LOOKS[to], () => { climbing = null; enter(to); }); };
  hud.emptied = game.worlds.opened = () => journey.chests.includes('casa');
  input.onPause = () => { if (climbing) arrive(); else pause(); };
  // A mesma tecla abre e fecha.
  input.onBag = () => { if (menu.now === 'equipamento') return closeMenu(); if (!playing || climbing || cinema.busy || menu.now) return; input.menu = true; input.release(); menu.open('equipamento'); };
  input.onZoom = (notches) => {
    settings.zoom = Math.min(ZOOM.near, Math.max(ZOOM.far, settings.zoom * ZOOM.step ** notches));
    if (Math.abs(settings.zoom - 1) < 0.035) settings.zoom = 1;
    game.closeness = settings.zoom;
    hud.tell(`câmera ${Math.round(settings.zoom * 100)}%`);
    save(settings);
  };
  input.onDevice = (pad) => { hud.pad = pad; menu.setPad(pad); };
  addEventListener('blur', () => { if (!climbing) pause(); });
  addEventListener('resize', () => { applied(); skin.resize(); hud.resize(skin); });

  const query = new URLSearchParams(location.search), wave = query.get('onda'), chapter = (query.get('capitulo') ?? (wave === null ? '' : 'lua')) as RealmId;
  if (chapter in LOOKS) { game.travel(chapter); wear(chapter); playing = true; closeMenu(); if (wave !== null) game.skipTo(Number(wave)); } else toTitle();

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
      sound.react(fight.events, side);
      for (const e of fight.events) if (e.type === 'colhe') spoils.gather(e.drops, game.spot, hud.cell);
      for (const e of fight.events) {
        if (e.type === 'chefe') cinema.letterbox(true);
        else if (e.type === 'pouso') { if (fight.stage === 'descida') cinema.boss(fight.boss!.guard); }
        else if (e.type === 'queda') tally.falls++;
        else if (e.type === 'conversa') talk(e.id);
        else if (e.type === 'porta' && !cinema.busy) { sound.play('porta'); void cinema.cross(skin.look, () => game.through(e.to)); }
        // Vencer um andar abre o seguinte, mesmo que ele não suba agora.
        else if (e.type === 'vitoria') { const n = floorOf(game.worlds.id); if (n) { journey.floor = Math.min(FLOORS.length, Math.max(journey.floor, n + 1)); if (n === FLOORS.length) journey.crowned = true; saveJourney(journey); } }
        // Guardado a cada queda: fechar a página no meio da luta não perde nada.
        else if (e.type === 'coleta') { for (const d of e.drops) { journey.coins += d.coins; journey.sparks += d.sparks; if (d.loot) journey.bag[d.loot] += d.count; } saveJourney(journey); }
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
  /** Quanto a luta aperta: o passeio, a onda, o chefe e o chefe em fúria. */
  const tension = () => (!playing || over ? 0 : fight.boss && fight.boss.state !== 'vencida' ? (fight.boss.phase === 2 ? 3 : 2) : fight.fighting || fight.stage === 'onda' ? 1 : 0);
  const from = { x: 0, z: 0 };
  const loop = (now: number) => {
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    sound.update(dt, tension(), !!menu.now && playing);
    const { hero } = fight, step = Math.hypot(hero.x - from.x, hero.z - from.z);
    // Andando, e não numa investida nem num salto de um lugar a outro.
    if (playing && !hero.act && hero.speed > 0.5 && step < 1) sound.walk(step, hero.speed, side(hero));
    Object.assign(from, { x: hero.x, z: hero.z });
    input.poll(dt);
    // Com a cortina fechada, a luta espera.
    if (climbing) { const o = input.orders((x, y) => engine.camera.groundDirection(x, y), () => ({ x: 0, z: 0 })), there = game.climb(dt); if (there || o.attack || o.dash || o.hard || o.talk) arrive(); }
    else if (playing && (!menu.now || over)) play(cinema.busy && fight.stage !== 'travessia' ? 0.001 : dt);
    // Na conversa a praça continua viva atrás da lista.
    else if (playing && facing) { game.idle(dt); game.approach(facing, dt); }
    else if (!playing) {
      since += dt;
      game.idle(dt);
      game.frame(view.x, view.y, view.zoom, dt);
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
      if (playing && !menu.now) hud.paint(skin.time, (c) => spoils.paint(c, game.flame()));
    }
    hud.root.classList.toggle('fora', !playing || !!menu.now || cinema.wide);
    hud.root.classList.toggle('calmo', fight.stage === 'refugio');
    document.body.classList.toggle('mira', playing && !menu.now);
    engine.render();
    if (now - shown > 500) {
      shown = now;
      const f = engine.stats.interval.summary(), g = engine.stats.gpu.samples.summary();
      stats = settings.stats ? `quadro p50 ${f.p50.toFixed(1)}  p95 ${f.p95.toFixed(1)}  p99 ${f.p99.toFixed(1)} ms${g.count ? `\nGPU p50 ${g.p50.toFixed(1)}  p95 ${g.p95.toFixed(1)}  p99 ${g.p99.toFixed(1)} ms` : ''}` : '';
    }
    if (playing) { hud.update(fight, dt, stats, journey); spoils.update(fight, game.spot, hud.mark('coletar'), dt); }
  };
  requestAnimationFrame(loop);
  boot.classList.add('on');
  return game;
}

export const game = await start().catch((e: unknown) => {
  boot.textContent = `Falhou ao iniciar: ${e instanceof Error ? e.message : e}`;
  throw e;
});
