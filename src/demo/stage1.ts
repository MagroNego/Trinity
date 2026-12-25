import { DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial, PlaneGeometry, AnimationMixer, type Object3D } from 'three';
import { type GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { AsciiEngine, type CellSize, DEFAULT_CELL } from '../engine';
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

export interface Stage1 {
  engine: AsciiEngine;
  humanoid: Object3D;
  /** Posiciona a câmera num percurso fechado e determinístico; t em segundos. */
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

export async function createStage1(canvas: HTMLCanvasElement, width: number, height: number, cell: CellSize): Promise<Stage1> {
  const engine = new AsciiEngine({ canvas, width, height, cell });
  const m = engine.materials;
  m.define('chao', { glyphs: ' .`:~"+*=x', color: '#7a7261', ink: [0.1, 0.5], gamma: 2.6, variety: 1, contour: 0, detail: { size: [1.1, 1.1, 1.1], strength: 0.9 } });
  m.define('pedra', { glyphs: '8@%&#0S$B9653ZXox=+:;', color: '#a4a7ad', ink: [0.24, 0.95], variety: 0.9, detail: { size: [0.3, 0.3, 0.3], strength: 0.22 } });
  m.define('tronco', { glyphs: '8%&#HMWN$E3IJ!][}{i:;', color: '#8a6647', ink: [0.26, 0.9], variety: 0.8, detail: { size: [0.1, 0.9, 0.1], strength: 0.45 } });
  m.define('folha', { glyphs: '&%@8#S$GQ693CaeoscvY*+~^:;', color: '#6f9a54', ink: [0.2, 0.92], variety: 1, crease: 0, detail: { size: [0.24, 0.24, 0.24], strength: 0.5 } });
  m.define('corpo', { glyphs: '@8%&#0S$B96MWRX5Zaeoxs=+:', color: '#e8dcc6', ink: [0.45, 1], variety: 0.35 });
  m.define('juntas', { glyphs: '@8%&#0S$B96MWRX5Zaeoxs=+:', color: '#a08a72', ink: [0.4, 0.95], variety: 0.35 });

  const [human, rock, tree] = await Promise.all([humanoidUrl, rockUrl, treeUrl].map(loadModel));

  const ground = new Mesh(new PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new MeshBasicMaterial());
  engine.add(ground, { material: 'chao' });

  rock!.scene.scale.setScalar(1.7);
  rock!.scene.position.set(1.75, 0, -0.55);
  rock!.scene.rotation.y = 0.5;
  engine.add(rock!.scene, { material: 'pedra' });

  tree!.scene.scale.setScalar(2.5);
  tree!.scene.position.set(-1.7, 0, 0.1);
  engine.add(tree!.scene, { material: (_mesh, src) => (src.name === 'woodBark' ? 'tronco' : 'folha') });

  const humanoid = human!.scene;
  humanoid.rotation.y = 0.55;
  engine.add(humanoid, { layer: 'character', material: (_mesh, src) => (src.name === 'M_Joints' ? 'juntas' : 'corpo') });
  // Etapa 1: parado. Só fixa a pose de repouso, em vez da pose em T do arquivo.
  const mixer = new AnimationMixer(humanoid);
  mixer.clipAction(human!.animations.find((a) => a.name === 'Idle_Loop')!).play();
  mixer.setTime(0);

  const sun = new DirectionalLight('#fff3df', 1.7);
  sun.position.set(-3, 6, 4.5);
  engine.scene.add(sun, new HemisphereLight('#8fa3c4', '#3a332c', 0.42));

  engine.camera.pixelsPerUnit = 205;
  const home = { x: 0.05, y: 1.0, z: -0.15 };
  engine.camera.target.set(home.x, home.y, home.z);

  return {
    engine,
    humanoid,
    walkCamera(t) {
      const a = (t / 10) * Math.PI * 2;
      engine.camera.target.set(home.x + Math.sin(a) * 1.7, home.y, home.z + Math.sin(a * 2) * 0.9);
    },
    hideBehindTree(on) { humanoid.position.set(on ? -2.75 : 0, 0, on ? -2.05 : 0); },
  };
}
