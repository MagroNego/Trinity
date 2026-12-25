import { Color, type ColorRepresentation, type Material, Mesh, NoToneMapping, type Object3D, Scene, type ShaderMaterial, Vector2, WebGLRenderer } from 'three';
import type { FontWeight } from './atlas/glyph-atlas';
import { createComposePass } from './ascii/compose-pass';
import { AsciiLayer } from './ascii/layer';
import { GridCamera } from './camera/grid-camera';
import { MaterialLibrary } from './materials/library';
import { createSurfaceMaterial, type OcclusionUniforms } from './materials/surface-material';
import { FrameStats } from './metrics/frame-stats';
import { LightRig } from './scene/lights';

export type LayerName = 'scenery' | 'character';

export interface CellSize { width: number; height: number }

/** Tamanho M, escolhido na Etapa 1. A célula do personagem fica com 6x10. */
export const DEFAULT_CELL: Readonly<CellSize> = { width: 12, height: 20 };

export interface AsciiEngineOptions {
  canvas: HTMLCanvasElement | OffscreenCanvas;
  /** Tamanho da imagem em pixels físicos. */
  width: number;
  height: number;
  /** Célula do cenário; sem ela, `DEFAULT_CELL`. Largura e altura pares: a do personagem tem metade de cada lado. */
  cell?: CellSize;
  background?: ColorRepresentation;
  weight?: { scenery?: FontWeight; character?: FontWeight };
}

export interface AddOptions {
  layer?: LayerName;
  /** Nome do material ASCII, ou função que escolhe a partir da malha e do material original. */
  material: string | ((mesh: Mesh, source: Material) => string);
}

const THREE_LAYER: Record<LayerName, number> = { scenery: 0, character: 1 };
/** Células de personagem por lado da célula do cenário. Inteiro, para as grades se encaixarem. */
export const CHARACTER_RATIO = 2;
/** Amostras da cena por célula, em cada camada. */
const SAMPLES = { scenery: { x: 5, y: 8 }, character: { x: 4, y: 6 } } as const;

export class AsciiEngine {
  readonly scene = new Scene();
  readonly camera = new GridCamera();
  readonly materials = new MaterialLibrary();
  readonly stats: FrameStats;
  /** @internal Exposto para testes e ferramentas. */
  readonly renderer: WebGLRenderer;
  /** @internal */
  layers!: Record<LayerName, AsciiLayer>;

  private readonly weight: Required<NonNullable<AsciiEngineOptions['weight']>>;
  private readonly lights = new LightRig();
  private readonly compose = createComposePass();
  private readonly surfaces = new Map<string, ShaderMaterial>();
  private readonly occlusion: Record<LayerName, OcclusionUniforms>;
  private width: number;
  private height: number;
  private nextObjectId = 1;
  private viewKey = '';

  constructor(options: AsciiEngineOptions) {
    this.width = options.width;
    this.height = options.height;
    this.weight = { scenery: 'medium', character: 'heavy', ...options.weight };
    this.renderer = new WebGLRenderer({
      canvas: options.canvas, antialias: false, alpha: false, depth: false, stencil: false,
      powerPreference: 'high-performance',
    });
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('glifo3d: a GPU precisa de EXT_color_buffer_float');
    this.renderer.autoClear = false;
    this.renderer.toneMapping = NoToneMapping;
    this.renderer.setClearColor(new Color(0), 0);
    this.renderer.setPixelRatio(1);
    this.stats = new FrameStats(gl);
    const occlusion = (on: boolean): OcclusionUniforms => ({
      uOcclude: { value: on }, tOccluder: { value: null }, uOccluderScale: { value: new Vector2(1, 1) }, uOccludeBias: { value: 0.04 },
    });
    this.occlusion = { scenery: occlusion(false), character: occlusion(true) };
    this.compose.uniforms.uBackground.value.set(options.background ?? '#07080b');
    // O passe final trabalha em sRGB, como texto de tela; o Color guarda linear.
    this.compose.uniforms.uBackground.value.convertLinearToSRGB();
    this.setCell(options.cell ?? DEFAULT_CELL);
    this.resize(options.width, options.height);
  }

  /** Troca o tamanho da célula em tempo de execução. */
  setCell(cell: CellSize): void {
    const { width: w, height: h } = cell;
    if (w % CHARACTER_RATIO || h % CHARACTER_RATIO) {
      throw new RangeError(`Célula ${w}x${h}: use múltiplos de ${CHARACTER_RATIO}, para a grade do personagem se encaixar`);
    }
    if (this.layers) for (const l of Object.values(this.layers)) l.dispose();
    this.layers = {
      scenery: new AsciiLayer({
        cellWidth: w, cellHeight: h, samplesX: SAMPLES.scenery.x, samplesY: SAMPLES.scenery.y,
        weight: this.weight.scenery, threeLayer: THREE_LAYER.scenery, ratio: 1, depthThreshold: 0.14,
      }),
      character: new AsciiLayer({
        cellWidth: w / CHARACTER_RATIO, cellHeight: h / CHARACTER_RATIO, samplesX: SAMPLES.character.x, samplesY: SAMPLES.character.y,
        weight: this.weight.character, threeLayer: THREE_LAYER.character, ratio: CHARACTER_RATIO, depthThreshold: 0.06,
      }),
    };
  }

  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.renderer.setSize(width, height, false);
  }

  /** Coloca um objeto na cena, trocando os materiais dele pelos materiais ASCII. */
  add(object: Object3D, options: AddOptions): Object3D {
    const layer = options.layer ?? 'scenery';
    const id = this.nextObjectId++ & 0xffff;
    object.traverse((o) => {
      o.layers.set(THREE_LAYER[layer]);
      if (!(o as Mesh).isMesh) return;
      const mesh = o as Mesh;
      const pick = (m: Material) => this.surface(layer, typeof options.material === 'string' ? options.material : options.material(mesh, m));
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(pick) : pick(mesh.material);
      mesh.onBeforeRender = (_r, _s, _c, _g, material) => {
        const m = material as ShaderMaterial;
        m.uniforms.uObjectId!.value = id;
        m.uniformsNeedUpdate = true;
      };
    });
    this.scene.add(object);
    return object;
  }

  remove(object: Object3D): void { this.scene.remove(object); }

  render(): void {
    this.stats.begin();
    const { scenery, character } = this.layers;
    const { cellWidth, cellHeight } = scenery.options;
    const ppu = this.camera.pixelsPerUnit;
    const frame = this.camera.align(this.width, this.height, cellWidth, cellHeight);
    // Zoom ou giro mudam o que cada célula de mundo significa: o histórico não vale mais.
    const viewKey = `${ppu}|${this.camera.yaw}|${this.camera.pitch}`;
    if (viewKey !== this.viewKey) {
      scenery.invalidateHistory();
      character.invalidateHistory();
      this.viewKey = viewKey;
    }
    this.scene.updateMatrixWorld();
    this.lights.collect(this.scene);

    scenery.render(this.renderer, this.scene, this.camera.object, frame, ppu, this.materials, null);
    const o = this.occlusion.character;
    o.tOccluder.value = scenery.gbuffer.normalDepth;
    (o.uOccluderScale.value as Vector2).copy(character.samplesToParent(scenery));
    character.render(this.renderer, this.scene, this.camera.object, frame, ppu, this.materials, scenery);

    const u = this.compose.uniforms;
    u.tSceneGlyph.value = scenery.glyphs;
    u.tSceneInk.value = scenery.ink;
    u.tSceneAtlas.value = scenery.bitmap;
    u.tActorGlyph.value = character.glyphs;
    u.tActorInk.value = character.ink;
    u.tActorAtlas.value = character.bitmap;
    u.uOffset.value.set(frame.x.offset, frame.y.offset);
    u.uCell.value.set(cellWidth, cellHeight);
    u.uActorCell.value.set(character.options.cellWidth, character.options.cellHeight);
    u.uRatio.value = CHARACTER_RATIO;
    this.compose.render(this.renderer, null);
    this.stats.end();
  }

  dispose(): void {
    for (const l of Object.values(this.layers)) l.dispose();
    for (const m of this.surfaces.values()) m.dispose();
    this.compose.dispose();
    this.renderer.dispose();
  }

  private surface(layer: LayerName, name: string): ShaderMaterial {
    const key = `${layer}:${name}`;
    let m = this.surfaces.get(key);
    if (!m) {
      m = createSurfaceMaterial(this.materials.get(name), this.lights.uniforms, this.occlusion[layer]);
      this.surfaces.set(key, m);
    }
    return m;
  }
}
