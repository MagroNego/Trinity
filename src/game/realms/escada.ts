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
const WALL = 6.2, MIDDLE = 8, EDGE = 9.8, TURN = 11;
/** De onde a onde ele sobe, em radianos a partir de quem olha, no começo. É aqui que se encurta ou se alonga a subida. */
export const CLIMB = { from: -0.9, to: 6.35 } as const;
/** O comprimento da subida pelo meio dos degraus, em metros. */
export const STAIR = MIDDLE * (CLIMB.to - CLIMB.from);
/** A porta do andar de cima, e até onde se anda antes e depois. */
export const DOOR = CLIMB.to + 0.12, ENDS = { low: CLIMB.from - 0.12, high: DOOR + 0.1 } as const;
const rise = (a: number) => (a / (Math.PI * 2)) * TURN;
/** A altura do degrau num ângulo, a partir de onde ele começa. */
export const heightAt = (a: number): number => rise(a) - rise(CLIMB.from);
/** O ponto da escada em `k`, de 0 a 1 na subida, nas medidas do mundo; e para onde se anda ali. */
export function stairAt(k: number): { x: number; y: number; z: number; heading: number } {
  const a = CLIMB.from + (CLIMB.to - CLIMB.from) * k, turned = a + FACING;
  return { x: AXIS.x + Math.sin(turned) * MIDDLE, y: heightAt(a), z: AXIS.z + Math.cos(turned) * MIDDLE, heading: turned + Math.PI / 2 };
}
/**
 * O que o jogador pede, em passos na escada: `along` sobe, `out` vai para a beira. `right` e `up` são o que ele empurra na tela, e `side` é o
 * quanto ele está para o lado do meio dela, em radianos. Direita e esquerda sobem e descem sem levar para a beira; para cima é a parede, e
 * nas quinas da torre, onde a escada some para o fundo, também é o lado que se afasta. `a` é onde ele está: no fim da escada, quem continua
 * subindo entra na porta, mesmo que tenha vindo pela beira.
 */
export function climbing(right: number, up: number, side: number, a: number = CLIMB.from): { along: number; out: number } {
  const push = Math.min(1, Math.hypot(right, up)), along = right + up * Math.sin(side), out = -up * Math.cos(side), long = Math.hypot(along, out);
  if (long < 1e-6 || (a <= ENDS.low && along < 0 && Math.abs(out) < 0.2)) return { along: 0, out: 0 };
  if (a >= DOOR - 0.04 && along > 0) return { along: 0, out: -push };
  return { along: a <= ENDS.low && along < 0 ? 0 : (along / long) * push, out: (out / long) * push };
}
/** Já está na porta? `a` é o ângulo dele na torre, e `r`, a distância do eixo. */
export const atDoor = (a: number, r: number): boolean => Math.abs(a - DOOR) < 0.17 && r < WALL + 2.2;
/** O eixo da torre. */
export const AXIS = { x: 1600, z: 700 } as const;
export const STAIR_LAYOUT: Layout = {
  id: 'escada', origin: AXIS, path: [[0, 2, 1], [0, 1, 1]], arena: [0, 0, 40], ambush: { at: [0, 0], wake: 0, foes: [] }, waves: [],
  more: { safe: true, ring: { inner: WALL, outer: EDGE }, start: (({ x, z, heading }) => ({ x, z, heading }))(stairAt(0)) },
};

const bare = (g: BufferGeometry) => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv') as BufferGeometry;

function shaft(): Group {
  const g = new Group(), k = new Kit(), base = rise(CLIMB.from), low = -19, high = 35, made: Partial<Record<Slot, BufferGeometry[]>> = {};
  const keep = (slot: Slot, ...parts: BufferGeometry[]) => { (made[slot] ??= []).push(...parts); };
  keep('andar-parede', bare(new CylinderGeometry(WALL - 0.06, WALL - 0.06, high - low, 72, 1, true).translate(0, (high + low) / 2, 0)));
  // Os degraus, em volta toda: a câmera acompanha a subida e vê a torre por todos os lados.
  const step = 0.076;
  for (let i = Math.ceil((((low + 1 + base) / TURN) * Math.PI * 2) / step); rise(i * step) - base < high - 1; i++) {
    const a = i * step, y = rise(a) - base;
    k.within(a, 0, 0, (b) => {
      b.box('andar-piso', -EDGE * step * 0.54, y - 0.2, WALL - 0.7, EDGE * step * 0.56, y, EDGE);
      b.box('andar-faixa', -EDGE * step * 0.54, y - 0.42, EDGE - 0.02, EDGE * step * 0.54, y + 0.06, EDGE + 0.2);
      // Mísulas por baixo e, de tanto em tanto, um pilarete na beira.
      if (i % 5 === 0) { b.box('andar-parede', -0.2, y - 1.5, WALL - 0.4, 0.2, y - 0.3, WALL + 1.5); b.box('andar-parede', -0.17, y - 0.85, WALL + 1.4, 0.17, y - 0.3, EDGE - 0.6); }
      if (i % 6 === 0) { b.box('andar-pilar', -0.16, y - 0.3, EDGE - 0.08, 0.16, y + 0.7, EDGE + 0.26); b.box('andar-faixa', -0.22, y + 0.7, EDGE - 0.14, 0.22, y + 0.82, EDGE + 0.32); }
    });
  }
  // Janelas compridas que sobem junto com a escada, no meio da parede entre uma volta e a de cima: umas acesas, outras não.
  const face = (half: number, tall: number) => new Shape().moveTo(-half, 0).lineTo(half, 0).lineTo(half, tall).absarc(0, tall, half, 0, Math.PI, false).lineTo(-half, 0);
  const frame = (half: number, tall: number, w: number) => { const f = face(half + w, tall); f.holes.push(new Path().moveTo(-half, 0.01).lineTo(-half, tall).absarc(0, tall, half, Math.PI, 0, true).lineTo(half, 0.01).lineTo(-half, 0.01)); return f; };
  const solid = (shape: Shape, depth: number) => bare(new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 10 })), ends = [DOOR, CLIMB.from - 0.3] as const;
  for (let i = -26; i < 44; i++) {
    const a = i * 0.48 + 0.1, y = rise(a) - base + 4.4;
    if (y < low + 2 || y > high - 3) continue;
    const place = (o: BufferGeometry) => o.translate(0, y, WALL - 0.12).rotateY(a);
    keep('andar-pilar', place(solid(frame(0.3, 1.35, 0.13), 0.24)), place(bare(new BoxGeometry(1.1, 0.16, 0.4)).translate(0, -0.06, 0.14)));
    keep(wild(i * 3 + 1) < 0.62 ? 'andar-brilho' : 'andar-abismo', place(solid(face(0.3, 1.35), 0.08)));
  }
  // As duas portas, cada uma num degrau só dela: a do andar de cima, com a luz de dentro, e a de onde ele saiu, já fechada.
  for (const [i, at] of ends.entries()) {
    const stand = (o: BufferGeometry) => o.translate(0, rise(at + 0.17) - base, WALL - 0.3).rotateY(at);
    keep('andar-pilar', stand(solid(frame(1, 2.05, 0.3), 0.66)), stand(bare(new BoxGeometry(2.9, 0.8, 0.95)).translate(0, -0.4, 0.38)));
    keep(i ? 'andar-enfeite' : 'andar-brilho', stand(solid(face(1, 2.05), 0.3)));
  }
  // A escada segue para baixo e para cima, mas ali um muro meio caído fecha a passagem.
  for (const at of [ENDS.low - 0.42, ENDS.high + 0.24]) for (let i = 0; i < 6; i++) {
    const near = WALL + ((EDGE - WALL) * i) / 6, tall = 0.75 + 0.75 * wild(i * 5 + at);
    k.within(at + 0.03 * wild(i + 3), 0, 0, (b) => { b.box('andar-parede', -0.3, rise(at) - base - 0.2, near, 0.3, rise(at) - base + tall, near + (EDGE - WALL) / 6 - 0.03); if (i % 2) b.box('andar-faixa', -0.36, rise(at) - base + tall, near + 0.04, 0.36, rise(at) - base + tall + 0.13, near + (EDGE - WALL) / 6 - 0.07); });
  }
  for (const [slot, parts] of Object.entries(made)) g.add(part(mergeGeometries(parts), slot));
  g.add(...k.build());
  return g;
}

/** Lado de um pedaço de cidade ou de nuvem. O fundo é o mesmo pedaço repetido, e anda de pedaço em pedaço atrás da câmera: não se vê a emenda. */
const TOWN = 35.2, HEAP = 40, GROUND = -14;
const tiled = (piece: Group, side: number, count: number): Group => {
  const g = new Group(), half = (count - 1) / 2;
  for (let i = 0; i < count; i++) for (let j = 0; j < count; j++) { const p = piece.clone(); p.position.set((i - half) * side, 0, (j - half) * side); g.add(p); }
  return g;
};
/** A cidade em volta do pé da torre, vista de cima: quarteirões, telhados e janelas. */
function town(): Group {
  const g = new Group(), k = new Kit(), lit: BufferGeometry[] = [], lots = 8, side = TOWN / lots;
  for (let i = 0; i < lots; i++) for (let j = 0; j < lots; j++) {
    const id = i * 17 + j * 5;
    if (wild(id + 3) < 0.14) continue;
    const w = 0.95 + 0.6 * wild(id), h = 1 + 1.8 * wild(id + 9), d = 0.85 + 0.65 * wild(id + 31), x = (i + 0.5) * side - TOWN / 2 + (wild(id + 71) - 0.5) * 0.9, z = (j + 0.5) * side - TOWN / 2 + (wild(id + 83) - 0.5) * 0.9, turn = wild(id + 44) < 0.5 ? 0 : Math.PI / 2;
    k.within(turn, x, z, (b) => { b.box('andar-enfeite', -w, 0, -d, w, h, d); b.taper('andar-pano', 0, 0, h, Math.max(w, d) + 0.16, h + 1.1, 0.08); });
    // Janelas dos quatro lados: a torre é vista por todos.
    if (wild(id + 50) < 0.62) for (let q = 0; q < 4; q++) lit.push(bare(new BoxGeometry(0.5, 0.6, 0.1)).translate(0, h * 0.55, (q % 2 ? w : d) + 0.05).rotateY(turn + (q * Math.PI) / 2).translate(x, 0, z));
  }
  g.add(...k.build(), part(mergeGeometries(lit), 'andar-brilho'));
  return tiled(g, TOWN, 7).add(part(bare(new RingGeometry(0, 180, 48).rotateX(-Math.PI / 2)), 'andar-abismo'));
}
/** Um mar de nuvens: montes achatados, que a luz do lugar modela. */
function heaps(): Group {
  const g = new Group(), puffs: BufferGeometry[] = [];
  for (let i = 0; i < 84; i++) {
    // Montes altos e desiguais: é a curva deles que a luz separa. Achatados, viravam uma parede de uma letra só.
    const r = 1.5 + 3.4 * wild(i * 3 + 3) ** 2;
    puffs.push(bare(new SphereGeometry(1, 16, 11).scale(r * 1.35, r * (0.75 + 0.5 * wild(i + 9)), r * 1.1)).translate(HEAP * (wild(i * 3 + 1) - 0.5), 1.6 * wild(i + 70) - 0.6, HEAP * (wild(i * 3 + 2) - 0.5)));
  }
  g.add(part(mergeGeometries(puffs), 'andar-pano'));
  return tiled(g, HEAP, 3);
}

const mist = (n: number) => floorAir(n).fog.color;
/** De onde vem a luz, para a câmera do começo: da frente e da esquerda. Há andares em que ela vem de trás, e a torre viraria um vulto. */
export const STAIR_SUN = [-0.4, 3.2, 4.4] as const;
const lit = (n: number) => { const air = floorAir(n); return { ...air, rain: 0, sun: { ...air.sun, from: STAIR_SUN, intensity: Math.max(2.4, air.sun.intensity) } }; };
export interface Stairs extends Realm { /** Veste a torre como o andar `n`, para onde se sobe. */ toward(n: number): void }
export function escada(engine: AsciiEngine): Stairs {
  let now = 2;
  const site = new Site(engine, STAIR_LAYOUT), FINE = /^andar-brilho/, LIT = /^andar-(brilho|abismo)/, city = town(), clouds = heaps();
  site.mount(shaft(), 0, 0, FACING, 0, FINE, LIT);
  // Do sexto andar em diante, nuvem é só o que se vê lá embaixo.
  for (const o of [city, clouds]) site.mount(o, 0, 0, 0, GROUND, FINE, LIT);
  // Uma lâmpada na beira a cada trecho: a primeira já no começo, a última do lado da porta.
  for (const a of [CLIMB.from + 0.42, 1.6, 3.6, 5.3, DOOR + 0.3]) { const l = site.light(lamp(1.2, 'vidro-quente', '#ffc27a', 9, 8.5), 0, 0), t = a + FACING; l.object.position.set(AXIS.x + Math.sin(t) * (EDGE - 0.28), heightAt(a), AXIS.z + Math.cos(t) * (EDGE - 0.28)); }
  site.swarm(new Tiles(20, { count: 90, period: 13, steps: 16, glyphs: "~:.'", colors: ['#ffffff', '#cfd8f0'], size: [1.2, 2.4], glow: 0.7, tint: 0.4, plate: 0, full: 80 }, (q, t) => [q(1) - 0.5 + t * 0.7, -6 + 32 * q(2) + 0.6 * Math.sin(t * 8 + q(3) * 6), q(4) - 0.5 - t * 0.2, 0.7 * Math.min(1, t * 5, (1 - t) * 5)]));
  const realm = site.finish(floorAir(2), []);
  return {
    ...realm,
    update(time, dt, hero) {
      realm.update(time, dt, hero);
      // O fundo fica embaixo do ponto do chão que está no meio da tela.
      const { target, yaw, pitch } = engine.camera, away = (target.y - GROUND) / Math.tan(pitch), x = target.x - Math.sin(yaw) * away, z = target.z - Math.cos(yaw) * away;
      for (const [o, side] of [[city, TOWN * city.scale.x], [clouds, HEAP]] as const) o.position.set(Math.round(x / side) * side, GROUND, Math.round(z / side) * side);
    },
    get air() { return lit(now); },
    toward(n) {
      now = n;
      for (const [name, def] of Object.entries(dressing(n))) engine.materials.retune(name, def);
      // De cima, o que afasta o chão é o tamanho das casas: a cada andar elas encolhem, até a nuvem fechar.
      const up = n - 2, small = 0.62 / (1 + 0.42 * up), cloudy = n > 5, { sky } = floorAir(n);
      city.scale.setScalar(small);
      city.visible = !cloudy;
      clouds.visible = cloudy;
      // A cidade fica no fundo: pouca tinta e quase sem contorno, da cor do céu. As nuvens pegam luz.
      if (cloudy) engine.materials.retune('andar-pano', { ...TOWER_MATERIALS['andar-pano'], glyphs: " .,:;~=+", ink: [0, 0.62], gamma: 2.6, fill: 0.42, shade: 1, contour: 0.18, crease: 0, color: mist(n) });
      else for (const [name, dim] of [['andar-pano', 0.5], ['andar-enfeite', 0.32]] as const) engine.materials.retune(name, { ...TOWER_MATERIALS[name], glyphs: '.:=+ox', ink: [0.08, dim], contour: 0.22, color: sky.color });
    },
  };
}
