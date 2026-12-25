import {
  type BufferAttribute, DepthTexture, FloatType, type InstancedMesh, LessEqualCompare, LinearFilter, type Mesh, NearestFilter, PerspectiveCamera, RedFormat,
  type Scene, type ShaderMaterial, type SkinnedMesh, Sphere, UnsignedByteType, Vector3, WebGLRenderTarget, type WebGLRenderer,
} from 'three';

/** Lado, em texels, de cada uma das seis faces do cubo em volta da luz. */
export const POINT_SHADOW_SIZE = 256;
/** Nada mais perto que isto da luz projeta sombra. */
const NEAR = 0.06;
/** Alcance do mapa quando a luz não tem limite (`distance` 0). */
const UNLIMITED = 24;

const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
/** Direção e "para cima" de cada face. A ordem é a mesma de `lampFace` no shader. */
const FACES = [X, X.clone().negate(), Y, Y.clone().negate(), Z, Z.clone().negate()].map((ahead) => ({ ahead, up: Math.abs(ahead.y) > 0 ? Z : Y }));

export interface PointCaster { position: Vector3; distance: number }

/** Alcance do mapa de uma luz; vai também para o shader, que refaz a mesma projeção. */
export const shadowReach = (distance: number) => (distance > 0 ? distance : UNLIMITED);

/**
 * Sombra das luzes pontuais: um atlas de profundidade com uma linha por luz e uma coluna por face
 * do cubo em volta dela. Só redesenha a linha de uma luz quando ela ou algo ao alcance dela mudou:
 * oito luzes seriam 48 passadas por quadro, e quase tudo num mapa fica parado.
 */
export class PointShadows {
  private readonly camera = new PerspectiveCamera(90, 1, NEAR, 1);
  private readonly target: WebGLRenderTarget;
  private readonly look = new Vector3();
  private readonly sphere = new Sphere();
  /** O que estava no mapa de cada luz da última vez que ele foi desenhado. */
  private readonly drawn: (number[] | null)[];
  /** Quantas luzes foram redesenhadas no último quadro. */
  redrawn = 0;

  constructor(casterLayer: number, private readonly material: ShaderMaterial, rows: number, private readonly size = POINT_SHADOW_SIZE) {
    const width = size * FACES.length, height = size * rows;
    const depth = new DepthTexture(width, height, FloatType);
    depth.compareFunction = LessEqualCompare;
    depth.minFilter = depth.magFilter = LinearFilter; // a GPU mistura quatro comparações
    this.target = new WebGLRenderTarget(width, height, {
      format: RedFormat, type: UnsignedByteType, minFilter: NearestFilter, magFilter: NearestFilter, depthTexture: depth,
    });
    this.target.scissorTest = true;
    this.camera.layers.set(casterLayer);
    this.drawn = Array.from({ length: rows }, () => null);
  }

  get texture() { return this.target.depthTexture; }

  /** Esquece os mapas: o próximo quadro redesenha todos. */
  invalidate(): void { this.drawn.fill(null); }

  /** Tudo de que o mapa da luz depende; null quando algo ao alcance se deforma e o mapa não pode ser guardado. */
  private contents(light: PointCaster, casters: readonly Mesh[]): number[] | null {
    const reach = shadowReach(light.distance), out = [light.position.x, light.position.y, light.position.z, reach];
    for (const mesh of casters) {
      const { geometry } = mesh, instanced = (mesh as InstancedMesh).isInstancedMesh, skinned = (mesh as SkinnedMesh).isSkinnedMesh;
      if (!geometry.boundingSphere) geometry.computeBoundingSphere();
      this.sphere.copy(geometry.boundingSphere!).applyMatrix4(mesh.matrixWorld);
      // O corpo animado sai da esfera da pose de descanso; as instâncias, da esfera de uma só.
      if (skinned) this.sphere.radius *= 1.5;
      if (!instanced && mesh.frustumCulled && this.sphere.center.distanceTo(light.position) > this.sphere.radius + reach) continue;
      if (skinned) return null;
      out.push(mesh.id, geometry.id, (geometry.getAttribute('position') as BufferAttribute).version, instanced ? (mesh as InstancedMesh).instanceMatrix.version : 0, ...mesh.matrixWorld.elements);
    }
    return out;
  }

  /** `lights[i]` ocupa a linha i; null pula a linha. `casters` são as malhas visíveis que fazem sombra. */
  render(renderer: WebGLRenderer, scene: Scene, lights: readonly (PointCaster | null)[], casters: readonly Mesh[]): void {
    const { target, camera, size } = this;
    this.redrawn = 0;
    scene.overrideMaterial = this.material;
    try {
      lights.forEach((light, row) => {
        if (!light) return;
        const now = this.contents(light, casters), before = this.drawn[row];
        if (now && before && now.length === before.length && now.every((v, i) => v === before[i])) return;
        this.drawn[row] = now;
        this.redrawn++;
        target.scissor.set(0, row * size, size * FACES.length, size);
        renderer.setRenderTarget(target);
        renderer.clear(true, true, false);
        camera.far = shadowReach(light.distance);
        camera.updateProjectionMatrix();
        camera.position.copy(light.position);
        FACES.forEach(({ ahead, up }, column) => {
          camera.up.copy(up);
          camera.lookAt(this.look.copy(light.position).add(ahead));
          target.viewport.set(column * size, row * size, size, size);
          target.scissor.copy(target.viewport);
          renderer.setRenderTarget(target);
          renderer.render(scene, camera);
        });
      });
    } finally { scene.overrideMaterial = null; }
  }

  dispose(): void { this.target.dispose(); this.target.depthTexture?.dispose(); }
}

/** Precisa dos uniforms de luz antes. Devolve 1 onde a luz i chega e 0 na sombra dela. */
export const pointShadowGlsl = (rows: number) => /* glsl */ `
uniform float uPointShadow[${rows}]; // alcance do mapa; 0, a luz não projeta sombra
uniform highp sampler2DShadow tPointShadow;
float lampReaches(int i, vec3 world, vec3 n) {
  float far = uPointShadow[i];
  if (far <= 0.0) return 1.0;
  vec3 q = world - uPointPosition[i];
  // Desvio pela normal, do tamanho do texel àquela distância: a superfície não tapa a si mesma.
  q += n * (0.012 + 0.016 * max(max(abs(q.x), abs(q.y)), abs(q.z)));
  vec3 a = abs(q);
  float m = max(max(a.x, a.y), a.z), face;
  vec2 uv;
  if (m == a.x) { face = q.x > 0.0 ? 0.0 : 1.0; uv = vec2(q.x > 0.0 ? q.z : -q.z, q.y); }
  else if (m == a.y) { face = q.y > 0.0 ? 2.0 : 3.0; uv = vec2(q.y > 0.0 ? q.x : -q.x, q.z); }
  else { face = q.z > 0.0 ? 4.0 : 5.0; uv = vec2(q.z > 0.0 ? -q.x : q.x, q.y); }
  if (m <= ${NEAR} || m >= far) return 1.0;
  float depth = far / (far - ${NEAR}) * (1.0 - ${NEAR} / m);
  const float edge = 0.5 / ${POINT_SHADOW_SIZE}.0; // não mistura com a face vizinha do atlas
  uv = clamp(uv / m * 0.5 + 0.5, edge, 1.0 - edge);
  return texture(tPointShadow, vec3((vec2(face, float(i)) + uv) / vec2(6.0, ${rows}.0), depth));
}`;
