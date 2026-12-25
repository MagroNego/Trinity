/** Câmeras fixas, para comparar imagens antes e depois de uma mudança. */
import type { DemoScene } from './scene';

export interface View {
  /** Pixels por unidade de mundo. */
  zoom: number;
  target: readonly [number, number, number];
  /** Onde o personagem começa, para onde anda e por quantos segundos. Zero segundos, parado. */
  from: readonly [number, number];
  toward: readonly [number, number];
  seconds: number;
}

export const VIEWS: Readonly<Record<string, View>> = {
  perto: { zoom: 400, target: [1.05, 0.85, 0.75], from: [0.1, 0.5], toward: [1, 0.25], seconds: 1.1 },
  jogo: { zoom: 205, target: [0.3, 0.9, 0.1], from: [-0.4, 0.75], toward: [1, -0.15], seconds: 1.0 },
  construcao: { zoom: 146, target: [-1.9, 1.5, -2], from: [0.35, 0.1], toward: [-0.6, -1], seconds: 0.5 },
  ampla: { zoom: 92, target: [0.2, 0.6, 0.2], from: [0.1, 1.1], toward: [1, 0], seconds: 1.0 },
  cachoeira: { zoom: 100, target: [-0.15, 2, -6.65], from: [2.2, -1.75], toward: [0.6, 1], seconds: 0.9 },
  altura: { zoom: 46, target: [2.9, 12.3, -4.7], from: [2.2, -1.75], toward: [0.6, 1], seconds: 0.9 },
  topo: { zoom: 140, target: [1.9, 18.3, -6.1], from: [2.2, -1.75], toward: [0.6, 1], seconds: 0.9 },
  lago: { zoom: 270, target: [1.15, 0.2, 2.75], from: [0.5, 1.15], toward: [1, 0.1], seconds: 0.9 },
  trilha: { zoom: 150, target: [-5.2, 0.9, 14.2], from: [-3.6, 11.6], toward: [-0.4, 0.9], seconds: 0.9 },
  arena: { zoom: 100, target: [-15.6, 1.2, 26.4], from: [-13.4, 25.2], toward: [-0.8, 0.5], seconds: 0.9 },
};

/** Monta a câmera e o personagem sempre do mesmo jeito, a partir do mesmo ponto. */
export function goToView(demo: DemoScene, name: string): void {
  const v = VIEWS[name];
  if (!v) throw new Error(`"${name}" não existe; use ${Object.keys(VIEWS).join(', ')}`);
  const { camera } = demo.engine;
  demo.restart();
  demo.walker.place(v.from[0], v.from[1], Math.atan2(v.toward[0], v.toward[1]));
  demo.step(0, { seconds: 0, want: null });
  demo.settle();
  for (let i = 0; i < Math.round(v.seconds * 60); i++) demo.step(1 / 60, { seconds: 0, want: { x: v.toward[0], z: v.toward[1] } });
  // Mesma hora para todas: a chama e a água saem iguais.
  demo.wait(3 - v.seconds);
  camera.pixelsPerUnit = v.zoom;
  camera.target.set(...v.target);
}
