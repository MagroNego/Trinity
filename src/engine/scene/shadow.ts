import {
  DepthTexture, DoubleSide, FloatType, GLSL3, LessEqualCompare, LinearFilter, Matrix4, NearestFilter, OrthographicCamera,
  RedFormat, type Scene, ShaderMaterial, UnsignedByteType, Vector3, WebGLRenderTarget, type WebGLRenderer,
} from 'three';

/** Alturas do mundo, em unidades, que recebem sombra. Fora delas tudo fica no sol. */
export const SHADOW_HEIGHTS: readonly [number, number] = [-1, 5];
export const SHADOW_SIZE = 2048;
/** Quanto acima da área visível ainda se procura quem tape a luz. */
const REACH = 24;

/** O que a câmera enxerga: um retângulo, visto na direção `back` (da cena para a câmera). */
export interface ShadowView { center: Vector3; right: Vector3; up: Vector3; back: Vector3; width: number; height: number }

export interface ShadowFit {
  x: Vector3; y: Vector3;
  /** Centro da área coberta, nos eixos x, y e na direção da luz. Múltiplo exato do texel. */
  cx: number; cy: number; cz: number;
  halfX: number; halfY: number; halfZ: number;
}

/**
 * Área da luz que cobre tudo que está na tela. O tamanho só depende do zoom e da direção da luz,
 * e o centro anda em texels inteiros: a borda da sombra cai sempre nos mesmos pontos do mundo e
 * não treme quando a câmera anda.
 */
export function fitShadow(light: Vector3, view: ShadowView, size = SHADOW_SIZE, heights = SHADOW_HEIGHTS): ShadowFit {
  const x = new Vector3(0, 1, 0).cross(light);
  if (x.lengthSq() < 1e-6) x.set(1, 0, 0);
  x.normalize();
  const y = new Vector3().crossVectors(light, x);
  const low = new Vector3(Infinity, Infinity, Infinity), high = low.clone().negate(), p = new Vector3();
  for (const i of [-0.5, 0.5]) for (const j of [-0.5, 0.5]) for (const h of heights) {
    p.copy(view.center).addScaledVector(view.right, i * view.width).addScaledVector(view.up, j * view.height);
    p.addScaledVector(view.back, (h - p.y) / view.back.y);
    const q = new Vector3(p.dot(x), p.dot(y), p.dot(light));
    low.min(q);
    high.max(q);
  }
  // Oitavos de unidade absorvem o erro de ponto flutuante: sem isso o texel mudaria de tamanho.
  const half = (a: number, b: number) => Math.ceil((b - a) * 4 + 0.5) / 8;
  const halfX = half(low.x, high.x), halfY = half(low.y, high.y);
  const snap = (a: number, b: number, step: number) => Math.round((a + b) / 2 / step) * step;
  return {
    x, y, halfX, halfY, halfZ: Math.ceil((high.z - low.z) / 2) + 1,
    cx: snap(low.x, high.x, (2 * halfX) / size), cy: snap(low.y, high.y, (2 * halfY) / size), cz: snap(low.z, high.z, 1),
  };
}

const vertexShader = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
void main() {
  #include <skinbase_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  mat4 model = modelMatrix;
  #ifdef USE_INSTANCING
    model = modelMatrix * instanceMatrix;
  #endif
  gl_Position = projectionMatrix * viewMatrix * model * vec4(transformed, 1.0);
}`;
const fragmentShader = 'precision mediump float; layout(location = 0) out vec4 o; void main() { o = vec4(1.0); }';

/** Desenha só a profundidade, com ossos e instâncias. */
export const createDepthMaterial = () => new ShaderMaterial({ name: 'ascii:shadow', glslVersion: GLSL3, vertexShader, fragmentShader, side: DoubleSide });

/** Mapa de sombra da luz direcional principal. */
export class ShadowMap {
  /** Leva um ponto do mundo a (u, v, profundidade), tudo de 0 a 1. */
  readonly matrix = new Matrix4();
  /** Desvio pela normal, em unidades de mundo. */
  offset = 0;
  private readonly camera = new OrthographicCamera();
  private readonly target: WebGLRenderTarget;

  constructor(casterLayer: number, readonly size = SHADOW_SIZE) {
    const depth = new DepthTexture(size, size, FloatType);
    depth.compareFunction = LessEqualCompare;
    depth.minFilter = depth.magFilter = LinearFilter; // a GPU mistura quatro comparações
    this.target = new WebGLRenderTarget(size, size, {
      format: RedFormat, type: UnsignedByteType, minFilter: NearestFilter, magFilter: NearestFilter, depthTexture: depth,
    });
    this.camera.layers.set(casterLayer);
  }

  get texture() { return this.target.depthTexture; }

  /** De onde a última foi tirada, e quantos quadros já serviu. */
  private readonly last = new Matrix4();
  private age = Infinity;

  /**
   * `casters` já vêm separados, cada cena com o material de profundidade do feitio dela em `overrideMaterial`. Com `keep`, a sombra vale por até tantos quadros
   * enquanto a câmera e o sol não mudarem.
   */
  render(renderer: WebGLRenderer, casters: readonly Scene[], light: Vector3, view: ShadowView, keep = 0): void {
    const f = fitShadow(light, view, this.target.width), c = this.camera;
    c.left = -f.halfX; c.right = f.halfX; c.bottom = -f.halfY; c.top = f.halfY;
    c.near = 0; c.far = REACH + 2 * f.halfZ;
    c.position.set(0, 0, 0).addScaledVector(f.x, f.cx).addScaledVector(f.y, f.cy).addScaledVector(light, f.cz + f.halfZ + REACH);
    c.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(f.x, f.y, light));
    c.updateProjectionMatrix();
    c.updateMatrixWorld(true);
    this.offset = (4 * Math.max(f.halfX, f.halfY)) / this.target.width;
    this.matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    if (keep && ++this.age < keep && this.matrix.equals(this.last)) return;
    this.age = 0;
    this.last.copy(this.matrix);

    renderer.setRenderTarget(this.target);
    renderer.clear(true, true, false);
    for (const scene of casters) if (scene.children.length) renderer.render(scene, c);
  }

  dispose(): void { this.target.dispose(); this.target.depthTexture?.dispose(); }
}
