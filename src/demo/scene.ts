import { DirectionalLight, HemisphereLight, IcosahedronGeometry, Mesh, MeshBasicMaterial, type Object3D, PointLight } from 'three';
import { type GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { AsciiEngine, type CellSize, DEFAULT_CELL, WalkAnimator } from '../engine';
import { HUMANOID_LEGS } from './humanoid';
import { groundWithPond, lamp } from './props';
import { ROUTE_SECONDS, routeAt, type RouteStep, Walker } from './walker';
import humanoidUrl from '../../assets/models/humanoide.glb?url';
import rockUrl from '../../assets/models/pedra.glb?url';
import treeUrl from '../../assets/models/arvore.glb?url';

export interface CellOption { key: string; label: string; cell: CellSize }

/** Os três tamanhos comparados na Etapa 1; o M foi o escolhido. A célula do personagem é sempre a metade. */
export const CELL_OPTIONS: readonly CellOption[] = [
  { key: 'p', label: 'P', cell: { width: 10, height: 16 } },
  { key: 'm', label: 'M', cell: DEFAULT_CELL },
  { key: 'g', label: 'G', cell: { width: 16, height: 26 } },
];

/** Cada parte do clima e da luz, ligada ou não. */
export interface Mood { night: boolean; lamps: boolean; shadows: boolean; fog: boolean; rain: boolean }
/** A cena das Etapas 1 e 2: dia limpo, uma luz, sem sombra. */
export const CLEAR: Readonly<Mood> = { night: false, lamps: false, shadows: false, fog: false, rain: false };
export const FULL: Readonly<Mood> = { night: true, lamps: true, shadows: true, fog: true, rain: true };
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
  m.define('chao', { glyphs: ' .`:~"+*=x', color: '#7a7261', ink: [0.1, 0.55], gamma: 2.6, variety: 1, contour: 0, detail: { size: [1.1, 1.1, 1.1], strength: 0.6 } });
  m.define('pedra', { glyphs: '8@%&#0S$B9653ZXox=+:;', color: '#a4a7ad', ink: [0.24, 0.95], variety: 0.9, detail: { size: [0.3, 0.3, 0.3], strength: 0.22 } });
  m.define('tronco', { glyphs: '8%&#HMWN$E3IJ!][}{i:;', color: '#8a6647', ink: [0.26, 0.9], variety: 0.8, detail: { size: [0.1, 0.9, 0.1], strength: 0.45 } });
  m.define('folha', { glyphs: '&%@8#S$GQ693CaeoscvY*+~^:;', color: '#6f9a54', ink: [0.2, 0.92], variety: 1, crease: 0, detail: { size: [0.24, 0.24, 0.24], strength: 0.5 } });
  m.define('corpo', { glyphs: '@8%&#0S$B96MWRX5Zaeoxs=+:', color: '#e8dcc6', ink: [0.45, 1], variety: 0.35 });
  m.define('juntas', { glyphs: '@8%&#0S$B96MWRX5Zaeoxs=+:', color: '#a08a72', ink: [0.4, 0.95], variety: 0.35 });

  const [human, rock, tree] = await Promise.all([humanoidUrl, rockUrl, treeUrl].map(loadModel));

  m.define('margem', { glyphs: ' .:;i=+x', color: '#6d5f4c', ink: [0.12, 0.62], variety: 0.8, contour: 1.1, detail: { size: [0.25, 0.25, 0.25], strength: 0.4 } });
  m.define('agua', { glyphs: ' .`:~"^+=*', color: '#3a83a6', ink: [0.16, 1], gamma: 1.3, variety: 0.35, contour: 0.9, water: { waves: 1, shine: 70 } });
  m.define('poste', { glyphs: '8%&#HMWN3IJ!][i:;', color: '#54504c', ink: [0.25, 0.9], variety: 0.4 });
  m.define('vidro-quente', { glyphs: '@8%&#0', color: '#ffb35c', ink: [0.8, 1], variety: 0.4, glow: 2.5 });
  m.define('vidro-frio', { glyphs: '@8%&#0', color: '#6fd3ff', ink: [0.8, 1], variety: 0.4, glow: 2.5 });
  m.define('vidro-apagado', { glyphs: 'oxs=+:', color: '#8d9299', ink: [0.25, 0.9], variety: 0.2 });
  m.define('vagalume', { glyphs: '@0*', color: '#c8ff8a', ink: [0.9, 1], variety: 0, contour: 0, glow: 2.5 });

  const byName = (_mesh: Mesh, src: { name: string }) => src.name;
  engine.add(groundWithPond(1.45, 3.15, 1.5, 0.98), { material: byName, castShadow: false });
  const lamps = [
    { at: [-0.75, 1.35], ...lamp(1.15, 'vidro-quente', '#ffa552', 3.4, 4.2) },
    { at: [3.55, 0.75], ...lamp(1.35, 'vidro-frio', '#5cc4ff', 3.4, 4.2) },
  ];
  for (const l of lamps) {
    l.object.position.set(l.at[0]!, 0, l.at[1]!);
    engine.add(l.object, { material: byName });
  }
  // Menor que uma célula e meia de altura, ele piscaria ao passar entre duas células.
  const firefly = new Mesh(new IcosahedronGeometry(0.08, 1), new MeshBasicMaterial());
  const glow = new PointLight('#b8ff70', 1.1, 2.4, 1.4);
  firefly.add(glow);
  engine.add(firefly, { material: 'vagalume', castShadow: false });

  rock!.scene.scale.setScalar(1.7);
  rock!.scene.position.set(1.75, 0, -0.55);
  rock!.scene.rotation.y = 0.5;
  engine.add(rock!.scene, { material: 'pedra' });

  tree!.scene.scale.setScalar(2.5);
  tree!.scene.position.set(-1.7, 0, 0.1);
  engine.add(tree!.scene, { material: (_mesh, src) => (src.name === 'woodBark' ? 'tronco' : 'folha') });

  const humanoid = human!.scene;
  engine.add(humanoid, { layer: 'character', material: (_mesh, src) => (src.name === 'M_Joints' ? 'juntas' : 'corpo') });
  const clip = (name: string) => human!.animations.find((a) => a.name === name)!;
  const animator = new WalkAnimator(humanoid, { idle: clip('Idle_Loop'), walk: clip('Walk_Loop'), legs: HUMANOID_LEGS });
  const walker = new Walker(animator.naturalSpeed);

  const sun = new DirectionalLight(), sky = new HemisphereLight();
  sun.position.set(-3, 6, 4.5);
  engine.scene.add(sun, sky);
  let mood: Mood = CLEAR;
  const setMood = (change: Partial<Mood>) => {
    mood = { ...mood, ...change };
    sun.color.set(mood.night ? '#a9bfe8' : '#fff3df');
    sun.intensity = mood.night ? 1.25 : 1.7;
    sun.castShadow = mood.shadows;
    sky.color.set(mood.night ? '#5f76a8' : '#8fa3c4');
    sky.groundColor.set(mood.night ? '#262a38' : '#3a332c');
    sky.intensity = mood.night ? 0.2 : 0.42;
    for (const l of lamps) l.set(mood.lamps);
    firefly.visible = mood.lamps;
    engine.weather.fog.density = mood.fog ? 1.1 : 0;
    engine.weather.rain.amount = mood.rain ? 0.8 : 0;
  };
  Object.assign(engine.weather.fog, { height: 0.4, patches: 1 });
  setMood(mood);
  const clock = (t: number) => {
    engine.weather.time = t;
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
      walker.place(on ? -2.75 : 0, on ? -2.05 : 0, 0.55);
      place();
      animator.reset();
    },
  };
}
