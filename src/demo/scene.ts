import { denser, fine } from '../models/density';
import { DirectionalLight, HemisphereLight, IcosahedronGeometry, MathUtils, Mesh, MeshBasicMaterial, type Object3D, PointLight, Vector3 } from 'three';
import { type AddOptions, AsciiEngine, type CellSize, DEFAULT_CELL, type LayerName, WalkAnimator } from '../engine';
import { type Build, CAST_MATERIALS, clipOf, type Model, reaper } from '../models/cast';
import { holdInHand, HUMANOID_LEGS, HUMANOID_TORSO, TORCH_ARM } from '../models/humanoid';
import { barrel, bridge, BUILDING_MATERIALS, buildingCastsShadow, buildingLayer, fence, house, well, woodpile } from '../models/buildings';
import { brazier, castsShadow, lamp, LAMP_MATERIALS, type LightSource, torch } from '../models/lamps';
import { crystal, MAGIC_MATERIALS } from '../models/magic';
import { fallingLeaves, LEAF_MATERIALS } from '../models/leaves';
import { bush, flowers, grass, lilies, NATURE_MATERIALS, natureLayer, pebbles, pine, reeds, rocks, tree } from '../models/nature';
import { type Bed, drift, foamLines, gravel, LEVEL, RIVER_MATERIALS, riverStones, type Stone, stoneFoam, waterway } from '../models/river';
import { HIGHLAND_MATERIALS, snowfall, snowyPine } from '../models/highland';
import { waterfall, WATERFALL_MATERIALS } from '../models/waterfall';
import { type Arena, arena, ARENA_MATERIALS } from '../game/arena';
import { PATH } from '../game/place';
import { loadModel } from './model';
import { GROUND_MATERIALS, groundWithWater } from './props';
import { ROUTE_SECONDS, routeAt, type RouteStep, Walker } from './walker';

export interface CellOption { key: string; label: string; cell: CellSize }

/** Os três tamanhos comparados na Etapa 1; o M foi o escolhido. A célula do personagem é sempre a metade. */
export const CELL_OPTIONS: readonly CellOption[] = [
  { key: 'p', label: 'P', cell: { width: 10, height: 16 } },
  { key: 'm', label: 'M', cell: DEFAULT_CELL },
  { key: 'g', label: 'G', cell: { width: 16, height: 26 } },
];

/** Cada parte do clima e da luz, ligada ou não. */
export interface Mood { night: boolean; lamps: boolean; torch: boolean; /** Lâmina da foice acesa, iluminando em volta. */ moon: boolean; shadows: boolean; fog: boolean; rain: boolean }
/** A cena das Etapas 1 e 2: dia limpo, uma luz, sem sombra. */
export const CLEAR: Readonly<Mood> = { night: false, lamps: false, torch: false, moon: false, shadows: false, fog: false, rain: false };
export const FULL: Readonly<Mood> = { night: true, lamps: true, torch: true, moon: true, shadows: true, fog: true, rain: true };
/** Lê "tudo", "limpo" ou uma lista como "night,fog". */
export function parseMood(text: string): Mood {
  if (text === 'tudo') return { ...FULL };
  const on = text === 'limpo' ? [] : text.split(',');
  for (const k of on) if (!(k in CLEAR)) throw new Error(`"${k}" não existe; use ${Object.keys(CLEAR).join(', ')}, tudo ou limpo`);
  return Object.fromEntries(Object.keys(CLEAR).map((k) => [k, on.includes(k)])) as unknown as Mood;
}

export interface DemoScene {
  mood: Readonly<Mood>;
  setMood(change: Partial<Mood>): void;
  engine: AsciiEngine;
  /** De onde sai todo personagem. */
  model: Model;
  hero: ReturnType<typeof reaper>;
  humanoid: Object3D;
  animator: WalkAnimator;
  /** O braço que leva a foice no ombro. O jogo o solta durante um golpe. */
  carry: { weight: number };
  walker: Walker;
  /** A altura do chão debaixo dele: só numa escada não é zero. */
  ground: { y: number };
  arena: Arena;
  /** O sol, ou a lua, e o céu. `setMood` acerta os dois; o jogo pode mudar depois. */
  sun: DirectionalLight;
  sky: HemisphereLight;
  /** Luz fraca do outro lado, que separa as faces que o sol não alcança. */
  fill: DirectionalLight;
  /** O vaga-lume do lago, que tem luz própria. */
  firefly: Object3D;
  /** Move o personagem um passo de tempo. */
  step(dt: number, order: RouteStep): void;
  /** Só o corpo e o relógio, com `walker` já no lugar: para quem tem regras de movimento próprias. */
  advance(dt: number): void;
  /** Pose parada e capa em repouso, depois de pôr o personagem em outro lugar. */
  settle(): void;
  /** Passa o tempo do mundo (fogo, água, vento) sem mexer no personagem. */
  wait(dt: number): void;
  /** Volta o personagem ao ponto de partida, parado. */
  restart(): void;
  /** Roda o percurso de demonstração do início até `t`, sempre em passos de 1/60 s. */
  playRoute(t: number): void;
  /** Põe a câmera no personagem. `dt` infinito encaixa na hora. */
  follow(dt: number): void;
  /** Mostra a cachoeira inteira, onde quer que o personagem esteja. */
  wholeFall: boolean;
  /** Personagem parado; câmera num percurso fechado e determinístico, t em segundos. */
  walkCamera(t: number): void;
  /** Leva o humanoide para trás da pedra, para conferir a oclusão. */
  hideBehindRock(on: boolean): void;
}

/** A pedra atrás da qual o personagem se esconde no teste de oclusão. */
const ROCK = { x: 1.65, z: -0.15 };

/** Onde ficam as construções (o meio da frente) e as luzes, em x e z. O demo não tem colisão: o percurso desvia. */
export const PLACES = {
  house: [-2.4, -0.95], shed: [7.8, -5.2], well: [-0.2, 7.1], fall: [1.8, -6.2], bridge: [4.7, -1.5],
  lamps: [[-3.4, 0.35], [3.75, 0.6]], braziers: [[-0.35, 3.75], [1.75, -2.35]], crystal: [-1.15, 1.75],
} as const;

/** O rio: sai do poço da cachoeira, passa debaixo da ponte, entra no lago e segue para fora do mapa. */
export const RIVER: Bed = [
  [2.1, -5.9, 2.66, 1.1], [2.9, -4.75, 2.35, 0.8], [3.8, -3.15, 1.3, 1], [4.5, -1.7, 0.72, 1.35], [4.85, -0.6, 0.68, 1.3], [4.7, 0.75, 0.7, 1.1], [4.1, 1.95, 0.66, 1.1], [3.25, 2.85, 0.6, 0.9],
  [2.3, 3.2, 0.75, 0.6], [1.6, 3.8, 0.8, 0.7], [1.75, 5, 0.86, 1.1], [2.15, 6.3, 0.9, 1.2], [3, 7.8, 0.9, 1.1], [4.6, 9.6, 0.9, 1.1], [7.4, 12, 0.9, 1], [12, 15.5, 0.9, 1], [20, 21, 0.9, 1],
];

/** Pedras que saem da água; a espuma desvia delas. */
const STONES: readonly Stone[] = [{ x: 3.75, z: -3.55, r: 0.34 }, { x: 2.75, z: -3.75, r: 0.2 }, { x: 1.5, z: 4.7, r: 0.36 }, { x: 2.15, z: 5.1, r: 0.19 }, { x: 4.98, z: 0.35, r: 0.17 }];
/** As ninfeias, que a espuma também contorna. */
const LILIES: readonly Stone[] = [{ x: 0.95, z: 3.25, r: 0.42 }, { x: 2.15, z: 3.3, r: 0.34 }];

/** O poço, para a câmera saber que o personagem chegou perto. */
const POOL = { x: 3.3, z: -4 };
/** Enquadramentos: zoom, e quanto a câmera olha para o fundo e para o alto a partir do personagem. */
const SHOTS = { perto: { zoom: 205, up: 0, lift: 0 }, poço: { zoom: 100, up: 2.6, lift: 2.8 }, inteira: { zoom: 46, up: 0, lift: 0 } };
/** Meio da queda, para o enquadramento que a mostra do poço à neve. */
const WHOLE = new Vector3(2.9, 12.3, -4.7);
/** O mesmo rio em cima do platô, até a beira. */
const UPPER: Bed = [[-3.6, -15.5, 1.1, 1], [-2.4, -12.8, 1.2, 1], [-1.2, -10.8, 1.4, 1], [-0.1, -9, 1.8, 1], [0.8, -7.4, 2.2, 1.1]];

/** Pinheiros da encosta e do alto: largura e frente a partir da queda, altura, e se têm neve. */
const PINES: readonly (readonly [u: number, out: number, size: number, snow: boolean])[] = [
  [-5.5, -2.7, 2.6, false], [-6.6, -3.3, 3.2, false], [-8.3, -4.4, 3, false], [-10.6, -5.9, 3.6, false], [-13.4, -7.4, 3.2, false], [5.6, -2.5, 2.9, false], [7, -3.4, 2.6, false], [9, -4.6, 3.3, false], [12, -6.3, 3, false],
  [-3.7, -1.3, 2, true], [-4.7, -3.7, 2.7, true], [-3.6, -4.6, 2.3, true], [-6.9, -5.9, 2.9, true], [-5.7, -7.4, 2.4, true], [-9.4, -8.2, 3, true], [-7.8, -9.6, 2.6, true], [-12.6, -9.9, 2.8, true],
  [3.8, -1.5, 2.3, true], [4.9, -3.9, 2.9, true], [3.9, -5.7, 2.4, true], [7.2, -6, 2.7, true], [6, -8, 3, true], [9.8, -8, 2.5, true], [12.4, -9.6, 3, true], [8.4, -10, 2.6, true],
];

/** Paredão ao fundo, com a queda virada para a câmera. */
/** A água vai para a grade fina, a mesma da queda: a margem fica em degraus menores. */
export const waterLayer = (_mesh: Mesh, source: { name: string }) : LayerName => (/^(agua|lago)$/.test(source.name) ? 'detail' : 'scenery');
/** A queda e a montanha dela. `at` a põe em outro lugar do mundo, com tudo em volta. */
/** Como a queda entra na engine. */
export const FALL_LOOK: AddOptions = { material: (_mesh, source) => source.name, layer: (_mesh, source) => (/^(rocha|agua)/.test(source.name) ? 'detail' : 'scenery'), castShadow: (mesh) => (mesh.material as { name: string }).name === 'rocha' };
export const createFall = ([ax, az]: readonly [x: number, z: number] = PLACES.fall) => { const dx = ax - PLACES.fall[0], dz = az - PLACES.fall[1], move = (all: readonly (readonly [number, number])[]) => all.map(([x, z]) => [x + dx, z + dz] as const); return waterfall({
  at: [ax, az], turn: Math.PI / 4,
  left: move([[-13, -12.5], [-5.5, -8.2], [-2.6, -5.7], [-0.7, -4.7]]), right: move([[4.8, -8.5], [6.6, -9.1], [9.2, -9.8], [14, -11], [30, -14]]),
  bed: UPPER.map(([x, z, half, speed]) => [x + dx, z + dz, half, speed] as const), height: 18, width: 5, bank: 3,
  // Quanto mais alto, mais frio: floresta no pé, encosta no meio e neve em cima.
  terraces: [
    { height: 8.5, ground: 'grama-fria', rock: 'rocha-alta', rim: [[-21, -9], [-15, -6.4], [-10.4, -4.2], [-7, -2.2], [-4.4, -1.3]] },
    { height: 8.5, ground: 'grama-fria', rock: 'rocha-alta', rim: [[4.4, -1.2], [7.2, -2], [10.4, -4], [15, -6.4], [21, -9]] },
  ],
  top: { ground: 'neve', rock: 'rocha-alta', left: [[-21, -10.6], [-15, -8], [-10.4, -5.8], [-7, -3.9], [-5, -2.4], [-4.3, -0.3]], right: [[4.3, -0.1], [5, -2.2], [7.2, -3.7], [10.4, -5.6], [15, -7.9], [21, -10.6]] },
}); };

/** Os pinheiros da encosta, com neve nos do alto, já no lugar. */
export const slopeWoods = (fall: ReturnType<typeof createFall>): Object3D[] => PINES.map(([u, out, size, snow], i) => {
  const tree = snow ? snowyPine(61 + i * 3, size) : pine(61 + i * 3, size), { x, z } = fall.place(u, 0, out);
  tree.position.set(x, fall.level(x, z), z);
  return tree;
});

/** Vegetação e pedras: posição no chão (x, z) e giro. Ficam fora do caminho do percurso. */
export function garden(): Object3D[] {
  const at = (object: Object3D, x: number, z: number, turn = 0) => {
    object.position.set(x, 0, z);
    object.rotation.y = turn;
    return object;
  };
  const float = (object: Object3D, x: number, z: number) => object.translateX(x).translateY(LEVEL).translateZ(z);
  return [
    at(reeds(3), 0.42, 2.36), at(reeds(5, 0.6, 3), 3.05, 3.75), float(lilies(2), 0.95, 3.25), float(lilies(7, 3, 0.3), 2.15, 3.3),
    at(tree(3, 3.2), -5.6, -0.7), at(tree(5, 3), -1, -3.7), at(tree(8, 2.8), 8.2, -1.9), at(tree(11, 2.9), -5.4, 2.6),
    at(rocks(4, 0.6), ROCK.x, ROCK.z, 0.4), at(rocks(9, 0.5, 1), -1.2, 4), at(rocks(21, 0.32), 5.3, 1.5, 1),
    at(bush(7, 0.46, true), -0.75, 2.75), at(bush(2, 0.42), -0.05, -1.75), at(bush(13, 0.5), 5.7, 3, 2),
    at(grass(1), 3.1, 1.95), at(grass(2, 0.42, 12), 0.15, 4.2), at(grass(5, 0.28, 7), 2.75, 4.05), at(grass(3), -1.05, 0.65), at(grass(4, 0.3), 0.85, -1.15),
    at(rocks(33, 0.4), 4.6, 5.3, 2), at(bush(19, 0.44), 1.1, 8.0, 1), at(grass(6), 0.9, 6.0), at(grass(8, 0.3), -1.2, 7.5), at(grass(9), 3.2, 5.9),
    at(flowers(1, 'branca', 11, 0.9), 4, 6.7), at(flowers(2, 'amarela', 8, 0.6), -3.6, 2.4), at(flowers(3, 'roxa', 8, 0.6), 4.7, 3.9), at(flowers(4, 'amarela', 10, 0.8), -0.4, 8.8),
    at(flowers(5, 'branca', 7, 0.5), 0.75, -2.35), at(flowers(6, 'roxa', 7, 0.5), -3.7, 5.2), at(flowers(7, 'branca', 6, 0.45), 6.3, 2.2),
    at(pebbles(1), -0.5, 1.2), at(pebbles(2, 7, 0.6), 0.6, 0.2), at(pebbles(3, 8, 0.8), 2.9, 1.3), at(pebbles(4, 9, 0.9), -1.9, 4.9), at(pebbles(5, 7, 0.7), -1.5, 0.4), at(pebbles(6, 6, 0.6), 5.4, 0.9),
  ];
}

/** Mata em volta: poucos modelos repetidos com giro e tamanho diferentes, para dar fundo à vista ampla. */
export function forest(): Object3D[] {
  const kinds = [pine(31, 4.2), tree(37, 3.9, 3), pine(43, 3.7), tree(47, 3.4, 3)];
  const spots: readonly (readonly [x: number, z: number, kind: number, size: number])[] = [
    [-6.6, -3.2, 0, 1], [-5.6, -5.6, 1, 1.05], [-4.5, -6.3, 2, 1.1], [6, -10.8, 2, 1], [5.6, -7.6, 0, 1.12],
    [9.4, -7.2, 1, 1], [9.9, -4.6, 2, 1.1], [9.6, -1.4, 0, 1], [-7.9, -0.9, 2, 1.1], [-7.4, 1.6, 3, 1.05], [-7.2, 4, 0, 0.95], [-5.6, 6, 1, 0.95],
    [8.6, 1.6, 3, 1], [-8.4, -5.4, 0, 1.15], [-6.2, -8.4, 2, 1.2], [8, -11, 0, 1.2], [10.4, -6.4, 0, 1.15], [11.4, -3, 1, 1.05],
    [-4.6, 8.4, 3, 1], [-10, -2, 1, 1.1], [-9.8, 1.4, 0, 1.1], [-9.4, 4.6, 2, 1.1],
  ];
  return spots.map(([x, z, kind, size], i) => {
    const object = kinds[kind]!.clone();
    object.position.set(x, 0, z);
    object.rotation.y = i * 2.4;
    object.scale.setScalar(size);
    return object;
  });
}

export async function createDemoScene(canvas: HTMLCanvasElement, width: number, height: number, cell: CellSize = DEFAULT_CELL, build: Build = 'atual'): Promise<DemoScene> {
  const engine = new AsciiEngine({ canvas, width, height, cell });
  engine.fine = fine;
  engine.materials.adapt = denser;
  const m = engine.materials;

  for (const [name, def] of Object.entries({ ...CAST_MATERIALS, ...GROUND_MATERIALS, ...RIVER_MATERIALS, ...BUILDING_MATERIALS, ...NATURE_MATERIALS, ...LAMP_MATERIALS, ...MAGIC_MATERIALS, ...WATERFALL_MATERIALS, ...HIGHLAND_MATERIALS, ...LEAF_MATERIALS, ...ARENA_MATERIALS })) m.define(name, def);

  const model = await loadModel();

  m.define('vagalume', { glyphs: '@0*', color: '#c8ff8a', ink: [0.9, 1], variety: 0, contour: 0, glow: 2.5 });

  const byName = (_mesh: Mesh, src: { name: string }) => src.name;
  const fall = createFall(), way = waterway({ x: 1.45, z: 3.15, radiusX: 1.5, radiusZ: 0.98 }, RIVER, fall.foam);
  engine.add(groundWithWater(way, [
    // Da porta à clareira, e dela para fora do mapa pelos dois lados.
    { material: 'terra', seed: 3, points: [[-2.4, -1.0, 0.5], [-1.9, 0.0, 0.42], [-0.6, 0.85, 0.6], [1.2, 0.95, 0.72], [2.9, 0.55, 0.62], [3.7, -0.9, 0.5], [5.6, -2.3, 0.42], [9, -3.4, 0.45], [16, -5, 0.5]] },
    { material: 'terra', seed: 8, points: [[-0.6, 0.8, 0.4], [-1.5, 2.1, 0.42], [-2.2, 4, 0.4], ...PATH] },
    { material: 'laje', seed: 5, points: [[-2.4, -1.15, 0.62], [-2.35, -0.6, 0.6], [-2.05, -0.05, 0.42]] },
  ]), { material: byName, castShadow: false, layer: waterLayer });
  // O corpo da queda vai para a grade fina; as gotas são glifos soltos, que não têm grade.
  engine.add(fall.object, FALL_LOOK);
  engine.scene.add(snowfall(fall.place, { y: fall.height, spread: 11, depth: 11 }));
  engine.add(riverStones(STONES), { material: 'pedra-rio' });
  engine.add(gravel(way, { x: [-0.6, 8], z: [-5.4, 13] }), { material: 'cascalho', layer: 'detail', castShadow: false });
  // Ciscos onde há corrente; as linhas de espuma atravessam também o lago.
  engine.scene.add(drift(RIVER, { from: 0.6, to: 2.4, lanes: 5 }), drift(RIVER, { from: 2.2, to: 7.4, lanes: 2 }), drift(RIVER, { from: 9.4, to: 13, lanes: 2 }));
  engine.scene.add(...foamLines(RIVER, { from: 0.9, to: 13, stones: [...STONES, ...LILIES] }), ...stoneFoam(STONES));
  const crossing = bridge();
  crossing.position.set(PLACES.bridge[0], 0, PLACES.bridge[1]);
  crossing.rotation.y = 0.62;
  engine.add(crossing, { material: byName, layer: buildingLayer, castShadow: buildingCastsShadow });
  const lamps: LightSource[] = [];
  const stand = (source: LightSource, x: number, z: number, turn = 0) => {
    source.object.position.set(x, 0, z);
    source.object.rotation.y = turn;
    engine.add(source.object, { layer: 'detail', material: byName, castShadow: castsShadow });
    engine.contact(source.object, 0.17);
    lamps.push(source);
  };
  stand(lamp(1.5, 'vidro-quente', '#ffb066'), ...PLACES.lamps[0]);
  stand(lamp(1.65, 'vidro-frio', '#5cc4ff'), ...PLACES.lamps[1], Math.PI);
  PLACES.braziers.forEach(([x, z], i) => stand(brazier(i + 1), x, z));
  stand(crystal(2), ...PLACES.crystal);
  // Menor que uma célula e meia de altura, ele piscaria ao passar entre duas células.
  const firefly = new Mesh(new IcosahedronGeometry(0.08, 1), new MeshBasicMaterial());
  const glow = new PointLight('#b8ff70', 1.1, 2.4, 1.4);
  firefly.add(glow);
  engine.add(firefly, { material: 'vagalume', castShadow: false });

  const cottage = house();
  // Galpão: os mesmos módulos em outra proporção, de tábuas e sem chaminé.
  const shed = house({
    width: 2.5, length: 2.2, walls: 1.95, roof: 0.95, base: 0.22, skin: 'tabua-velha', chimney: false, shutters: false,
    front: [{ kind: 'door', x: -0.1, width: 1.15, bottom: 0.08, height: 1.6 }], side: [{ kind: 'window', x: 0, width: 0.5, bottom: 1.05, height: 0.45 }],
  });
  shed.object.remove(shed.light);
  const yard = [fence([[-4.6, 1.1], [-4.8, 3.2], [-5.4, 5.6]]), fence([[4.9, 1.9], [6.4, 0.7], [7.3, -1.0]])];
  for (const [object, x, z] of [[cottage.object, ...PLACES.house], [shed.object, ...PLACES.shed], [well(), ...PLACES.well], [barrel(), -1.95, -0.6], [barrel(0.6, 0.21), 6.4, -4.85], [woodpile(), -0.66, -3.05],
    ...yard.map((f) => [f, 0, 0] as const)] as const) {
    object.position.set(x, 0, z);
    engine.add(object, { material: byName, layer: buildingLayer, castShadow: buildingCastsShadow });
  }

  // Do barranco para cima a mata é outra: só pinheiros.
  const woods = forest().filter((o) => fall.level(o.position.x, o.position.z) < 4);
  for (const o of woods) o.position.y = fall.level(o.position.x, o.position.z);
  woods.push(...slopeWoods(fall));
  // No fim da trilha, a arena.
  const ruin = arena();
  engine.add(ruin.object, { material: byName });
  engine.add(ruin.inlay, { material: byName, layer: 'detail', castShadow: false }).position.copy(ruin.object.position);
  engine.add(ruin.arch, { material: byName, layer: 'detail', castShadow: false }).position.copy(ruin.object.position);
  for (const stone of ruin.stones) engine.add(stone.object, { material: byName, layer: (_mesh, source) => (/^inciso/.test(source.name) ? 'detail' : 'scenery') });
  for (const f of ruin.fires) {
    engine.add(f.object, { layer: 'detail', material: byName, castShadow: castsShadow });
    engine.contact(f.object, 0.17);
    lamps.push(f);
  }
  const plants = [...garden(), ...woods, ...ruin.plants];
  for (const object of plants) engine.add(object, { material: byName, layer: natureLayer });
  const leaves = fallingLeaves(plants, { floor: fall.level, water: way });
  engine.add(leaves.object, { layer: 'detail', material: byName, castShadow: false });

  const hero = reaper(model, build), own = hero.model, humanoid = hero.root, cloak = hero.dressed;
  engine.add(humanoid, { layer: 'character', material: byName });
  // Os pés tocam o chão e o corpo tapa parte do céu.
  for (const leg of HUMANOID_LEGS) engine.contact(humanoid.getObjectByName(leg.toe)!, 0.1);
  engine.contact(humanoid, 0.42, 0.5);
  const clip = (name: string) => clipOf(own, name);
  const animator = new WalkAnimator(humanoid, { idle: clip('Idle_Loop'), walk: clip('Walk_Loop'), run: clip('Sprint_Loop'), legs: HUMANOID_LEGS, torso: HUMANOID_TORSO });
  const walker = new Walker(animator.naturalSpeed);

  // A tocha vai na mão esquerda: acompanha o osso, e o clipe levanta só o braço.
  const carried = torch(5);
  engine.add(carried.object, { layer: 'character', material: byName, castShadow: false });
  holdInHand(humanoid, carried.object);
  const arm = animator.addOverlay(clip('Idle_Torch_Loop'), TORCH_ARM, 0);
  const carry = animator.addOverlay(hero.moves.carry, 'DEF-shoulderR');

  // Três papéis: o sol modela e faz sombra, o céu dá o piso de luz, e o preenchimento, fraco e sem
  // sombra, separa as faces que o sol não alcança. Lampiões e braseiros são as luzes locais.
  const sun = new DirectionalLight(), sky = new HemisphereLight(), fill = new DirectionalLight();
  sun.position.set(-3, 6, 4.5);
  fill.position.set(5, 1.6, -0.6);
  engine.scene.add(sun, fill, sky);
  let mood: Mood = CLEAR;
  const setMood = (change: Partial<Mood>) => {
    mood = { ...mood, ...change };
    // Sol ou lua desenham a forma; o céu, frio, segura a leitura na sombra; as lâmpadas só marcam lugares.
    sun.color.set(mood.night ? '#9db8f0' : '#ffe9c8');
    sun.intensity = mood.night ? 0.46 : 1.65;
    sun.castShadow = mood.shadows;
    sky.color.set(mood.night ? '#5574b8' : '#86a4d8');
    sky.groundColor.set(mood.night ? '#2a3048' : '#5c5244');
    sky.intensity = mood.night ? 0.28 : 0.82;
    fill.color.set(mood.night ? '#5a78c8' : '#b4c4e6');
    fill.intensity = mood.night ? 0.14 : 0.42;
    for (const l of lamps) l.set(mood.lamps);
    cottage.set(mood.lamps);
    shed.set(mood.lamps);
    carried.object.visible = mood.torch;
    arm.weight = mood.torch ? 1 : 0;
    hero.weapon.light.visible = mood.moon;
    firefly.visible = mood.lamps;
    engine.weather.fog.density = mood.fog ? 1.1 : 0;
    engine.weather.rain.amount = mood.rain ? 0.8 : 0;
  };
  Object.assign(engine.weather.fog, { height: 0.4, patches: 1 });
  setMood(mood);
  const clock = (t: number) => {
    engine.weather.time = t;
    for (const l of lamps) l.burn(t);
    cottage.smoke(t);
    carried.burn(t);
    firefly.position.set(1.35 + Math.cos(t * 0.5) * 1.1, 0.55 + Math.sin(t * 1.3) * 0.12, 3.1 + Math.sin(t * 0.5) * 0.7);
  };

  engine.camera.pixelsPerUnit = 205;
  const home = { x: 0.05, y: 1.0, z: -0.15 };
  engine.camera.target.set(home.x, home.y, home.z);

  const ground = { y: 0 };
  const place = () => {
    humanoid.position.set(walker.x, ground.y, walker.z);
    humanoid.rotation.y = walker.heading;
  };
  // Limite do mapa: não se anda sobre a água, fora da ponte, nem dentro do paredão.
  const onBridge = (x: number, z: number) => {
    const p = crossing.worldToLocal(new Vector3(x, 0, z));
    return Math.abs(p.x) < 1.15 && Math.abs(p.z) < 0.36;
  };
  const blocked = (x: number, z: number) => (way.shore(x, z) < 0.1 && !onBridge(x, z)) || [0, 1, 2, 3, 4, 5].some((i) => fall.level(x + Math.cos(i * 1.05) * 0.5, z + Math.sin(i * 1.05) * 0.5) > 0);
  const advance = (dt: number) => {
    place();
    animator.update(dt);
    cloak.update(dt);
    leaves.update(dt, walker.x, walker.z, walker.speed);
    clock(engine.weather.time + dt);
  };
  const step = (dt: number, order: RouteStep) => {
    const { x, z } = walker;
    walker.update(dt, order.want, order.walk);
    if (blocked(walker.x, walker.z) && !blocked(x, z)) {
      // Encostou: segue pelo lado que estiver livre.
      if (!blocked(walker.x, z)) walker.z = z;
      else if (!blocked(x, walker.z)) walker.x = x;
      else { walker.x = x; walker.z = z; }
    }
    advance(dt);
  };
  /** Pose parada e capa em repouso, onde o personagem está agora. */
  const settle = () => { animator.reset(); cloak.reset(); leaves.reset(); };
  const restart = () => {
    shot = 'perto';
    moving = 1;
    walker.place(0, 0, 0.55);
    place();
    settle();
    played = 0;
    clock(0);
  };
  let played = 0, whole = false, shot: keyof typeof SHOTS = 'perto', moving = 1, from = { zoom: SHOTS.perto.zoom, at: engine.camera.target.clone() };
  restart();

  return {
    engine, model, hero, humanoid, animator, carry, walker, ground, sun, sky, fill, firefly, arena: ruin, step, advance, settle, restart, setMood,
    get mood() { return mood; },
    wait: (dt) => clock(engine.weather.time + dt),
    playRoute(t) {
      const frame = Math.round(t * 60);
      if (frame < played) restart();
      for (; played < frame; played++) step(1 / 60, routeAt((played / 60) % ROUTE_SECONDS));
    },
    set wholeFall(on: boolean) { whole = on; },
    follow(dt) {
      // Perto do poço a câmera abre e sobe. A passagem dura um segundo, e não a caminhada inteira: a cada mudança de zoom
      // todos os glifos mudam.
      const away = Math.hypot(walker.x - POOL.x, walker.z - POOL.z), { camera } = engine, { target } = camera;
      const next = whole ? 'inteira' : away < (shot === 'poço' ? 4.4 : 3.6) ? 'poço' : 'perto';
      if (next !== shot) { shot = next; moving = 0; from = { zoom: camera.pixelsPerUnit, at: target.clone() }; }
      const { zoom, up, lift } = SHOTS[shot], goal = shot === 'inteira' ? WHOLE : camera.groundDirection(0, 1).multiplyScalar(up).add(new Vector3(walker.x, home.y - 0.1 + lift, walker.z));
      moving = Math.min(1, moving + dt / 1.1);
      const k = MathUtils.smoothstep(moving, 0, 1);
      if (moving < 1) target.lerpVectors(from.at, goal, k); else target.lerp(goal, 1 - Math.exp(-dt * 6));
      camera.pixelsPerUnit = Math.round(MathUtils.lerp(from.zoom, zoom, k));
    },
    walkCamera(t) {
      const a = (t / 10) * Math.PI * 2;
      engine.camera.target.set(home.x + Math.sin(a) * 1.7, home.y, home.z + Math.sin(a * 2) * 0.9);
    },
    hideBehindRock(on) {
      walker.place(on ? ROCK.x - 0.7 : 0, on ? ROCK.z - 0.7 : 0, 0.55);
      place();
      settle();
    },
  };
}
