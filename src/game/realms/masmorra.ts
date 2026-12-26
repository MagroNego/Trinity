/** A Mina das Raízes por dentro: escura, com poucos lampiões; quem abre o caminho é a lanterna dele. */
import { Group, PointLight } from 'three';
import type { AsciiEngine } from '../../engine';
import { lamp } from '../../models/lamps';
import { mineWorks } from '../../models/mine';
import { MINE, mina } from '../../world/mina';
import { type Layout, type Realm, Site, Tiles } from './common';

const { x: ox, z: oz } = mina.def.origin;
const uv = ([i, j]: readonly [number, number]) => [(i - j) * Math.SQRT1_2, (i + j) * Math.SQRT1_2] as const;
export const MINE_LAYOUT: Layout = {
  // A arena não é usada: fica longe, para ninguém entrar nela.
  id: 'mina', origin: { x: ox, z: oz }, path: [[900, 921, 1], [900, 920.5, 1]], arena: [900, 900, 1], ambush: { at: [900, 900], wake: 0, foes: [] }, waves: [],
  more: { land: mina, camps: mina.camps, tier: { life: 2.1, harm: 1.7, gain: 1.6, nerve: 2.4 }, start: { x: ox + MINE.start[0], z: oz + MINE.start[1], heading: -Math.PI / 2 } },
  doors: [['fora', ...uv(MINE.door), 0]], folk: [['bau', ...uv(MINE.chest)], ['raiz', ...uv([MINE.root[0], MINE.root[1] + 1.6])]],
};
const FINE = /^(viga|tabua|ferragem|movel|gente|raiz-viva)/, LIT = /^(raiz-viva|chao-mina|escuro)/;

export function masmorra(engine: AsciiEngine, opened: (id: string) => boolean): Realm {
  const site = new Site(engine, MINE_LAYOUT), { object, lid } = mineWorks(mina, MINE);
  site.mount(object, 0, 0, 0, 0, FINE, LIT);
  for (const [k, at] of MINE.lamps.entries()) site.light(lamp(1.35, 'vidro-quente', '#ffa95c', 7, 7), ...uv(at), k * 0.4);
  // As raízes acesas clareiam a última sala, com um brilho que respira.
  for (const [i, j, power] of [[MINE.root[0], MINE.root[1] + 0.6, 16], [MINE.root[0] - 1, MINE.root[1] + 7, 9]] as const) {
    const object = new Group(), light = new PointLight('#ffa04c', power, 9, 1.2), seed = i * 3 + j;
    light.position.y = 1.6;
    object.add(light);
    site.light({ object, light, burn(t) { light.intensity = power * (0.85 + 0.15 * Math.sin(t * 0.9 + seed)); }, set(on) { light.visible = on; } }, ...uv([i, j]));
  }
  // Poeira parada no ar.
  site.swarm(new Tiles(12, { count: 26, period: 14, steps: 14, glyphs: ".'", colors: ['#c9a678', '#8f86a8'], size: [0.6, 1.1], glow: 0.35, tint: 0.7, plate: 0, full: 90 }, (q, t) => [q(1) - 0.5 + 0.05 * Math.sin(t * 6.3 + q(3) * 6), 0.3 + 2 * q(2) + 0.2 * Math.sin(t * 6.3), q(4) - 0.5, 0.6 * Math.sin(Math.PI * t)]));
  const realm = site.finish({
    sun: { color: '#8a86c8', intensity: 0.75, from: [0.4, 4, 2.2] }, sky: { color: '#6c659c', ground: '#4a362a', intensity: 0.62 }, fill: { color: '#6d6ab0', intensity: 0.1 },
    wet: 0.15, rain: 0, wind: [0, 0], fog: { density: 0.05, height: 0.9, patches: 0.9, color: '#6a5560' },
    grade: { saturation: 1.02, contrast: 1.1, light: [1.03, 1, 0.96], shadow: [0.008, 0.004, 0.024] }, shafts: 0, halos: 1, lamp: 1.5,
  }, [{ at: site.at(...uv([5, 8])), up: 1.2, zoom: 120 }]);
  let open = 0;
  return {
    ...realm, zoom: [132, 132], views: [{ at: site.at(...uv([4.5, 7])), r: 6.5, zoom: 104, up: 1.2, lift: 0.4 }],
    update(time, dt, hero) { realm.update(time, dt, hero); open = opened('mina') ? Math.min(1, open + dt * 1.8) : 0; lid.rotation.x = -1.9 * open * open * (3 - 2 * open); },
  };
}
