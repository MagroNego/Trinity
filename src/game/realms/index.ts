/** Os lugares do jogo, na ordem da história. Cada um é montado na primeira visita, e só o atual fica na cena. */
import { Color } from 'three';
import type { Object3D } from 'three';
import type { AsciiEngine } from '../../engine';
import type { DemoScene } from '../../demo/scene';
import type { Model } from '../../models/cast';
import { CISTERN_MATERIALS } from '../../models/cistern';
import { DEPTH_MATERIALS } from '../../models/depths';
import { COUNTRY_MATERIALS } from '../../models/countryside';
import { LIFE_MATERIALS } from '../../models/life';
import { ORCHARD_MATERIALS } from '../../models/orchard';
import { cisternaRealm } from './cisterna';
import { pomarRealm } from './pomar';
import { ROOM_MATERIALS } from '../../models/rooms';
import { TOWER_MATERIALS } from '../../models/tower';
import { MOON, type RoomId, type Spot } from '../place';
import { type FloorId, floorOf, FLOORS } from '../tower';
import { bosque } from './bosque';
import { type Air, moonGate, type Realm, REALM_MATERIALS } from './common';
import { escada, type Stairs } from './escada';
import { masmorra } from './masmorra';
import { CITY_DEFS } from './cidade';
import { HAVEN_DEFS } from './refugio';
import { sala } from './salas';
import { torre } from './torre';
import { farol } from './farol';
import type { Region } from '../../world/bosque';

export type Chapter = 'bosque' | 'vila' | 'passo' | 'lua';
export type RealmId = Chapter | 'refugio' | 'cidade' | 'amparo' | 'crowford' | 'farol' | FloorId;
/** As partes da terra: não se carregam, só se anda até elas. Todas são o mesmo lugar montado, o do Bosque. */
export const REGIONS = ['bosque', 'vila', 'passo', 'refugio', 'cidade', 'amparo', 'crowford'] as const satisfies readonly Region[];
export const isRegion = (id: string): id is Region => (REGIONS as readonly string[]).includes(id);
/** As terras da história, na ordem em que ela as conta. */
export const REALMS: readonly { id: Chapter; name: string; line: string }[] = [
  { id: 'bosque', name: 'Bosque das Folhas', line: 'Uma família segurava o outono aqui.' },
  { id: 'vila', name: 'Vila da Chuva', line: 'Uma mulher segurou a chuva no céu por quarenta anos.' },
  { id: 'passo', name: 'Passo da Nevasca', line: 'Para atravessar a serra, se pagava com calor.' },
  { id: 'lua', name: 'Arena da Lua', line: 'Alguém espera por você no alto da escada.' },
];

/** Onde ninguém luta: as lojas, a igreja e a porta da torre. */
export const HAVEN = { id: 'refugio', name: 'Refúgio da Vigília', line: 'Aqui mora quem largou a lanterna.' } as const;
/** Fora do caminho da torre: aqui a família ainda está viva, e o dom também. */
export const STEAM_CITY = { id: 'cidade', name: 'Montferraz', line: 'Uma família ferve a água da cidade inteira com a mão.' } as const;
/** O que vem escrito no cartão de entrada de um lugar. */
/** O nome vem de fora (endereço da página, linha de comando): só passa se o lugar existir. */
export const VALE = { id: 'amparo', name: 'Amparo', line: 'Aqui cada um escolhe a sua sombra.' } as const;
/** Na neve, a nascente do Passo: a cidade em volta do Instituto. */
export const STAR_CITY = { id: 'crowford', name: 'Crowford', line: 'Aqui se estuda como trazer alguém de volta.' } as const;
/** Do outro lado do topo da torre. */
export const MOON_CITY = { id: 'farol', name: 'A Cidade da Lua', line: 'A luz do farol guardava todo mundo do escuro.' } as const;
export const isRealm = (id: string): id is RealmId => id === 'farol' || id === 'refugio' || id === 'cidade' || id === 'amparo' || id === 'crowford' || REALMS.some((r) => r.id === id) || FLOORS.some((f) => f.id === id);

export function cardOf(id: RealmId): { over: string; name: string; line: string } {
  const r = REALMS.find((c) => c.id === id), f = FLOORS[floorOf(id) - 1];
  if (f) return { over: `Andar ${f.numeral}`, name: f.name, line: f.line };
  if (id === 'farol') return { over: 'Depois do décimo andar', name: MOON_CITY.name, line: MOON_CITY.line };
  if (id === 'amparo') return { over: '', name: VALE.name, line: VALE.line };
  if (id === 'crowford') return { over: '', name: STAR_CITY.name, line: STAR_CITY.line };
  if (id === 'cidade') return { over: '', name: STEAM_CITY.name, line: STEAM_CITY.line };
  return { over: '', name: (r ?? HAVEN).name, line: (r ?? HAVEN).line };
}

const MOON_AIR: Air = {
  sun: { color: '#a9c0f4', intensity: 2.4, from: [-3.9, 3.7, 3.1] }, sky: { color: '#5a78c0', ground: '#2c3350', intensity: 0.32 }, fill: { color: '#5a78c8', intensity: 0.14 },
  wet: 0, rain: 0, wind: [0.35, 0.1], fog: { density: 0, height: 0.4, patches: 1, color: '#c3d2e6' },
  grade: { saturation: 1.03, contrast: 1.05, light: [1, 1, 1.02], shadow: [0, 0.004, 0.02] }, shafts: 0.3, halos: 0.7, lamp: 0.5,
};

export interface Worlds {
  readonly now: Realm;
  readonly id: RealmId;
  /** Monta o lugar, se for a primeira vez, e troca a cena por ele. */
  enter(id: RealmId): Realm;
  /** Uma sala de dentro. `id` continua sendo o do lugar de fora. */
  room(id: RoomId): Realm;
  /** A arca deste lugar já foi aberta? Quem sabe é a jornada. */
  opened: (id: string) => boolean;
  /** O dom desta terra já foi colhido? É o que muda o lugar. */
  freed: (id: string) => boolean;
  /** A escada por fora da torre, com as cores do andar `n`, para onde ela leva. `id` não muda: ainda não se chegou lá. */
  stairs(n: number): Realm;
  update(time: number, dt: number, hero: Spot & { speed: number }): void;
  /** O ar que vale agora, com as divisas. O de `now` é só o do lugar. */
  readonly air: Air;
  /** Empresta à cena o ar de outra coisa, como a maquete do mapa; `null` devolve o do lugar. */
  lend(air: Air | null): void;
  /** Quem quiser saber que o ar mudou. */
  onAir: (air: Air) => void;
  /** Perto de uma divisa: qual vizinho, e quanto do ar dele já chegou. */
  onBorder: (place: string | null, k: number, rain: number) => void;
}

/** `home` são os objetos da cena de origem: o quintal, a trilha e a arena da lua. */
export function createWorlds(engine: AsciiEngine, demo: Pick<DemoScene, 'sun' | 'sky' | 'fill'> & { model: Model }, home: readonly Object3D[]): Worlds {
  for (const [name, def] of Object.entries({ ...REALM_MATERIALS, ...HAVEN_DEFS, ...ROOM_MATERIALS, ...COUNTRY_MATERIALS, ...CISTERN_MATERIALS, ...DEPTH_MATERIALS, ...ORCHARD_MATERIALS, ...LIFE_MATERIALS, ...TOWER_MATERIALS, ...CITY_DEFS })) engine.materials.define(name, def);
  // A chefe não deixa passagem: a da arena da lua existe só para o tipo, longe de tudo.
  const none = moonGate(engine, { x: -300, z: -300 });
  none.object.visible = none.glow.visible = false;
  const built = new Map<RealmId, Realm>([['lua', { place: MOON, air: MOON_AIR, roots: home, gate: none, shots: [{ at: { x: MOON.arena.x, z: MOON.arena.z }, up: 1.6, zoom: 92 }, { at: { x: -2.2, z: 1.4 }, up: 1.6, zoom: 116 }], update() {} }]]);
  /** O que já estava escondido em cada lugar continua escondido na volta. */
  const hidden = new Map<Object3D, boolean>();
  let id: RealmId = 'lua', now = built.get('lua')!;

  const breathe = ({ sun, sky, fill, wet, rain, wind, fog, grade }: Air) => {
    demo.sun.color.set(sun.color); demo.sun.intensity = sun.intensity; demo.sun.position.set(...sun.from);
    demo.sky.color.set(sky.color); demo.sky.groundColor.set(sky.ground); demo.sky.intensity = sky.intensity;
    demo.fill.color.set(fill.color); demo.fill.intensity = fill.intensity;
    const w = engine.weather;
    w.wet = wet; w.rain.amount = rain; w.wind.set(...wind);
    w.fog.density = fog.density; w.fog.height = fog.height; w.fog.patches = fog.patches; w.fog.color.set(fog.color);
    Object.assign(engine.grade, { saturation: grade.saturation, contrast: grade.contrast });
    engine.grade.light.set(...grade.light);
    engine.grade.shadow.set(...grade.shadow);
  };
  /** O ar no meio do caminho entre dois lugares. */
  const one = new Color(), two = new Color(), line = (a: number, b: number, k: number) => a + (b - a) * k, tint = (a: string, b: string, k: number) => `#${one.set(a).lerp(two.set(b), k).getHexString()}`;
  const between = (a: Air, b: Air, k: number): Air => ({
    sun: { color: tint(a.sun.color, b.sun.color, k), intensity: line(a.sun.intensity, b.sun.intensity, k), from: a.sun.from }, sky: { color: tint(a.sky.color, b.sky.color, k), ground: tint(a.sky.ground, b.sky.ground, k), intensity: line(a.sky.intensity, b.sky.intensity, k) },
    fill: { color: tint(a.fill.color, b.fill.color, k), intensity: line(a.fill.intensity, b.fill.intensity, k) }, wet: line(a.wet, b.wet, k), rain: line(a.rain, b.rain, k), wind: [line(a.wind[0], b.wind[0], k), line(a.wind[1], b.wind[1], k)],
    fog: { density: line(a.fog.density, b.fog.density, k), height: line(a.fog.height, b.fog.height, k), patches: line(a.fog.patches, b.fog.patches, k), color: tint(a.fog.color, b.fog.color, k) },
    grade: { saturation: line(a.grade.saturation, b.grade.saturation, k), contrast: line(a.grade.contrast, b.grade.contrast, k), light: a.grade.light.map((v, i) => line(v, b.grade.light[i]!, k)) as [number, number, number], shadow: a.grade.shadow.map((v, i) => line(v, b.grade.shadow[i]!, k)) as [number, number, number] },
    shafts: a.shafts, halos: a.halos, lamp: a.lamp,
  });
  let air = now.air, far = '', seen: (Air | null)[] = [];
  /** Cada vizinho muda o ar pelo tanto que está perto, um depois do outro: entre a chuva e a neve, chove e já faz frio. */
  const border = (hero: Spot) => {
    const all = (now.near ?? []).map((n) => { const t = n.near ? n.near(hero) : Math.min(1, Math.max(0, (n.r - Math.hypot(n.at.x - hero.x, n.at.z - hero.z)) / (n.r - (n.core ?? 0)))); return { n, k: n.most * (n.near ? t : t * t * (3 - 2 * t)) }; }).filter((o) => o.k > 0.005);
    // O sol não sai do lugar: só a cor e a força dele mudam. Passo de 1%: menos que isso não se vê, e refaria a conta à toa. Quando o ar de lá muda, é outro objeto.
    const key = all.map(({ n, k }) => `${n.place}${Math.round(k * 100)}`).join(), airs = all.map(({ n }) => n.air);
    if (key === far && airs.length === seen.length && airs.every((a, i) => a === seen[i])) return;
    far = key;
    seen = airs;
    breathe((air = all.reduce((mixed, { k }, i) => between(mixed, airs[i]!, k), now.air)));
    const best = all.reduce<(typeof all)[number] | null>((a, b) => (!a || b.k >= a.k ? b : a), null);
    worlds.onBorder(best?.n.place ?? null, best?.k ?? 0, best ? best.n.air.rain : 1);
  };
  const rooms = new Map<RoomId, Realm>();
  let stairs: Stairs | null = null;
  const show = <R extends Realm>(realm: R): R => {
    if (realm !== now) for (const o of now.roots) { hidden.set(o, o.visible); o.visible = false; }
    realm.enter?.();
    for (const o of realm.roots) if (hidden.has(o)) { o.visible = hidden.get(o)!; hidden.delete(o); }
    now = realm;
    breathe((air = realm.air));
    far = '';
    worlds.onAir(realm.air);
    return realm;
  };
  const worlds: Worlds = {
    get now() { return now; }, get id() { return id; }, get air() { return air; },
    onAir: () => {},
    enter(wish) {
      const next = isRegion(wish) ? 'bosque' : wish;
      let realm = built.get(next);
      if (!realm) built.set(next, (realm = floorOf(next) ? torre(engine, next as FloorId) : next === 'farol' ? farol(engine) : bosque(engine, demo.model)));
      id = next;
      realm.place.freed = (gift = next) => worlds.freed(gift);
      return show(realm);
    },
    opened: () => false, freed: () => false,
    room(inside) {
      let realm = rooms.get(inside);
      if (!realm) rooms.set(inside, (realm = inside === 'mina' ? masmorra(engine, (id) => worlds.opened(id)) : inside === 'cisterna' ? cisternaRealm(engine, (id) => worlds.opened(id)) : inside === 'pomar' ? pomarRealm(engine, (id) => worlds.opened(id)) : sala(engine, demo.model, inside, () => worlds.opened(inside))));
      return show(realm);
    },
    stairs(n) {
      stairs ??= escada(engine);
      stairs.toward(n);
      return show(stairs);
    },
    lend(other) { const o = other ?? now.air; breathe(o); far = ''; worlds.onAir(o); },
    onBorder: () => {},
    update(time, dt, hero) { now.update(time, dt, hero); if (now.near) border(hero); },
  };
  return worlds;
}
