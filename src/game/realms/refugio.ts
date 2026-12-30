/** O Refúgio da Vigília, no mesmo chão do Bosque: uma praça ao entardecer, entre a igreja e o pé da Torre de Babel. Ninguém luta aqui; é onde se compra, se vende e se aprende. */
import { type Object3D, Vector3 } from 'three';
import { barrel, fence, house } from '../../models/buildings';
import type { Model } from '../../models/cast';
import { FOLK_MATERIALS, type FolkId, person } from '../../models/folk';
import { anvil, armorStand, babel, cauldron, church, fountain, garland, HAVEN_MATERIALS, jewels, sockets, stall, vials } from '../../models/haven';
import { brazier, lamp, part } from '../../models/lamps';
import { flowers } from '../../models/nature';
import { REFUGE, RESIDENTS } from '../../world/bosque';
import type { Spot } from '../place';
import { type Air, annulus, byName, FACING, type Site } from './common';

export const HAVEN_DEFS = { ...FOLK_MATERIALS, ...HAVEN_MATERIALS };
const [CU, CV] = REFUGE.at, R = REFUGE.r;
/** Com quem se fala na praça, nas medidas da terra. */
export const NEIGHBORS = (Object.entries(RESIDENTS) as [FolkId, readonly [number, number, number]][]).map(([id, [u, v]]) => [id, CU + u, CV + v] as const);

/** O que é miúdo ou aceso vai na grade fina; parede, telhado e toldo, na do cenário. */
const SMALL = /^(gente|vitral|vidro|cristal|ferragem|janela|porta|travessa|lenha|canal)/;

/** O ar da praça, que também alcança a estrada até ela. */
export const REFUGIO_AIR: Air = {
  // Sol baixo, vindo da esquerda: tudo na praça tem uma sombra comprida.
  sun: { color: '#ffbe86', intensity: 2.7, from: [-3.1, 2.7, 4.4] }, sky: { color: '#7f86c8', ground: '#5a4744', intensity: 0.7 }, fill: { color: '#6d78c4', intensity: 0.2 },
  wet: 0.25, rain: 0, wind: [0.5, -0.2], fog: { density: 0.07, height: 0.8, patches: 0.6, color: '#c79a86' },
  grade: { saturation: 1.03, contrast: 1.05, light: [1.04, 1, 0.95], shadow: [0.012, 0.004, 0.03] }, shafts: 0.32, halos: 0.9, lamp: 0.35, open: 1,
};

/** Monta a praça. `disc` é a mancha redonda de chão que o Bosque já sabe fazer. Devolve o que nela se mexe. */
export function haven(site: Site, model: Model, disc: (r: number, seed: number) => ReturnType<typeof part>): (time: number, dt: number, hero: Spot & { speed: number }) => void {
  const { engine } = site, put = <T extends Object3D>(o: T, u: number, v: number, turn = 0): T => site.mount(o, CU + u, CV + v, FACING + turn, 0, SMALL, /^(vitral|vidro|janela|canal)/), lay = <T extends Object3D>(o: T, u: number, v: number, turn = 0, y = 0, layer: 'scenery' | 'detail' = 'scenery') => site.lay(o, CU + u, CV + v, turn, layer, y);
  lay(disc(R + 0.3, 2), 0, 0, 0, 0.01);
  // Um canal raso dá a volta na fonte e guarda o céu e as luzes.
  lay(annulus(3.36, 3.9, 'canal'), 0, -1.2, 0, 0.022);
  lay(annulus(3.9, 4.06, 'friso-torre'), 0, -1.2, 0, 0.024);
  lay(annulus(3.2, 3.36, 'friso-torre'), 0, -1.2, 0, 0.024);
  const well = fountain();
  put(well.object, 0, -1.2);
  lay(well.water, 0, -1.2, FACING);

  const temple = church(), tower = babel(4.6);
  site.screen(put(temple.object, -4.9, -8.3, 0.3), CU - 4.9, CV - 8.3, 5.2, 5.6, 7);
  put(tower.object, 7.6, -12.4, -0.32);

  // Ourives à esquerda, armeiro à direita com a forja do lado, cravadora mais à frente.
  put(stall('toldo-vinho').add(jewels()), -7, 0.2, 0.42);
  put(stall('toldo-azul'), 6.9, 0, -0.42);
  put(stall('toldo-musgo').add(sockets()), -6.2, 6.9, 0.5);
  put(stall('toldo-vinho').add(vials()), 7.5, 5.6, -0.75);
  put(cauldron(), 4.5, 7.7);
  site.light(brazier(9, { height: 0.12, intensity: 8, distance: 7 }), CU + 4.5, CV + 7.7);
  put(anvil(), 6.3, 2.6, 0.5);
  put(armorStand('gente-ferro', 'gente-ouro'), 7.7, 2.5, -0.5);
  put(armorStand('gente-couro', 'gente-ferro'), 8.6, 1.9, -0.6);
  put(barrel(), -8.6, 1.7);
  put(barrel(0.6, 0.21), 8.7, 1);
  const forge = site.light(brazier(5, { height: 0.72, intensity: 8, distance: 7 }), CU + 5.7, CV - 0.9), warm = (u: number, v: number) => site.light(lamp(2.1, 'vidro-quente', '#ffb066', 7, 7), CU + u, CV + v, FACING);
  forge.object.scale.setScalar(1.15);
  // Os dois de fora só têm o vidro aceso: um está na luz da igreja, o outro na do caldeirão, e na tela cabem dez luzes.
  for (const [u, v] of [[-1.9, -7.2], [2.6, 8.7]] as const) { const l = lamp(2.1, 'vidro-quente', '#ffb066', 7, 7); l.light.visible = false; put(l.object, u, v); }
  warm(2.3, -7.2); warm(-1.9, 8.6);
  // Varais de luz, da igreja à torre e por cima das barracas.
  const at = (u: number, v: number, y: number) => { const p = site.at(CU + u, CV + v), o = site.at(CU, CV); return new Vector3(p.x - o.x, y, p.z - o.z); };
  for (const [a, b, n] of [[at(-3.9, -6.9, 4.1), at(0, -8.6, 4.4), 7], [at(0, -8.6, 4.4), at(4.2, -7.7, 4.1), 7], [at(-8.3, -0.6, 3.3), at(-5.4, -6.6, 3.9), 9]] as const) lay(garland(a, b, n), 0, 0, 0, 0, 'detail');

  site.home(house({ width: 3.4, length: 3, walls: 2.4, roof: 1.6 }), CU - 12.6, CV - 4.8, FACING + 0.35);
  site.home(house({ width: 3.2, length: 3, walls: 2.3, roof: 1.5, skin: 'tabua-velha', shutters: false }), CU + 13.4, CV - 2.6, FACING - 0.4);
  site.build(fence([[0, 0], [2.2, 0.2], [4.4, 0]]), CU + 5, CV + 10.6);
  site.build(fence([[0, 0], [2.2, -0.2], [4.4, 0.1]]), CU - 10.4, CV + 10);
  // Flor na beira da calçada: alguém cuida disto.
  for (let i = 0; i < 13; i++) { const a = 0.5 + i * 0.46, d = R + 0.75 + 0.35 * Math.sin(i * 2.4); if (Math.abs(a - Math.PI / 2) > 0.3) site.plant(flowers(i + 2, i % 2 ? 'amarela' : 'branca', 8, 0.6), CU + Math.cos(a) * d, CV + Math.sin(a) * d); }

  const people = (Object.entries(RESIDENTS) as [FolkId, readonly [number, number, number]][]).map(([id, [u, v, turn]]) => { const { x, z } = site.at(CU + u, CV + v), p = person(model, id, x, z, FACING + turn); engine.add(p.root, { layer: 'character', material: byName }); engine.contact(p.root, 0.42, 0.5); site.roots.push(p.root); return p; }), mid = site.at(CU, CV);
  return (time, dt, hero) => {
    // De longe ninguém os vê: não há por que mexê-los.
    if (Math.hypot(hero.x - mid.x, hero.z - mid.z) > 44) return;
    for (const p of people) p.update(dt, hero);
    // O sino mal se mexe: é o vento.
    temple.bell.rotation.z = 0.05 * Math.sin(time * 1.3);
    temple.light.intensity = 9 * (1 + 0.05 * Math.sin(time * 0.9));
  };
}
