/** A Cisterna Afogada por dentro: pedra fria, água que reflete tudo e poucos lampiões azuis. */
import { Group } from 'three';
import type { AsciiEngine } from '../../engine';
import { cisternWorks } from '../../models/cistern';
import { depthWorks, jellyLamp } from '../../models/depths';
import { lamp } from '../../models/lamps';
import { CISTERN, cisterna, PIT } from '../../world/cisterna';
import { type Layout, type Realm, Site, Tiles } from './common';

const { x: ox, z: oz } = cisterna.def.origin;
const uv = ([i, j]: readonly [number, number]) => [(i - j) * Math.SQRT1_2, (i + j) * Math.SQRT1_2] as const;
export const CISTERN_LAYOUT: Layout = {
  // A arena não é usada: fica longe, para ninguém entrar nela.
  id: 'cisterna', origin: { x: ox, z: oz }, path: [[900, 921, 1], [900, 920.5, 1]], arena: [900, 900, 1], ambush: { at: [900, 900], wake: 0, foes: [] }, waves: [],
  more: { land: cisterna, camps: cisterna.camps, rounds: cisterna.rounds, tier: { life: 5.4, harm: 3, gain: 3.4, nerve: 2.5 }, start: { x: ox + CISTERN.start[0], z: oz + CISTERN.start[1], heading: -Math.PI / 2 } },
  doors: [['fora', ...uv([CISTERN.door[0] - 0.7, CISTERN.door[1]]), 0]],
  folk: [['bau', ...uv(CISTERN.chest)], ['roda', ...uv(CISTERN.wheels[0])], ['roda', ...uv(CISTERN.wheels[1])], ['portao', ...uv(CISTERN.gateInside)], ['trancado', ...uv(CISTERN.gateOutside)], ...Object.entries(CISTERN.chests).map(([id, at]) => [`bau:${id}`, ...uv(at)] as [string, number, number]), ...CISTERN.sluices.map((at, k) => [`comporta:${k}`, ...uv(at)] as [string, number, number])],
};
const FINE = /^(viga|tabua|ferragem|movel|gente|agua-funda|limo|coral|medusa|concha)/, LIT = /^(agua-funda|piso-cisterna|piso-fundo|limo|medusa)/;

/** `opened` diz se a arca daqui já foi aberta. */
export function cisternaRealm(engine: AsciiEngine, opened: (id: string) => boolean): Realm {
  const site = new Site(engine, CISTERN_LAYOUT), works = cisternWorks(cisterna), { ripples } = engine.weather, { tank } = CISTERN;
  site.mount(works.object, 0, 0, 0, 0, FINE, LIT);
  for (const [k, at] of CISTERN.lamps.entries()) { const warm = CISTERN.warm.includes(k as never); site.light(lamp(1.5, warm ? 'vidro-quente' : 'vidro-frio', warm ? '#ffb468' : '#7fc4ff', warm ? 8 : 7.5, 8), ...uv(at), k * 0.4); }
  // A parte de baixo só aparece para quem desceu; e quem está lá embaixo não vê a de cima.
  const depths = depthWorks(cisterna), below = new Group(), opening = Object.fromEntries(Object.keys(depths.lids).map((id) => [id, 0]));
  below.add(depths.object);
  site.mount(below, 0, 0, 0, 0, FINE, LIT);
  const jellies = CISTERN.deepLamps.map((at) => { const l = site.light(jellyLamp(), ...uv(at)); l.object.position.y = PIT; return l; });
  // Goteja do teto, longe e perto.
  site.swarm(new Tiles(11, { count: 16, period: 1.5, steps: 10, glyphs: "'.", colors: ['#cfeaf6', '#7fb4cc'], size: [0.7, 1.1], glow: 0.7, tint: 0.4, plate: 0, full: 100 }, (q, t) => { const k = Math.min(1, t * (1.6 + q(4))); return [q(1) - 0.5, 4.2 * (1 - k * k), q(2) - 0.5, q(3) < 0.5 && k < 1 ? 0.8 : 0]; }));
  const realm = site.finish({
    sun: { color: '#a9c0dc', intensity: 1.15, from: [-1.6, 4, 1.4] }, sky: { color: '#7a98b4', ground: '#3c4a4c', intensity: 0.95 }, fill: { color: '#5f7fb0', intensity: 0.14 },
    wet: 0.5, rain: 0, wind: [0, 0], fog: { density: 0.06, height: 0.7, patches: 0.9, color: '#5f8596' },
    grade: { saturation: 1.02, contrast: 1.1, light: [0.97, 1.01, 1.04], shadow: [0.002, 0.012, 0.026] }, shafts: 0, halos: 1, lamp: 1.4,
  }, [{ at: site.at(...uv([13, 24])), up: 1.2, zoom: 110 }]);
  let open = 0, gate = 0, drip = 0, n = 0;
  return {
    ...realm, zoom: [124, 124],
    // Na beira do tanque e junto das rodas, o quadro abre para o salão todo.
    views: [{ at: site.at(...uv([13, 24])), r: 11, zoom: 100, up: 0.6, lift: 0 }, { at: site.at(...uv([12, 5])), r: 7, zoom: 108, up: 0.6, lift: 0 }, { at: site.at(...uv([-41, 43])), r: 17, zoom: 88, up: 0.4, lift: 0 }],
    // De cima não se vê a casa dos atlantes, nem quem mora nela; e de lá não se vê o salão.
    shows: (x, z) => (cisterna.under({ x, z }) ? below : works.object).visible,
    // Ao entrar, a água está cheia de novo.
    enter() { cisterna.reset(cisterna.gate, [...cisterna.broken]); },
    update(time, dt, hero) {
      realm.update(time, dt, hero);
      const moving = cisterna.update(dt);
      open = opened('cisterna') ? Math.min(1, open + dt * 1.8) : 0;
      works.lid.rotation.x = -1.9 * open * open * (3 - 2 * open);
      gate += (Number(cisterna.gate) - gate) * (dt === 0 ? 1 : 1 - Math.exp(-dt * 2.2));
      works.pose(gate, time * 0.05);
      depths.pose(time);
      const down = cisterna.floor(hero.x, hero.z) < -0.3, away = hero.x - ox < -8;
      below.visible = down;
      works.object.visible = !away;
      for (const l of jellies) l.object.visible = down;
      for (const [z, { inside, plug }] of Object.entries(depths.parts)) { const known = cisterna.known(z as keyof typeof depths.parts); inside.visible = known; plug.visible = !known; }
      for (const [id, lid] of Object.entries(depths.lids)) { const k = (opening[id] = opened(id) ? Math.min(1, opening[id]! + dt * 1.8) : 0); lid.rotation.x = -1.9 * k * k * (3 - 2 * k); }
      // Uma gota por vez; com a água correndo, ela ferve perto do ralo.
      if ((drip -= dt) > 0 || dt === 0) return;
      drip = moving ? 0.07 : 0.55 + 0.5 * Math.abs(Math.sin(n * 7.1));
      const a = Math.abs(Math.sin(++n * 12.9)) % 1, b = Math.abs(Math.sin(n * 78.2)) % 1, near = moving ? 0.35 : 1;
      ripples.drop(time, ox + tank[0] + 0.6 + a * (tank[2] - 1.2) * near, oz + tank[1] + 0.6 + b * (tank[3] - 1.2) * near, moving ? 0.95 : 0.7);
    },
  };
}
