/** A página do jogo: relógio, menus e a passagem de um capítulo a outro. `?capitulo=vila` pula o título; `?onda=3` vai direto à valquíria. */
import { duelOf, isHeir } from './duelists';
import { SampleRing } from '../engine/metrics/frame-stats';
import mono from '../../assets/fonts/jetbrains-mono-latin-500.woff2?inline';
import gothic from '../../assets/fonts/pirata-one-latin-400.woff2?inline';
import quill from '../../assets/fonts/fondamento-latin-400.woff2?inline';
import { FOLK, type NeighborId } from './folk';
import { Meter } from './ui/meter';
import { crisp, prepareLetters, PROFILES, type Quality } from './graphics';
import { createGame, type Game } from './game';
import { Drill } from './drill';
import { hourAt, NOON } from './hours';
import { Lessons } from './lessons';
import { saves } from './saves';
import { chestAt, CHESTS, consume, digest, GIFTS, itemOf, KEEPERS, LOOT, might, openChest, PRIZES, silence, silenced } from './journey';
import { type Good, LARDER, PANTRY } from './pantry';
import { Sound } from './audio/sound';
import { cardOf, isRegion, type RealmId, REALMS } from './realms';
import { floorOf, FLOORS } from './tower';
import { Explorer, sceneAfter } from './explore';
import { Guide } from './guide';
import { MapStage } from './mapstage';
import { MapView } from './ui/map';
import { TalkBox } from './ui/talk';
import { wages } from './ui/trade';
import { Lantern } from './lantern';
import { Overheard } from './overheard';
import { ROUNDS } from './stories/roda';
import { Voice } from './ui/voice';
import { brief, pageOf, ready } from './diary';
import { chatter, SCENES } from './stories';
import { HEARTHS, type HeirId, STANDS } from '../world/heirs';
import { type TaskEvent, Tasks, TASKS } from './tasks';
import { MOON_SCENES, type MoonScene, OPENING, SEALED } from './stories/lua';
import { Film } from './film';
import { STEADY } from './tear';
import { Approach, badge, beside, cue, eager, remember, seen, settle } from './talk';
import { arrival, bosqueLand, type Region, regionAt } from '../world/bosque';
import { Delved } from '../world/burrow';
import { cisterna } from '../world/cisterna';
import { Isles, ORCHARD, pomar } from '../world/pomar';
import { mina } from '../world/mina';
import { Land, type Mark } from '../world/land';
import { density } from '../models/density';
import { bounty, CHASE, Deeds, tally as proved, TRIALS } from './deeds';
import { deedOf } from '../world/deeds';
import { goodText } from './ui/trade';
import { bedOf, begin, FIELD, harvest, offer, stop, toil, wants } from './foraging';
import { CHARMS } from './charms';
import { bedsOf, gain, type Haul, levelOf, low, RAW, ripe } from './life';
import { HOME, spotOf } from '../world/gather';
import { progress } from './diary';
import { calm, FOES, isBeast, type Orders, PARRY, tallOf } from './rules';
import { Cinema } from './ui/cinema';
import { freshTally, Hud, rank } from './ui/hud';
import { Input } from './ui/input';
import { BAG, Menu, type ScreenName } from './ui/menu';
import { LOOKS } from './ui/paint';
import { keyName, load, PAD_ARM, remembered, save, ZOOM } from './ui/settings';
import { advise } from './advice';
import { FACE, Skin } from './ui/skin';
import { Spoils } from './ui/spoils';
import css from './ui/ui.css?inline';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!, ui = document.querySelector<HTMLElement>('#ui')!, boot = document.querySelector<HTMLElement>('#boot')!;
/** Os passos do carregamento: o que a tela diz em cada um, e a chama que cresce com eles. */
const STEPS = ['acendendo a lanterna', 'afiando a foice', 'chamando quem caiu', 'soltando as folhas', 'pode ir'] as const;
/** Mostra um passo e espera ele aparecer. Com a janela escondida não há quadro nenhum: aí segue sem esperar. */
const reached = async (step: 1 | 2 | 3 | 4) => {
  boot.dataset['passo'] = String(step);
  const said = boot.querySelector('.feito');
  if (said) said.textContent = STEPS[step];
  await new Promise<void>((go) => { requestAnimationFrame(() => setTimeout(go)); setTimeout(go, 80); });
};
/** Falhou: a tela inteira vira o recado. */
const broke = (text: string) => { boot.classList.remove('on', 'fim'); boot.classList.add('erro'); boot.textContent = text; };
const style = document.createElement('style');
style.textContent = `@font-face { font-family: "Pirata One"; src: url(${gothic}) format("woff2"); }\n@font-face { font-family: "Fondamento"; src: url(${quill}) format("woff2"); }\n@font-face { font-family: "Letra do mundo"; src: url(${mono}) format("woff2"); }\n${css}`;
document.head.append(style);

const settings = load(), journey = saves.load();
const NEXT = 'trinity.entra', again = (how: 'segue' | 'nova') => { try { sessionStorage.setItem(NEXT, how); } catch { /* fica no título */ } location.reload(); };
/**
 * O que o programa pede ao abrir: rodar fora do navegador, e a imagem que se escolheu na janela de entrada. Ela só passa por cima da que está guardada
 * aqui se foi trocada agora, ou na primeira vez: a que se escolhe dentro do jogo continua valendo na próxima.
 */
const asked = new URLSearchParams(location.search), profile = asked.get('perfil');
if (profile && profile in PROFILES && (asked.has('trocou') || !remembered())) { settings.quality = profile as Quality; settings.graphics = { ...PROFILES[profile as Quality] }; save(settings); }
/** O programa por trás da página, se há um: a janela de entrada mostra a imagem que está valendo. */
const program = (window as unknown as { trinity?: { imagem?(q: string): Promise<void> } }).trinity;
const size = () => {
  const r = (devicePixelRatio || 1) * settings.graphics.scale;
  canvas.style.width = `${innerWidth}px`;
  canvas.style.height = `${innerHeight}px`;
  canvas.style.imageRendering = crisp(settings.graphics) ? 'pixelated' : '';
  return [Math.max(2, Math.round(innerWidth * r)), Math.max(2, Math.round(innerHeight * r))] as const;
};
const STILL: Orders = { x: 0, z: 0 };
/** O título: ele descansa na laje do lago, com a queda atrás. Onde ele fica na tela, e o zoom. */
const TITLE = { x: 0.745, y: 0.6, zoom: 204 } as const;

/** As telas que estão no ar, para as provas as abrirem direto. */
export const screens = {} as { menu: Menu; map: MapView; hud: Hud; lantern: Lantern; film: Film; box: TalkBox };
async function start(): Promise<Game> {
  density.dense = settings.graphics.dense;
  await reached(1);
  const [game] = await Promise.all([createGame(canvas, ...size(), settings.wears, reached), document.fonts.load(`40px ${FACE}`), document.fonts.load('16px "Letra do mundo"')]), { engine, fight } = game;
  // Placa que recusa um shader deixa a tela vazia, sem erro nenhum à vista. Melhor parar e dizer qual foi.
  engine.renderer.debug.onShaderError = (gl, program, _, fragment) => {
    const name = /#define SHADER_NAME (.*)/.exec(gl.getShaderSource(fragment) ?? '')?.[1] ?? '?', log = (gl.getProgramInfoLog(program) || gl.getShaderInfoLog(fragment) || 'sem detalhe').trim().slice(0, 300);
    broke(`A sua placa de vídeo recusou uma parte do desenho (${name}).\nMande esta tela para quem fez o jogo:\n\n${log}`);
    console.error(name, log);
  };
  const skin = new Skin(engine, ui), input = new Input(settings), hud = new Hud(settings), cinema = new Cinema(skin);
  const spoils = new Spoils(), voice = new Voice();
  hud.root.prepend(spoils.root);
  /** A caixa da conversa. */
  const box = new TalkBox();
  /** A abertura e o fim, com a voz que os conta. */
  const teller = new Voice(), film = new Film(game, teller);
  ui.append(hud.root, voice.root, box.root, film.root);
  box.onLetter = (who) => sound.play('passaItem', who === 'lua' ? 0.4 : 0.24);
  box.onPick = () => sound.play('passaItem', 0.7);
  hud.resize(skin);
  fight.might = might(journey);
  fight.flasks = journey.flasks;
  fight.lantern = settings.lantern;
  let playing = false, tally = freshTally(), over = false, lens = 0;
  // Vazio de propósito: a primeira conta sempre acerta o tamanho, mesmo que a janela tenha mudado enquanto tudo carregava.
  let shape = '';
  const sound = new Sound(settings.sound);
  void sound.load();
  voice.onLetter = () => sound.play('passaItem', 0.5);
  voice.onLine = (l) => (l.voice ? sound.speak(l.voice) : 0);
  box.onLine = (v) => (v ? sound.speak(v) : 0);
  teller.onLetter = voice.onLetter;
  teller.onLine = (l) => { film.spoken(); return voice.onLine(l); };
  voice.onHush = box.onHush = teller.onHush = () => sound.hushVoice();
  const lessons = (hud.lessons = new Lessons(journey.heard, journey.level));
  /** O treino no espantalho: onde ele fica, e em que ponto da sequência ele está. */
  const post = bosqueLand.mark('treino'), LEARNED = 'cena:treino', drill = new Drill(journey.heard.includes(LEARNED));
  const train = (dt: number) => {
    const here = fight.place.land === bosqueLand;
    fight.dummy = here ? { x: post.x, z: post.z, heading: 0.25 } : null;
    // Quem passa direto não é puxado de volta: a seta segue com ele, para o Refúgio.
    if (journey.goal === 'treino' && Math.hypot(post.x - fight.hero.x, post.z - fight.hero.z) > 34) journey.goal = 'refugio';
    for (const e of drill.update(dt, here && fight.hero.life > 0 && fight.roaming ? Math.hypot(post.x - fight.hero.x, post.z - fight.hero.z) : Infinity, fight.fighting, fight.events)) {
      if (e.type === 'certa') { sound.play('colhe', 0.5); if (drill.mode === 'aprende') fight.refill(); }
      else if (e.type === 'errou') { sound.play('nega', 0.6); fight.refill(); }
      else if (e.type === 'sabe') { sound.play('acende'); fight.refill(); }
      else {
        sound.play('passagem');
        game.effects.burst('fagulha', fight.hero.x, 0.9, fight.hero.z, 0, 2.2);
        fight.refill();
        if (!journey.heard.includes(LEARNED)) { journey.heard.push(LEARNED); journey.goal = 'refugio'; for (const id of ['colheita', 'emenda', 'segura']) lessons.learn(id); explorer.leaf(); saves.save(journey); }
      }
    }
  };
  const mouth = { speak: (beats: Parameters<Voice['say']>[0]) => voice.say(beats), hush: () => voice.hush(), silent: () => !voice.busy };
  const lantern = new Lantern(journey, mouth);
  /** O que os outros dizem entre si enquanto ele passa. */
  const passing = new Overheard(journey, ROUNDS, mouth);
  const explorer = new Explorer(journey, (id, again) => lantern.ask(id, again, fight.hero), () => saves.save(journey));
  /** Se ele anda faz um tempo, e onde estava no último quadro. */
  const strode = { x: 0, z: 0, k: 0 };
  /** O que acontece daqui a pouco, no relógio do jogo. */
  let later: { t: number; run: () => void }[] = [];
  const after = (t: number, run: () => void) => { later.push({ t, run }); };
  const stage = new MapStage(engine, game.worlds, (kind, heading) => game.figure(kind, heading)), guide = new Guide(engine);
  /** Ele vai sozinho pela rota do mapa, até chegar, até alguém mandar nele ou até aparecer um inimigo. */
  let walking = false;
  const busy = () => fight.fighting || (!!fight.boss && fight.boss.state !== 'vencida') || fight.stage === 'onda' || fight.stage === 'pausa' || fight.stage === 'derrota';
  /** Vai-se para casa pela fogueira dela. */
  const fireOf = (m: Mark): Mark => (m.kind === 'lar' ? bosqueLand.marks.find((o) => o.id === HOME.hearth)! : m);
  const map = new MapView(engine.layers.detail.atlas, {
    journey, known: (m) => explorer.known(m), sound: (name) => sound.play(name), changed: () => saves.save(journey), close: () => shutMap(), task: () => explorer.task(), asked: (m) => explorer.asked(m), gifts: () => explorer.gifts(),
    sharp: () => settings.graphics.keen, lit: (m) => explorer.rested(m), path: (a, b) => explorer.path(bosqueLand, a, b),
    // De onde quer que ele esteja, menos no meio de uma luta: até uma fogueira acesa ou o Refúgio.
    passage(place) {
      const m = fireOf(place);
      if (m.kind !== 'pouso' && m.kind !== 'torre') return null;
      if (m.kind === 'pouso' && !explorer.rested(m)) return { ok: false, why: place.kind === 'lar' ? 'chegue lá a pé uma vez: fica entre o trigal e o riacho' : 'apagada: passe perto dela para acendê-la' };
      if (busy()) return { ok: false, why: 'não dá para se teleportar no meio de uma luta' };
      if (fight.place.land === bosqueLand && Math.hypot(m.x - fight.hero.x, m.z - fight.hero.z) < (m.kind === 'torre' ? 10 : 5)) return { ok: false, why: 'você já está aqui' };
      return { ok: true, why: '' };
    },
    travel(place) {
      const m = fireOf(place);
      shutMap();
      sound.play('passagem');
      const at = m.kind === 'torre' ? arrival('refugio') : { x: m.x, z: m.z + 1.2, heading: Math.PI / 4 }, there = regionAt(at.x, at.z);
      void cinema.cross(LOOKS[there], () => { tally = freshTally(); enter('bosque', at); after(0.5, () => { game.effects.ring('lua', fight.hero.x, fight.hero.z, 2.4, 0.6); game.effects.burst('luar', fight.hero.x, 0.2, fight.hero.z); }); });
    },
    level: () => journey.level,
    walk() {
      if (fight.place.land !== bosqueLand) return 'só dá para ir andando na terra aberta';
      if (busy()) return 'acabe a luta primeiro';
      if (!explorer.target(fight)) return 'marque um ponto primeiro';
      if (!explorer.route(fight)) return 'não há caminho a pé até lá';
      walking = true;
      shutMap();
      return null;
    },
  }, stage, ui);
  explorer.onPage = (p, how) => {
    if (how !== 'anda') sound.play(how === 'fecha' ? 'nivel' : 'confirma', how === 'fecha' ? 0.8 : 0.6);
    const [have, need] = progress(journey, p), who = p.by === 'lua' ? '' : FOLK[p.by].name;
    hud.tell(how === 'anda' ? `${p.title}: ${have} de ${need}` : how === 'pronta' ? `${p.title}: pronto, leve a ${who}` : how === 'fecha' ? `Diário, página fechada: ${p.title}` : `No diário: ${p.title}`, how === 'anda' ? 1.6 : 3.6);
  };
  game.kindled = (at) => { const { land } = fight.place, m = land instanceof Land ? land.marks.find((o) => o.kind === 'pouso' && Math.hypot(o.x - at.x, o.z - at.z) < 1) : null; return !m || explorer.rested(m); };
  explorer.onFire = (m) => { sound.play('confirma'); hud.tell(`${m.name}: fogueira acesa. Pelo mapa já dá para se teleportar até ela`, 4); };
  explorer.onPoint = (left) => { sound.play('confirma'); if (!left) walking = false; hud.tell(left ? `ponto alcançado, ${left > 1 ? `faltam ${left}` : 'falta 1'}` : 'chegou'); };
  map.resize(skin.width, skin.height, devicePixelRatio || 1);
  const shutMap = () => { map.hide(); input.menu = false; input.release(); };
  // O navegador só deixa tocar depois do primeiro toque de alguém.
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => sound.wake(), { capture: true });
  // No programa não há essa regra: a música já entra com o título.
  if (asked.has('programa')) sound.wake();
  const side = (at: { x: number; z: number }) => (game.spot(at)[0] - 0.5) * 1.6;
  const meter = new Meter(document.body);
  // A imagem é sempre a que o jogador escolheu: nada aqui a troca por outra mais simples, por mais que o quadro demore.
  const applied = () => { void program?.imagem?.(settings.quality); sound.level(settings.sound); engine.generate = settings.between; meter.show(settings.fps); engine.stats.gpu.split = settings.stats; game.closeness = settings.zoom; game.setGraphics(settings.graphics, lens); const s = size(); if (s.join() !== shape) { shape = s.join(); game.resize(...s); } prepareLetters(engine, settings.graphics); };
  const setLens = (v: number) => { lens = v; applied(); };

  // ----------------------------------------------------------------------------------------------- o fundo dos menus
  const view = { ...TITLE };
  let since = 0;
  /** A interface toma as cores do lugar que está na tela. */
  const wear = (id: RealmId) => { sound.scene(id); skin.look = LOOKS[id]; document.documentElement.style.setProperty('--lugar', `rgb(${skin.look.accent.map((v) => Math.round(v * 255)).join(' ')})`); };
  const pose = (id: RealmId) => { game.travel(id); game.pose(id); wear(id); since = 0; };
  const look = (screen: ScreenName) => {
    if (playing) {
      // No equipamento a câmera chega perto dele, como chega de quem conversa.
      if (screen === 'equipamento') facing = { x: fight.hero.x, z: fight.hero.z }; else if (screen === 'pausa') facing = null;
      return;
    }
    Object.assign(view, screen === 'titulo' ? TITLE : { x: 0.83, y: 0.54, zoom: 215 });
  };

  // ------------------------------------------------------------------------------------------------------- a partida
  const closeMenu = () => { facing = null; menu.close(); input.menu = false; input.release(); setLens(0); };
  /** Quem está à vista e tem alguma coisa para ele. O sinal some durante a luta e a conversa. */
  const beckon = (): Parameters<typeof hud.people>[0] => [...bait(), ...(fight.place.folk ?? []).flatMap((p) => {
    const near = Math.hypot(p.x - fight.hero.x, p.z - fight.hero.z);
    if (near > 26 || !(p.id in FOLK)) return [];
    const b = badge(journey, p.id as NeighborId, SCENES);
    if (!b) return [];
    const [x, y] = game.spot(p, 2.35);
    return x > 0.02 && x < 0.98 && y > 0.05 && y < 0.95 ? [{ id: p.id, x, y, near: near < 6, ...b }] : [];
  })];
  /** O espantalho também chama, enquanto ele não treinou. */
  const bait = (): { id: string; x: number; y: number; near: boolean; mark: 'pedido' }[] => { if (!fight.dummy || drill.mode === 'feito' || drill.on || !journey.diary.open.includes('treino') || Math.hypot(fight.dummy.x - fight.hero.x, fight.dummy.z - fight.hero.z) > 26) return []; const [x, y] = game.spot(fight.dummy, 2.5); return x > 0.02 && x < 0.98 && y > 0.05 && y < 0.95 ? [{ id: 'treino', x, y, near: false, mark: 'pedido' }] : []; };
  /** A chama que foge, na prova dos postes perdidos: onde ela cai na tela. */
  const stray = (): { x: number; y: number } | null => { const flame = deeds.flame ?? errandGoal(); if (!flame) return null; const [x, y] = game.spot(flame, 0.8); return { x, y }; };
  /** As searas e os postes perdidos: qual está correndo, e o que cada um disse desde o último passo. */
  const deeds = new Deeds(bosqueLand);
  Object.assign(TRIALS, { state: deeds, done: (id: string) => journey.found.includes(id) });
  /** Os três herdeiros: o que cada um pede, a luta, e o que muda quando ele larga a força. */
  const tasks = new Tasks(bosqueLand), settled = (id: HeirId) => seen(journey, `${id}:fim`), standing = () => STANDS.find((s) => s.kind === fight.heir?.post.kind) ?? null;
  TASKS.state = tasks;
  TASKS.done = (id) => journey.found.includes(`prova-${id}`);
  fight.heirs = STANDS.map((s) => ({ kind: s.kind, at: bosqueLand.at(...s.at), look: Math.PI / 4, here: () => !settled(s.id), ...(s.id === 'abel' && { fires: HEARTHS.map(([u, v]) => bosqueLand.at(s.at[0] + u, s.at[1] + v)) }) }));
  /** O que se lê perto de um deles, e do lugar onde a força está presa: enquanto há alguém segurando, não há o que colher. */
  const heirPrompt = (id: string): string | null => {
    if (id.startsWith('registro')) return tasks.now?.id === 'lidia' && !tasks.now.open[Number(id.split(':')[1])] ? 'girar a comporta' : '';
    const s = STANDS.find((o) => o.spot === id);
    if (s) return settled(s.id) ? null : '';
    const o = standing();
    if (id !== 'herdeiro' || !o || tasks.now) return id === 'herdeiro' ? '' : null;
    const met = seen(journey, `${o.id}:chega`) || seen(journey, `${o.id}:cobra`);
    return fight.heir!.mode === 'rendido' || !met ? `falar com ${o.name}` : !TASKS.done(o.id) ? `começar: ${o.task.toLowerCase()}` : seen(journey, `${o.id}:desafio`) ? `lutar com ${o.name}` : `falar com ${o.name}`;
  };
  hud.trial = (id) => { const heir = heirPrompt(id); if (heir !== null) return heir; const craft = offer(journey, id); if (craft !== null) return craft; const d = deedOf(id); return !d ? null : deeds.now || journey.found.includes(id) ? '' : d.kind === 'seara' ? 'ceifar a seara' : 'acender o poste'; };
  // ----------------------------------------------------------------------------------------------------------- o ofício
  FIELD.journey = journey;
  /** O que o trabalho rendeu: na coluna do que ele ganha, no diário e na jornada. */
  const reaped = (hauls: readonly Haul[]) => {
    for (const { raw, n } of hauls) { hud.found(n > 1 ? `${n} ${RAW[raw].many}` : RAW[raw].name); explorer.gathered(raw); }
    if (hauls.some((h) => h.up)) grew();
    saves.save(journey);
  };
  /** O ofício subiu de nível. */
  const grew = () => { sound.play('nivel', 0.8); hud.tell(`Ofício, nível ${levelOf(journey.life)}: um broto para abrir na árvore de maestria`, 4); };
  /** Uma tela do terreiro, com a câmera no que ele está usando. */
  const workshop = (screen: 'cozinha' | 'bancada' | 'maestria' | 'plantio', at: { x: number; z: number }) => { walking = false; facing = at; alone = huge = false; input.menu = true; input.release(); sound.play('confirma', 0.7); menu.open(screen); };
  /** Mexe no que está ao lado dele: um pé, um canteiro, o fogão, a bancada ou a árvore. Falso, não é nada disso. */
  const tinker = (id: string): boolean => {
    const h = fight.hero, at = fight.place.folk!.find((p) => p.id === id)!, i = bedOf(id), { effects } = game;
    if (spotOf(id)) {
      const no = begin(journey, id);
      if (no) { if (no.why === 'ferramenta') { sound.play('nega', 0.7); hud.tell(wants(journey, no.tool, no.level), 3); } return true; }
      h.heading = Math.atan2(at.x - h.x, at.z - h.z);
      h.act = { kind: 'coleta', t: 0, done: true };
      return true;
    }
    if (i !== null) {
      if (i >= bedsOf(journey.life)) return true;
      if (!journey.life.tools.enxada) { sound.play('nega', 0.7); hud.tell(wants(journey, 'enxada', 1), 3); return true; }
      if (journey.life.beds[i] && ripe(journey, i) >= 1) {
        const { hauls, beds } = harvest(journey, i, Math.random);
        h.heading = Math.atan2(at.x - h.x, at.z - h.z);
        h.act = { kind: 'coleta', t: 0, done: true };
        for (const b of beds) { const p = bosqueLand.at(...HOME.beds[b]!); effects.burst('viceja', p.x, 0.3, p.z, 0, 0.9); }
        sound.play('colhe', 0.8);
        reaped(hauls);
        return true;
      }
      menu.plot = i;
      workshop('plantio', at);
      return true;
    }
    if (id === 'lar:fogao' || id === 'lar:bancada' || id === 'lar:arvore') { workshop(id === 'lar:fogao' ? 'cozinha' : id === 'lar:bancada' ? 'bancada' : 'maestria', at); return true; }
    return false;
  };
  /** O trabalho anda: a ferramenta bate, e no fim vem o que ele colheu. Sair do lugar, apanhar ou fazer outra coisa o interrompe. */
  const labour = (dt: number, orders: Orders) => {
    const w = FIELD.toil, h = fight.hero, { effects } = game;
    if (!w) return;
    if (orders.x || orders.z || orders.dash || h.life <= 0 || fight.fighting || (h.act && h.act.kind !== 'coleta') || fight.events.some((e) => e.type === 'ferido')) { stop(); if (h.act?.kind === 'coleta') h.act = null; return; }
    const spot = spotOf(w.id)!, at = bosqueLand.at(...spot.at), { stuff } = RAW[w.raw], hard = stuff === 'pedra' || stuff === 'minerio', done = toil(journey, dt, Math.random)!;
    if (h.act) h.act.t += dt * (0.56 / w.each - 1);
    if (done.hit) {
      const up = stuff === 'arvore' ? 0.9 : 0.35;
      if (stuff === 'arvore') effects.burst('desfolha', at.x, 0.4, at.z, 0, 0.5);
      effects.burst(hard ? 'estilhaco' : stuff === 'arvore' ? 'poeira' : 'viceja', at.x, up, at.z, 0, hard ? 0.8 : 0.7);
      if (hard || stuff === 'arvore') effects.shake = Math.max(effects.shake, 0.035);
      sound.play(hard ? 'quebra' : stuff === 'arvore' ? 'baque' : 'folha', hard ? 0.5 : 0.8);
    }
    if (done.again) h.act = { kind: 'coleta', t: 0, done: true };
    if (done.haul) { sound.play('colhe', 0.7); effects.burst('viceja', at.x, 0.5, at.z, 0, 1); effects.ring('lua', at.x, at.z, 1.1, 0.35); reaped([done.haul]); }
  };
  /** Uma prova de herdeiro correndo: o que acontece nela, e o que se lê no alto da tela. */
  const errand = (dt: number) => {
    fight.quiet = !!tasks.now;
    const { now } = tasks, h = fight.hero, s = now && STANDS.find((o) => o.id === now.id)!, home = s && bosqueLand.at(...s.at);
    if (home && (h.life <= 0 || fight.place.land !== bosqueLand || Math.hypot(h.x - home.x, h.z - home.z) > 95)) { tasks.drop(); return; }
    for (const e of tasks.update(dt, h, { sweeps: fight.sweeps, rival: fight.heir?.post.kind === 'herdeiro-outono' ? fight.heir.foe : null, pace: dt > 0 ? Math.hypot(h.x - trod.x, h.z - trod.z) / dt : 0, running: fight.running, hurt: fight.events.some((o) => o.type === 'ferido') })) tasked(e);
    Object.assign(trod, { x: h.x, z: h.z });
  };
  const trod = { x: 0, z: 0 };
  const tasked = (e: TaskEvent) => {
    const { effects } = game;
    if (e.type === 'comeca') { Object.assign(trod, { x: fight.hero.x, z: fight.hero.z }); sound.play('confirma'); hud.tell(e.id === 'simao' ? 'corte mais trigo do que ele' : e.id === 'lidia' ? 'gire as três comportas antes de a primeira fechar' : 'pegue a brasa no braseiro da curva e traga até aqui', 4); }
    else if (e.type === 'corta') { effects.burst('fagulha', e.x, 0.5, e.z, 0, e.mine ? 0.9 : 0.5); sound.play('folha', e.mine ? 1 : 0.5); }
    else if (e.type === 'abre') { effects.burst('jorro', e.x, 0.2, e.z, 0, 1); effects.shake = Math.max(effects.shake, 0.1); sound.play('porta'); sound.splash(2, 0); }
    else if (e.type === 'acende') { effects.burst('fagulha', e.x, 0.9, e.z, 0, 1.6); effects.flash('#ffb066', e.x, 1.4, e.z, 14, 0.5); sound.play('acende'); }
    else if (e.type === 'vento') { if (e.how === 'sopra') { for (let i = 0; i < 4; i++) effects.burst('poeira', fight.hero.x + 2.2 * Math.cos(i * 1.7), 0.4 + 0.3 * i, fight.hero.z + 2.2 * Math.sin(i * 1.7), 0, 1.5); sound.play('investida', 0.9); } else sound.play('crescente', 0.35); }
    else if (e.type === 'apaga') { sound.play('nega'); hud.tell('o vento levou a brasa\nvolte ao último braseiro aceso', 2.6); }
    else if (e.type === 'falha') { sound.play('nega'); hud.tell(e.id === 'simao' ? 'ele cortou mais do que você\no trigo já está em pé de novo' : 'a primeira comporta fechou, e a água voltou', 3); }
    else if (e.type === 'fecha') { journey.found.push(`prova-${e.id}`); saves.save(journey); sound.play('passagem'); effects.burst('fagulha', fight.hero.x, 0.9, fight.hero.z, 0, 2.2); hud.tell(`volte a falar com ${STANDS.find((o) => o.id === e.id)!.name}`, 4); }
  };
  /** O que se lê no alto da tela enquanto uma delas corre. */
  const errandLine = (): Parameters<typeof hud.prova>[0] => {
    const { now } = tasks;
    if (!now) return null;
    const name = STANDS.find((o) => o.id === now.id)!.task;
    if (now.id === 'simao') { const [mine, his] = tasks.score; return { name, text: `você ${mine}<i>Simão ${his}</i>`, share: mine + his ? mine / (mine + his) : 0.5 }; }
    if (now.id === 'lidia') { const n = now.open.filter(Boolean).length; return n ? { name, count: [n, 3], left: Math.max(0, now.left), share: now.left / now.whole } : { name, text: 'três rodas de ferro, em volta da vila', share: 1 }; }
    return !now.held ? { name, text: now.stop ? 'volte ao último braseiro aceso' : 'pegue a brasa na curva da estrada', share: 1 } : { name, text: now.blow === 'sopra' ? 'vento! fique parado' : now.blow === 'avisa' ? 'o vento vem vindo' : `braseiro ${now.stop + 1} de ${tasks.embers.length}`, share: now.left / now.whole, hurry: now.blow !== 'calmo' };
  };
  /** Para onde a prova manda agora: o ponto na beira da tela segue isto. */
  const errandGoal = (): { x: number; z: number } | null => {
    const { now } = tasks, h = fight.hero;
    if (now?.id === 'abel') return tasks.embers[now.held ? now.stop + 1 : now.stop] ?? null;
    if (now?.id !== 'lidia') return null;
    return tasks.gates.filter((_, i) => !now.open[i]).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0] ?? null;
  };
  /** Fala com o herdeiro que está ali: ele se apresenta, pede, desafia, ou, vencido, larga a força. */
  const heirTalk = () => {
    const o = fight.heir, s = standing();
    if (!o || !s || tasks.now || meeting || box.open || o.mode === 'luta') return;
    const who = { x: o.foe.x, z: o.foe.z }, scene = (id: MoonScene, then: () => void) => { meeting = { who, way: new Approach(who, beside(who, fight.hero, (x, y) => engine.camera.groundDirection(x, y), (p) => fight.fitting(p))), begin: () => tell(id, then, who) }; walking = false; input.release(); cinema.letterbox(true); };
    const start = () => { for (const e of tasks.begin(s.id)) tasked(e); }, duel = () => { if (!fight.challenge()) return; cinema.boss({ name: FOES[s.kind].name, line: duelOf(s.kind)!.line }); sound.play('passagem', 0.8); };
    if (o.mode === 'rendido') { scene(`${s.id}:fim`, () => { if (journey.gifts.includes(s.gift)) { explorer.leaf(); saves.save(journey); } else reap(s.spot); }); return; }
    if (!TASKS.done(s.id)) { const intro = `${s.id}:${journey.gifts.includes(s.gift) ? 'cobra' : 'chega'}` as const; if (seen(journey, `${s.id}:chega`) || seen(journey, `${s.id}:cobra`)) start(); else scene(intro, start); return; }
    if (seen(journey, `${s.id}:desafio`)) duel(); else scene(`${s.id}:desafio`, duel);
  };
  const prove = (dt: number) => {
    errand(dt);
    // Uma prova só corre com ele de pé, na terra dela, e sem conversa nem mapa por cima.
    if (deeds.now && (fight.hero.life <= 0 || fight.place.land !== bosqueLand)) deeds.drop();
    for (const e of deeds.update(dt, fight.hero, fight.sweeps)) {
      if (e.type === 'ceifa') { game.effects.burst('fagulha', e.x, 0.5, e.z, 0, 0.9); sound.play('folha'); }
      else if (e.type === 'pega') { game.effects.burst('fagulha', e.at.x, 0.6, e.at.z, 0, 1.5); sound.play('colhe'); }
      else if (e.type === 'falha') { sound.play('nega'); hud.tell(e.deed.kind === 'seara' ? 'o trigo se levanta de novo' : 'a chama se apagou', 2.6); }
      else if (e.type === 'fecha') {
        const { kind, id } = e.deed, was = bounty(journey.found);
        journey.found.push(id);
        const now = bounty(journey.found), [done, all] = proved(journey.found, kind);
        remake();
        if (kind === 'poste') fight.hero.moon = fight.might.tank;
        saves.save(journey);
        sound.play('passagem');
        game.effects.burst('fagulha', fight.hero.x, 0.9, fight.hero.z, 0, 2.2);
        hud.tell(`${kind === 'seara' ? `+${now.life - was.life} de vida` : `+${now.tank - was.tank} de lua`}, para sempre\n${kind === 'seara' ? 'searas' : 'postes'}: ${done} de ${all}`, 4.5);
        explorer.say(kind === 'seara' ? 'seara-pronta' : 'poste-aceso');
      }
    }
    const { now } = deeds;
    if (tasks.now) { hud.prova(errandLine()); return; }
    hud.prova(now && { name: now.deed.name, left: Math.max(0, now.left), ...(now.deed.kind === 'seara' ? { count: [now.cut.filter(Boolean).length, now.cut.length] as const, share: now.left / now.deed.time } : { count: [now.stop, now.path.length] as const, share: Math.min(1, now.left / (CHASE.breath + 8.5 / CHASE.pace)) }) });
  };
  /** Depois de chegar numa terra aberta: se cair, acorda na fogueira acesa mais perto dali. */
  const settleIn = () => { const { land } = fight.place, m = land instanceof Land ? explorer.hearth(land, fight.hero.x, fight.hero.z) : null; if (m) fight.wakeAt({ x: m.x, z: m.z + 1.2, heading: Math.PI / 4 }); };
  /** A parte da terra em que ele está, e as que já se apresentaram desde que o jogo abriu. */
  let region: Region | null = null;
  const met = new Set<Region>();
  /** Ele entrou noutra parte da terra: mudam as cores da tela e a música, e na primeira vez o lugar diz o nome. */
  const cross = (to: Region, quiet = false) => {
    region = to;
    skin.look = LOOKS[to];
    document.documentElement.style.setProperty('--lugar', `rgb(${skin.look.accent.map((v) => Math.round(v * 255)).join(' ')})`);
    sound.region(to);
    if (to !== 'refugio' && to !== 'cidade' && to !== 'amparo' && to !== 'crowford' && settings.reached !== to) { settings.reached = to; save(settings); }
    if (!met.has(to)) { met.add(to); if (!quiet) cinema.chapter(cardOf(to)); }
    explorer.arrived(to);
    if (to === 'passo' && !journey.gifts.includes('neve')) after(4.6, () => explorer.say('passo'));
  };
  /** Vai para um lugar. Sem `at`, uma parte da terra é onde se chega nela, e a terra inteira (`bosque`) é onde ele parou. */
  /** A luta que ele acabou de vencer, à espera de uma folga para o placar aparecer. */
  let feat: { name: string } | null = null;
  const enter = (id: RealmId, at: { x: number; z: number; heading: number } | null = null, fresh = false) => {
    const here = game.worlds.id === (isRegion(id) ? 'bosque' : id) && playing;
    climbing = null;
    walking = false;
    later = [];
    feat = null;
    tally = freshTally();
    lantern.clear();
    const spot = at ?? (isRegion(id) ? (id === 'bosque' && !fresh && journey.spot?.id === 'bosque' ? bosqueLand.stand(journey.spot, 0.4) : id === 'bosque' ? null : arrival(id)) : null);
    game.travel(id, spot && { heading: journey.spot?.heading ?? 0, ...spot });
    settleIn();
    // A maquete do mapa leva meio segundo para montar: aqui, com a cortina fechada, ninguém o sente.
    if (isRegion(id)) stage.prepare();
    engine.prepareSurfaces();
    wear(id);
    const chapter = REALMS.find((r) => r.id === id);
    if (chapter && !isRegion(id)) { settings.reached = chapter.id; save(settings); }
    playing = true;
    over = false;
    closeMenu();
    cinema.clear();
    if (isRegion(id)) { const to = regionAt(fight.hero.x, fight.hero.z); met.add(to); cross(to, true); if (!(at && here)) cinema.chapter(cardOf(to)); }
    // Na cidade da Lua ela fala primeiro, e o nome do lugar vem depois: quem corre chega à praça antes de o cartão sair.
    else { region = null; explorer.arrived(id); if (id !== 'farol' || !owe('lua:cidade', 0.7)) cinema.chapter(cardOf(id)); }
  };
  const toTitle = () => { playing = over = false; climbing = null; cinema.clear(); input.menu = true; lens = 1; pose('bosque'); applied(); menu.open('titulo'); };
  /** Com quem ele fala agora. */
  let facing: { x: number; z: number } | null = null;
  /** Quem fala com ele é só a lanterna. */
  let alone = false, huge = false;
  const talk = (id: string) => {
    if (menu.now || cinema.busy) return;
    if (id === 'arca' || id.startsWith('bau')) {
      const at = chestAt(id, fight.place.id), inside = CHESTS[at]!;
      // A arca de quem é grande só se abre com ele no chão.
      const keeper = KEEPERS[at];
      if (keeper && fight.foes.some((f) => f.kind === keeper && f.state !== 'morto')) { hud.tell('não com ele aqui'); return; }
      if (!openChest(journey, at)) return;
      saves.save(journey);
      sound.play('compra');
      hud.tell([`${inside.coins} moedas e ${inside.sparks} centelhas`, ...(inside.loot ?? []).map(([l, n]) => `${n} ${(n > 1 ? LOOT[l].many : LOOT[l].name).toLowerCase()}`), ...(inside.item ? [itemOf(inside.item).name] : [])].join('\n'), 4.5);
      return;
    }
    if (tinker(id)) return;
    if (deedOf(id)) {
      if (deeds.now || journey.found.includes(id)) return;
      if (fight.fighting) { hud.tell('não com eles por perto'); return; }
      explorer.say(deedOf(id)!.kind === 'seara' ? 'seara' : 'poste-fugiu');
      deeds.begin(id);
      sound.play('confirma');
      return;
    }
    if (id === 'moinho') { explorer.say(journey.gifts.includes('bosque') ? 'moinho-solto' : 'moinho', !lantern.busy); return; }
    if (id === 'raiz') { if (!lantern.busy) explorer.say('raiz', true); explorer.reveal('arvore'); return; }
    if (id === 'herdeiro') { heirTalk(); return; }
    if (id.startsWith('registro')) { for (const e of tasks.turn(Number(id.split(':')[1]))) tasked(e); return; }
    if (id === 'arvore' || id === 'seco' || id === 'degelo') { if (settled(STANDS.find((s) => s.spot === id)!.id)) reap(id); return; }
    if (id === 'mirante') { if (!lantern.busy) explorer.say('mirante', true); explorer.survey(bosqueLand); sound.play('passagem'); return; }
    if (id === 'roda') { if (cisterna.level !== cisterna.want) return; cisterna.turn(); sound.play('porta'); sound.splash(2, 0); hud.tell(cisterna.want ? 'a água sobe' : 'a água desce'); if (!explorer.say('roda') && !cisterna.want) explorer.say('fundo'); return; }
    if (id.startsWith('comporta')) { const how = cisterna.sluice(Number(id.split(':')[1])); if (how === 'gira') { sound.play('porta'); sound.splash(2.4, 0); game.effects.shake = Math.max(game.effects.shake, 0.1); } else { sound.play('nega', 0.7); hud.tell(how === 'presa' ? 'emperrou: gire a do outro lado' : 'a água ainda não voltou', 1.8); } return; }
    if (id === 'portao') { if (cisterna.gate) return; cisterna.gate = true; journey.found.push('portao-cisterna'); saves.save(journey); sound.play('porta'); hud.tell('o portão se abre'); return; }
    if (id === 'trancado') { hud.tell(cisterna.gate ? 'o portão está aberto' : 'só abre do outro lado'); return; }
    meet(fight.place.folk!.find((p) => p.id === id)!, id as NeighborId);
  };
  /** Indo para o lado de quem vai falar. */
  let meeting: { who: { x: number; z: number }; way: Approach; begin: () => void } | null = null;
  /** Ele se põe ao lado da pessoa, e não na frente dela: a cena mostra os dois. */
  const meet = (who: { x: number; z: number }, id: NeighborId) => {
    const h = fight.hero;
    meeting = { who, way: new Approach(who, beside(who, h, (x, y) => engine.camera.groundDirection(x, y), (p) => fight.fitting(p))), begin: () => converse(id) };
    walking = false;
    input.release();
    cinema.letterbox(true);
  };
  /** Os passos até lá; chegando, ou se algo atrapalha, a conversa começa. */
  const approach = (dt: number): Orders => {
    if (fight.fighting) { meeting = null; cinema.letterbox(false); return STILL; }
    const { way, who, begin } = meeting!, go = way.step(fight.hero, dt, 9);
    if (go) return go;
    meeting = null;
    facing = who;
    input.menu = true;
    input.release();
    begin();
    return STILL;
  };
  // --------------------------------------------------------------------------------------------------- o fio principal
  /** O que ela tem para dizer sentada, e não andando: espera o primeiro sossego. `wait` são os segundos até lá. */
  let owed: { id: MoonScene; wait: number } | null = null;
  const fits = (id: MoonScene): boolean => { const { when } = MOON_SCENES[id] as { when?: (j: typeof journey) => boolean }; return !seen(journey, id) && (when?.(journey) ?? true); };
  const owe = (id: MoonScene, wait: number): boolean => { if (!fits(id)) return false; owed = { id, wait }; return true; };
  /** Uma cena entre os dois, ou com mais alguém (`who`): a câmera chega perto, e nada mais acontece até ela acabar. */
  const tell = (id: MoonScene, then: () => void = () => {}, who: { x: number; z: number } | null = null) => {
    owed = null;
    cinema.hush();
    walking = false;
    lantern.clear();
    passing.clear();
    voice.hush();
    facing = who ?? { x: fight.hero.x, z: fight.hero.z };
    alone = !who;
    // Berta é gigante, e pede a câmera de longe; o Lázaro é do tamanho dele.
    huge = id.startsWith('lua:berta') && !!who;
    input.menu = true;
    input.release();
    cinema.letterbox(true);
    box.play(MOON_SCENES[id].beats, (mark) => { if (!journey.found.includes(mark)) journey.found.push(mark); }, () => {
      remember(journey, id);
      // Todas estas acabam com ela dizendo para ir ao Refúgio: a seta já aponta para lá.
      if (id === 'lua:comeco') journey.goal = drill.mode === 'feito' ? 'refugio' : 'treino';
      else if (id === 'lua:outono' || id === 'lua:chuva' || id === 'lua:calor') journey.goal = 'refugio';
      explorer.leaf();
      saves.save(journey);
      leaveTalk();
      then();
    });
  };
  /** Quantas vezes já se falou à toa com cada um: a conversa anda em roda. */
  const chats = new Map<NeighborId, number>();
  const leaveTalk = () => { box.close(); cinema.letterbox(false); facing = null; alone = huge = false; input.menu = false; input.release(); };
  /** Fala com alguém: a cena que ele tem para agora, se há uma, e depois o que se pode fazer ali. */
  const converse = (id: NeighborId): void => {
    const scene = cue(journey, id, SCENES);
    if (!scene) { counter(id); return; }
    box.play(scene.beats, (mark) => { if (!journey.found.includes(mark)) journey.found.push(mark); }, (cut) => {
      const turned = settle(journey, scene), page = turned && pageOf(turned.page);
      if (page) { explorer.onPage(page, turned.how); if (turned.how === 'fecha') { fight.might = might(journey); hud.tell(page.pay.ring ? `Você ganhou ${wages(page)}. Fora de luta, ${input.pad ? PAD_ARM : keyName(settings.keys.arma[0]!)} troca entre ele e a foice.` : `Você ganhou ${wages(page)}.`, page.pay.ring ? 9 : 5); } }
      explorer.leaf();
      saves.save(journey);
      if (FOLK[id].ask) counter(id, !cut); else leaveTalk();
    });
  };
  /** O balcão: a frase de quem atende, e as três coisas que se fazem com ele. */
  const counter = (id: NeighborId, told = false): void => {
    const n = chats.get(id) ?? 0, beats = chatter(journey, id, n), first = beats[0], fresh = eager(journey, id, SCENES), { ask } = FOLK[id];
    const small = () => { chats.set(id, n + 1); const rest = told ? beats : beats.slice(1); if (rest.length) box.play(rest, () => {}, () => counter(id, true)); else counter(id); };
    box.offer(id, first && 'who' in first ? first.text : '', [
      ...(ask ? [{ text: ask[0]!.toUpperCase() + ask.slice(1), go: () => { box.close(); cinema.letterbox(false); menu.talk(id); } }] : []),
      { text: 'Conversar', fresh, go: () => (fresh ? converse(id) : small()) },
      { text: 'Até logo', go: leaveTalk },
    ], told);
  };
  /** Colhe o dom da terra: a árvore entrega as letras do que segurava, a lanterna as engole, e o lugar volta a andar. */
  const HARVEST = { arvore: { gift: 'bosque', name: 'OUTONO', scene: 'lua:outono', up: 3.4, words: ['FOLHA', 'TRIGO', 'VENTO', 'SEMENTE', 'COLHEITA'] }, seco: { gift: 'chuva', name: 'CHUVA', scene: 'lua:chuva', up: 2.6, words: ['GOTA', 'NUVEM', 'TELHA', 'ENXURRADA', 'QUARENTA ANOS'] }, degelo: { gift: 'neve', name: 'CALOR', scene: 'lua:calor', up: 2.2, words: ['BRASA', 'MÃO', 'SOPA', 'COBERTOR', 'PEDÁGIO'] } } as const;
  const reap = (id: keyof typeof HARVEST) => {
    const { gift, name, up, words } = HARVEST[id], tree = fight.place.folk!.find((p) => p.id === id)!, h = fight.hero;
    if (journey.gifts.includes(gift)) return;
    h.heading = Math.atan2(tree.x - h.x, tree.z - h.z);
    h.act = { kind: 'coleta', t: 0, done: false };
    lantern.clear();
    sound.play('colhe');
    spoils.proclaim(name, { x: tree.x, z: tree.z }, up, game.spot, hud.cell);
    for (const [k, word] of words.entries()) after(0.35 + 0.3 * k, () => { const a = k * 1.9; spoils.pull(word, { x: tree.x + 2.4 * Math.cos(a), z: tree.z + 2.4 * Math.sin(a) }, 1 + 0.8 * (k % 3), game.spot, hud.cell); sound.play('colhe', 0.6); });
    after(2.3, () => { journey.gifts.push(gift); delve(); journey.goal = null; journey.sparks += 200; explorer.leaf(); saves.save(journey); fight.might = might(journey); sound.play('passagem'); game.effects.flash('#ffd9a0', h.x, 1.4, h.z, 30, 1.4); game.effects.ring('lua', h.x, h.z, 9, 1.6); hud.tell(`${GIFTS[gift]!.name}: ${GIFTS[gift]!.about}`); owe(HARVEST[id].scene, 3.2); });
  };
  const pause = () => { if (map.open) shutMap(); if (!playing || cinema.busy || menu.now) return; input.menu = true; input.release(); setLens(1); menu.open('pausa'); };
  /** O herói refeito pelo que veste, sabe e comeu. Vida a mais já vem cheia; vida a menos não o derruba. */
  const remake = () => { const { hero } = fight, was = fight.might.life; fight.might = might(journey); hero.life = Math.min(fight.might.life, hero.life > 0 ? hero.life + Math.max(0, fight.might.life - was) : 0); };
  /** Toma uma poção ou comida. Devolve por que não deu, ou nulo. */
  const take = (id: Good): string | null => {
    const { name, heal } = PANTRY[id];
    if (journey.pantry[id] < 1) return `sem ${low(name)}: ${PANTRY[id].home ? 'cozinhe mais, no fogão de casa' : PANTRY[id].city ? 'Benta faz em Montferraz' : 'Firmina faz no Refúgio'}`;
    if (heal) { const why = fight.noHeal(); if (why) return why === 'cheia' ? 'a vida está inteira' : why === 'tempo' ? `a próxima só em ${Math.ceil(fight.sip)} s` : 'tarde demais'; fight.heal(heal, LARDER.sip); }
    consume(journey, id);
    saves.save(journey);
    remake();
    sound.play('gole');
    game.sip(id);
    hud.tell(`${name}: ${goodText(id)}`, 2.6);
    return null;
  };
  /** Uma fita toca com o jogo parado atrás dela. */
  const roll = (shots: typeof OPENING, then: () => void) => { closeMenu(); playing = false; facing = null; game.travel('bosque'); wear('bosque'); cinema.clear(); cinema.letterbox(true); input.menu = true; input.release(); film.play(shots, then, hud.pad); };
  /** Jornada nova: a abertura, e ele acorda à beira do lago com ela já falando. O nome do lugar só vem depois da conversa. */
  const prologue = () => {
    void cinema.cross(LOOKS.bosque, () => roll(OPENING, () => {
      void cinema.cross(LOOKS.bosque, () => {
        game.shoot(null);
        tally = freshTally();
        enter('bosque', null, true);
        cinema.clear();
        owed = { id: 'lua:comeco', wait: 0.9 };
      });
    }));
  };
  /** O fim do primeiro ato: jogado para fora, com a passagem do topo selada. Ele acorda no Refúgio, e o mundo continua como estava. */
  const shut = () => {
    void cinema.cross(LOOKS.farol, () => roll(SEALED, () => {
      void cinema.cross(LOOKS.refugio, () => {
        game.shoot(null);
        tally = freshTally();
        enter('refugio');
        cinema.clear();
        cinema.chapter({ over: 'Fim do', name: 'Primeiro ato', line: 'A passagem do topo está selada. O resto do mundo, não.' });
        owed = { id: 'lua:depois', wait: 1 };
      });
    }));
  };
  const start = (id: RealmId, fresh = false) => { void cinema.cross(LOOKS[id], () => { tally = freshTally(); enter(id, null, fresh); }); };
  /** A imagem que se aconselha para esta placa. */
  const best = (() => { const gl = engine.renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); return advise(String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)), screen.width * screen.height * (devicePixelRatio || 1) ** 2); })();
  const menu = new Menu(ui, settings, input, {
    look, apply: applied, sound: (name) => sound.play(name), journey, resting: () => fight.stage === 'refugio',
    rearm: () => rearm(),
    changed() { saves.save(journey); fight.might = might(journey); fight.flasks = journey.flasks; if (fight.stage === 'refugio') fight.hero.life = fight.might.life; else fight.hero.life = Math.min(fight.hero.life, fight.might.life); },
    where() { const r = cardOf(region ?? game.worlds.id), { stage, wave: n, place } = fight; return `${r.name}  ·  ${fight.boss ? fight.boss.guard.name : fight.lord ? FOES[fight.lord.kind].name : stage === 'onda' || stage === 'pausa' ? `onda ${n + 1} de ${place.waves.length}` : stage === 'passagem' ? 'a passagem está aberta' : stage === 'refugio' ? 'ninguém luta aqui' : 'a caminho'}`; },
    use: (id) => { const why = take(id); if (why) hud.tell(why); return why; }, mark: (k) => hud.markQuick(k),
    leaf: () => sound.play('folha'),
    hero: () => game.spot(facing ?? undefined), body: () => game.body(), show: (item, x, y) => game.showcase(item, x, y),
    start, place: (j) => cardOf(j.spot ? regionAt(j.spot.x, j.spot.z) : 'bosque').name,
    resume: closeMenu, fits: () => best,
    // Outra jornada é outro começo: a página recarrega e entra direto nela.
    load(slot) { if (slot === saves.now) { start('bosque'); return; } saves.take(slot); again('segue'); },
    begin(slot) { saves.begin(slot); settings.reached = null; save(settings); again('nova'); },
    retry() { void cinema.cross(skin.look, () => { over = false; cinema.clear(); game.retry(); closeMenu(); if (fight.place.land && fight.stage === 'caminho') { lantern.clear(); after(1.2, () => explorer.say('queda')); } }); },
    leave() { void cinema.cross(LOOKS[settings.reached ?? 'bosque'], toTitle); },
  });
  game.onCross = (to) => {
    const n = floorOf(to);
    // De um andar ao outro se sobe pela escada de fora.
    if (n > 1 && floorOf(game.worlds.id)) { void cinema.cross(LOOKS[to], () => { cinema.clear(); wear(to); game.ascend(n); climbing = to; }); return; }
    void cinema.cross(LOOKS[to], () => enter(to));
  };
  /** O andar para onde ele está subindo. */
  let climbing: RealmId | null = null;
  const arrive = () => { const to = climbing; if (!to || cinema.busy) return; void cinema.cross(LOOKS[to], () => enter(to)); };
  cisterna.reset(journey.found.includes('portao-cisterna'), journey.found);
  pomar.reset(journey.found);
  /** A descida da mina se abre com o outono colhido, e as paredes que ele já derrubou continuam no chão. */
  const delve = () => mina.reset(journey.gifts.includes('bosque'), journey.found);
  delve();
  for (const field of silenced(journey)) fight.won.add(field);
  game.worlds.onBorder = (place, k, rain) => sound.border(place, k, rain);
  // O toco só está na Derrubada enquanto o Anselmo espera por ele.
  bosqueLand.quests = (id) => { const p = pageOf(id); return !!p && journey.diary.open.includes(id) && !ready(journey, p); };
  game.worlds.freed = (id) => (id.startsWith('pagina:') ? journey.diary.done.includes(id.slice(7)) : journey.gifts.includes(id));
  hud.scoring = () => !!feat || cinema.scoring;
  hud.news = (who) => eager(journey, who, SCENES);
  hud.emptied = game.worlds.opened = (id) => journey.chests.includes(id);
  input.onPause = pause;
  game.onSplash = (force) => sound.splash(force, 0);
  // O som sai na hora em que o pé bate, e não por metro andado.
  game.onStep = (foot, wet) => { if (playing) sound.step(fight.hero.speed, foot, wet, side(fight.hero), fight.place.land instanceof Land ? fight.place.land.underfoot(fight.hero.x, fight.hero.z) : undefined); };
  const step = input.onStep;
  input.onRaw = (code) => (map.open ? map.raw(code) : menu.raw(code));
  input.onButton = (i) => (map.open ? map.button(i) : menu.button(i));
  input.onStep = (s) => { if (film.on) film.step(s); else if (box.open) box.step(s); else if (map.open) map.key(s === 'sim' ? 'confirma' : s === 'volta' || s === 'pausa' ? 'volta' : s); else step(s); };
  /** Numa masmorra o mapa é o da terra de fora, com ele na porta por onde entrou. Na torre, com ele no Refúgio; na arena da lua, na escadaria. */
  const whereOnMap = () => { const h = fight.hero, { land } = fight.place; return land instanceof Land ? { land, at: h } : { land: bosqueLand, at: { heading: 0, ...(game.worlds.id === 'bosque' ? journey.spot ?? bosqueLand.mark('lago') : bosqueLand.mark(floorOf(game.worlds.id) ? 'refugio' : 'escadaria')) } }; };
  /**
   * Uma tela por vez: com o mapa ou um destes painéis na frente, a tecla de outro troca de tela, em vez de abrir por cima. Com dois abertos, o que se
   * via não era o que recebia as teclas, e o jogo parecia travado. Falso quando agora não se abre nada: numa conversa, numa loja, na pausa.
   */
  const PANELS: ReadonlySet<string> = new Set(['equipamento', 'diario', 'lanterna', 'skills']);
  const turnTo = (): boolean => {
    if (!playing || climbing || cinema.busy || box.open || meeting || (menu.now && !PANELS.has(menu.now))) return false;
    if (map.open) shutMap(); else if (menu.now) closeMenu();
    return true;
  };
  input.onMap = () => {
    if (map.open) return shutMap();
    if (!turnTo()) return;
    const here = whereOnMap();
    input.release();
    input.menu = true;
    sound.play('confirma');
    lessons.learn('mapa');
    map.show(here.land, here.at);
  };
  // A mesma tecla abre e fecha.
  input.onBag = () => { if (menu.now === 'equipamento') return closeMenu(); if (!turnTo()) return; input.menu = true; input.release(); menu.open('equipamento'); };
  input.onDiary = () => { if (menu.now === 'diario') return closeMenu(); if (!turnTo()) return; input.menu = true; input.release(); sound.play('folha', 0.8); menu.open('diario'); };
  input.onSkills = () => { if (menu.now === 'skills') return closeMenu(); if (!turnTo()) return; input.menu = true; input.release(); menu.open('skills'); };
  input.onLantern = () => { if (menu.now === 'lanterna') return closeMenu(); if (!turnTo()) return; input.menu = true; input.release(); menu.open('lanterna'); };
  input.onZoom = (notches) => {
    settings.zoom = Math.min(ZOOM.near, Math.max(ZOOM.far, settings.zoom * ZOOM.step ** notches));
    if (Math.abs(settings.zoom - 1) < 0.035) settings.zoom = 1;
    game.closeness = settings.zoom;
    hud.tell(`câmera ${Math.round(settings.zoom * 100)}%`);
    save(settings);
  };
  game.hood = settings.hood;
  /** Troca a arma da mão. O que está escrito na jornada é o que vale: a luta a segue assim que puder. */
  const rearm = (): boolean => {
    if (!journey.ring || drill.on) return false;
    const next = journey.weapon === 'anel' ? 'foice' : 'anel';
    if (!fight.wield(next)) return false;
    journey.weapon = next;
    saves.save(journey);
    return true;
  };
  input.onArm = () => {
    if (!playing || climbing || cinema.busy || fight.hero.life <= 0) return;
    if (!journey.ring) return;
    if (rearm()) { sound.play(journey.weapon === 'anel' ? 'brasas' : 'volta', 0.7); game.onArm(); hud.tell(journey.weapon === 'anel' ? 'Ashband na mão' : 'Foice na mão', 1.6); }
    else { sound.play('nega'); hud.tell(fight.fighting ? 'no meio da luta não dá para trocar de arma' : 'agora não', 1.6); }
  };
  input.onHood = () => { if (!playing || climbing || cinema.busy || settings.wears !== 'nobre') return; settings.hood = game.hood = !game.hood; sound.play('passaItem', 0.6); save(settings); };
  input.onDevice = (pad) => { hud.pad = pad; menu.setPad(pad); box.setPad(pad); };
  addEventListener('blur', pause);
  addEventListener('resize', () => { applied(); skin.resize(); hud.resize(skin); menu.fit(); map.resize(skin.width, skin.height, devicePixelRatio || 1); });

  /** O que fazer depois de recarregar por ter trocado de jornada: entrar nela, sem passar pelo título. */
  const next = (() => { try { const n = sessionStorage.getItem(NEXT); sessionStorage.removeItem(NEXT); return n; } catch { return null; } })();
  const query = new URLSearchParams(location.search), wave = query.get('onda'), chapter = (query.get('capitulo') ?? (wave === null ? '' : 'lua')) as RealmId;
  /** Que horas são. `?hora=21` no endereço começa a jogar nessa hora, sem mexer no que está guardado: serve para ver a luz sem esperar por ela. */
  const wish = Number(query.get('hora') ?? NaN), shift = Number.isFinite(wish) ? wish - hourAt(journey.time) + 48 : 0, clock = () => (hourAt(journey.time) + shift) % 24;
  // Antes de montar o primeiro lugar: um corte do dia para a noite na frente de todos deixaria letras do dia no escuro.
  game.worlds.hour = clock();
  if (chapter in LOOKS) { game.travel(chapter); wear(chapter); playing = true; if (isRegion(chapter)) { met.add(chapter); cross(chapter, true); } else explorer.arrived(chapter); closeMenu(); if (wave !== null) game.skipTo(Number(wave)); } else toTitle();
  if (next && !(chapter in LOOKS)) { if (next === 'nova') prologue(); else start('bosque'); }

  // ------------------------------------------------------------------------------------------------------- o relógio
  let last = performance.now(), shown = 0, drawn = 1, stats = '';
  const play = (dt: number) => {
    if (!menu.now) journey.time += dt;
    // Com o fim na tela, a cena segue viva, mas ninguém manda no herói.
    let first = meeting ? (input.release(), approach(dt)) : menu.now ? (input.release(), STILL) : input.orders((x, y) => engine.camera.groundDirection(x, y), (x, y) => game.under(x, y));
    if (box.open) return;
    if (first.talk && fight.leaving && !cinema.busy) { start('refugio'); return; }
    if (walking) {
      const to = explorer.stroll(fight), mine = first.x || first.z || first.attack || first.skill || first.dash || first.parry || first.talk || first.gather;
      if (!to || mine || fight.fighting) { walking = false; if (!mine && fight.fighting) hud.tell('inimigos no caminho: é com você'); } else first = { ...first, ...to, run: true };
    }
    if (first.use !== undefined && !climbing) {
      const id = journey.quick[first.use], why = id ? take(id) : 'tecla vazia: escolha o que vai nela pela bolsa';
      if (why) { sound.play('nega', 0.7); hud.tell(why); }
    }
    // Passos curtos: numa máquina lenta, nem a investida nem a janela do golpe são puladas.
    do {
      const part = Math.min(dt, 1 / 50);
      // Na torre por fora é ele quem sobe: a porta lá em cima leva ao andar, e falar pula a subida.
      if (climbing) { if (game.climb(part, first) || first.talk) arrive(); } else game.step(part, first);
      hud.react(fight.events, tally);
      lessons.update(fight, part);
      train(part);
      if (fight.place.land === cisterna && cisterna.below(fight.hero)) explorer.say('ralo');
      if (fight.place.land === pomar && pomar.from(fight.hero).v < ORCHARD.isles[8]!.at[1] + 6) explorer.say('terracos');
      // A arma é a que a jornada diz: vale para quem acabou de carregar, e para quem acabou de ganhar o anel.
      if (fight.weapon !== journey.weapon) fight.wield(journey.weapon);
      sound.ringed = fight.weapon === 'anel';
      sound.react(fight.events, side, fight.boss);
      prove(part);
      labour(part, first);
      for (const e of fight.events) if (e.type === 'colhe') spoils.gather(e.drops, game.spot, hud.cell);
      for (const e of fight.events) {
        if (e.type === 'chefe') cinema.letterbox(true);
        else if (e.type === 'pouso') { if (fight.stage === 'descida') { cinema.boss(fight.boss!.guard); if (floorOf(game.worlds.id)) after(3.4, () => explorer.say('escada')); } }
        // O cientista sai pela porta do farol, e antes de lutar diz quem é.
        else if (e.type === 'nasce' && duelOf(e.foe.kind) && !isHeir(e.foe.kind)) { const { foe } = e, card = () => cinema.boss({ name: FOES[foe.kind].name, line: duelOf(foe.kind)!.line }, foe.kind === 'cientista'); if (foe.kind === 'cientista' && !seen(journey, 'lua:lazaro')) after(1, () => {
          // Onde quer que ele tenha corrido, os dois ficam lado a lado no quadro, e de frente.
          const h = fight.hero, d = engine.camera.groundDirection(1, 0.25), at = fight.fitting({ x: h.x + d.x * 2.5, z: h.z + d.z * 2.5 }), way = Math.atan2(at.x - h.x, at.z - h.z);
          Object.assign(foe, at, { heading: way + Math.PI });
          h.heading = way;
          tell('lua:lazaro', card, foe);
        }); else card(); }
        else if (e.type === 'mira') explorer.say('puxa');
        else if (e.type === 'selou') {
          const { foe } = e;
          journey.found.push('passagem-selada');
          remember(journey, 'lua:selo');
          saves.save(journey);
          after(3, () => tell('lua:selo', shut, foe));
        }
        else if (e.type === 'queda') tally.falls++;
        else if (e.type === 'dominio') {
          const prize = PRIZES[e.field];
          if (prize && silence(journey, e.field)) hud.tell([`${prize.coins} moedas e ${prize.sparks} centelhas`, ...(prize.item ? [itemOf(prize.item).name] : [])].join('\n'), 5);
          explorer.leaf();
          saves.save(journey);
          explorer.say('arena');
        }
        else if (e.type === 'conversa') talk(e.id);
        // Vencido, ele fala sozinho, sem ninguém pedir.
        else if (e.type === 'rendeu') { sound.play('vitoria'); after(1.9, heirTalk); }
        else if (e.type === 'largou') hud.tell('você se afastou, e a luta parou', 2.6);
        else if (e.type === 'volta') explorer.say('despenca');
        else if (e.type === 'porta' && !cinema.busy) {
          const { to } = e;
          // A escadaria leva para fora desta terra, e de volta a ela, no pé dos degraus.
          if (to === 'lua') { const { after: need } = fight.place.doors!.find((d) => d.to === 'lua')!; if (need && !fight.won.has(need)) { sound.play('nega'); continue; } void cinema.cross(LOOKS.lua, () => { tally = freshTally(); enter('lua'); }); }
          else if (to === 'passo') { const foot = bosqueLand.mark('escadaria'), p = bosqueLand.from(foot.x, foot.z); void cinema.cross(LOOKS.passo, () => { tally = freshTally(); enter('passo', { ...bosqueLand.at(p.u, p.v + 2.4), heading: Math.PI / 4 }); }); }
          else { sound.play('porta'); void cinema.cross(skin.look, () => { lantern.clear(); game.through(to); sound.scene(to === 'fora' ? game.worlds.id : to, game.worlds.id); if (to === 'mina' || to === 'cisterna' || to === 'pomar') after(1.2, () => explorer.say(to === 'mina' && mina.deep ? 'mina-funda' : to)); }); }
        }
        else if (e.type === 'avisa' && e.foe.kind === 'leviata') explorer.say('nascente');
        else if (e.type === 'avisa' && e.foe.kind === 'pomareiro') explorer.say('copa');
        else if (e.type === 'nasce' && FOES[e.foe.kind].clan === 'obscuro' && e.foe.kind !== 'apagador') explorer.say('obscuro');
        else if (e.type === 'avisa' && e.foe.kind === 'toco') explorer.say('toco');
        else if (e.type === 'desaba') explorer.say('desaba');
        else if (e.type === 'avisa' && e.foe.kind === 'dragao') { explorer.say('ninho');
        }
        else if (e.type === 'senta' && fight.place.land) { if (!owe('lua:chama', 1.4)) explorer.sit(fight); }
        // Vencer um andar abre o seguinte, mesmo que ele não suba agora.
        else if (e.type === 'vitoria') { const n = floorOf(game.worlds.id); if (!region) feat = { name: `${n ? fight.boss!.guard.name : 'A Valquíria'} caiu` }; if (n) { journey.floor = Math.min(FLOORS.length, Math.max(journey.floor, n + 1)); if (n === FLOORS.length) journey.crowned = true; explorer.leaf(); saves.save(journey); } const next = sceneAfter(journey, fight.boss?.guard.id, n); if (next) owe(next, 0); }
        else if ((e.type === 'golpe' || (e.type === 'solta' && e.n === 0)) && (fight.place.land instanceof Delved || fight.place.land instanceof Isles)) {
          const wall = fight.place.land.knock(fight.hero, fight.hero.heading);
          if (!wall) continue;
          game.effects.burst('poeira', wall.at.x, 0.2, wall.at.z, 0, wall.fell ? 2.4 : 1);
          game.effects.shake = Math.max(game.effects.shake, wall.fell ? 0.2 : 0.06);
          sound.play(wall.fell ? 'quebra' : 'baque', wall.fell ? 1 : 0.7);
          if (!wall.fell) continue;
          game.effects.burst('cristal', wall.at.x, 0.8, wall.at.z);
          journey.found.push(wall.zone);
          saves.save(journey);
          explorer.say(fight.place.land instanceof Isles ? 'no' : 'parede');
        }
        else if (e.type === 'morte') { explorer.slew(e.foe.kind, e.foe.post?.round.id); if (e.foe.kind === 'toco') after(2.6, () => explorer.say('toco:fim')); }
        // Guardado a cada queda: fechar a página no meio da luta não perde nada.
        else if (e.type === 'marulhou') explorer.say('mare');
        else if (e.type === 'abafou') explorer.say(e.foe.kind === 'pomareiro' ? 'casca' : e.foe.kind === 'apagador' ? 'escuro' : 'abafou');
        else if (e.type === 'bebeu') { journey.flasks = fight.flasks; saves.save(journey); }
        else if (e.type === 'caiu') { if (e.drop.charm) { sound.play('nivel', 0.7); hud.tell(`caiu um amuleto: ${CHARMS[e.drop.charm].name}`, 4); } }
        else if (e.type === 'coleta') { for (const d of e.drops) { journey.coins += d.coins; journey.sparks += d.sparks; if (d.loot) journey.bag[d.loot] += d.count; if (d.charm) gain(journey, d.charm); } for (const l of new Set(e.drops.flatMap((d) => d.loot ?? []))) explorer.gathered(l); saves.save(journey); }
      }
      // O que ele comeu e bebeu passa com o tempo de jogo, e não com o dos menus.
      const spent = digest(journey, part);
      if (spent.length) { remake(); saves.save(journey); hud.tell(`acabou: ${spent.map((g) => low(PANTRY[g].name)).join(' e ')}`, 2.4); }
      for (const l of later) l.t -= part;
      const due = later.filter((l) => l.t <= 0);
      later = later.filter((l) => l.t > 0);
      for (const l of due) l.run();
      explorer.update(part, fight);
      if (region && fight.place.land === bosqueLand) { const to = regionAt(fight.hero.x, fight.hero.z); if (to !== region && !fight.fighting) cross(to); }
      for (const name of game.worlds.now.heard?.splice(0) ?? []) sound.play(name);
      first = { x: first.x, z: first.z, run: first.run, holding: first.holding, keep: first.keep, guard: first.guard, aiming: first.aiming, look: first.look };
      dt -= part;
      if (!climbing) game.follow(part);
      if (fight.stage !== 'vitoria' && fight.stage !== 'derrota') tally.time += part;
    } while (dt > 0.001);
    const { stage } = fight;
    // As tarjas da entrada saem logo; se o chefe cair antes disso, saem com ele.
    if ((stage === 'chefe' && fight.since > 1.2 && fight.since < 2) || (stage === 'vencido' && fight.since < 0.2)) cinema.letterbox(false);
    if (stage === 'vitoria' && fight.since < 3) cinema.letterbox(true);
    // O placar entra quando há uma folga. Só Berta fala antes dele.
    if (feat && fight.since > 1.5 && !meeting && !box.open && !cinema.busy && !cinema.titled && !owed?.id.startsWith('lua:berta')) {
      const time = `${Math.floor(tally.time / 60)}:${String(Math.floor(tally.time % 60)).padStart(2, '0')}`;
      cinema.score({ name: feat.name, grade: rank(tally, fight.might.life), rows: [['tempo', time], ['sequência', tally.best], ['esquivas', tally.evades], ['aparos', tally.parries], ['dano', Math.round(tally.hurt)], ['quedas', tally.falls]] });
      feat = null;
    }
    // Uma vitória que muda a história é contada antes de o mundo seguir.
    if (owed && stage === 'vitoria') {
      const { id } = owed, { boss } = fight;
      // Berta fala ela mesma: ele se põe ao lado dela. Os guardiões da torre somem antes, e a conversa é só dos dois.
      if (id.startsWith('lua:berta') && boss) {
        // De joelhos, ela só se desfaz depois de falar.
        boss.t = Math.min(boss.t, 1.3);
        if (fight.since > 2.2 && !meeting) { const d = engine.camera.groundDirection(-1, -0.25), who = { x: boss.x, z: boss.z }; walking = false; meeting = { who, way: new Approach(who, fight.fitting({ x: who.x + d.x * 2.3, z: who.z + d.z * 2.3 })), begin: () => tell(id, undefined, who) }; }
      } else if (fight.since > 4.3 && !cinema.titled) { if (id !== 'lua:topo') tell(id); else { const cross = () => tell(id, () => start('farol')); if (fits('lua:chama')) tell('lua:chama', cross); else cross(); } }
      return;
    }
    if (owed && !climbing && !meeting && !cinema.busy && !fight.fighting && !cinema.titled && fight.hero.life > 0) {
      owed.wait -= stride;
      // Quem chega ao fim sem ter perguntado ouve a verdade antes: sem ela, o resto não faz sentido.
      if (owed.wait <= 0) { const { id } = owed; const card = id === 'lua:comeco' ? 'bosque' : id === 'lua:cidade' ? 'farol' : null, then = card ? () => cinema.chapter(cardOf(card)) : undefined; if ((id === 'lua:calor' || id === 'lua:cidade') && fits('lua:chama')) tell('lua:chama', () => tell(id, then)); else tell(id, then); return; }
    }
    // Com a cortina fechando, o quadro de fim não entra: a história está levando ele para outro lugar.
    // Vencida a última luta de um lugar, nada de menu: o portão se abre, e ele segue andando.
    if (stage === 'vitoria' && fight.since > 3.4 && (fight.boss?.t ?? 9) > 3.4 && !cinema.busy) { fight.onward(); cinema.letterbox(false); }
    if (!over && !cinema.busy && stage === 'derrota' && fight.since > 1.6) {
      over = true;
      cinema.letterbox(false);
      input.menu = true;
      setLens(1);
      menu.open(stage);
    }
  };
  /** Quanto a luta aperta: o passeio, a onda, o chefe e o chefe em fúria. */
  const tension = () => (!playing || over ? 0 : fight.boss && fight.boss.state !== 'vencida' ? (fight.boss.phase === 2 ? 3 : 2) : fight.lord ? (fight.lord.gems.some((v) => v > 0) ? 2 : 3) : fight.fighting || fight.stage === 'onda' ? 1 : 0);
  /** Se quem ataca é mais bicho do que gente: a música da luta é outra. */
  const wild = () => { let beasts = 0, all = 0; for (const f of fight.foes) if (f.state !== 'morto' && !calm(f)) { all++; if (isBeast(f.kind)) beasts++; } return beasts * 2 > all; };
  // Quadros gerados: um de verdade, um gerado. `stride` é quanto tempo o último de verdade andou.
  let stride = 0, due = false, strokes: (() => void)[] = [];
  /** Quanto o jogo leva por quadro, fora o desenho. */
  const own = new SampleRing();
  const loop = (now: number) => {
    requestAnimationFrame(loop);
    const ahead = (now - last) / 1000, began = performance.now();
    if (due && stride > 0 && ahead < 0.05 && playing && !menu.now && !map.open && !box.open && !cinema.busy && engine.interpose(Math.min(1, ahead / stride), ahead)) { due = false; meter.count(now, true); return; }
    due = settings.between;
    meter.count(now);
    const dt = Math.min(0.1, Math.max(0, ahead));
    stride = dt;
    last = now;
    // As tomadas da abertura e do fim têm a luz delas, seja que horas forem.
    game.worlds.hour = film.on ? NOON : clock();
    sound.update(dt, tension(), !!menu.now && playing, { wild: wild(), life: playing ? Math.max(0, fight.hero.life / fight.might.life) : 1 });
    input.poll(dt);
    // Com a cortina fechada, a luta espera.
    if (playing && !map.open && !box.open && (!menu.now || over)) play(cinema.busy && fight.stage !== 'travessia' ? 0.001 : dt);
    // Na conversa a praça continua viva atrás da lista.
    else if (map.open) { engine.weather.time += dt; map.frame(dt, engine.weather.time); }
    else if (playing && menu.now === 'lanterna') { engine.weather.time += dt; game.muse(dt, 0.66); }
    else if (playing && menu.now === 'equipamento') { engine.weather.time += dt; game.stand(dt, (BAG.hero * parseFloat(getComputedStyle(document.documentElement).fontSize)) / innerWidth); }
    else if (playing && facing) { if (alone) game.confide(dt); else { game.idle(dt); game.approach(facing, dt, box.open, huge); } box.update(dt); }
    else if (film.on) film.update(dt);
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
      hud.failing = box.failing = playing ? game.failing : STEADY;
      menu.paint(skin, now, part);
      cinema.paint(now, part);
      for (const c of [skin.veil, skin.fine, skin.top]) c.flush();
      if (map.open) map.paint(engine.weather.time, whereOnMap()?.at ?? fight.hero);
      // Vida e postura de quem está na briga; quem só espera no posto não mostra nada até ser visto ou apanhar.
      const near = (f: { x: number; z: number }) => Math.hypot(f.x - fight.hero.x, f.z - fight.hero.z);
      hud.foes = fight.foes.filter((f) => f !== fight.lord && f.state !== 'morto' && f.state !== 'nasce' && !calm(f)).sort((a, b) => near(a) - near(b)).slice(0, 14).map((f) => { const [x, y] = game.spot(f, f.y + tallOf(f.kind) + 0.22); return { id: f.id, x, y, life: Math.min(1, Math.max(0, f.life / f.most)), k: Math.min(1, f.posture / fight.holds(f)), open: f.open > PARRY.daze, hunt: f.hunt > 0, big: f.kind === 'bruto' || f.kind === 'urso-veio' }; });
      hud.drift(game.spot, part, spoils.room.boxes);
      // O que sobrou da pintura anterior termina antes de começar outra.
      for (const step of strokes) step();
      strokes = playing && (!menu.now || menu.now === 'lanterna') && !map.open ? [...hud.steps(skin.time, (c) => spoils.paint(c, game.flame()))] : [];
    }
    // Numa tela rápida, uma parte do painel por quadro. Numa lenta, não há quadros para esperar: vai toda de uma vez.
    for (let n = dt < 1 / 90 ? 1 : strokes.length; n > 0 && strokes.length; n--) strokes.shift()!();
    hud.root.classList.toggle('fora', !playing || (!!menu.now && menu.now !== 'lanterna') || map.open || cinema.wide || cinema.named);
    const covered = !playing || !!menu.now || map.open || box.open;
    // Quem vai falar com alguém, ou entra numa cena, larga o que estava ouvindo.
    if (box.open || cinema.wide) passing.clear();
    if (covered) voice.wait();
    voice.root.classList.toggle('fora', covered);
    if (playing && !menu.now && !map.open && !box.open && !cinema.busy) {
      voice.update(dt);
      // Texto na tela, queda, porta, cartão de capítulo: ela espera a vez dela.
      const h = fight.hero, away = Math.hypot(h.x - strode.x, h.z - strode.z);
      strode.k += ((away > 0.5 * dt ? 1 : 0) - strode.k) * Math.min(1, dt * 2);
      Object.assign(strode, { x: h.x, z: h.z });
      const busy = !!meeting || drill.on || cinema.wide || cinema.titled || h.life <= 0 || h.act?.kind === 'despenca';
      passing.update(dt, { at: h, folk: fight.place.folk ?? [], fighting: fight.fighting, busy: busy || lantern.busy });
      lantern.update(dt, { fighting: fight.fighting, busy: busy || passing.on, at: h, walking: strode.k > 0.5 });
    }
    const way = playing && !map.open ? explorer.heading(fight) : null;
    if (!map.open) guide.update(dt, engine.weather.time, playing && !menu.now && !fight.fighting ? explorer.route(fight) : null, (x, z) => (bosqueLand.wading(x, z) ? bosqueLand.surface ?? 0 : 0));
    hud.toward(way ? `${way.name}${walking ? ', indo sozinho' : ''}` : null, way?.angle, way?.away);
    hud.people(playing && !map.open && !menu.now && !box.open && !cinema.busy && !fight.fighting ? beckon() : []);
    hud.drill(playing && !map.open && !menu.now && !box.open && !cinema.busy && !cinema.titled && !voice.speaking ? drill : null);
    hud.stray(playing && !map.open && !menu.now && !box.open && !cinema.busy ? stray() : null);
    hud.root.classList.toggle('calmo', fight.stage === 'refugio');
    hud.tuning = menu.now === 'lanterna';
    hud.root.classList.toggle('ajuste', hud.tuning);
    document.body.classList.toggle('mira', playing && !menu.now);
    own.push(performance.now() - began);
    engine.render();
    if (now - shown > 500) {
      shown = now;
      const { interval, cpu, gpu } = engine.stats, line = (r: SampleRing) => { const { p50, p95, p99 } = r.summary(); return `${p50.toFixed(1)}  p95 ${p95.toFixed(1)}  p99 ${p99.toFixed(1)}`; };
      stats = settings.stats ? [
        `quadro p50 ${line(interval)} ms`, `jogo p50 ${line(own)} ms`, `desenho p50 ${line(cpu)} ms`,
        ...(gpu.samples.summary().count ? [`placa p50 ${line(gpu.samples)} ms`, ...[...gpu.stages].map(([name, r]) => { const { p50, p95 } = r.summary(); return `  ${name.padEnd(8)}${p50.toFixed(2).padStart(6)}  p95 ${p95.toFixed(2)}`; })] : []),
      ].join('\n') : '';
    }
    if (playing) { hud.update(fight, dt, stats, journey); hud.mission(brief(journey), dt); spoils.update(fight, game.spot, hud.mark('coletar'), dt); }
  };
  Object.assign(screens, { menu, map, hud, lantern, film, box });
  await reached(4);
  // O primeiro quadro monta todos os shaders: sai ainda por trás da chama.
  loop(performance.now());
  engine.prepareSurfaces();
  boot.classList.add('on');
  setTimeout(() => boot.classList.add('fim'), 1500);
  return game;
}

export const game = await start().catch((e: unknown) => {
  broke(`Falhou ao iniciar: ${e instanceof Error ? e.message : e}`);
  throw e;
});
