/**
 * A torre por fora: a escada que dá a volta nela, entre um andar e o de cima. Não é lugar de lutar: serve só à subida que se vê ao passar
 * de andar. É a mesma pedra em todos; as cores, a luz e o quanto a cidade já ficou lá embaixo são os do andar para onde se vai.
 */
import { BoxGeometry, type BufferGeometry, CylinderGeometry, ExtrudeGeometry, Group, Path, RingGeometry, Shape, SphereGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiEngine } from '../../engine';
import { Kit } from '../../models/kit';
import { lamp, part } from '../../models/lamps';
import { type Slot, TOWER_MATERIALS } from '../../models/tower';
import { FACING, type Layout, type Realm, Site, Tiles, wild } from './common';
import { dressing, floorAir } from './torre';

/** Raio da parede, o meio e a beira dos degraus, e quanto a escada sobe numa volta inteira. */
const WALL = 5.1, MIDDLE = 6.05, EDGE = 7, TURN = 8.4;
/** De onde a onde ele sobe, em radianos a partir de quem olha, e em quantos segundos. */
export const CLIMB = { from: -1.95, to: 0.6, time: 5.6 } as const;
/** O comprimento da subida, em metros. */
export const STAIR = MIDDLE * (CLIMB.to - CLIMB.from);
const rise = (a: number) => (a / (Math.PI * 2)) * TURN;
/** O ponto da escada em `k`, de 0 a 1 na subida, nas medidas da torre; e para onde se anda ali. */
export function stairAt(k: number): { x: number; y: number; z: number; heading: number } {
  const a = CLIMB.from + (CLIMB.to - CLIMB.from) * k, turned = a + FACING;
  return { x: LAYOUT.origin.x + Math.sin(turned) * MIDDLE, y: rise(a) - rise(CLIMB.from), z: LAYOUT.origin.z + Math.cos(turned) * MIDDLE, heading: turned + Math.PI / 2 };
}
const LAYOUT: Layout = { id: 'escada', origin: { x: 1600, z: 700 }, path: [[0, 2, 1], [0, 1, 1]], arena: [0, 0, 40], ambush: { at: [0, 0], wake: 0, foes: [] }, waves: [], more: { safe: true } };

const bare = (g: BufferGeometry) => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv') as BufferGeometry;

function shaft(): Group {
  const g = new Group(), k = new Kit(), base = rise(CLIMB.from), low = -17, high = 25, made: Partial<Record<Slot, BufferGeometry[]>> = {};
  const keep = (slot: Slot, ...parts: BufferGeometry[]) => { (made[slot] ??= []).push(...parts); };
  keep('andar-parede', bare(new CylinderGeometry(WALL - 0.06, WALL - 0.06, high - low, 72, 1, true).translate(0, (high + low) / 2, 0)));
  // Os degraus. Só se monta o que a câmera pode ver: a metade de trás fica por conta da parede.
  const step = 0.058;
  for (let i = -Math.round(9.6 / step); i < 13.4 / step; i++) {
    const a = i * step, seen = Math.atan2(Math.sin(a), Math.cos(a)), y = rise(a) - base;
    if (Math.abs(seen) > 2.05 || y < low + 1 || y > high - 1) continue;
    k.within(a, 0, 0, (b) => {
      b.box('andar-piso', -EDGE * step * 0.56, y - 0.16, WALL - 0.7, EDGE * step * 0.56, y, EDGE);
      b.box('andar-faixa', -EDGE * step * 0.56, y - 0.34, EDGE - 0.02, EDGE * step * 0.56, y + 0.05, EDGE + 0.16);
      // Mísulas por baixo e, de tanto em tanto, um pilarete na beira.
      if (i % 5 === 0) b.box('andar-parede', -0.16, y - 1.05, WALL - 0.4, 0.16, y - 0.3, EDGE - 0.7);
      if (i % 9 === 0) { b.box('andar-pilar', -0.14, y - 0.3, EDGE - 0.06, 0.14, y + 0.62, EDGE + 0.22); b.box('andar-faixa', -0.19, y + 0.62, EDGE - 0.11, 0.19, y + 0.72, EDGE + 0.27); }
    });
  }
  // Janelas compridas que sobem junto com a escada, no meio da parede entre uma volta e a de cima: umas acesas, outras não.
  const face = (half: number, tall: number) => new Shape().moveTo(-half, 0).lineTo(half, 0).lineTo(half, tall).absarc(0, tall, half, 0, Math.PI, false).lineTo(-half, 0);
  const frame = (half: number, tall: number, w: number) => { const f = face(half + w, tall); f.holes.push(new Path().moveTo(-half, 0.01).lineTo(-half, tall).absarc(0, tall, half, Math.PI, 0, true).lineTo(half, 0.01).lineTo(-half, 0.01)); return f; };
  const solid = (shape: Shape, depth: number) => bare(new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 10 })), end = CLIMB.to + 0.12, top = rise(end + 0.2) - base;
  for (let i = -14; i < 26; i++) {
    const a = i * 0.52 + 0.1, seen = Math.atan2(Math.sin(a), Math.cos(a)), y = rise(a) - base + 3.5;
    if (Math.abs(seen) > 1.7 || y < low + 2 || y > high - 3 || Math.abs(a - end) < 0.5) continue;
    const place = (o: BufferGeometry) => o.translate(0, y, WALL - 0.12).rotateY(a);
    keep('andar-pilar', place(solid(frame(0.3, 1.35, 0.13), 0.24)), place(bare(new BoxGeometry(1.1, 0.16, 0.4)).translate(0, -0.06, 0.14)));
    keep(wild(i * 3 + 1) < 0.62 ? 'andar-brilho' : 'andar-abismo', place(solid(face(0.3, 1.35), 0.08)));
  }
  // A porta do andar de cima, no fim da subida, num degrau só dela, com a luz de dentro.
  const stand = (o: BufferGeometry) => o.translate(0, top, WALL - 0.3).rotateY(end);
  keep('andar-pilar', stand(solid(frame(0.86, 1.85, 0.26), 0.62)), stand(bare(new BoxGeometry(2.5, 0.7, 0.9)).translate(0, -0.35, 0.36)));
  keep('andar-brilho', stand(solid(face(0.86, 1.85), 0.3)));
  for (const [slot, parts] of Object.entries(made)) g.add(part(mergeGeometries(parts), slot));
  g.add(...k.build());
  return g;
}

/** A cidade em volta do pé da torre, vista de cima: ruas em anel, telhados e janelas. */
function town(): Group {
  const g = new Group(), k = new Kit(), lit: BufferGeometry[] = [];
  for (let ring = 0; ring < 9; ring++) for (let i = 0, n = 14 + ring * 9; i < n; i++) {
    const a = ((i + wild(ring * 31 + i) * 0.35) / n) * Math.PI * 2, r = 9 + ring * 4.4 + wild(i + ring * 7) * 0.8, id = ring * 97 + i;
    if (wild(id + 3) < 0.16) continue;
    const w = 0.9 + 0.55 * wild(id), h = 1 + 1.7 * wild(id + 9), d = 0.8 + 0.6 * wild(id + 31), x = Math.sin(a) * r, z = Math.cos(a) * r;
    k.within(a, x, z, (b) => { b.box('andar-enfeite', -w, 0, -d, w, h, d); b.taper('andar-pano', 0, 0, h, Math.max(w, d) + 0.16, h + 1.1, 0.08); });
    if (wild(id + 50) < 0.6) lit.push(bare(new BoxGeometry(0.5, 0.6, 0.1)).translate(0, h * 0.55, d + 0.05).rotateY(a).translate(x, 0, z));
  }
  g.add(...k.build(), part(mergeGeometries(lit), 'andar-brilho'), part(bare(new RingGeometry(0, 80, 48).rotateX(-Math.PI / 2)), 'andar-abismo'));
  return g;
}
/** Um mar de nuvens: montes achatados, que a luz do lugar modela. */
function heaps(): Group {
  const g = new Group(), puffs: BufferGeometry[] = [];
  for (let i = 0; i < 230; i++) {
    const x = -34 + 68 * wild(i * 3 + 1), z = -34 + 68 * wild(i * 3 + 2), r = 1.6 + 2.6 * wild(i * 3 + 3) ** 2;
    puffs.push(bare(new SphereGeometry(1, 14, 9).scale(r * 1.7, r * 0.8, r)).translate(x, 0.5 * wild(i + 70), z));
  }
  g.add(part(mergeGeometries(puffs), 'andar-pano'));
  return g;
}


const mist = (n: number) => floorAir(n).fog.color;
/** O ar do andar, com a luz sempre da frente e da esquerda: há andares em que ela vem de trás, e a torre viraria um vulto. */
const lit = (n: number) => { const air = floorAir(n); return { ...air, rain: 0, sun: { ...air.sun, from: [-0.4, 3.2, 4.4] as const, intensity: Math.max(2.4, air.sun.intensity) } }; };
export interface Stairs extends Realm { /** Veste a torre como o andar `n`, para onde se sobe. */ toward(n: number): void }
export function escada(engine: AsciiEngine): Stairs {
  let now = 2;
  const site = new Site(engine, LAYOUT), FINE = /^andar-brilho/, LIT = /^andar-(brilho|abismo)/, city = town();
  site.mount(shaft(), 0, 0, FACING, 0, FINE, LIT);
  site.mount(city, 0, 0, FACING, -14, FINE, LIT);
  // Bancos de nuvem por trás e por baixo: do quinto andar em diante, é só o que se vê.
  const clouds = heaps(), back = 21, behind = { x: LAYOUT.origin.x - Math.sin(FACING) * back, z: LAYOUT.origin.z - Math.cos(FACING) * back };
  site.mount(clouds, 0, 0, FACING, -13, FINE, LIT);
  // Duas lâmpadas acompanham a subida: a do começo e a da porta.
  for (const k of [0.2, 1.2]) { const p = stairAt(k), l = site.light(lamp(1.1, 'vidro-quente', '#ffc27a', 7, 7), 0, 0), out = 0.66; l.object.position.set(p.x + (p.x - LAYOUT.origin.x) / MIDDLE * out, p.y, p.z + (p.z - LAYOUT.origin.z) / MIDDLE * out); }
  site.swarm(new Tiles(20, { count: 50, period: 13, steps: 16, glyphs: "~:.'", colors: ['#ffffff', '#cfd8f0'], size: [1.2, 2.4], glow: 0.7, tint: 0.4, plate: 0, full: 80 }, (q, t) => [q(1) - 0.5 + t * 0.7, -4 + 16 * q(2) + 0.6 * Math.sin(t * 8 + q(3) * 6), q(4) - 0.5 - t * 0.2, 0.7 * Math.min(1, t * 5, (1 - t) * 5)]));
  const realm = site.finish(floorAir(2), []);
  return {
    ...realm,
    update(time, dt, hero) { realm.update(time, dt, hero); clouds.position.x = behind.x + ((time * 0.35) % 40) * 0.1; },
    get air() { return lit(now); },
    toward(n) {
      now = n;
      for (const [name, def] of Object.entries(dressing(n))) engine.materials.retune(name, def);
      // De cima, o que afasta o chão é o tamanho das casas: a cada andar elas encolhem, até a nuvem fechar.
      const up = n - 2, small = 0.62 / (1 + 0.42 * up), cloudy = n > 5, { sky } = floorAir(n);
      city.scale.setScalar(small);
      city.position.set(behind.x, -13, behind.z);
      clouds.position.set(behind.x, -13, behind.z);
      city.visible = !cloudy;
      clouds.visible = cloudy;
      // A cidade fica no fundo: pouca tinta e quase sem contorno, da cor do céu. As nuvens pegam luz.
      if (cloudy) engine.materials.retune('andar-pano', { ...TOWER_MATERIALS['andar-pano'], glyphs: ".,:~=o", ink: [0.06, 0.95], gamma: 1.6, fill: 0.35, shade: 1, contour: 0, color: mist(n) });
      else for (const [name, dim] of [['andar-pano', 0.5], ['andar-enfeite', 0.32]] as const) engine.materials.retune(name, { ...TOWER_MATERIALS[name], glyphs: '.:=+ox', ink: [0.08, dim], contour: 0.22, color: sky.color });
    },
  };
}
