import { DirectionalLight, HemisphereLight, IcosahedronGeometry, Mesh, MeshBasicMaterial, type Object3D, PointLight } from 'three';
import { type GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { AsciiEngine, type CellSize, DEFAULT_CELL, WalkAnimator } from '../engine';
import { holdInHand, HUMANOID_LEGS, TORCH_ARM } from '../models/humanoid';
import { castsShadow, lamp, LAMP_MATERIALS, type LightSource, torch } from '../models/lamps';
import { bush, grass, NATURE_MATERIALS, pine, rocks, tree } from '../models/nature';
import { GROUND_MATERIALS, groundWithPond } from './props';
import { ROUTE_SECONDS, routeAt, type RouteStep, Walker } from './walker';
import humanoidUrl from '../../assets/models/humanoide.glb?url';

export interface CellOption { key: string; label: string; cell: CellSize }

/** Os três tamanhos comparados na Etapa 1; o M foi o escolhido. A célula do personagem é sempre a metade. */
export const CELL_OPTIONS: readonly CellOption[] = [
  { key: 'p', label: 'P', cell: { width: 10, height: 16 } },
  { key: 'm', label: 'M', cell: DEFAULT_CELL },
  { key: 'g', label: 'G', cell: { width: 16, height: 26 } },
];

/** Cada parte do clima e da luz, ligada ou não. */
export interface Mood { night: boolean; lamps: boolean; torch: boolean; shadows: boolean; fog: boolean; rain: boolean }
/** A cena das Etapas 1 e 2: dia limpo, uma luz, sem sombra. */
export const CLEAR: Readonly<Mood> = { night: false, lamps: false, torch: false, shadows: false, fog: false, rain: false };
export const FULL: Readonly<Mood> = { night: true, lamps: true, torch: true, shadows: true, fog: true, rain: true };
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
  humanoid: Object3D;
  animator: WalkAnimator;
  walker: Walker;
  /** Move o personagem um passo de tempo. */
  step(dt: number, order: RouteStep): void;
  /** Passa o tempo do mundo (fogo, água, vento) sem mexer no personagem. */
  wait(dt: number): void;
  /** Volta o personagem ao ponto de partida, parado. */
  restart(): void;
  /** Roda o percurso de demonstração do início até `t`, sempre em passos de 1/60 s. */
  playRoute(t: number): void;
  /** Põe a câmera no personagem. `dt` infinito encaixa na hora. */
  follow(dt: number): void;
  /** Personagem parado; câmera num percurso fechado e determinístico, t em segundos. */
  walkCamera(t: number): void;
  /** Leva o humanoide para trás da árvore, para conferir a oclusão. */
  hideBehindTree(on: boolean): void;
}

/** Vegetação e pedras: posição no chão (x, z) e giro. Ficam fora do caminho do percurso. */
export function garden(): Object3D[] {
  const at = (object: Object3D, x: number, z: number, turn = 0) => {
    object.position.set(x, 0, z);
    object.rotation.y = turn;
    return object;
  };
  return [
    at(tree(3, 3.2), -1.7, 0.1), at(pine(5, 3.4), -0.5, -3.1), at(pine(8, 2.7), 4.4, -2.7), at(tree(11, 2.9), -3.6, 3.4),
    at(rocks(4, 0.6), 1.75, -0.5, 0.4), at(rocks(9, 0.5, 1), -1.2, 4), at(rocks(21, 0.32), 4.5, 1.9, 1),
    at(bush(7, 0.46, true), -0.75, 2.75), at(bush(2, 0.42), -0.05, -1.75), at(bush(13, 0.5), 4.1, 2.9, 2),
    at(grass(1), 3.15, 2.45), at(grass(2, 0.42, 12), 0.15, 4.2), at(grass(5, 0.28, 7), 2.75, 4.05), at(grass(3), -1.05, 0.65), at(grass(4, 0.3), 0.85, -1.15),
  ];
}

/** No demo de arquivo único o modelo vem embutido; decodificar aqui dispensa fetch em file://. */
function loadModel(url: string): Promise<GLTF> {
  const loader = new GLTFLoader();
  if (!url.startsWith('data:')) return loader.loadAsync(url);
  const bytes = Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0));
  return loader.parseAsync(bytes.buffer, '');
}

export async function createDemoScene(canvas: HTMLCanvasElement, width: number, height: number, cell: CellSize = DEFAULT_CELL): Promise<DemoScene> {
  const engine = new AsciiEngine({ canvas, width, height, cell });
  const m = engine.materials;
  m.define('corpo', { glyphs: '@8%&#0S$B96MWRX5Zaeoxs=+:', color: '#e8dcc6', ink: [0.45, 1], variety: 0.35 });
  m.define('juntas', { glyphs: '@8%&#0S$B96MWRX5Zaeoxs=+:', color: '#a08a72', ink: [0.4, 0.95], variety: 0.35 });

  for (const [name, def] of Object.entries({ ...GROUND_MATERIALS, ...NATURE_MATERIALS, ...LAMP_MATERIALS })) m.define(name, def);

  const human = await loadModel(humanoidUrl);

  m.define('vagalume', { glyphs: '@0*', color: '#c8ff8a', ink: [0.9, 1], variety: 0, contour: 0, glow: 2.5 });

  const byName = (_mesh: Mesh, src: { name: string }) => src.name;
  engine.add(groundWithPond(1.45, 3.15, 1.5, 0.98, [
    // Da porta à clareira, e dela para fora do mapa pelos dois lados.
    { material: 'terra', seed: 3, points: [[-2.4, -1.0, 0.5], [-1.9, 0.0, 0.42], [-0.6, 0.85, 0.6], [1.2, 0.95, 0.72], [2.9, 0.55, 0.62], [3.7, -0.9, 0.5], [5.6, -2.3, 0.42], [9, -3.4, 0.45], [16, -5, 0.5]] },
    { material: 'terra', seed: 8, points: [[-0.6, 0.8, 0.4], [-1.5, 2.1, 0.42], [-2.2, 4, 0.4], [-2.4, 7, 0.45], [-1.5, 14, 0.5]] },
    { material: 'laje', seed: 5, points: [[-2.4, -1.15, 0.62], [-2.35, -0.6, 0.6], [-2.05, -0.05, 0.42]] },
  ]), { material: byName, castShadow: false });
  const lamps: LightSource[] = [];
  const stand = (source: LightSource, x: number, z: number, turn = 0) => {
    source.object.position.set(x, 0, z);
    source.object.rotation.y = turn;
    engine.add(source.object, { layer: 'detail', material: byName, castShadow: castsShadow });
    engine.contact(source.object, 0.17);
    lamps.push(source);
  };
  stand(lamp(1.5, 'vidro-quente', '#ffb066'), -0.75, 1.35);
  stand(lamp(1.65, 'vidro-frio', '#5cc4ff'), 3.75, 0.6, Math.PI);
  stand(torch(1), -0.35, 3.75);
  stand(torch(2), 2.55, -2.2);
  stand(torch(3), -2.9, 1.7);
  stand(torch(4), 5.2, -0.7);
  // Menor que uma célula e meia de altura, ele piscaria ao passar entre duas células.
  const firefly = new Mesh(new IcosahedronGeometry(0.08, 1), new MeshBasicMaterial());
  const glow = new PointLight('#b8ff70', 1.1, 2.4, 1.4);
  firefly.add(glow);
  engine.add(firefly, { material: 'vagalume', castShadow: false });

  for (const object of garden()) engine.add(object, { material: byName });

  const humanoid = human.scene;
  engine.add(humanoid, { layer: 'character', material: (_mesh, src) => (src.name === 'M_Joints' ? 'juntas' : 'corpo') });
  // Os pés tocam o chão e o corpo tapa parte do céu.
  for (const leg of HUMANOID_LEGS) engine.contact(humanoid.getObjectByName(leg.toe)!, 0.1);
  engine.contact(humanoid, 0.3, 0.42);
  const clip = (name: string) => human.animations.find((a) => a.name === name)!;
  const animator = new WalkAnimator(humanoid, { idle: clip('Idle_Loop'), walk: clip('Walk_Loop'), legs: HUMANOID_LEGS });
  const walker = new Walker(animator.naturalSpeed);

  // A tocha da mão: acompanha o osso, e o clipe dela levanta só o braço.
  const carried = torch(5, { length: 0.46, grip: 0.16, thick: 0.7, intensity: 3.4, distance: 5 });
  engine.add(carried.object, { layer: 'character', material: byName, castShadow: false });
  holdInHand(humanoid, carried.object);
  const arm = animator.addOverlay(clip('Idle_Torch_Loop'), TORCH_ARM, 0);

  const sun = new DirectionalLight(), sky = new HemisphereLight();
  sun.position.set(-3, 6, 4.5);
  engine.scene.add(sun, sky);
  let mood: Mood = CLEAR;
  const setMood = (change: Partial<Mood>) => {
    mood = { ...mood, ...change };
    // Sol ou lua desenham a forma; o céu, frio, segura a leitura na sombra; as lâmpadas só marcam lugares.
    sun.color.set(mood.night ? '#9db8f0' : '#ffe9c8');
    sun.intensity = mood.night ? 0.62 : 1.65;
    sun.castShadow = mood.shadows;
    sky.color.set(mood.night ? '#5574b8' : '#86a4d8');
    sky.groundColor.set(mood.night ? '#2a3048' : '#4a4238');
    sky.intensity = mood.night ? 0.42 : 0.72;
    for (const l of lamps) l.set(mood.lamps);
    carried.object.visible = mood.torch;
    arm.weight = mood.torch ? 1 : 0;
    firefly.visible = mood.lamps;
    engine.weather.fog.density = mood.fog ? 1.1 : 0;
    engine.weather.rain.amount = mood.rain ? 0.8 : 0;
  };
  Object.assign(engine.weather.fog, { height: 0.4, patches: 1 });
  setMood(mood);
  const clock = (t: number) => {
    engine.weather.time = t;
    for (const l of lamps) l.burn(t);
    carried.burn(t);
    firefly.position.set(1.35 + Math.cos(t * 0.5) * 1.1, 0.55 + Math.sin(t * 1.3) * 0.12, 3.1 + Math.sin(t * 0.5) * 0.7);
  };

  engine.camera.pixelsPerUnit = 205;
  const home = { x: 0.05, y: 1.0, z: -0.15 };
  engine.camera.target.set(home.x, home.y, home.z);

  const place = () => {
    humanoid.position.set(walker.x, 0, walker.z);
    humanoid.rotation.y = walker.heading;
  };
  const step = (dt: number, order: RouteStep) => {
    walker.update(dt, order.want, order.walk);
    place();
    animator.update(dt);
    clock(engine.weather.time + dt);
  };
  const restart = () => {
    walker.place(0, 0, 0.55);
    place();
    animator.reset();
    played = 0;
    clock(0);
  };
  let played = 0;
  restart();

  return {
    engine, humanoid, animator, walker, step, restart, setMood,
    get mood() { return mood; },
    wait: (dt) => clock(engine.weather.time + dt),
    playRoute(t) {
      const frame = Math.round(t * 60);
      if (frame < played) restart();
      for (; played < frame; played++) step(1 / 60, routeAt((played / 60) % ROUTE_SECONDS));
    },
    follow(dt) {
      const k = 1 - Math.exp(-dt * 6), { target } = engine.camera;
      target.x += (walker.x - target.x) * k;
      target.z += (walker.z - target.z) * k;
      target.y = home.y - 0.1;
    },
    walkCamera(t) {
      const a = (t / 10) * Math.PI * 2;
      engine.camera.target.set(home.x + Math.sin(a) * 1.7, home.y, home.z + Math.sin(a * 2) * 0.9);
    },
    hideBehindTree(on) {
      walker.place(on ? -2.45 : 0, on ? -0.75 : 0, 0.55);
      place();
      animator.reset();
    },
  };
}
