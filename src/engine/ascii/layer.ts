import { type Color, FloatType, NearestFilter, UnsignedByteType, type Vector2, WebGLRenderTarget, type Camera, type DataTexture, type Scene, type WebGLRenderer } from 'three';
import { GlyphAtlas, type FontWeight } from '../atlas/glyph-atlas';
import type { GridFrame } from '../camera/grid-camera';
import type { MaterialLibrary } from '../materials/library';
import { GBuffer } from '../scene/gbuffer';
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
  depthThreshold: number;
  /** Leituras da sombra de canto, por amostra; ver edge-pass.ts. */
  taps?: number;
  /** Com que esforço ela foi montada; ver `Effort` na engine. */
  effort?: 'full' | 'lean';
}

/** Sombra de canto (0..1, e o alcance em unidades) e o quanto o fundo se apaga e puxa para `air` além do foco. */
export interface DepthCues { occlusion: number; reach: number; fade: number; haze: number; air: Color; focus: number; range: number }

/** Camada já desenhada que pode tapar esta, e o deslocamento, em pixels, desta grade para a dela. */
export interface Occluder {
  layer: AsciiLayer;
  shift: { x: number; y: number };
  /** O mesmo para as amostras dela, quando a cena já é de um quadro mais novo que as letras; ver `scene`. */
  deep?: { x: number; y: number };
}

export interface LayerPass {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: Camera;
  frame: GridFrame;
  pixelsPerUnit: number;
  library: MaterialLibrary;
  cues: DepthCues;
  /** Grade maior que pode tapar esta, amostra por amostra. */
  occluder: Occluder | null;
  /** Outra grade fina que pode tapar esta, célula por célula. */
  detail?: Occluder | null;
}

/** Uma grade de caracteres completa: passe de cena, bordas, escolha do glifo e histórico. */
export class AsciiLayer {
  readonly atlas: GlyphAtlas;
  readonly gbuffer = new GBuffer();
  private readonly edges: WebGLRenderTarget;
  private cells: [WebGLRenderTarget, WebGLRenderTarget];
  private readonly edgePass;
  private readonly selectPass;
  /** Tabela de materiais da última passada; ver `MaterialLibrary.toTexture`. */
  materialTexture: DataTexture | null = null;
  private materialVersion = -1;
  private previous: { x: number; y: number } | null = null;
  cols = 0;
  rows = 0;
  /** Entrou no último quadro? */
  active = false;
  /** Desligado só para medir o ganho do histórico. */
  useHistory = true;

  constructor(readonly options: LayerOptions) {
    this.atlas = GlyphAtlas.of(options);
    this.selectPass = createSelectPass(this.atlas);
    this.edgePass = createEdgePass(options.taps);
    this.edges = new WebGLRenderTarget(1, 1, {
      type: UnsignedByteType, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false,
    });
    const makeCells = () => {
      const t = new WebGLRenderTarget(1, 1, {
        count: 2, type: UnsignedByteType, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false,
      });
      // Junto com a cor vai a distância. Com 16 bits, na distância da câmera, ela andava em degraus de centímetros: piso refletia a si mesmo.
      t.textures[1]!.type = FloatType;
      return t;
    };
    this.cells = [makeCells(), makeCells()];
    this.edgePass.uniforms.uDepthThreshold.value = options.depthThreshold;
  }

  /** Glifo, modo, material e objeto por célula do quadro atual. */
  get glyphs() { return (this.shown ?? this.cells[0]).textures[0]!; }
  get ink() { return (this.shown ?? this.cells[0]).textures[1]!; }
  /** O que se mostra no lugar das letras escolhidas, neste quadro; ver tear-pass.ts. O histórico continua sendo o das escolhidas. */
  shown: WebGLRenderTarget | null = null;
  get target() { return this.cells[0]; }
  get edgeTexture() { return this.edges.texture; }

  invalidateHistory(): void { this.previous = null; }

  /** Fora deste quadro: o que ficou guardado já não serve de histórico para o próximo. */
  skip(): void {
    this.active = false;
    this.previous = null;
  }

  render(pass: LayerPass): void { this.scene(pass); this.letters(pass); }

  /** A primeira metade: a cena, em amostras. As letras na tela continuam as de antes até `letters`. */
  scene({ renderer, scene, camera, frame }: Pick<LayerPass, 'renderer' | 'scene' | 'camera' | 'frame'>): void {
    this.active = true;
    const { samplesX, samplesY } = this.options, cols = frame.x.count, rows = frame.y.count;
    if (cols !== this.cols || rows !== this.rows) {
      this.cols = cols;
      this.rows = rows;
      this.gbuffer.resize(cols * samplesX, rows * samplesY);
      this.edges.setSize(cols * samplesX, rows * samplesY);
      for (const c of this.cells) c.setSize(cols, rows);
      this.previous = null;
    }
    camera.layers.set(this.options.threeLayer);
    renderer.setRenderTarget(this.gbuffer.target);
    renderer.clear(true, true, false);
    renderer.render(scene, camera);
  }

  /** A segunda: as bordas e a escolha das letras, a partir da última cena. `frame` é a grade em que ela foi desenhada. */
  letters({ renderer, frame, pixelsPerUnit, library, cues, occluder, detail = null }: Omit<LayerPass, 'scene' | 'camera'>): void {
    const { samplesX, samplesY, cellWidth, cellHeight } = this.options;
    if (this.materialVersion !== library.version) {
      this.materialTexture?.dispose();
      this.materialTexture = library.toTexture(this.atlas);
      this.materialVersion = library.version;
    }
    const e = this.edgePass.uniforms;
    e.tNormalDepth.value = this.gbuffer.normalDepth;
    e.tId.value = this.gbuffer.ids;
    e.uSampleWorld.value.set(cellWidth / samplesX, cellHeight / samplesY).divideScalar(pixelsPerUnit);
    e.uShade.value = cues.occlusion;
    e.uReach.value = cues.reach;
    e.uCellSamples.value.set(samplesX, samplesY);
    e.uOcclude.value = occluder !== null;
    if (occluder) {
      e.tOccluder.value = occluder.layer.gbuffer.normalDepth;
      this.samplesTo(occluder, e.uOccluderScale.value, e.uOccluderShift.value);
    }
    this.edgePass.render(renderer, this.edges);

    const world = { x: frame.x.cell, y: frame.y.cell };
    const s = this.selectPass.uniforms;
    s.tColor.value = this.gbuffer.color;
    s.tNormalDepth.value = this.gbuffer.normalDepth;
    s.tId.value = this.gbuffer.ids;
    s.tEdge.value = this.edges.texture;
    s.tMaterials.value = this.materialTexture;
    s.uWorldCell.value.set(world.x, world.y);
    s.uHistoryValid.value = this.useHistory && this.previous !== null;
    // Mesma célula no quadro anterior: soma o quanto a câmera andou em relação à grade.
    if (this.previous) s.uHistoryShift.value.set(world.x - this.previous.x, world.y - this.previous.y);
    s.tHistory.value = this.cells[0].textures[0]!;
    s.uFade.value = cues.fade;
    s.uHaze.value = cues.haze;
    s.uAir.value.copy(cues.air);
    s.uFocus.value = cues.focus;
    s.uFadeRange.value = cues.range;
    s.uHasParent.value = occluder !== null;
    if (occluder) {
      const { layer, shift } = occluder;
      s.uCellPx.value.set(cellWidth, cellHeight);
      s.uParentCellPx.value.set(layer.options.cellWidth, layer.options.cellHeight);
      s.uParentShift.value.set(shift.x, shift.y);
      s.tParentGlyph.value = layer.glyphs;
      s.tParentInk.value = layer.ink;
    }
    s.uHasDetail.value = detail !== null;
    if (detail) {
      s.uCellPx.value.set(cellWidth, cellHeight);
      s.uDetailShift.value.set(detail.shift.x, detail.shift.y);
      s.uDetailCellPx.value.set(detail.layer.options.cellWidth, detail.layer.options.cellHeight);
      s.tDetailGlyph.value = detail.layer.glyphs;
      s.tDetailInk.value = detail.layer.ink;
    }
    this.selectPass.render(renderer, this.cells[1]);
    this.shown = null;
    this.cells = [this.cells[1], this.cells[0]];
    this.previous = world;
  }

  /** Leva uma amostra desta camada à amostra correspondente da camada que a tapa. */
  samplesTo({ layer, shift: cells, deep: shift = cells }: Occluder, scale: Vector2, offset: Vector2): void {
    const o = this.options, p = layer.options;
    const sx = p.samplesX / p.cellWidth, sy = p.samplesY / p.cellHeight; // amostras por pixel
    scale.set((o.cellWidth / o.samplesX) * sx, (o.cellHeight / o.samplesY) * sy);
    offset.set(shift.x * sx, shift.y * sy);
  }

  /** Guarda a grade para depois: a memória de vídeo sai, e os shaders, que são o que demora, ficam prontos. A próxima passada refaz o resto. */
  rest(): void {
    this.gbuffer.dispose();
    this.edges.dispose();
    for (const c of this.cells) c.dispose();
    this.cols = this.rows = 0;
    this.skip();
  }
  compile(renderer: WebGLRenderer): void { this.edgePass.compile(renderer); this.selectPass.compile(renderer); }
  dispose(): void {
    this.rest();
    this.materialTexture?.dispose();
    this.selectPass.uniforms.tShapes.value?.dispose();
    this.selectPass.uniforms.tTemplates.value?.dispose();
    this.edgePass.dispose();
    this.selectPass.dispose();
  }
}
