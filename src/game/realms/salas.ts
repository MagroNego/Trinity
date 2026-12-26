/** As salas em que se entra: a nave da igreja do refúgio e uma casa da vila. Ninguém luta aqui; lá fora tudo espera. */
import { Group, PointLight } from 'three';
import type { AsciiEngine } from '../../engine';
import type { Model } from '../../models/cast';
import { person } from '../../models/folk';
import { flutter } from '../../models/lamps';
import { CHAPEL, chapel, HOME, home, PEWS } from '../../models/rooms';
import type { RoomId } from '../place';
import { type Air, byName, FACING, type Layout, type Realm, Site } from './common';

/** Dos eixos da sala (x para a direita e para baixo na tela, z para a esquerda e para baixo) para as medidas da tela. */
const uv = (x: number, z: number) => [(x - z) * Math.SQRT1_2, (x + z) * Math.SQRT1_2] as const;
/** Para onde se olha na sala, a partir de quem vê a tela: 0 é +z. */
const facing = (heading: number) => heading - FACING;
const LEFT = -Math.PI / 2;

function room(id: RoomId, origin: { x: number; z: number }, half: { x: number; z: number }, enter: readonly [x: number, z: number], heading: number, more: Partial<Layout>): Layout {
  const { x, z } = origin;
  return {
    id, origin, path: [[0, 21, 1], [0, 20.5, 1]], arena: [0, 0, 20], ambush: { at: [0, 0], wake: 0, foes: [] }, waves: [],
    more: { safe: true, room: { x0: x - half.x, x1: x + half.x, z0: z - half.z, z1: z + half.z }, start: { x: x + enter[0], z: z + enter[1], heading } }, ...more,
  };
}
const across = (x: number, zs: readonly number[], r: number) => zs.map((z) => [...uv(x, z), r] as const);
/** As que são uma sala só. As masmorras têm o arquivo delas. */
export const ROOM_LAYOUTS: Readonly<Record<Exclude<RoomId, 'mina' | 'cisterna' | 'pomar'>, Layout>> = {
  capela: room('capela', { x: 1600, z: -400 }, CHAPEL, [CHAPEL.x - 0.8, 0], LEFT, {
    doors: [['fora', ...uv(CHAPEL.x - 0.5, 0), 0]], folk: [['celeste', ...uv(-4.5, 0)]],
    pillars: [...across(-4.5, [0], 0.42), ...across(-6.6, [-1, 0, 1], 0.75), ...across(-5.75, [-1.95, 1.95], 0.4), ...PEWS.flatMap((x) => [...across(x + 0.05, [1.35, 1.95, 2.55, 3.15, 3.7], 0.42), ...across(x + 0.05, [-1.35, -1.95, -2.55, -3.15, -3.7], 0.42)]), ...across(5.25, [-3.6], 0.75)],
  }),
  casa: room('casa', { x: 1600, z: -480 }, HOME, [HOME.x - 0.9, 2.2], LEFT, {
    doors: [['fora', ...uv(HOME.x - 0.6, 2.2), 0]], folk: [['arca', ...uv(2.87, -2.3)]],
    pillars: [...across(-HOME.x + 0.4, [-0.9, 0, 0.9], 0.7), ...across(1.2, [0.95], 0.72), ...across(2.2, [0.95], 0.72), ...across(1.7, [2.15], 0.25), ...across(-2.3, [-2.7], 0.62), ...across(-1.4, [-2.7], 0.62), ...across(2.87, [-2.95], 0.55)],
    rests: [[...uv(-1.35, 0.1), facing(LEFT), true]],
  }),
};
const FINE = /^(gente|vitral|janela|cera|chama|linho|ferragem|movel)/, LIT = /^(vitral|janela|chama|cera)/;

/** Sala fechada, de noite: a luz de fora só entra pelas janelas. */
const indoor = (sun: Air['sun'], sky: Air['sky'], fog: string): Air => ({
  sun, sky, fill: { color: '#7d86c4', intensity: 0.16 }, wet: 0, rain: 0, wind: [0, 0], fog: { density: 0.05, height: 1.4, patches: 0.8, color: fog },
  grade: { saturation: 1.03, contrast: 1.06, light: [1.03, 1, 0.97], shadow: [0.008, 0.006, 0.026] }, shafts: 0.5, halos: 1, lamp: 0.6,
});

/** `opened` diz se a arca da casa já foi aberta. */
export function sala(engine: AsciiEngine, model: Model, id: Exclude<RoomId, 'mina' | 'cisterna' | 'pomar'>, opened: () => boolean): Realm {
  const site = new Site(engine, ROOM_LAYOUTS[id]), glow = (x: number, z: number, y: number, color: string, power: number, reach: number, shadow = false) => {
    // Só a luz: quem a mostra são as velas e o fogo da sala.
    const object = new Group(), light = new PointLight(color, power, reach, 1.25), seed = x * 3 + z;
    light.position.y = y;
    light.castShadow = true;
    object.add(light);
    const l = site.light({ object, light, burn(t) { light.intensity = power * (1 + 0.09 * flutter(t * 0.6, seed)); }, set(on) { light.visible = on; } }, ...uv(x, z), 0, shadow);
    return l;
  };
  if (id === 'capela') {
    site.mount(chapel(), 0, 0, 0, 0, FINE, LIT);
    glow(-5.3, 0.4, 2.3, '#ffc987', 15, 10, true); glow(5.2, -3.1, 1.7, '#ffb870', 6, 6);
    const at = site.at(...uv(-4.5, 0)), nun = person(model, 'celeste', at.x, at.z, -LEFT);
    engine.add(nun.root, { layer: 'character', material: byName });
    engine.contact(nun.root, 0.42, 0.5);
    site.roots.push(nun.root);
    const realm = site.finish(indoor({ color: '#a9b4ff', intensity: 3, from: [1.1, 4.4, -3.6] }, { color: '#a59fd0', ground: '#6a5664', intensity: 1.05 }, '#8f8ac0'), [{ at: site.at(...uv(-2, 0)), up: 1.4, zoom: 80 }]);
    return { ...realm, zoom: [82, 82], views: [{ at: site.at(0, 0), r: 40, up: 1.5, lift: 0.4, zoom: 82 }], update(time, dt, hero) { realm.update(time, dt, hero); nun.update(dt, hero); } };
  }
  const inside = home();
  site.mount(inside.object, 0, 0, 0, 0, FINE, LIT);
  glow(-HOME.x + 1, 0, 1, '#ff9b4a', 15, 9, true); glow(1.7, 0.86, 1.6, '#ffc987', 4, 4.5);
  const realm = site.finish(indoor({ color: '#8fa8e6', intensity: 1.5, from: [0.6, 3.4, -3.8] }, { color: '#8a86a8', ground: '#6a5040', intensity: 0.85 }, '#a08a80'), [{ at: site.at(0, 0), up: 1.2, zoom: 128 }]);
  let open = 0;
  return {
    ...realm, zoom: [124, 124], views: [{ at: site.at(0, 0), r: 40, up: 1.1, lift: 0.3, zoom: 124 }],
    update(time, dt, hero) {
      realm.update(time, dt, hero);
      inside.burn(time);
      open = opened() ? Math.min(1, open + dt * 1.8) : 0;
      inside.lid.rotation.x = -1.9 * open * open * (3 - 2 * open);
    },
  };
}
