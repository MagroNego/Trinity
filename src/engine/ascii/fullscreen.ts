import {
  BufferAttribute, BufferGeometry, Camera, GLSL3, type IUniform, Mesh, NoBlending, RawShaderMaterial,
  Scene, type UniformsGroup, type WebGLRenderer, type WebGLRenderTarget,
} from 'three';

const camera = new Camera();
const geometry = new BufferGeometry();
geometry.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));

const VERTEX = /* glsl */ `
in vec3 position;
void main() { gl_Position = vec4(position, 1.0); }`;

/** Desenha um triângulo que cobre o alvo inteiro com o fragment shader dado. */
export class FullscreenPass<U extends Record<string, IUniform>> {
  readonly uniforms: U;
  private readonly material: RawShaderMaterial;
  private readonly scene = new Scene();

  constructor(name: string, fragmentShader: string, uniforms: U, uniformsGroups: UniformsGroup[] = []) {
    this.uniforms = uniforms;
    this.material = new RawShaderMaterial({
      name, glslVersion: GLSL3, vertexShader: VERTEX, fragmentShader, uniforms, uniformsGroups,
      depthTest: false, depthWrite: false, blending: NoBlending,
    });
    const mesh = new Mesh(geometry, this.material);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    this.scene.matrixWorldAutoUpdate = false;
  }

  render(renderer: WebGLRenderer, target: WebGLRenderTarget | null): void {
    renderer.setRenderTarget(target);
    renderer.render(this.scene, camera);
  }

  /** Monta o shader já, sem desenhar: a primeira vez de um shader trava o quadro em que ela cai. */
  compile(renderer: WebGLRenderer): void { renderer.compile(this.scene, camera); }
  dispose(): void { this.material.dispose(); }
}
