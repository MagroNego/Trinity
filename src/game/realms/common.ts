/** O que os lugares novos têm em comum: medidas na direção da tela, chão, ar, passagem e enxames que acompanham a câmera. */
import { drape, level, type Slope } from './drape';
import { Color, Group, Mesh, MeshBasicMaterial, type Object3D, PlaneGeometry, PointLight, RingGeometry, ExtrudeGeometry, Shape, ShapeGeometry, Vector2, Vector3, Path } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { type AddOptions, type AsciiEngine, type AsciiMaterialDef, type LayerName, LooseGlyphs, type LooseGlyphsOptions } from '../../engine';
import { trail } from '../../demo/props';
import { waterLayer } from '../../demo/scene';
import type { Waterway } from '../../models/river';
import { buildingCastsShadow, buildingLayer, type House } from '../../models/buildings';
import { castsShadow, type LightSource, part } from '../../models/lamps';
import { fallingLeaves } from '../../models/leaves';
import { natureLayer } from '../../models/nature';
import { MOONLIGHT } from '../../models/scythe';
import { bare, constellation, moon } from '../arena';
import { NOON } from '../hours';
import { type Door, type FoeKind, fromCenter, offPath, type Place, type Spot } from '../place';
import { gleam } from './daylight';

const HALF = Math.SQRT1_2;
/** Medidas na direção da tela: `u` para a direita, `v` para quem olha. Os lugares são pensados assim, e o mundo fica na diagonal. */
export const frame = (origin: Spot) => (u: number, v: number): Spot => ({ x: origin.x + (u + v) * HALF, z: origin.z + (v - u) * HALF });
export type Frame = ReturnType<typeof frame>;
/** Giro que deixa a frente (+z) de um objeto virada para a câmera. */
export const FACING = Math.PI / 4;

/** Mais uma arena numa terra que já tem a dela. */
export interface FieldDef { readonly id: string; readonly at: readonly [u: number, v: number, r: number]; readonly from: readonly [u: number, v: number]; readonly pillars?: Layout['pillars']; readonly waves: Layout['waves']; readonly tier?: Place['tier']; readonly boss?: Place['boss'] }
export interface Layout {
  id: string;
  origin: Spot;
  /** Em que ponto do caminho ele começa, se não é no primeiro: antes dali fica a estrada de volta. */
  readonly from?: number;
  /** O nome da arena, e as outras que há nesta terra. `from` é de que lado se entra nela. */
  field?: string;
  fields?: readonly FieldDef[];
  havens?: readonly (readonly [u: number, v: number, r: number])[];
  path: readonly (readonly [u: number, v: number, half: number])[];
  arena: readonly [u: number, v: number, r: number];
  leash?: number;
  gate?: number;
  ambush: { at: readonly [u: number, v: number]; wake: number; foes: readonly (readonly [kind: FoeKind, du: number, dv: number])[] };
  posts?: readonly (readonly [u: number, v: number, r: number])[];
  pillars?: readonly (readonly [u: number, v: number, r: number])[];
  waves: readonly (readonly FoeKind[])[];
  /** O que mais as regras precisam saber: chefe, dificuldade, descanso. */
  more?: Partial<Pick<Place, 'boss' | 'climb' | 'tier' | 'safe' | 'room' | 'ring' | 'start' | 'land' | 'camps' | 'rounds'>>;
  /** Portas; `turn` é para onde ele olha ao sair por ela. */
  doors?: readonly (readonly [to: Door['to'], u: number, v: number, turn: number, after?: string])[];
  folk?: readonly (readonly [id: string, u: number, v: number])[];
  /** Pousos; `turn` 0 olha para quem vê a tela. */
  rests?: readonly (readonly [u: number, v: number, turn: number, bare?: boolean])[];
}
/** Passa um lugar pensado na tela para os números que as regras usam. O portão nasce onde o caminho encontra a arena. */
export function layPlace(l: Layout): Place {
  const at = frame(l.origin), arena = { ...at(l.arena[0], l.arena[1]), r: l.arena[2] }, points = l.path.map(([u, v, half]) => [at(u, v).x, at(u, v).z, half] as const);
  const [lx, lz] = points.at(-1)!, away = Math.hypot(lx - arena.x, lz - arena.z), dx = (lx - arena.x) / away, dz = (lz - arena.z) / away, on = (r: number) => ({ x: arena.x + dx * r, z: arena.z + dz * r });
  const gate = on(arena.r), inside = on(arena.r - 2.4), check = on(arena.r - 1.9), from = l.from ?? 0, [sx, sz] = points[from]!, [nx, nz] = points[from + 1]!;
  const back = at(l.arena[0], l.arena[1] - l.arena[2] * 0.76);
  const base: Place & { fields?: Place[] } = {
    id: l.id, start: { x: sx, z: sz, heading: Math.atan2(nx - sx, nz - sz) }, arena, gate: { ...gate, half: l.gate ?? 1.8 },
    path: [...points, [gate.x, gate.z, 1], [inside.x, inside.z, 1.1]], leash: l.leash ?? 2.6,
    ambush: { ...at(...l.ambush.at), wake: l.ambush.wake, foes: l.ambush.foes.map(([kind, du, dv]) => { const p = at(du, dv); return [kind, p.x - l.origin.x, p.z - l.origin.z] as const; }) },
    posts: (l.posts ?? []).map(([u, v, r]) => ({ ...at(u, v), r })), pillars: (l.pillars ?? []).map(([u, v, r]) => ({ ...at(u, v), r })),
    throne: back, checkpoint: check, waves: l.waves, boss: null, ...l.more, ...(l.folk && { folk: l.folk.map(([id, u, v]) => ({ id, ...at(u, v) })) }), ...(l.doors && { doors: l.doors.map(([to, u, v, turn, after]) => ({ ...at(u, v), heading: FACING + turn, to, ...(after && { after }) })) }), rests: (l.rests ?? []).map(([u, v, turn, bare]) => ({ ...at(u, v), heading: FACING + turn, ...(bare && { bare }) })),
    ...(l.field && { field: l.field }), ...(l.havens && { havens: l.havens.map(([u, v, r]) => ({ ...at(u, v), r })) }),
  };
  if (!l.fields) return base;
  // Cada arena é a mesma terra com outro meio: o que não é dela, ela lê da primeira, inclusive o que muda depois.
  const other = ({ id, at: [u, v, r], from: side, pillars = [], waves, tier, boss = null }: FieldDef): Place => {
    const mid = { ...at(u, v), r }, p = at(...side), d = Math.hypot(p.x - mid.x, p.z - mid.z), way = (k: number) => ({ x: mid.x + ((p.x - mid.x) / d) * k, z: mid.z + ((p.z - mid.z) / d) * k });
    return Object.assign(Object.create(base) as Place, { field: id, open: true, arena: mid, gate: { ...way(r), half: 1.8 }, checkpoint: way(r - 1.9), throne: at(u, v - r * 0.76), pillars: pillars.map(([a, b, k]) => ({ ...at(a, b), r: k })), waves, boss, climb: true, ...(tier && { tier }) });
  };
  base.fields = [base, ...l.fields.map(other)];
  return base;
}

/** Luz, clima e cor de um lugar. */
export interface Air {
  sun: { color: string; intensity: number; from: readonly [x: number, y: number, z: number] };
  sky: { color: string; ground: string; intensity: number };
  fill: { color: string; intensity: number };
  wet: number;
  rain: number;
  wind: readonly [x: number, z: number];
  fog: { density: number; height: number; patches: number; color: string };
  /** Cor geral: saturação, contraste, claros e escuros. */
  grade: { saturation: number; contrast: number; light: readonly [number, number, number]; shadow: readonly [number, number, number] };
  shafts: number;
  halos: number;
  /** Quanto a lanterna do herói clareia o chão. Onde já há luz ela quase some: senão apaga a sombra que ele faz. */
  lamp: number;
  /** Quanto a hora do dia muda este ar (`daylight.ts`): 1 a céu aberto, menos debaixo de nuvem. Sem isto, nada: dentro de casa e da mina, na torre, e onde é sempre a mesma hora. */
  open?: number;
}

/** Um lugar montado. */
export interface Realm {
  /** O que se ouviu desde a última vez. Quem toca é o jogo, e esvazia. */
  heard?: 'corvo'[];
  /** Divisas: perto delas o ar já é um pouco o do lugar de lá, até `most` de 0 a 1. */
  near?: readonly { readonly at: Spot; readonly r: number; /** Até esta distância o ar é inteiro o de lá. */ readonly core?: number; readonly most: number; readonly air: Air; readonly place: string; /** Quanto do ar dele já chegou num ponto, quando não é por distância. */ readonly near?: (at: Spot) => number }[];
  /** O terreno que se monta em volta do jogador, numa terra aberta. */
  terrain?: { readonly count: number };
  place: Place;
  air: Air;
  roots: readonly Object3D[];
  /** `hour` é que horas são no mundo, de 0 a 24. Quem não olha para o céu a ignora. */
  update(time: number, dt: number, hero: Spot & { speed: number }, hour?: number): void;
  gate: Gate;
  /** Antes de o lugar aparecer: a hora de vestir os materiais que ele divide com outros. */
  enter?(): void;
  /** O chão dali está à vista agora? Onde uma parte do lugar fica escondida, quem está nela também não aparece. Sem isto, tudo está. */
  shows?(x: number, z: number): boolean;
  /** Acende ou apaga um dos postes da luta contra o Apagador. */
  lamps?(lamp: number, on: boolean): void;
  /** Zoom no caminho e na arena, quando não é o de sempre. */
  zoom?: readonly [path: number, arena: number];
  /** Onde a câmera abre para mostrar alguma coisa: a menos de `r` metros de `at`, este zoom, olhando `up` metros para o fundo e `lift` para o alto. */
  views?: readonly { at: Spot; r: number; zoom: number; up: number; lift: number }[];
  /** O mesmo, para cada parte de uma terra que tem mais de uma. */
  scenes?: Readonly<Partial<Record<string, { at: Spot; up: number; zoom: number }>>>;
  /** Pontos bonitos para a câmera do menu: onde olhar, zoom e segundos. */
  shots: readonly { at: Spot; up: number; zoom: number }[];
}

const plain = (name: string) => Object.assign(new MeshBasicMaterial(), { name });
export const byName = (_mesh: Object3D, source: { name: string }) => source.name;

/** Junta tudo de um lugar: cada coisa entra na engine e na lista que liga e desliga o lugar inteiro. */
/** Quanto de uma construção some quando tapa o herói: sobra o bastante para se saber que ela está ali. */
const GONE = 0.8;
/** Esta construção esconde quem está em `me`? A câmera olha de cima, então cada metro de altura cobre 1,4 m de chão atrás. */
export function covers(s: { u: number; v: number; wide: number; deep: number; tall: number }, me: { u: number; v: number }): boolean {
  const behind = s.v - s.deep - me.v;
  return Math.abs(me.u - s.u) < s.wide / 2 + 0.35 && behind > -0.2 && behind < s.tall * 1.42 - 1.1;
}
/** Quanto a casa de pé é maior que a do molde. */
export const HOUSE = new Vector3(1.06, 1.2, 1.06);

export class Site {
  readonly at: Frame;
  /** O contrário de `at`: do mundo para a tela. */
  from(x: number, z: number): { u: number; v: number } { const { origin: o } = this.layout, dx = x - o.x, dz = z - o.z; return { u: (dx - dz) * HALF, v: (dx + dz) * HALF }; }
  readonly roots: Object3D[] = [];
  /** Altura do chão ali: o que se põe num morro sobe com ele. */
  rise(x: number, z: number): number { return this.place.land?.rise?.(x, z) ?? 0; }
  readonly gate: Gate;
  readonly fires: LightSource[] = [];
  readonly houses: House[] = [];
  private readonly loops: { update(dt: number, x: number, z: number, speed: number): void }[] = [];
  private readonly tiles: Tiles[] = [];
  constructor(readonly engine: AsciiEngine, readonly layout: Layout, readonly place = layPlace(layout)) {
    this.at = frame(layout.origin);
    const [u, v, r] = layout.arena;
    this.gate = moonGate(engine, this.at(u, v - r - 0.35));
    // Numa sala fechada não há passagem: ela ficaria acesa no vazio, por trás da parede.
    if (this.place.room) { this.gate.object.visible = this.gate.glow.visible = false; this.gate = { ...this.gate, open() {} }; }
    this.roots.push(this.gate.object, this.gate.glow);
  }

  /** O que é alto e pode ficar entre a câmera e ele: onde está a frente, a largura, o fundo e a altura, em metros. */
  private readonly screens: { o: Object3D; u: number; v: number; wide: number; deep: number; tall: number; gone: number }[] = [];
  /** Esta construção se desfaz em letras quando ele passa atrás dela, e volta quando ele sai. */
  screen<T extends Object3D>(o: T, u: number, v: number, wide: number, deep: number, tall: number): T { this.screens.push({ o, u, v, wide, deep, tall, gone: 0 }); return o; }
  private unveil(hero: Spot, dt: number): void {
    const me = this.from(hero.x, hero.z);
    for (const s of this.screens) {
      const want = covers(s, me) ? GONE : 0, k = dt === 0 ? 1 : 1 - Math.exp(-dt * 6), gone = Math.abs(want - s.gone) < 0.01 ? want : s.gone + (want - s.gone) * k;
      if (gone === s.gone) continue;
      s.gone = gone;
      this.engine.look(s.o, { vanish: gone });
    }
  }
  /** Onde nada se espalha: a água e a montanha, por exemplo. */
  bar: (x: number, z: number, h: number) => boolean = () => false;
  /** Cabe aqui algo de altura `h`? Nem no caminho nem na arena, e sem tapar quem passa por trás. */
  free(u: number, v: number, h: number, margin = 0.5): boolean {
    const here = this.at(u, v);
    if (this.bar(here.x, here.z, h)) return false;
    for (let k = 0; k <= h * 1.42; k += 0.5) {
      const { x, z } = this.at(u, v - k);
      if (offPath(x, z, this.place) < this.place.leash + margin || fromCenter(x, z, this.place) < this.place.arena.r + margin + 0.7) return false;
    }
    return true;
  }
  /** Espalha `count` coisas numa caixa da tela, sem encostar umas nas outras nem no caminho. */
  scatter(count: number, seed: number, [u0, u1, v0, v1]: readonly [number, number, number, number], apart: number, h: number, put: (u: number, v: number, i: number) => void, taken: [number, number][] = []): [number, number][] {
    for (let i = 0, n = 0; n < count && i < count * 30; i++) {
      const u = u0 + (u1 - u0) * wild(seed + i * 1.37), v = v0 + (v1 - v0) * wild(seed + i * 2.71 + 50);
      if (!this.free(u, v, h) || taken.some(([a, b]) => Math.hypot(a - u, b - v) < apart)) continue;
      taken.push([u, v]);
      put(u, v, n++);
    }
    return taken;
  }
  /** Folhas que se soltam das copas quando ele passa. */
  shed(trees: readonly Object3D[], material = 'folha-solta', on: Parameters<typeof fallingLeaves>[1] = {}): void {
    const leaves = fallingLeaves(trees, { count: 46, ...on });
    dress(leaves.object, { 'folha-solta': material });
    this.roots.push(leaves.object);
    this.engine.add(leaves.object, { layer: 'detail', material: byName, castShadow: false });
    this.loops.push(leaves);
  }
  update(time: number, dt: number, hero: Spot & { speed: number }, hour = NOON): void {
    for (const f of this.fires) f.burn(time);
    for (const h of this.houses) h.smoke(time);
    for (const l of this.loops) l.update(dt, hero.x, hero.z, hero.speed);
    { const { target } = this.engine.camera, y = this.rise(target.x, target.z), left = gleam(hour); for (const t of this.tiles) { t.follow(target, y); t.dim(left); } }
    this.unveil(hero, dt);
  }
  finish(air: Air, shots: Realm['shots']): Realm { return { zoom: [172, 146], place: this.place, air, roots: this.roots, gate: this.gate, shots, update: (t, dt, hero, hour) => this.update(t, dt, hero, air.open ? hour : NOON) }; }

  private put<T extends Object3D>(o: T, u: number, v: number, turn: number, y = 0): T {
    const { x, z } = this.at(u, v);
    o.position.set(x, y + this.rise(x, z), z);
    o.rotation.y = turn;
    this.roots.push(o);
    return o;
  }
  /** Coisa que já está nas medidas do mundo: entra onde foi feita. */
  raw<T extends Object3D>(o: T, options: AddOptions): T { this.roots.push(o); return this.engine.add(o, options); }
  /** Glifos soltos, também já no lugar deles. */
  float(...all: LooseGlyphs[]): void { this.roots.push(...all); this.engine.scene.add(...all); }
  plant<T extends Object3D>(o: T, u: number, v: number, turn = u * 1.7 + v, size = 1): T {
    this.put(o, u, v, turn).scale.multiplyScalar(size);
    return this.engine.add(o, { material: byName, layer: natureLayer });
  }
  build<T extends Object3D>(o: T, u: number, v: number, turn = FACING, layer: LayerName | null = null): T {
    this.put(o, u, v, turn);
    return this.engine.add(o, { material: byName, layer: layer ?? buildingLayer, castShadow: buildingCastsShadow });
  }
  /** Construção com partes de tamanhos diferentes: o que é miúdo (`fine`) vai na grade do detalhe, e o que brilha (`lit`) não faz sombra. */
  mount<T extends Object3D>(o: T, u: number, v: number, turn: number, y: number, fine: RegExp, lit: RegExp): T {
    this.put(o, u, v, turn, y);
    return this.engine.add(o, { material: byName, layer: (_m, s) => (fine.test(s.name) ? 'detail' : 'scenery'), castShadow: (m) => !lit.test((m.material as { name: string }).name) });
  }
  /** Peça que não projeta sombra: chão, água, brilho. */
  lay<T extends Object3D>(o: T, u: number, v: number, turn = 0, layer: LayerName = 'scenery', y = 0): T {
    this.put(o, u, v, turn, y);
    const { land } = this.place;
    // Mancha de chão em ladeira: deita sobre ela, em vez de cortar o morro.
    if (land?.rise && land.slope) o.traverse((c) => { const m = c as Mesh; if (!m.isMesh) return; m.geometry.computeBoundingSphere(); const r = m.geometry.boundingSphere!.radius; if (r > 0.8 && !level(land as Slope, o.position.x, o.position.z, r)) m.geometry = drape(m.geometry, land as Slope, { x: o.position.x, y: o.position.y - y, z: o.position.z, turn }, 0.012); });
    return this.engine.add(o, { material: byName, layer, castShadow: false });
  }
  light(source: LightSource, u: number, v: number, turn = 0, shadow = false): LightSource {
    this.put(source.object, u, v, turn);
    source.light.castShadow = shadow;
    this.engine.add(source.object, { layer: 'detail', material: byName, castShadow: castsShadow });
    this.engine.contact(source.object, 0.17);
    this.fires.push(source);
    return source;
  }
  home(h: House, u: number, v: number, turn = FACING): House {
    // Mais altas que largas: a porta passa dos dois metros, e quem anda na frente parece gente, não gigante. Na planta quase não muda, e o que barra o passo continua valendo.
    this.build(h.object, u, v, turn).scale.multiply(HOUSE);
    this.houses.push(h);
    return h;
  }
  swarm(s: Tiles): void { this.tiles.push(s); this.roots.push(...s.tiles); this.engine.scene.add(...s.tiles); }
  /** Chão inteiro e faixas por cima dele, em medidas da tela. */
  ground(material: string, trails: readonly { material: string; seed: number; points: readonly (readonly [u: number, v: number, half: number])[] }[], discs: readonly { material: string; u: number; v: number; r: number; seed: number }[] = [], water: Waterway | null = null, wet = 'agua'): void {
    const zero = this.at(0, 0);
    if (water) {
      // O chão com o buraco da água, nas medidas do mundo.
      const land = new Shape([[-75, -75], [75, -75], [75, 75], [-75, 75]].map(([x, z]) => new Vector2(zero.x + 11 + x!, -(zero.z - 11 + z!))));
      land.holes.push(new Path(water.rim.map((p) => new Vector2(p.x, -p.y))));
      this.raw(new Mesh(new ShapeGeometry(land).rotateX(-Math.PI / 2), plain(material)), { material: byName, castShadow: false });
      dress(water.water, { agua: wet });
      this.raw(new Group().add(water.water, water.bank), { material: byName, castShadow: false, layer: waterLayer });
    } else this.lay(new Mesh(new PlaneGeometry(150, 150).rotateX(-Math.PI / 2), plain(material)), 16, 0);
    const lift = (i: number) => 0.0006 * (i + 1);
    discs.forEach((d, i) => {
      const edge = new Shape(Array.from({ length: 80 }, (_, k) => { const a = (k / 80) * Math.PI * 2, r = d.r * (1 + 0.045 * Math.sin(a * 5 + d.seed) + 0.03 * Math.sin(a * 11 + d.seed * 2)); return new Vector2(Math.cos(a) * r, Math.sin(a) * r); }));
      this.lay(part(bare(new ShapeGeometry(edge).rotateX(-Math.PI / 2)), d.material), d.u, d.v, 0, 'scenery', lift(i + trails.length));
    });
    trails.forEach((t, i) => {
      const shape = new Shape(trail(t.points.map(([u, v, half]) => { const p = this.at(u, v); return [p.x - zero.x, p.z - zero.z, half] as const; }), t.seed).map((p) => new Vector2(p.x, -p.y)));
      this.lay(part(bare(new ShapeGeometry(shape).rotateX(-Math.PI / 2)), t.material), 0, 0, 0, 'scenery', lift(i));
    });
  }
}

/** Troca os materiais de um modelo pronto: a mesma árvore em outra estação. */
export function dress<T extends Object3D>(o: T, names: Readonly<Record<string, string>>): T {
  o.traverse((c) => {
    const m = c as Mesh, now = (m.material as MeshBasicMaterial | undefined)?.name;
    if (now && names[now]) m.material = plain(names[now]!);
  });
  return o;
}

export const REALM_MATERIALS: Record<string, AsciiMaterialDef> = {
  // Outono.
  'folha-outono': { glyphs: '@&%8#S$oxc*v"~+^:;', color: '#b8803f', ink: [0.2, 0.92], variety: 1, crease: 0, inner: 0, pattern: { kind: 'cells', size: [0.36, 0.3], strength: 0.75, relief: 0.8, grain: 0.5, tint: '#8c4d34' } },
  'folha-rubra': { glyphs: '@&%8#S$oxc*v"~+^:;', color: '#a4523f', ink: [0.2, 0.92], variety: 1, crease: 0, inner: 0, pattern: { kind: 'cells', size: [0.36, 0.3], strength: 0.75, relief: 0.8, grain: 0.5, tint: '#73333a' } },
  'folha-caindo': { glyphs: "*o+~'", color: '#e09a4c', ink: [0.6, 1], variety: 0.3, contour: 0, crease: 0, hold: 0.4 },
  'grama-outono': { glyphs: `.,'\`:;"^vy*`, color: '#7f8450', ink: [0.1, 0.85], gamma: 2.9, variety: 2.6, shade: 1, fill: 0.28, contour: 0, pattern: { kind: 'tufts', size: [0.36, 0.25], strength: 0.95, relief: 0.3, grain: 0.85, tint: '#a0763f' } },
  // Piso de templo tomado pela grama: pedra clara com verde nas juntas.
  ruina: { glyphs: `.,'\`:;=+oxs`, color: '#989284', ink: [0.1, 0.8], gamma: 2.1, variety: 0.7, shade: 1, fill: 0.2, contour: 0, pattern: { kind: 'cells', size: [1.3, 1.05], strength: 1, relief: 0.6, grain: 0.18, tint: '#858772' } },
  'capim-seco': { glyphs: 'WYVvy*+^:;,', color: '#c2a066', ink: [0.3, 0.9], variety: 0.6, crease: 0 },
  // Laje molhada, no meio do lago: devolve a luz da fogueira.
  'laje-lago': { glyphs: '.:;=+ox', color: '#7c8699', ink: [0.2, 0.85], gamma: 1.4, variety: 0.6, shade: 1, fill: 0.3, mirror: 0.3, contour: 0.4, crease: 0.4, pattern: { kind: 'cells', size: [0.8, 0.6], strength: 0.7, relief: 0.6, grain: 0.4, tint: '#5f6c82' } },
  // Chuva.
  'grama-chuva': { glyphs: `.,'\`:;"^vy*`, color: '#4c6660', ink: [0.1, 0.76], gamma: 2.7, variety: 2.2, shade: 1, fill: 0.34, contour: 0, pattern: { kind: 'tufts', size: [0.36, 0.25], strength: 0.95, relief: 0.3, grain: 0.85, tint: '#5c7a68' } },
  calcada: { glyphs: `.,:;=+oxsn0`, color: '#7f8698', ink: [0.12, 0.86], gamma: 1.5, variety: 0.8, shade: 1, fill: 0.32, mirror: 0.34, contour: 0, pattern: { kind: 'cells', size: [0.42, 0.34], strength: 1, relief: 0.7, grain: 0.3, tint: '#6a6f86' } },
  praca: { glyphs: `.,'\`:;=+ox`, color: '#8a90a4', ink: [0.1, 0.78], gamma: 1.8, variety: 0.7, shade: 1, fill: 0.3, mirror: 0.42, contour: 0, pattern: { kind: 'cells', size: [0.86, 0.7], strength: 0.95, relief: 0.6, grain: 0.3, tint: '#747a92' } },
  'agua-parada': { glyphs: ' .:~=', color: '#5f93b8', core: '#cfe9f7', ink: [0.1, 0.6], variety: 0.6, shade: 1, fill: 0.5, mirror: 0.6, contour: 0, crease: 0, hold: 0.4, detail: { size: [0.3, 0.3, 0.3], strength: 0.6, flow: [0.05, 0, 0.08] } },
  // Inverno.
  nevado: { glyphs: ` .,'\`:;*`, color: '#dce6f4', ink: [0.04, 0.7], gamma: 3.4, variety: 2.2, shade: 1, fill: 0.62, contour: 0, pattern: { kind: 'tufts', size: [1.9, 0.8], strength: 0.7, relief: 0.8, grain: 0.7, tint: '#a9c0dd' } },
  // Pisada, ela é mais escura e batida: quem mostra a trilha é o tom, e a letra é só migalha.
  'neve-pisada': { glyphs: ` .,'\`:;*`, color: '#9db0cc', ink: [0.05, 0.62], gamma: 2.8, variety: 1.6, shade: 1, fill: 0.64, contour: 0, pattern: { kind: 'tufts', size: [0.5, 0.3], strength: 0.8, relief: 0.6, grain: 0.8, tint: '#7f8fae' } },
  'gelo-lago': { glyphs: `.,:;=+x`, color: '#6f9cc6', core: '#dff3ff', ink: [0.04, 0.62], gamma: 3, variety: 1.4, shade: 1, fill: 0.55, mirror: 0.72, contour: 0, pattern: { kind: 'cells', size: [2.6, 2.1], strength: 0.75, relief: 0.35, grain: 0.15, tint: '#4d78ad' } },
  'telha-neve': { glyphs: '#%&8UuOo0nmC=+:;.', color: '#d3deec', ink: [0.2, 0.9], gamma: 1.2, variety: 0.9, contour: 1.1, crease: 0.8, pattern: { kind: 'tiles', size: [0.3, 0.27], strength: 0.6, relief: 0.6, tint: '#9db2cc' } },
  'pedra-neve': { glyphs: '.:~=+*oxs0%#8@', color: '#b9c6da', ink: [0, 1], gamma: 1.2, variety: 1.1, fill: 0.34, shade: 1, contour: 0, crease: 0, pattern: { kind: 'cells', size: [0.4, 0.28], strength: 0.55, relief: 0.9, grain: 0.8, tint: '#8291ae' } },
  'passagem-pedra': { glyphs: '.:=+oxs0%#8@', color: '#a9b0c8', ink: [0.1, 1], gamma: 1.1, variety: 0.6, fill: 0.3, shade: 1, contour: 0.9, crease: 0.5 },
  'passagem-luz': { glyphs: '+*xo8', color: '#6f9bff', core: '#eaf2ff', ink: [0.75, 1], variety: 0.3, contour: 0, crease: 0, hold: 0.5, glow: 1.7 },
  'passagem-veu': { glyphs: ' .:+*', color: '#4f7dff', core: '#a9c8ff', ink: [0.2, 0.8], variety: 1.5, contour: 0, crease: 0, hold: 0.3, glow: 0.8, fill: 0.5, detail: { size: [0.35, 0.35, 0.35], strength: 0.9, flow: [0.25, 0.5, 0] } },
};

export interface Gate { object: Object3D; glow: Object3D; /** 0 fechada, 1 aberta. */ open(k: number): void; light: PointLight }

/** A passagem: uma lua de pedra em pé, com constelação na borda. Aberta, acende e enche de luz. */
export function moonGate(engine: AsciiEngine, at: Spot): Gate {
  const object = new Group(), glow = new Group(), R = 1.75, inner = 1.42, shift = [0.16, 0.14] as const, up = R - 0.12;
  const stand = (o: ExtrudeGeometry | ShapeGeometry) => bare(o).translate(0, up, 0);
  object.add(part(stand(new ExtrudeGeometry(moon(R, inner, ...shift), { depth: 0.42, bevelEnabled: false, curveSegments: 36 }).translate(0, 0, -0.21) as ExtrudeGeometry), 'passagem-pedra'));
  const base = new Shape([new Vector2(-1.5, 0), new Vector2(1.5, 0), new Vector2(1.2, 0.22), new Vector2(-1.2, 0.22)]);
  object.add(part(bare(new ExtrudeGeometry(base, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5)), 'passagem-pedra'));
  const rim = new Shape().absarc(shift[0], shift[1], inner, 0, Math.PI * 2, false);
  rim.holes.push(new Path().absarc(shift[0], shift[1], inner - 0.07, 0, Math.PI * 2, true));
  const marks = [[-1.2, 0.72, 0.12], [-1.42, 0.1, 0.16], [-1.3, -0.5, 0.12], [-0.95, -1.05, 0.15]] as const;
  glow.add(part(mergeGeometries([stand(new ExtrudeGeometry(rim, { depth: 0.08, bevelEnabled: false, curveSegments: 40 }).translate(0, 0, 0.18) as ExtrudeGeometry), stand(new ExtrudeGeometry(constellation(marks, [[0, 1], [1, 2], [2, 3]], 0.04), { depth: 0.03, bevelEnabled: false }).translate(0, 0, 0.22) as ExtrudeGeometry)]), 'passagem-luz'));
  const veil = part(stand(new ShapeGeometry(new Shape().absarc(shift[0], shift[1], inner - 0.05, 0, Math.PI * 2, false), 40)), 'passagem-veu'), light = new PointLight(MOONLIGHT, 0, 7, 1.3);
  light.position.set(0, 1.4, 0.9);
  for (const g of [object, glow]) { g.position.set(at.x, 0, at.z); g.rotation.y = FACING; }
  glow.add(veil, light);
  engine.add(object, { material: byName });
  engine.add(glow, { material: byName, layer: 'detail', castShadow: false });
  const open = (k: number) => { glow.visible = k > 0.01; veil.scale.setScalar(Math.max(0.01, k)); veil.position.y = up * (1 - k); light.intensity = 7 * k; };
  open(0);
  return { object, glow, open, light };
}

/**
 * Enxame sem fim: o mesmo ladrilho de caminhos repetido em volta da câmera. Cada ladrilho fica parado no mundo e só muda de
 * lugar quando sai da tela, então o que cai continua preso ao cenário, e não à lente.
 */
export class Tiles {
  readonly tiles: LooseGlyphs[];
  /** Quanto dela aparece em cada ponto da terra, de 0 a 1. */
  share: (at: Spot) => number = () => 1;
  /** É luz, e não coisa: de noite continua do mesmo brilho. */
  bright = false;
  private left = 1;
  /** Quanto do brilho do dia resta nela, de 0 a 1. */
  dim(left: number): void {
    if (this.bright || left === this.left) return;
    this.left = left;
    const colors = this.colors.map((c) => new Color(c).multiplyScalar(left));
    for (const t of this.tiles) t.paint(colors);
  }
  private readonly colors: LooseGlyphsOptions['colors'];
  constructor(readonly side: number, options: Omit<LooseGlyphsOptions, 'paths'> & { paths?: never }, at: (q: (k: number) => number, t: number) => readonly [x: number, y: number, z: number, light: number], count = 260) {
    const { steps } = options, wild = (n: number) => { const s = Math.sin(n * 57.31 + 11.7) * 43758.5453; return s - Math.floor(s); }, paths = new Float32Array(count * steps * 4);
    for (let i = 0; i < count; i++) for (let k = 0; k < steps; k++) {
      const [x, y, z, light] = at((j) => wild(i * 5.17 + j * 2.93 + count), k / (steps - 1));
      paths.set([x * side, y, z * side, light], (i * steps + k) * 4);
    }
    this.tiles = [0, 1, 2, 3].map(() => new LooseGlyphs({ ...options, paths }));
    this.colors = options.colors;
  }
  follow({ x, z }: Spot, y = 0): void {
    const s = this.side;
    this.tiles.forEach((t, i) => {
      const ox = i & 1 ? s : 0, oz = i >> 1 ? s : 0;
      t.position.set(Math.round((x - ox) / (2 * s)) * 2 * s + ox, y, Math.round((z - oz) / (2 * s)) * 2 * s + oz);
      t.updateMatrixWorld();
      t.share = this.share(t.position);
    });
  }
}

/** Anel chato no chão. */
export const annulus = (a: number, b: number, material: string) => part(bare(new RingGeometry(a, b, 72).rotateX(-Math.PI / 2)), material);
export const v3 = (x: number, y: number, z: number) => new Vector3(x, y, z);
export const wild = (n: number) => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };
