import { NearestFilter, HalfFloatType, UnsignedByteType, Vector2, WebGLRenderTarget, type Camera, type DataTexture, type Scene, type WebGLRenderer } from 'three';
import { GlyphAtlas, type FontWeight } from '../atlas/glyph-atlas';
import type { GridFrame } from '../camera/grid-camera';
import type { MaterialLibrary } from '../materials/library';
import { GBuffer } from '../scene/gbuffer';
import { bitmapTexture } from './compose-pass';
import { createEdgePass } from './edge-pass';
import { createSelectPass } from './select-pass';

export interface LayerOptions {
  cellWidth: number;
  cellHeight: number;
  samplesX: number;
  samplesY: number;
  weight: FontWeight;
  /** Camada do Three.js (Object3D.layers) desenhada aqui. */
  threeLayer: number;
  /** Células desta camada por lado da célula do cenário: 1 no cenário, 2 no personagem. */
  ratio: number;
  depthThreshold: number;
}

/** Uma grade de caracteres completa: passe de cena, bordas, escolha do glifo e histórico. */
export class AsciiLayer {
  readonly atlas: GlyphAtlas;
  readonly gbuffer = new GBuffer();
  readonly bitmap: DataTexture;
  private readonly edges: WebGLRenderTarget;
  private cells: [WebGLRenderTarget, WebGLRenderTarget];
  private readonly edgePass = createEdgePass();
  private readonly selectPass;
  private materialTexture: DataTexture | null = null;
  private materialVersion = -1;
  private previous: { x: number; y: number } | null = null;
  cols = 0;
  rows = 0;
  /** Desligado só para medir o ganho do histórico. */
  useHistory = true;

  constructor(readonly options: LayerOptions) {
    this.atlas = new GlyphAtlas(options);
    this.bitmap = bitmapTexture(this.atlas);
    this.selectPass = createSelectPass(this.atlas);
    this.edges = new WebGLRenderTarget(1, 1, {
      type: UnsignedByteType, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false,
    });
    const makeCells = () => {
      const t = new WebGLRenderTarget(1, 1, {
        count: 2, type: UnsignedByteType, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false,
      });
      t.textures[1]!.type = HalfFloatType;
      return t;
    };
    this.cells = [makeCells(), makeCells()];
    this.edgePass.uniforms.uDepthThreshold.value = options.depthThreshold;
  }

  /** Glifo, modo, material e objeto por célula do quadro atual. */
  get glyphs() { return this.cells[0].textures[0]!; }
  get ink() { return this.cells[0].textures[1]!; }
  get target() { return this.cells[0]; }
  get edgeTexture() { return this.edges.texture; }

  invalidateHistory(): void { this.previous = null; }

  render(renderer: WebGLRenderer, scene: Scene, camera: Camera, frame: GridFrame, pixelsPerUnit: number, library: MaterialLibrary, parent: AsciiLayer | null): void {
    const { ratio, samplesX, samplesY, cellWidth, cellHeight } = this.options;
    const cols = frame.x.count * ratio, rows = frame.y.count * ratio;
    if (cols !== this.cols || rows !== this.rows) {
      this.cols = cols;
      this.rows = rows;
      this.gbuffer.resize(cols * samplesX, rows * samplesY);
      this.edges.setSize(cols * samplesX, rows * samplesY);
      for (const c of this.cells) c.setSize(cols, rows);
      this.previous = null;
    }
    if (this.materialVersion !== library.version) {
      this.materialTexture?.dispose();
      this.materialTexture = library.toTexture(this.atlas);
      this.materialVersion = library.version;
    }

    camera.layers.set(this.options.threeLayer);
    renderer.setRenderTarget(this.gbuffer.target);
    renderer.clear(true, true, false);
    renderer.render(scene, camera);

    const e = this.edgePass.uniforms;
    e.tNormalDepth.value = this.gbuffer.normalDepth;
    e.uSampleWorld.value.set(cellWidth / samplesX, cellHeight / samplesY).divideScalar(pixelsPerUnit);
    e.uOcclude.value = parent !== null;
    if (parent) {
      e.tOccluder.value = parent.gbuffer.normalDepth;
      e.uOccluderScale.value.copy(this.samplesToParent(parent));
    }
    this.edgePass.render(renderer, this.edges);

    const world = { x: frame.x.cell * ratio, y: frame.y.cell * ratio };
    const s = this.selectPass.uniforms;
    s.tColor.value = this.gbuffer.color;
    s.tNormalDepth.value = this.gbuffer.normalDepth;
    s.tId.value = this.gbuffer.ids;
    s.tEdge.value = this.edges.texture;
    s.tMaterials.value = this.materialTexture;
    s.uWorldCell.value.set(world.x, world.y);
    s.uHistoryValid.value = this.useHistory && this.previous !== null;
    // Mesma célula de mundo no quadro anterior: soma o quanto a câmera andou, em células.
    if (this.previous) s.uHistoryShift.value.set(world.x - this.previous.x, world.y - this.previous.y);
    s.tHistory.value = this.cells[0].textures[0]!;
    s.uParentRatio.value = parent ? ratio : 0;
    s.tParentGlyph.value = parent?.glyphs ?? null;
    s.tParentInk.value = parent?.ink ?? null;
    this.selectPass.render(renderer, this.cells[1]);
    this.cells = [this.cells[1], this.cells[0]];
    this.previous = world;
  }

  /** Fator que leva uma amostra desta camada à amostra correspondente do cenário. */
  samplesToParent(parent: AsciiLayer): Vector2 {
    const o = this.options, p = parent.options;
    return new Vector2(p.samplesX / (o.samplesX * o.ratio), p.samplesY / (o.samplesY * o.ratio));
  }

  dispose(): void {
    this.gbuffer.dispose();
    this.edges.dispose();
    for (const c of this.cells) c.dispose();
    this.bitmap.dispose();
    this.materialTexture?.dispose();
    this.selectPass.uniforms.tShapes.value?.dispose();
    this.selectPass.uniforms.tTemplates.value?.dispose();
    this.edgePass.dispose();
    this.selectPass.dispose();
  }
}
