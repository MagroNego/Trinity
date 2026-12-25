import {
  BufferAttribute, Color, type ColorRepresentation, CustomBlending, DataTexture, FloatType, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter,
  LinearMipmapLinearFilter, Mesh, Object3D, OneFactor, OneMinusSrcAlphaFactor, RGBAFormat, Scene, ShaderMaterial, type Texture, Vector2, Vector4, type WebGLRenderer,
} from 'three';
import { bitmapTexture } from '../ascii/compose-pass';
import type { AsciiLayer } from '../ascii/layer';
import { CHARSET, CONTOUR_ONLY, GlyphAtlas, glyphIndex } from '../atlas/glyph-atlas';
import type { GridCamera, GridFrame } from '../camera/grid-camera';
import { LIGHT_GLSL, type LightUniforms } from './lights';
import type { Weather } from './weather';

const MAX_GLYPHS = 32, MAX_COLORS = 8;
/** Cada glifo é guardado neste tamanho e reduzido na hora: assim pode ter qualquer medida, giro e fração de pixel. */
const STORED = { width: 24, height: 40 };

export interface LooseGlyphsOptions {
  /** Quantos no ar ao mesmo tempo. */
  count: number;
  /** Repertório, até 32. Cada um troca de glifo só quando recomeça. `/ \ | - ( )` continuam sendo só de contorno. */
  glyphs: string;
  /** Até 8 cores, sorteadas; repetir uma faz ela aparecer mais. */
  colors: readonly ColorRepresentation[];
  /**
   * Caminhos possíveis, um atrás do outro, com `steps` pontos cada: x, y, z e opacidade de 0 a 1, em que 0 esconde. Os
   * pontos são igualmente espaçados no tempo, e o caminho inteiro leva `period` segundos.
   */
  paths: Float32Array;
  steps: number;
  period: number;
  /**
   * Sem isto, cada glifo sorteia um caminho e uma hora de começar, e sorteia de novo a cada volta. Com isto nada é sorteado:
   * são 3 números por glifo, o caminho que ele segue, quanto já andou dele (0 a 1) e a opacidade. Serve para filas em
   * que ninguém se atropela. De longe só aparecem os primeiros: ponha antes os que bastam para a fila continuar inteira.
   */
  own?: Float32Array;
  /** Menor e maior tamanho; 1 é a célula do personagem. */
  size?: readonly [number, number];
  /** Giro máximo para cada lado, em radianos. */
  turn?: number;
  /** Quanto estica na vertical por metro por segundo. */
  stretch?: number;
  /** Brilho mínimo, mesmo sem luz nenhuma. */
  glow?: number;
  /**
   * Largura e altura em metros. Com isto não há glifo: cada um é uma mancha translúcida, que tinge o fundo das células por
   * onde passa. É para névoa e para o corpo da água; a mancha é cortada pelo que estiver na frente, célula a célula.
   */
  veil?: readonly [number, number];
  /** Quanto a mancha é desfiada, de 0 (lisa) a 1 (rasgada). */
  ragged?: number;
  /** Zoom, em pixels por unidade, em que aparecem todos. De mais longe, menos: senão eles se fecham num bloco. */
  full?: number;
  /** Quanto escurece o que está logo atrás de cada um, de 0 a 1, para ele se ler. */
  plate?: number;
}

/**
 * Enxame de glifos fora da grade: cada um é um caractere inteiro que anda livre pela tela, pixel a pixel. É para o
 * que se move o tempo todo, como água caindo; o que tem forma e volume fica melhor na grade. Coloque na cena como
 * qualquer objeto. Tudo depende só de `weather.time`: a mesma hora dá a mesma imagem.
 */
export class LooseGlyphs extends Object3D {
  readonly isLooseGlyphs = true;
  readonly options: Readonly<Required<Omit<LooseGlyphsOptions, 'own' | 'veil'>> & Pick<LooseGlyphsOptions, 'own' | 'veil'>>;
  readonly glyphs: readonly number[];

  constructor(options: LooseGlyphsOptions) {
    super();
    this.options = { size: [1, 1], turn: 0, stretch: 0, glow: 0.4, plate: 0.5, full: 205, ragged: 1, ...options };
    const { glyphs, colors, paths, steps, period, count, own } = this.options;
    this.glyphs = [...glyphs].map(glyphIndex);
    const bad = [...glyphs].filter((ch, i) => this.glyphs[i]! < 1 || CONTOUR_ONLY.includes(ch));
    if (bad.length) throw new Error(`glifo3d: "${bad.join('')}" não pode ser glifo solto (fora do atlas, ou só de contorno)`);
    if (!glyphs || glyphs.length > MAX_GLYPHS || !colors.length || colors.length > MAX_COLORS) throw new RangeError(`glifo3d: glifos soltos pedem de 1 a ${MAX_GLYPHS} glifos e de 1 a ${MAX_COLORS} cores`);
    if (steps < 2 || !paths.length || paths.length % (steps * 4) || !(period > 0) || count < 1) throw new RangeError('glifo3d: `paths` precisa de 4 números por ponto e `steps` pontos por caminho');
    if (own && own.length < count * 3) throw new RangeError('glifo3d: `own` precisa de 3 números por glifo: caminho, fase e opacidade');
  }

  /** Avisa a engine para liberar o que criou na GPU. */
  dispose(): void { this.dispatchEvent({ type: 'dispose' } as never); }
}

const vertexShader = /* glsl */ `
uniform float uTime, uPeriod, uTurn, uStretch, uGlow, uClimb, uFogDensity;
uniform vec2 uView, uSpan, uSize, uCellPx, uFogShape;
uniform sampler2D tPaths, tScenery, tDetail, tActor;
uniform vec4 uSceneryGrid, uDetailGrid, uActorGrid; // amostras por pixel, e a sobra da grade em pixels
uniform bool uDetailed, uOwnPath;
uniform vec2 uVeil;
uniform float uPpu;
flat out vec4 vSpot;
flat out vec2 vDeep; // profundidade e sorteio
in vec3 own; // caminho, fase, opacidade
uniform int uGlyphs[${MAX_GLYPHS}], uGlyphCount, uColorCount;
uniform vec3 uColors[${MAX_COLORS}];
out vec2 vUv;
flat out vec4 vColor;
flat out int vGlyph;
${LIGHT_GLSL}
float hash(int i, int turn, int salt) {
  uint n = uint(i) * 1597334673u ^ uint(turn) * 3812015801u ^ uint(salt) * 2798796415u;
  n ^= n >> 15; n *= 2246822519u; n ^= n >> 13; n *= 3266489917u; n ^= n >> 16;
  return float(n >> 8) / 16777216.0;
}
bool covered(sampler2D depth, vec4 grid, vec2 px, float own) {
  ivec2 at = ivec2(floor((floor(px) + grid.zw + 0.5) * grid.xy));
  if (any(lessThan(at, ivec2(0))) || any(greaterThanEqual(at, textureSize(depth, 0)))) return false;
  float front = texelFetch(depth, at, 0).a;
  return front > 0.0 && front < own - 0.1;
}
void main() {
  int i = gl_InstanceID;
  ivec2 table = textureSize(tPaths, 0);
  float clock = uTime / uPeriod + (uOwnPath ? own.y : hash(i, 0, 0)), along = fract(clock) * float(table.x - 1);
  int turn = int(floor(clock)), step = int(along), row = uOwnPath ? int(own.x + 0.5) : int(hash(i, turn, 1) * float(table.y));
  vec4 a = texelFetch(tPaths, ivec2(step, row), 0), b = texelFetch(tPaths, ivec2(step + 1, row), 0);
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // fora da tela
  vUv = position.xy + 0.5;
  vColor = vec4(0.0);
  vGlyph = uGlyphs[int(hash(i, turn, 2) * float(uGlyphCount))];
  if (a.w <= 0.0 || b.w <= 0.0) return;
  vec4 now = mix(a, b, along - float(step));
  vec3 world = (modelMatrix * vec4(now.xyz, 1.0)).xyz;
  vec4 view = viewMatrix * vec4(world, 1.0);
  vec2 px = ((projectionMatrix * view).xy * 0.5 + 0.5) * uSpan;
  float speed = distance(a.xyz, b.xyz) * float(table.x - 1) / uPeriod, tilt = (hash(i, turn, 3) * 2.0 - 1.0) * uTurn;
  vec2 size = uCellPx * mix(uSize.x, uSize.y, hash(i, turn, 4)) * vec2(1.0, 1.0 + uStretch * speed);
#ifdef VEIL
  size = uVeil * uPpu;
  tilt = 0.0;
  vSpot = vec4(px, size * 0.5);
  vDeep = vec2(-view.z, hash(i, turn, 6) * 90.0);
#else
  // Aparece ou some inteiro: nada de glifo cortado por uma pedra. Do personagem, não encosta nem na borda.
  if (covered(tScenery, uSceneryGrid, px, -view.z) || (uDetailed && covered(tDetail, uDetailGrid, px, -view.z))) return;
  for (int k = 0; k < 5; k++) {
    vec2 corner = k == 4 ? vec2(0.0) : vec2(k % 2 == 0 ? -0.5 : 0.5, k < 2 ? -0.5 : 0.5);
    if (covered(tActor, uActorGrid, px + corner * size, -view.z)) return;
  }
#endif
  vec3 light = scatteredLight(world);
  float strong = max(light.r, max(light.g, light.b));
  // A cor é a do enxame, com só um toque da cor da luz: água perto do fogo continua branca.
  float mist = exp(-uFogDensity * uFogShape.y * exp(-max(world.y - uFogShape.x, 0.0) / uFogShape.y) / uClimb);
  vColor = vec4(uColors[int(hash(i, turn, 5) * float(uColorCount))] * mix(vec3(1.0), light / max(strong, 1e-3), 0.1) * clamp(strong, uGlow, 1.0), now.w * mist * (uOwnPath ? own.z : 1.0));
  vec2 q = position.xy * size;
  px += vec2(q.x * cos(tilt) - q.y * sin(tilt), q.x * sin(tilt) + q.y * cos(tilt));
  gl_Position = vec4(px / uView * 2.0 - 1.0, 0.0, 1.0);
}`;

const fragmentShader = /* glsl */ `
precision highp float;
layout(location = 0) out vec4 oColor;
in vec2 vUv;
flat in vec4 vColor;
flat in int vGlyph;
uniform sampler2D tGlyphs;
uniform float uPlate;
void main() {
  // Meio texel para dentro, no nível usado: o glifo vizinho no atlas não vaza.
  float ink = texture(tGlyphs, vec2((float(vGlyph) + clamp(vUv.x, 0.06, 0.94)) / ${CHARSET.length}.0, clamp(vUv.y, 0.04, 0.96))).r;
  ink = pow(ink, 0.7); // reduzido, o traço fino vira cinza; isto devolve o corpo dele
  vec2 edge = min(vUv, 1.0 - vUv);
  oColor = vec4(vColor.rgb * ink, ink + (1.0 - ink) * uPlate * smoothstep(0.0, 0.25, min(edge.x, edge.y))) * vColor.a;
}`;

/** A mancha: uma cor só por célula, como o fundo de um terminal, com a borda e o miolo desfiados por ruído. */
const veilShader = /* glsl */ `
precision highp float;
layout(location = 0) out vec4 oColor;
flat in vec4 vColor, vSpot;
flat in vec2 vDeep;
uniform sampler2D tScenery, tDetail, tActor;
uniform vec4 uSceneryGrid, uDetailGrid, uActorGrid;
uniform vec2 uCellPx, uVeil;
uniform float uRagged;
uniform bool uDetailed;
float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f *= f * (3.0 - 2.0 * f);
  return mix(mix(dice(i), dice(i + vec2(1, 0)), f.x), mix(dice(i + vec2(0, 1)), dice(i + vec2(1, 1)), f.x), f.y);
}
/** 1 sem nada na frente, 0 com algo claramente na frente. Perto do limite apaga aos poucos: névoa não tem corte reto no chão. */
float open(sampler2D depth, vec4 grid, vec2 px, float give) {
  ivec2 at = ivec2(floor((floor(px) + grid.zw + 0.5) * grid.xy));
  if (any(lessThan(at, ivec2(0))) || any(greaterThanEqual(at, textureSize(depth, 0)))) return 1.0;
  float front = texelFetch(depth, at, 0).a;
  return front > 0.0 ? 1.0 - smoothstep(0.1, 0.1 + give, vDeep.x - front) : 1.0;
}
void main() {
  vec2 px = (floor((gl_FragCoord.xy + uActorGrid.zw) / uCellPx) + 0.5) * uCellPx - uActorGrid.zw, d = (px - vSpot.xy) / vSpot.zw;
  float r = dot(d, d), give = uVeil.x * 0.32;
  if (r >= 1.0 || vColor.a <= 0.0) discard;
  float seen = min(open(tScenery, uSceneryGrid, px, give), open(tActor, uActorGrid, px, 0.05));
  if (uDetailed) seen = min(seen, open(tDetail, uDetailGrid, px, give));
  float body = noise(d * vec2(2.4, 1.7) + vDeep.y) * 0.65 + noise(d * vec2(6.5, 4.0) + vDeep.y * 1.7) * 0.35;
  oColor = vec4(vColor.rgb, 1.0) * vColor.a * (1.0 - r) * (1.0 - r) * mix(1.0, smoothstep(0.1, 0.8, body), uRagged) * seen;
}`;

/** O que a engine sabe do quadro e o enxame precisa. */
export interface LooseFrame {
  camera: GridCamera;
  width: number;
  height: number;
  layers: { scenery: AsciiLayer; detail: AsciiLayer | null; character: AsciiLayer };
  frames: { scenery: GridFrame; detail: GridFrame; character: GridFrame };
}

/**
 * Desenha os enxames por cima da imagem pronta. Da cena 3D ele só lê a profundidade, para saber o que está tapado:
 * a cor vem da lista de cores do enxame, e a forma, do atlas.
 */
export class LoosePass {
  private readonly scene = new Scene();
  private readonly meshes = new Map<LooseGlyphs, Mesh<InstancedBufferGeometry, ShaderMaterial>>();
  private readonly shared;
  private readonly bitmap: Texture;

  constructor(weather: Weather, lights: LightUniforms) {
    this.bitmap = bitmapTexture(new GlyphAtlas({ cellWidth: STORED.width, cellHeight: STORED.height, samplesX: 1, samplesY: 1, weight: 'heavy' }));
    this.bitmap.minFilter = LinearMipmapLinearFilter;
    this.bitmap.magFilter = LinearFilter;
    this.bitmap.generateMipmaps = true;
    const { uTime, uFogDensity, uFogShape } = weather.uniforms, tex = () => ({ value: null as Texture | null });
    this.shared = {
      uTime, uFogDensity, uFogShape, uClimb: { value: 1 }, tGlyphs: { value: this.bitmap }, uView: { value: new Vector2() }, uSpan: { value: new Vector2() }, uCellPx: { value: new Vector2() }, uPpu: { value: 1 },
      tScenery: tex(), tDetail: tex(), tActor: tex(), uSceneryGrid: { value: new Vector4() }, uDetailGrid: { value: new Vector4() }, uActorGrid: { value: new Vector4() }, uDetailed: { value: false }, ...lights,
    };
    this.scene.matrixWorldAutoUpdate = false;
  }

  render(renderer: WebGLRenderer, swarms: readonly LooseGlyphs[], { camera, width, height, layers, frames }: LooseFrame): void {
    this.scene.children.length = 0;
    const ppu = (this.shared.uPpu.value = camera.pixelsPerUnit);
    for (const s of swarms) {
      const mesh = this.meshOf(s);
      mesh.matrixWorld.copy(s.matrixWorld);
      mesh.geometry.instanceCount = Math.ceil(s.options.count * Math.min(1, (ppu / s.options.full) ** 2));
      this.scene.children.push(mesh);
    }
    const u = this.shared, grid = (at: Vector4, layer: AsciiLayer, frame: GridFrame) => {
      const o = layer.options;
      at.set(o.samplesX / o.cellWidth, o.samplesY / o.cellHeight, frame.x.offset, frame.y.offset);
    };
    // Células de 1 pixel: a mesma vista das grades, sem sobra nenhuma.
    const { x, y } = camera.align(width, height, 1, 1), { character, detail, scenery } = layers;
    u.uSpan.value.set(x.count, y.count);
    u.uView.value.set(width, height);
    u.uCellPx.value.set(character.options.cellWidth, character.options.cellHeight);
    u.uClimb.value = Math.sin(camera.pitch);
    u.tScenery.value = scenery.gbuffer.normalDepth;
    u.tActor.value = character.gbuffer.normalDepth;
    u.tDetail.value = detail?.gbuffer.normalDepth ?? null;
    u.uDetailed.value = detail !== null;
    grid(u.uSceneryGrid.value, scenery, frames.scenery);
    grid(u.uActorGrid.value, character, frames.character);
    if (detail) grid(u.uDetailGrid.value, detail, frames.detail);
    camera.object.layers.set(0);
    renderer.setRenderTarget(null);
    renderer.render(this.scene, camera.object);
  }

  dispose(): void {
    for (const s of [...this.meshes.keys()]) this.free(s);
    this.bitmap.dispose();
  }

  private meshOf(s: LooseGlyphs): Mesh<InstancedBufferGeometry, ShaderMaterial> {
    let mesh = this.meshes.get(s);
    if (mesh) return mesh;
    const o = s.options, geometry = new InstancedBufferGeometry(), paths = new DataTexture(o.paths, o.steps, o.paths.length / o.steps / 4, RGBAFormat, FloatType);
    geometry.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    if (o.own) geometry.setAttribute('own', new InstancedBufferAttribute(o.own, 3));
    paths.needsUpdate = true;
    mesh = new Mesh(geometry, new ShaderMaterial({
      name: 'ascii:loose', glslVersion: GLSL3, vertexShader, fragmentShader: o.veil ? veilShader : fragmentShader, defines: o.veil ? { VEIL: 1 } : {}, depthTest: false, depthWrite: false, transparent: true,
      // Cor já multiplicada pela tinta: assim a chapa escura por trás do glifo não o suja.
      blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
      uniforms: {
        ...this.shared, tPaths: { value: paths }, uOwnPath: { value: !!o.own }, uPeriod: { value: o.period }, uTurn: { value: o.turn }, uStretch: { value: o.stretch }, uGlow: { value: o.glow }, uPlate: { value: o.plate },
        uSize: { value: new Vector2(...o.size) }, uVeil: { value: new Vector2(...(o.veil ?? [0, 0])) }, uRagged: { value: o.ragged },
        uGlyphs: { value: Array.from({ length: MAX_GLYPHS }, (_, i) => s.glyphs[i] ?? 0) }, uGlyphCount: { value: s.glyphs.length },
        // Como no passe final, a cor sai em sRGB.
        uColors: { value: Array.from({ length: MAX_COLORS }, (_, i) => new Color(o.colors[i] ?? 0).convertLinearToSRGB()) }, uColorCount: { value: o.colors.length },
      },
    }));
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false;
    this.meshes.set(s, mesh);
    s.addEventListener('dispose' as never, () => this.free(s));
    return mesh;
  }

  private free(s: LooseGlyphs): void {
    const mesh = this.meshes.get(s);
    if (!mesh) return;
    this.meshes.delete(s);
    mesh.geometry.dispose();
    (mesh.material.uniforms.tPaths!.value as Texture).dispose();
    mesh.material.dispose();
  }
}
