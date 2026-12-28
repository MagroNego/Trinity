import {
  type BufferAttribute, DepthTexture, FloatType, type InstancedMesh, LessEqualCompare, LinearFilter, type Mesh, NearestFilter, PerspectiveCamera, RedFormat,
  type Scene, type SkinnedMesh, Sphere, UnsignedByteType, Vector3, WebGLRenderTarget, type WebGLRenderer,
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

/** Uma esfera em `to` (a partir da luz) aparece na pirâmide de 90° da face que olha para `ahead`? Na dúvida, sim. */
export function touchesFace(to: Vector3, radius: number, ahead: Vector3): boolean {
  const depth = to.dot(ahead), slack = radius * Math.SQRT2;
  if (depth < -radius) return false;
  // Nos dois eixos de lado, a borda da pirâmide é o plano a 45°.
  return (['x', 'y', 'z'] as const).every((a) => ahead[a] !== 0 || Math.abs(to[a]) <= depth + slack);
}

/**
 * Sombra das luzes pontuais: um atlas de profundidade com uma linha por luz e uma coluna por face
 * do cubo em volta dela. Só redesenha uma face quando a luz ou algo que aparece naquela face mudou:
 * dez luzes seriam 60 passadas por quadro, e quase tudo num mapa fica parado. Um corpo que anda
 * perto de uma lâmpada costuma ocupar uma a três faces; as outras ficam como estão.
 */
export class PointShadows {
  private readonly camera = new PerspectiveCamera(90, 1, NEAR, 1);
  private readonly target: WebGLRenderTarget;
  private readonly look = new Vector3();
  private readonly sphere = new Sphere();
  /** O que estava em cada face de cada luz da última vez que ela foi desenhada. */
  private readonly drawn: (number[] | null)[][];
  /** A luz de cada linha, da última vez, e de que luz sai a próxima vez de quem espera; ver `budget`. */
  private readonly holder: string[] = [];
  private turn = 0;
  /**
   * Quantas faces, no máximo, são refeitas por quadro só porque alguém se mexeu nelas. As outras esperam a vez, em rodízio, e enquanto isso mostram a
   * sombra de um ou dois quadros atrás. Luz que acabou de chegar não espera: o mapa dela ainda é de outra.
   */
  budget = Infinity;
  /** Quantas luzes foram redesenhadas no último quadro, e quantas faces ao todo. */
  redrawn = 0;
  redrawnFaces = 0;

  constructor(casterLayer: number, rows: number, private readonly size = POINT_SHADOW_SIZE) {
    const width = size * FACES.length, height = size * rows;
    const depth = new DepthTexture(width, height, FloatType);
    depth.compareFunction = LessEqualCompare;
    depth.minFilter = depth.magFilter = LinearFilter; // a GPU mistura quatro comparações
    this.target = new WebGLRenderTarget(width, height, {
      format: RedFormat, type: UnsignedByteType, minFilter: NearestFilter, magFilter: NearestFilter, depthTexture: depth,
    });
    this.target.scissorTest = true;
    this.camera.layers.set(casterLayer);
    this.drawn = Array.from({ length: rows }, () => FACES.map(() => null));
  }

  get texture() { return this.target.depthTexture; }

  /** Esquece os mapas: o próximo quadro redesenha todos. */
  invalidate(): void { for (const faces of this.drawn) faces.fill(null); this.holder.length = 0; }

  /** Tudo de que cada face depende; null quando algo nela se deforma e o mapa não pode ser guardado. */
  private contents(light: PointCaster, casters: readonly Mesh[]): (number[] | null)[] {
    const reach = shadowReach(light.distance), out: (number[] | null)[] = FACES.map(() => [light.position.x, light.position.y, light.position.z, reach]);
    for (const mesh of casters) {
      const { geometry } = mesh, instanced = (mesh as InstancedMesh).isInstancedMesh, skinned = (mesh as SkinnedMesh).isSkinnedMesh;
      if (!geometry.boundingSphere) geometry.computeBoundingSphere();
      this.sphere.copy(geometry.boundingSphere!).applyMatrix4(mesh.matrixWorld);
      // O corpo animado sai da esfera da pose de descanso; as instâncias, da esfera de uma só.
      if (skinned) this.sphere.radius *= 1.5;
      const everywhere = instanced || !mesh.frustumCulled;
      if (!everywhere && this.sphere.center.distanceTo(light.position) > this.sphere.radius + reach) continue;
      const key = [mesh.id, geometry.id, (geometry.getAttribute('position') as BufferAttribute).version, instanced ? (mesh as InstancedMesh).instanceMatrix.version : 0, ...mesh.matrixWorld.elements];
      const to = this.look.copy(this.sphere.center).sub(light.position);
      FACES.forEach(({ ahead }, i) => {
        if (!everywhere && !touchesFace(to, this.sphere.radius, ahead)) return;
        if (skinned) out[i] = null;
        else out[i]?.push(...key);
      });
    }
    return out;
  }

  /** `lights[i]` ocupa a linha i; null pula a linha. `casters` são as malhas visíveis que fazem sombra, e `scenes`, elas mesmas prontas para desenhar; ver ShadowMap. */
  render(renderer: WebGLRenderer, scenes: readonly Scene[], lights: readonly (PointCaster | null)[], casters: readonly Mesh[]): void {
    const { target, camera, size } = this;
    this.redrawn = this.redrawnFaces = 0;
    let left = this.budget;
    const first = this.turn % lights.length;
    let next = -1;
    for (let k = 0; k < lights.length; k++) {
      const row = (first + k) % lights.length, light = lights[row];
      if (!light) continue;
      const now = this.contents(light, casters), before = this.drawn[row]!;
      const stale = now.map((n, i) => { const b = before[i]; return !(n && b && n.length === b.length && n.every((v, k) => v === b[k])); });
      if (!stale.includes(true)) continue;
      const holder = `${light.position.x},${light.position.y},${light.position.z},${light.distance}`, count = stale.filter(Boolean).length;
      // A primeira da vez sempre passa, mesmo que sozinha estoure a conta: senão ela esperaria para sempre.
      if (this.holder[row] === holder && left < count && left < this.budget) { if (next < 0) next = row; continue; }
      this.holder[row] = holder;
      left -= count;
      this.drawn[row] = now;
      this.redrawn++;
      camera.far = shadowReach(light.distance);
      camera.updateProjectionMatrix();
      camera.position.copy(light.position);
      FACES.forEach(({ ahead, up }, column) => {
        if (!stale[column]) return;
        this.redrawnFaces++;
        camera.up.copy(up);
        camera.lookAt(this.look.copy(light.position).add(ahead));
        target.viewport.set(column * size, row * size, size, size);
        target.scissor.copy(target.viewport);
        renderer.setRenderTarget(target);
        renderer.clear(true, true, false);
        for (const scene of scenes) if (scene.children.length) renderer.render(scene, camera);
      });
    }
    this.turn = next < 0 ? 0 : next;
  }

  dispose(): void { this.target.dispose(); this.target.depthTexture?.dispose(); }
}

/** Precisa dos uniforms de luz antes. Devolve 1 onde a luz i chega e 0 na sombra dela. */
export const pointShadowGlsl = (rows: number) => /* glsl */ `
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
