/** Os três lugares em volta de Montferraz: o Brejo Morno, o Ferro-Velho, e a estrada e o bairro que os obscuros tomaram. O que se contorna e quem mora neles está em `src/world/leste.ts`. */
import { darkPost, darkWire, luggage } from '../../models/cerca';
import { gasLamp, steam, steamCar, terrace } from '../../models/city';
import { boat, cart } from '../../models/life';
import { lamp, part } from '../../models/lamps';
import { reeds } from '../../models/nature';
import { crane, outfall, rails, scrapHeap } from '../../models/outskirts';
import { PAIR, tallOfTerrace } from '../../world/cidade';
import { DARK_ROAD, FENCE, FENCE_HALF, FENCE_STEP, fencePosts, MIRE, OLD_TOWN, SCRAP } from '../../world/leste';
import { type BufferGeometry, Group, type Object3D, Shape, ShapeGeometry, Vector2 } from 'three';
import { bosqueLand } from '../../world/bosque';
import { bare } from '../arena';
import { drape } from './drape';
import { type Air, dress, FACING, type Site } from './common';

/** O ar do brejo: abafado, dourado, com a neblina baixa que sai da água morna. */
export const BREJO_AIR: Air = {
  sun: { color: '#ffd9a8', intensity: 3.5, from: [-4.6, 3.2, 3] }, sky: { color: '#93a08c', ground: '#5d5140', intensity: 0.98 }, fill: { color: '#9aa4bc', intensity: 0.46 },
  wet: 0.7, rain: 0, wind: [0.25, -0.1], fog: { density: 0.17, height: 0.8, patches: 0.95, color: '#c6bda2' },
  grade: { saturation: 1.02, contrast: 1.05, light: [1.03, 1, 0.94], shadow: [0.014, 0.016, 0.026] }, shafts: 0.2, halos: 0.6, lamp: 0.3, open: 1,
};
/** O ar de onde os obscuros estão: quase sem sol, sem cor, e com uma neblina preta rente ao chão. O que brilha é só o que está aceso. Ali é escuro a qualquer hora. */
export const ESCURO_AIR: Air = {
  sun: { color: '#a3a2c4', intensity: 2.1, from: [-4.6, 5.2, 3] }, sky: { color: '#4d5068', ground: '#2c2430', intensity: 0.86 }, fill: { color: '#6a5878', intensity: 0.42 },
  wet: 0.2, rain: 0, wind: [0.1, -0.05], fog: { density: 0.15, height: 1, patches: 0.95, color: '#1f1a26' },
  grade: { saturation: 0.74, contrast: 1.1, light: [0.95, 0.94, 1.02], shadow: [0.02, 0.008, 0.02] }, shafts: 0, halos: 1, lamp: 1,
};
/** `disc` corta uma mancha redonda de chão, de beira irregular. */
export function eastside(site: Site, disc: (r: number, seed: number) => BufferGeometry): { /** Acende ou apaga um dos quatro postes da praça. */ lamps(lamp: number, on: boolean): void; update(time: number, dt: number, hero: { x: number; z: number }): void } {
  const patch = (material: string, all: readonly (readonly [number, number, number])[], y: number) => all.forEach(([u, v, r], i) => site.lay(part(disc(r, i * 3 + 7), material), u, v, i, 'scenery', y + 0.0007 * i));
  // O barro acaba onde a água começa: cada mancha cresce do meio para fora e para na margem.
  MIRE.mud.forEach(([u, v, r], i) => {
    const c = site.at(u, v), edge = Array.from({ length: 88 }, (_, k) => { const a = (k / 88) * Math.PI * 2, most = r * (1 + 0.1 * Math.sin(a * 5 + i) + 0.06 * Math.sin(a * 11 + i * 2)); let d = 0; while (d < most && bosqueLand.shore(c.x + Math.cos(a) * (d + 0.1), c.z - Math.sin(a) * (d + 0.1)) > 0.12) d += 0.1; return new Vector2(Math.cos(a) * d, Math.sin(a) * d); });
    const m = part(drape(bare(new ShapeGeometry(new Shape(edge)).rotateX(-Math.PI / 2)), bosqueLand, { x: c.x, y: 0, z: c.z, turn: 0 }, 0.012), 'terra');
    m.position.set(c.x, 0.004 + 0.0007 * i, c.z);
    site.raw(m, { material: 'terra', layer: 'scenery', castShadow: false });
  });
  patch('terra', SCRAP.soil, 0.004);
  const at = ([u, v]: readonly [number, number], y: number, power: number) => { const p = site.at(u, v); return [p.x, y + site.rise(p.x, p.z), p.z, power] as const; };
  // O brejo: o cano, junco nas margens, o barco de alguém, e o vapor que sobe do barro.
  { const [u, v, turn] = MIRE.outfall; site.screen(site.build(outfall(), u, v, FACING + turn), u, v, 4, 3, 2.8); }
  MIRE.reeds.forEach(([u, v], i) => site.plant(reeds(i * 5 + 41, 0.86, 5), u, v));
  site.build(boat(), MIRE.boat[0], MIRE.boat[1], FACING + MIRE.boat[2]);
  site.float(steam(MIRE.vents.map((p, i) => at(p, 0.02, 1.25 + 0.45 * (i % 3))), 40));
  // O ferro-velho.
  SCRAP.heaps.forEach(([u, v, r], i) => { site.screen(site.build(scrapHeap(r, i + 1), u, v, FACING + i * 1.3), u, v, r * 2, r * 2, r * 1.5); });
  site.screen(site.build(crane(), ...SCRAP.crane, FACING + 0.5), SCRAP.crane[0], SCRAP.crane[1], 3, 1.6, 6);
  { const [u, v, turn] = SCRAP.wreck, { object } = steamCar(); object.rotation.x = -1.32; const lying = site.build(object, u, v, FACING + turn); lying.position.y += 0.66; }
  for (const [u, v, long, turn] of [[264, 190.4, 9.8, 1.35], [267.4, 170.6, 7, 0.9]] as const) site.build(rails(long), u, v, FACING + turn);
  for (const [u, v] of SCRAP.lamps) site.light(lamp(1.7, 'vidro-quente', '#ffb066', 7, 7), u, v, FACING);
  site.float(steam(SCRAP.vents.map((p) => at(p, 0.1, 1.6)), 16));
  // A estrada por onde se tentou sair: um carro parado de porta aberta, carroças, malas, postes caídos. As manchas no chão são de escuro.
  const [RU, RV] = DARK_ROAD.at, there = (u: number, v: number) => [RU + u, RV + v] as const, cold = <T extends Object3D>(o: T): T => dress(o, { vidraca: 'vidraca-fria', 'vidro-gas': 'vidro-apagado' });
  { const [u, v, turn] = DARK_ROAD.car; site.build(cold(steamCar().object), ...there(u, v), FACING + turn); }
  for (const [u, v, turn] of DARK_ROAD.carts) site.build(cart(), ...there(u, v), FACING + turn);
  DARK_ROAD.bags.forEach(([u, v], i) => site.build(luggage(i * 5 + 1), ...there(u, v), FACING + i * 1.7));
  for (const [u, v, turn] of DARK_ROAD.fallen) { const l = gasLamp(0, 1); l.set(false); l.object.rotation.z = 1.5; const lying = site.build(new Group().add(l.object), ...there(u, v), FACING + turn); lying.position.y += 0.14; }
  patch('obscuro-fundo', DARK_ROAD.pits.map(([u, v, r]) => [...there(u, v), r] as const), 0.02);
  // O Bairro Velho: casas inteiras, sem uma luz. O chão da praça é o mesmo da cidade.
  site.lay(part(disc(OLD_TOWN.square, 31), 'calcada-cidade'), OLD_TOWN.at[0], OLD_TOWN.at[1], 0.3, 'scenery', 0.003);
  for (const [u, v, floors, seed] of OLD_TOWN.houses) { const o = site.build(cold(terrace({ at: [0, 0], floors, brick: seed % 2 ? 'tijolo-escuro' : 'tijolo', ground: ['porta', seed % 3 ? 'porta' : 'loja'], seed })), u, v, FACING); site.screen(o, u, v, PAIR.wide, PAIR.deep, tallOfTerrace(floors)); }
  { const [u, v, turn] = OLD_TOWN.car; site.build(cold(steamCar().object), u, v, FACING + turn); }
  for (const [u, v, turn] of OLD_TOWN.carts) site.build(cart(), u, v, FACING + turn);
  OLD_TOWN.bags.forEach(([u, v], i) => site.build(luggage(i * 5 + 31), u, v, FACING + i * 1.3));
  const posts = OLD_TOWN.lamps.map(([u, v]) => site.light(gasLamp(30, 12), u, v, FACING));
  // A cerca: três moirões de cada lado da estrada e os fios entre eles. Perto da lanterna os fios falham, e somem até ele se afastar.
  const fence = FENCE.map(([u, v, way], i) => {
    fencePosts(FENCE[i]!).forEach((p, k) => site.build(darkPost(i * 7 + k), p[0], p[1], FACING));
    // Os fios de fora ficam; os do vão são os que falham.
    for (const s of [-1, 1]) for (const k of [0, 1]) { const d = s * (FENCE_HALF + (k + 0.5) * FENCE_STEP); site.build(darkWire(FENCE_STEP - 0.2, i * 9 + k * 2 + s), u + Math.cos(way) * d, v + Math.sin(way) * d, FACING - way); }
    return { wire: site.build(darkWire(FENCE_HALF * 2 - 0.2, i * 9 + 4), u, v, FACING - way, 'detail'), ...site.at(u, v), gone: 0 };
  });
  return {
    lamps: (i, on) => posts[i]?.set(on),
    update(time, dt, hero) {
      for (const f of fence) {
        const near = Math.hypot(hero.x - f.x, hero.z - f.z) < 7.5;
        f.gone = Math.min(1, Math.max(0, f.gone + (near ? dt * 2.2 : -dt * 1.1)));
        // Entre estar e não estar ela pisca, fora de ritmo, como lâmpada com mau contato.
        f.wire.visible = f.gone < 0.98 && Math.sin(time * 31 + f.x) * Math.sin(time * 17.3) > f.gone * 1.9 - 0.95;
      }
    },
  };
}
