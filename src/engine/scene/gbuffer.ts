import { FloatType, HalfFloatType, NearestFilter, type Texture, UnsignedByteType, WebGLRenderTarget } from 'three';

/** Alvo do passe de cena, em baixa resolução: samplesX x samplesY amostras por célula. */
export class GBuffer {
  readonly target: WebGLRenderTarget;

  constructor() {
    this.target = new WebGLRenderTarget(1, 1, {
      count: 3, type: HalfFloatType, minFilter: NearestFilter, magFilter: NearestFilter,
      generateMipmaps: false, depthBuffer: true, stencilBuffer: false,
    });
    // Profundidade linear precisa de 32 bits: em 16 bits, a 200 unidades, o erro passa de 10 cm.
    this.normalDepth.type = FloatType;
    this.ids.type = UnsignedByteType;
  }

  /** rgb: cor iluminada linear; a: 1 onde existe superfície. */
  get color(): Texture { return this.target.textures[0]!; }
  /** xyz: normal no espaço da câmera; w: distância ao plano da câmera (0 = vazio). */
  get normalDepth(): Texture { return this.target.textures[1]!; }
  /** Material e objeto, como `packId` os junta (ascii/ids.ts); a: a peça do padrão. */
  get ids(): Texture { return this.target.textures[2]!; }

  resize(width: number, height: number): void { this.target.setSize(width, height); }
  dispose(): void { this.target.dispose(); }
}
