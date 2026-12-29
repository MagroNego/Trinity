import { AttachedBindMode, Bone, BufferAttribute, BufferGeometry, Color, type ColorRepresentation, HalfFloatType, InstancedMesh, type Light, type Material, Matrix4, Mesh, NearestFilter, NoToneMapping, type Object3D, Scene, type ShaderMaterial, Skeleton, SkinnedMesh, type Texture, UnsignedByteType, Vector2, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget } from 'three';
import type { FontWeight, GlyphAtlas } from './atlas/glyph-atlas';
import { createComposePass, sheetTexture } from './ascii/compose-pass';
import { MAX_OBJECT } from './ascii/ids';
import { AsciiLayer, type DepthCues, type Occluder } from './ascii/layer';
import { createMaskPass } from './ascii/mask-pass';
import { type Grade, NO_OPTICS, type Optics, OpticsPass } from './ascii/optics';
import { type Tear, TearPass } from './ascii/tear-pass';
import { DEPTH_STEP, GridCamera, type GridFrame } from './camera/grid-camera';
import { MaterialLibrary } from './materials/library';
import { createSilhouetteMaterial, createSurfaceMaterial, type LayerUniforms } from './materials/surface-material';
import { FrameStats } from './metrics/frame-stats';
import { type Contact, LightRig, MAX_POINT, unseen } from './scene/lights';
import { type LooseGlyphs, LoosePass } from './scene/loose-glyphs';
import { RainField } from './scene/rain';
import { PointShadows } from './scene/point-shadow';
import { createDepthMaterial, ShadowMap } from './scene/shadow';
import { walk } from './scene/walk';
import { Weather } from './scene/weather';

/**
 * Grades de caracteres. `scenery` é a normal. `detail` tem células com metade do lado e também fica presa
 * ao mundo: é para o que é pequeno e parado. `character` tem as mesmas células finas, mas anda junto com o
 * personagem principal.
 */
export type LayerName = 'scenery' | 'detail' | 'character';

export interface CellSize { width: number; height: number }

/** Tamanho M, escolhido na Etapa 1. A célula do personagem fica com 6x10. */
export const DEFAULT_CELL: Readonly<CellSize> = { width: 12, height: 20 };

export interface AsciiEngineOptions {
  canvas: HTMLCanvasElement | OffscreenCanvas;
  /** Tamanho da imagem em pixels físicos. */
  width: number;
  height: number;
  /** Célula do cenário; sem ela, `DEFAULT_CELL`. Largura e altura pares: a das grades finas tem metade de cada lado. */
  cell?: CellSize;
  /** Célula só do personagem, em pixels. Sem ela, é a das grades finas. */
  characterCell?: CellSize;
  background?: ColorRepresentation;
  /** Peso da letra em cada grade. As duas finas usam o mesmo. */
  weight?: { scenery?: FontWeight; character?: FontWeight };
}

export interface AddOptions {
  /** Padrão: `scenery`. Com função, decide por malha: a parede numa grade, a porta em outra. */
  layer?: LayerName | ((mesh: Mesh, source: Material) => LayerName);
  /** Nome do material ASCII, ou função que escolhe a partir da malha e do material original. */
  material: string | ((mesh: Mesh, source: Material) => string);
  /**
   * Tapa as luzes com `castShadow`. Padrão: sim. Com função, decide por malha: o vidro em volta de
   * uma lâmpada, por exemplo, não pode projetar sombra.
   */
  castShadow?: boolean | ((mesh: Mesh) => boolean);
}

const THREE_LAYER: Record<LayerName, number> = { scenery: 0, character: 1, detail: 3 };
/** Camada do Three.js com tudo que projeta sombra, além da camada de desenho. */
const CASTERS = 2;
/** Células finas (de personagem e de detalhe) por lado da célula do cenário. */
export const CHARACTER_RATIO = 2;
/** Amostras da cena por célula, em cada camada. */
/** Revezando, quantas células do cenário são desenhadas além da tela, de cada lado: é o quanto a câmera pode andar num quadro. */
const SPARE = 3;
/**
 * O feitio de uma malha: comum, repetida ou com ossos. Cada um pede outro shader, e um material só servindo a dois faria o Three.js procurar de novo o
 * shader certo a cada troca. Por isso cada feitio tem o material dele.
 */
type Kind = '' | 'muitos:' | 'ossos:';
const kindOf = (mesh: Mesh): Kind => ((mesh as InstancedMesh).isInstancedMesh ? 'muitos:' : (mesh as SkinnedMesh).isSkinnedMesh ? 'ossos:' : '');
/** Uma cena que só guarda a lista do que desenhar. `depth`: para mapa de sombra. */
function listing(depth = false): Scene { const s = new Scene(); s.matrixWorldAutoUpdate = false; if (depth) s.overrideMaterial = createDepthMaterial(); return s; }
/** Quem andou mais que isto num quadro, em metros, não correu: foi posto noutro lugar. */
const LEAP = 1.6;
const AT = new Vector3();
/** Um desenho do mundo: onde a câmera estava, em pixels, em que grades ele caiu e o que havia nele. */
interface Drawn { x: number; y: number; step: number; frame: GridFrame; small: GridFrame; raining: AsciiLayer | null; detailed: boolean }
/** O que está na tela, em letras, e `next`, a cena já desenhada que ainda não virou letra. */
interface Held extends Drawn { key: string; of: Record<LayerName, AsciiLayer>; next: Drawn | null; /** O trabalho do último quadro. */ turn: 'tudo' | 'cena' | 'letras' }

/**
 * Quanto trabalho vai em cada letra. `lean` olha a cena menos vezes para escolher o mesmo tipo de letra, do mesmo tamanho: perde um pouco do traço fino, e
 * a cena, as bordas e a escolha custam perto da metade. É para placa fraca; o tamanho da letra é outra conta, a de `setCell`.
 */
export type Effort = 'full' | 'lean';
/** Amostras da cena por letra em cada grade, em quantos pontos se procura a sombra de canto de cada amostra, quantas faces de sombra de lampião se refazem por quadro e o lado do mapa de sombra do sol. */
const EFFORT = {
  // O mundo na letra fina toma a tela toda: com 24 amostras por letra a imagem era a mesma, e o quadro, um quarto mais caro.
  full: { scenery: { x: 5, y: 8 }, detail: { x: 3, y: 5 }, character: { x: 4, y: 6 }, taps: 16, lamps: Infinity, sun: 2048 },
  lean: { scenery: { x: 3, y: 5 }, detail: { x: 2, y: 3 }, character: { x: 3, y: 4 }, taps: 6, lamps: 6, sun: 1024 },
} as const;

/** Alcance da sombra de canto, em unidades de mundo. */
const REACH = { scenery: 0.34, detail: 0.13, character: 0.13 } as const;

/** Ordem de desenho de `through`: quem tapa, depois o vulto, depois o resto (0). */
const COVER = -2, SILHOUETTE = -1;
/** Quanto o vulto finge estar mais perto que o dono dele. Maior que qualquer personagem. */
const IN_FRONT = 14;

const ANCHOR = new Vector3(), FRONT = new Vector3();
const BLACK = new Color(0), COLOR = new Color();

/** Outra malha com a mesma forma e os mesmos ossos. */
function twinOf(mesh: Mesh, material: Material): Mesh {
  if (!(mesh as SkinnedMesh).isSkinnedMesh) return new Mesh(mesh.geometry, material);
  const { skeleton, bindMatrix, bindMode } = mesh as SkinnedMesh, twin = new SkinnedMesh(mesh.geometry, material);
  twin.bindMode = bindMode;
  twin.bind(skeleton, bindMatrix);
  return twin;
}

type Sorted = { z: number; id: number; renderOrder: number; object: Object3D; geometry: { boundingSphere: { radius: number } | null } };
/**
 * Desenha primeiro o que tem a ponta mais perto da câmera; o chão, enorme, fica por último. O que está
 * tapado nem chega a ser colorido, e colorir é o que mais custa. A ordem padrão do Three.js é por material.
 * `renderOrder` vem antes de tudo.
 */
const nearestFirst = (camera: { near: number; far: number }) => {
  const reach = ({ z, object, geometry }: Sorted) => z + ((geometry.boundingSphere?.radius ?? 0) * object.matrixWorld.getMaxScaleOnAxis() * 2) / (camera.far - camera.near);
  return (a: Sorted, b: Sorted) => a.renderOrder - b.renderOrder || reach(a) - reach(b) || a.id - b.id;
};

export class AsciiEngine {
  readonly scene = new Scene();
  readonly camera = new GridCamera();
  readonly materials = new MaterialLibrary();
  /** Relógio, vento, neblina e chuva. */
  readonly weather = new Weather();
  /**
   * Reforço da profundidade, de 0 a 1. `occlusion` escurece os cantos e o que fica logo atrás de um
   * contorno; `fade` apaga aos poucos o que está mais ao fundo que o centro da tela e `haze` puxa
   * essa parte para a cor do céu. `halo` apaga o que está atrás do personagem, em volta dele, e `rim`
   * acende a borda do corpo. Nada disso escolhe glifo: só muda a tinta (e a luz do personagem).
   */
  readonly depth = { occlusion: 0.75, fade: 0.34, haze: 0.45, halo: 0.6, rim: 0.5 };
  /**
   * Fundo de cada célula, de 0 a 1: uma sombra da cor do próprio caractere, igual na célula inteira.
   * Fecha as superfícies sem clarear a cena; 0 deixa o fundo liso.
   */
  wash = 0.1;
  /**
   * Luz e lente: brilho que vaza, reflexos, desfoque, rastro, feixes de luz e mistura de tamanhos de letra. Tudo em contas por
   * célula, e tudo desligado (0) até o jogo pedir; o que está em 0 não custa nada.
   */
  readonly optics: Optics = { ...NO_OPTICS };
  /** Cor geral da imagem, por célula. */
  readonly grade: Grade = { saturation: 1, contrast: 1, light: new Vector3(1, 1, 1), shadow: new Vector3() };
  /** Ponto do mundo que fica nítido com `optics.blur`; null é o centro da tela. */
  focusOn: Vector3 | null = null;
  readonly stats: FrameStats;
  /**
   * Personagem que carrega a grade da camada `character`. Andando, o corpo dele não atravessa
   * células, então só troca de glifo o que muda de pose. É o primeiro personagem adicionado, a
   * menos que o jogo escolha outro; null prende a grade no mundo.
   */
  characterAnchor: Object3D | null = null;
  /** @internal Exposto para testes e ferramentas. */
  readonly renderer: WebGLRenderer;
  /** @internal */
  layers!: Record<LayerName, AsciiLayer>;

  /**
   * Revezamento, para telas rápidas: num quadro sai a cena; no outro, as sombras, as letras dessa cena, os reflexos e o brilho. Os personagens, os efeitos
   * soltos e a câmera andam em todos. Como a câmera é ortográfica e as letras são presas ao mundo, a parte que esperou só desliza, sem borrar e sem
   * trocar de letra. O que se mexe no mundo, como água e folha, passa a andar na metade da taxa: ligue acima de uns 100 quadros por segundo.
   */
  relay = false;
  /**
   * Quadros gerados: guarda uma borda a mais do mundo, para `interpose` poder deslizá-lo entre dois quadros de verdade. Quem chama intercala:
   * `render`, `interpose`, `render`… Enquanto está ligado, não há revezamento: cada quadro de verdade é inteiro.
   */
  generate = false;
  /** Ver `Effort`. Trocar no meio do jogo monta as grades outra vez: `prepareCell` depois da troca evita o tranco. */
  get effort(): Effort { return this.work; }
  set effort(to: Effort) {
    if (to === this.work) return;
    this.work = to;
    const { cellWidth: width, cellHeight: height } = this.layers.scenery.options;
    this.setCell({ width, height });
  }
  private work: Effort = 'full';
  /** @internal Onde cada grade caiu no último quadro. */
  frames!: Record<LayerName, GridFrame>;

  /** @internal Grade da chuva, igual à do cenário; null enquanto não chove. */
  rainLayer: AsciiLayer | null = null;

  private characterCell: CellSize | null = null;
  private readonly weight: Required<NonNullable<AsciiEngineOptions['weight']>>;
  private readonly lights = new LightRig();
  private readonly rain = new RainField(this.weather, this.lights);
  private shadow: ShadowMap | null = null;
  /**
   * Numa cena quase parada, por quantos quadros a sombra do sol pode ser reaproveitada enquanto a câmera não se mexe. Zero, o normal, a refaz sempre. É para uma
   * maquete ou um menu: o que anda ficaria com a sombra atrasada.
   */
  stillShadows = 0;
  /** @internal */
  pointShadows: PointShadows | null = null;
  private readonly compose = createComposePass();
  private readonly maskPass = createMaskPass();
  private loosePass: LoosePass | null = null;
  private opticsPass: OpticsPass | null = null;
  /** Onde a câmera estava no quadro anterior, em pixels de mundo, e o relógio de então. */
  private readonly passed = { x: 0, y: 0, time: 0, valid: false };
  /** Enxames visíveis neste quadro. */
  private readonly swarms: LooseGlyphs[] = [];
  /** @internal Uma amostra por célula do cenário; ver mask-pass.ts. */
  mask: WebGLRenderTarget | null = null;
  private sheet: { of: AsciiLayer; actor: AsciiLayer; wide: GlyphAtlas | null; texture: Texture } | null = null;
  private readonly air = new Color();
  private readonly surfaces = new Map<string, ShaderMaterial>();
  /** Materiais de antes do `add`, devolvidos no `remove`. */
  private readonly originals = new WeakMap<Object3D, Material | Material[]>();
  private readonly strangers = new WeakSet<Object3D>();
  /** O que `look` pediu, por objeto adicionado. */
  private readonly looks = new WeakMap<Object3D, { id: number; flash: Vector4; vanish: number }>();
  /** O que `through` montou, por objeto. */
  private readonly silhouettes = new Map<Object3D, { twins: Mesh[]; covers: Map<Mesh, number> }>();
  /** Malhas visíveis que fazem sombra neste quadro. */
  private readonly casters: Mesh[] = [];
  private contacts: Contact[] = [];
  /** Há algo visível na grade `detail`? Sem nada, ela não roda. */
  private detailed = false;
  private readonly occlusion: Record<LayerName, LayerUniforms>;
  private width: number;
  private height: number;
  private nextObjectId = 1;
  private viewKey = '';
  /** O último desenho do mundo. É o que o revezamento reaproveita. */
  private held: Held | null = null;
  private lastAnchor: Object3D | null = null;

  constructor(options: AsciiEngineOptions) {
    this.width = options.width;
    this.height = options.height;
    this.weight = { scenery: 'medium', character: 'heavy', ...options.weight };
    this.renderer = new WebGLRenderer({
      canvas: options.canvas, antialias: false, alpha: false, depth: false, stencil: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setOpaqueSort(nearestFirst(this.camera.object));
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('glifo3d: a GPU precisa de EXT_color_buffer_float');
    this.renderer.autoClear = false;
    this.renderer.toneMapping = NoToneMapping;
    this.renderer.setPixelRatio(1);
    this.stats = new FrameStats(gl);
    options.canvas.addEventListener('webglcontextrestored', this.onRestored);
    const occlusion = (on: boolean): LayerUniforms => ({
      uCellWorld: { value: new Vector2(1, 1) }, uRim: { value: 0 },
      uOcclude: { value: on }, tOccluder: { value: null }, uOccluderScale: { value: new Vector2(1, 1) }, uOccluderShift: { value: new Vector2() }, uOccludeBias: { value: 0.04 },
    });
    this.occlusion = { scenery: occlusion(false), detail: occlusion(true), character: occlusion(true) };
    this.compose.uniforms.uBackground.value.set(options.background ?? '#07080b');
    // O passe final trabalha em sRGB, como texto de tela; o Color guarda linear.
    this.compose.uniforms.uBackground.value.convertLinearToSRGB();
    this.setCell(options.cell ?? DEFAULT_CELL, options.characterCell);
    this.resize(options.width, options.height);
  }

  /**
   * Troca o tamanho da célula em tempo de execução. Largura e altura pares. `character` dá ao personagem a sua própria, menor que a das
   * grades finas: mais letras no corpo dele, e nada muda no mundo. Uma vez dada, vale nas trocas seguintes; `null` a desfaz, e a dele volta a
   * acompanhar as finas.
   */
  setCell(cell: CellSize, given?: CellSize | null): void {
    if (given !== undefined) this.characterCell = given;
    const { width: w, height: h } = cell, character = this.characterCell;
    if (character && !(character.width >= 3 && character.height >= 4)) throw new RangeError(`Célula do personagem ${character.width}x${character.height}: pequena demais para uma letra`);
    if (!(w >= 4 && h >= 4) || w % CHARACTER_RATIO || h % CHARACTER_RATIO) {
      throw new RangeError(`Célula ${w}x${h}: use múltiplos de ${CHARACTER_RATIO}, a partir de 4, para as grades finas se encaixarem`);
    }
    // Só troca a grade que mudou: a letra do personagem não pode custar o histórico do mundo.
    const { scenery } = this.layers ?? {}, half = { width: w / CHARACTER_RATIO, height: h / CHARACTER_RATIO };
    const same = (l: AsciiLayer, size: CellSize) => l.options.cellWidth === size.width && l.options.cellHeight === size.height && l.options.effort === this.work;
    if (!scenery || !same(scenery, cell)) { if (this.rainLayer) this.shelve('rain', this.rainLayer); this.rainLayer = null; }
    const fit = (name: LayerName, size: CellSize) => {
      const l = this.layers?.[name];
      if (l && same(l, size)) return l;
      if (l) this.shelve(name, l);
      return this.grid(name, size);
    };
    this.layers = { scenery: fit('scenery', cell), detail: fit('detail', half), character: fit('character', character ?? half) };
  }

  /**
   * As grades de outros tamanhos de letra, à espera. O shader de cada uma é feito para o tamanho dela, e montá-lo de novo trava a tela: no Windows, por
   * perto de um segundo. Quem abre o mapa ou afasta a câmera vai e volta entre poucos tamanhos; guardada, a grade só gasta os shaders.
   */
  private readonly shelf = new Map<string, AsciiLayer>();
  private shelve(name: LayerName | 'rain', layer: AsciiLayer): void {
    const key = this.shelfKey(name, { width: layer.options.cellWidth, height: layer.options.cellHeight }, layer.options.effort);
    layer.rest();
    this.shelf.get(key)?.dispose();
    this.shelf.set(key, layer);
  }
  private shelfKey(name: string, { width, height }: CellSize, effort: Effort = this.work): string { return `${name}:${width}x${height}:${effort}`; }
  private grid(name: LayerName | 'rain', { width, height }: CellSize): AsciiLayer {
    const key = this.shelfKey(name, { width, height }), work = EFFORT[this.work], ready = this.shelf.get(key), world = name === 'rain' ? 'scenery' : name;
    this.shelf.delete(key);
    return ready ?? new AsciiLayer({
      cellWidth: width, cellHeight: height, samplesX: work[world].x, /* Mais amostras que pontos não mostram nada novo: a letra mais baixa do personagem pede uma linha a menos. */ samplesY: world === 'character' ? Math.min(work[world].y, height + 1) : work[world].y, taps: work.taps, effort: this.work, weight: world === 'scenery' ? this.weight.scenery : this.weight.character,
      threeLayer: name === 'rain' ? 0 : THREE_LAYER[world], depthThreshold: world === 'scenery' ? 0.14 : 0.06,
    });
  }
  /** Deixa pronto outro tamanho de letra, com os shaders montados, para a troca não travar. Chame numa hora em que ninguém vê. */
  prepareCell(cell: CellSize, character: CellSize | null = this.characterCell): void {
    const half = { width: cell.width / CHARACTER_RATIO, height: cell.height / CHARACTER_RATIO };
    for (const [name, size] of [['scenery', cell], ['detail', half], ['character', character ?? half]] as const) {
      const now = this.layers[name].options;
      if ((now.cellWidth === size.width && now.cellHeight === size.height) || this.shelf.has(this.shelfKey(name, size))) continue;
      const l = this.grid(name, size);
      l.compile(this.renderer);
      this.shelve(name, l);
    }
  }

  /** Novo tamanho da imagem, em pixels físicos. Uma janela minimizada informa 0: vale como 1. */
  resize(width: number, height: number): void {
    this.width = Math.max(1, Math.floor(width));
    this.height = Math.max(1, Math.floor(height));
    this.renderer.setSize(this.width, this.height, false);
  }

  /**
   * Materiais que ficam na grade fina mesmo quando `add` pede o cenário. É por aqui que um perfil gráfico liga mais letras por tela sem mexer em
   * quem monta a cena. Só vale para o que for adicionado depois.
   */
  fine: (material: string) => boolean = () => false;

  /**
   * Coloca um objeto na cena, trocando os materiais dele e dos filhos pelos materiais ASCII. Para
   * prendê-lo a outro objeto, chame depois `pai.add(objeto)`.
   */
  add<T extends Object3D>(object: T, options: AddOptions): T {
    this.release(object); // de novo no mesmo objeto: a escolha parte dos materiais originais
    const id = this.nextObjectId++ & MAX_OBJECT, look = { id, flash: new Vector4(0, 0, 0, 0), vanish: 0 };
    this.looks.set(object, look);
    object.traverse((o) => {
      if (!(o as Mesh).isMesh) return;
      const mesh = o as Mesh, casts = options.castShadow ?? true, first = Array.isArray(mesh.material) ? mesh.material[0]! : mesh.material;
      const names = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).map((m) => (typeof options.material === 'string' ? options.material : options.material(mesh, m)));
      const asked = typeof options.layer === 'function' ? options.layer(mesh, first) : options.layer ?? 'scenery', layer = asked === 'scenery' && this.fine(names[0]!) ? 'detail' : asked;
      mesh.layers.set(THREE_LAYER[layer]);
      if (typeof casts === 'function' ? casts(mesh) : casts) mesh.layers.enable(CASTERS);
      this.originals.set(mesh, mesh.material);
      const kind = kindOf(mesh);
      mesh.material = Array.isArray(mesh.material) ? names.map((n) => this.surface(layer, n, false, kind)) : this.surface(layer, names[0]!, false, kind);
      mesh.onBeforeRender = (_r, _s, _c, _g, material) => {
        const m = material as ShaderMaterial;
        if (!m.uniforms.uObjectId) return; // passe de sombra
        m.uniforms.uObjectId.value = id;
        m.uniforms.uFlash!.value.copy(look.flash);
        m.uniforms.uVanish!.value = look.vanish;
        m.uniformsNeedUpdate = true;
      };
    });
    if (options.layer === 'character') { this.characterAnchor ??= object; this.actors.set(object, { at: new Vector3(), step: new Vector3(), seen: -1 }); }
    this.scene.add(object);
    return object;
  }

  /**
   * Assenta no chão algo das grades finas (`detail` e `character`), que não escurecem o cenário sozinhas:
   * o que está perto de `object` fica mais escuro. `radius` é mais ou menos a metade da largura do que
   * encosta no chão, e `height` a altura do centro acima do objeto. Num personagem, use os pés e o quadril.
   */
  contact(object: Object3D, radius: number, height = radius * 0.6): void {
    const old = this.contacts.find((c) => c.object === object);
    if (old) Object.assign(old, { radius, height });
    else this.contacts.push({ object, radius, height });
  }

  /**
   * Muda a aparência de um objeto inteiro sem trocar o material dele. `flash` puxa a cor para `color`, de 0 a 1: é o clarão
   * de quem levou um golpe. `vanish` desfaz o corpo em pedaços, de 0 (inteiro) a 1 (sumiu), com a borda na mesma cor. O que
   * não for dito fica como está. Vale para o que entrou com `add(object)`; um filho adicionado à parte tem a sua.
   */
  look(object: Object3D, { flash, vanish, color }: { flash?: number; vanish?: number; color?: ColorRepresentation }): void {
    const look = this.looks.get(object);
    if (!look) throw new Error('glifo3d: look() vale para objeto que entrou com engine.add()');
    if (color !== undefined) { const c = COLOR.set(color); look.flash.set(c.r, c.g, c.b, look.flash.w); }
    if (flash !== undefined) look.flash.w = Math.min(1, Math.max(0, flash));
    if (vanish !== undefined) look.vanish = Math.min(1, Math.max(0, vanish));
  }

  /**
   * Mostra o vulto de `object` através de quem está em `covers`: onde um deles o tapa, a forma aparece numa cor só, com o
   * contorno do material. O resto da oclusão não muda. O material precisa de `glow`, porque o vulto não recebe luz. Lista
   * vazia desliga. Vale para a grade `character`; chame de novo se o objeto ganhar malhas, ou se quem tapa mudar.
   */
  through(object: Object3D, covers: readonly Object3D[], material: string): void {
    const look = this.looks.get(object);
    if (!look) throw new Error('glifo3d: through() vale para objeto que entrou com engine.add()');
    this.hideSilhouette(object);
    if (!covers.length) return;
    const mine: Mesh[] = [], theirs = new Map<Mesh, number>();
    const actors = (root: Object3D, visit: (mesh: Mesh) => void) => root.traverse((o) => { if (this.originals.has(o) && o.layers.isEnabled(THREE_LAYER.character)) visit(o as Mesh); });
    actors(object, (mesh) => mine.push(mesh));
    for (const c of covers) actors(c, (mesh) => { theirs.set(mesh, mesh.renderOrder); mesh.renderOrder = COVER; });
    const twins = mine.map((mesh) => {
      const surface = this.surface('character', material, true, kindOf(mesh)), twin = twinOf(mesh, surface);
      twin.layers.set(THREE_LAYER.character);
      twin.renderOrder = SILHOUETTE;
      twin.frustumCulled = mesh.frustumCulled;
      twin.onBeforeRender = (_r, _s, camera) => {
        surface.uniforms.uObjectId!.value = look.id;
        surface.uniforms.uFront!.value = Math.max(0.01, -FRONT.setFromMatrixPosition(object.matrixWorld).applyMatrix4(camera.matrixWorldInverse).z - IN_FRONT);
        surface.uniformsNeedUpdate = true;
      };
      mesh.add(twin);
      return twin;
    });
    for (const t of twins) this.strangers.add(t); // não é do jogo: sem aviso de malha sem material
    this.silhouettes.set(object, { twins, covers: theirs });
  }

  /** Tira da cena e devolve os materiais originais. Geometrias e texturas continuam sendo do jogo. */
  remove(object: Object3D): void {
    object.removeFromParent();
    this.release(object);
    const gone = new Set<Object3D>();
    object.traverse((o) => void gone.add(o));
    this.contacts = this.contacts.filter((c) => !gone.has(c.object));
    if (this.characterAnchor === object) this.characterAnchor = null;
  }

  /** Desenha um quadro. */
  render(): void { this.draw(false); }

  /** Quem anda na grade dos personagens: onde estava no último quadro de verdade, e quanto andou nele. */
  private readonly actors = new Map<Object3D, { at: Vector3; step: Vector3; seen: number }>();
  private readonly path = { at: new Vector3(), step: new Vector3() };
  private count = 0;
  private track(): void {
    const far = (step: Vector3) => (step.lengthSq() > LEAP * LEAP ? step.set(0, 0, 0) : step), { target, sway } = this.camera;
    this.count++;
    AT.subVectors(target, sway);
    far(this.path.step.subVectors(AT, this.path.at));
    this.path.at.copy(AT);
    for (const [o, a] of this.actors) {
      if (!o.visible || o.parent !== this.scene) continue;
      AT.setFromMatrixPosition(o.matrixWorld);
      // Quem acabou de aparecer ainda não andou.
      if (a.seen === this.count - 1) far(a.step.subVectors(AT, a.at)); else a.step.set(0, 0, 0);
      a.at.copy(AT);
      a.seen = this.count;
    }
  }
  /** Leva todos adiante, em linha reta, `k` do que andaram no último quadro de verdade. Com `-k`, traz de volta. */
  private advance(k: number): void {
    this.camera.target.addScaledVector(this.path.step, k);
    for (const [o, { step, seen }] of this.actors) {
      if (seen !== this.count || step.lengthSq() < 1e-10) continue;
      o.traverse((p) => {
        const e = p.matrixWorld.elements;
        e[12]! += step.x * k; e[13]! += step.y * k; e[14]! += step.z * k;
        const skin = p as SkinnedMesh;
        if (skin.isSkinnedMesh && skin.bindMode === AttachedBindMode) skin.bindMatrixInverse.copy(p.matrixWorld).invert();
      });
    }
  }

  /**
   * Um quadro gerado, entre dois de verdade, sem o jogo ter andado: o mundo já desenhado desliza com a câmera, sem trocar de letra, e quem está na
   * grade dos personagens segue na velocidade em que ia. `k` é que fração do último quadro de verdade já passou, e `seconds`, quanto tempo é isso.
   * Custa uma parte do quadro inteiro. Devolve `false`, sem desenhar nada, quando não há o que deslizar: a câmera girou, chegou mais perto, ou a
   * borda acabou. Aí a vez é de um quadro de verdade.
   */
  interpose(k: number, seconds: number): boolean {
    if (!this.generate || !this.held || this.optics.mix > 0 || this.characterAnchor !== this.lastAnchor) return false;
    this.advance(k);
    const time = this.weather.time, { center, right, up, back } = this.camera.view(this.width, this.height), ppu = this.camera.pixelsPerUnit;
    const fits = this.viewKey === this.angle() && this.slide({ x: Math.round(center.dot(right) * ppu), y: Math.round(center.dot(up) * ppu), step: Math.round(center.dot(back) / DEPTH_STEP) }) !== null;
    if (fits) { this.weather.time += seconds; this.draw(true); this.weather.time = time; }
    this.advance(-k);
    return fits;
  }
  private angle(): string { const { pixelsPerUnit, yaw, pitch } = this.camera; return `${pixelsPerUnit}|${yaw}|${pitch}`; }

  /** `between`: um quadro gerado, em que só a grade dos personagens é refeita. */
  private draw(between: boolean): void {
    this.stats.begin();
    // O alfa 0 é o que diz "nada aqui". A cada quadro, porque o Three.js o perde junto com o contexto.
    this.renderer.setClearColor(BLACK, 0);
    const { scenery, detail, character } = this.layers, stage = <T>(name: string, work: () => T): T => this.stats.gpu.stage(name, work);
    const { cellWidth, cellHeight } = scenery.options, { cellWidth: fineWidth, cellHeight: fineHeight } = detail.options, { cellWidth: actorWidth, cellHeight: actorHeight } = character.options;
    const ppu = this.camera.pixelsPerUnit;
    const view = this.camera.view(this.width, this.height);
    // Zoom ou giro mudam o que cada célula de mundo significa: o histórico não vale mais.
    const viewKey = this.angle();
    if (viewKey !== this.viewKey) {
      scenery.invalidateHistory();
      detail.invalidateHistory();
      character.invalidateHistory();
      this.opticsPass?.forget();
      this.passed.valid = false;
      this.viewKey = viewKey;
    }
    if (this.characterAnchor !== this.lastAnchor) {
      character.invalidateHistory();
      this.lastAnchor = this.characterAnchor;
    }
    if (!between) { walk(this.scene, this.found); if (this.generate) this.track(); }
    this.scene.matrixWorldAutoUpdate = false; // já está em dia; são várias passadas por quadro
    if (!between) { this.casters.length = this.swarms.length = 0; for (const { scene } of this.stages) scene.children.length = 0; for (const scene of this.casting) scene.children.length = 0; }
    this.detailed = false;
    // De quem é a vez. Sem um desenho anterior que sirva, os dois trabalhos caem no mesmo quadro.
    const now = { x: Math.round(view.center.dot(view.right) * ppu), y: Math.round(view.center.dot(view.up) * ppu), step: Math.round(view.center.dot(view.back) / DEPTH_STEP) };
    const relay = this.relay && !this.generate && this.optics.mix === 0, old = relay || between ? this.slide(now) : null, world = !between && old?.turn !== 'tudo' && old?.turn !== 'cena', light = !between && (!old || !world);
    // As luzes e o mapa de sombra delas andam juntos: a ordem delas na lista é a do mapa.
    if (!between) for (const o of this.found) if ((o as Light).isLight) unseen(o); else this.inspect(o);
    if (light) this.lights.collect(this.found, view);
    if (!between) this.lights.collectContacts(this.contacts, view);
    this.weather.update(this.materials);
    if (light) stage('sombras', () => this.castShadows());
    this.lights.pack();

    this.occlusion.character.uRim.value = this.depth.rim;
    this.occlusion.scenery.uCellWorld.value.set(cellWidth / ppu, cellHeight / ppu);
    this.occlusion.detail.uCellWorld.value.set(fineWidth / ppu, fineHeight / ppu);
    this.occlusion.character.uCellWorld.value.set(actorWidth / ppu, actorHeight / ppu);
    const pass = { renderer: this.renderer, camera: this.camera.object, pixelsPerUnit: ppu, library: this.materials };
    const apart = (grid: GridFrame, own: GridFrame) => ({ x: grid.x.offset - own.x.offset, y: grid.y.offset - own.y.offset });
    /** O cenário tapando outra grade: as letras dele, que caem em `lettered`, e as amostras, que caem em `sampled`. */
    const behind = (name: 'detail' | 'character', own: GridFrame, lettered: GridFrame, sampled = lettered): Occluder => {
      const occluder = { layer: scenery, shift: apart(lettered, own), deep: apart(sampled, own) }, o = this.occlusion[name];
      o.tOccluder.value = scenery.gbuffer.normalDepth;
      this.layers[name].samplesTo(occluder, o.uOccluderScale.value as Vector2, o.uOccluderShift.value as Vector2);
      return occluder;
    };
    // A cena nova, em amostras.
    const drawn = world ? ((): Drawn => {
      const { spare } = this, frame = this.camera.align(this.width, this.height, cellWidth, cellHeight, null, spare);
      stage('chão', () => scenery.scene({ ...pass, scene: this.stage.scenery, frame }));
      const raining = this.drawRain(frame); // antes de a câmera ir para as grades finas
      const small = this.camera.align(this.width, this.height, fineWidth, fineHeight, null, spare * CHARACTER_RATIO);
      if (this.detailed) { behind('detail', small, frame); stage('mundo', () => detail.scene({ ...pass, scene: this.stage.detail, frame: small })); }
      return { ...now, frame, small, raining, detailed: this.detailed };
    })() : null;
    // As letras dela: no mesmo quadro ou, revezando, no seguinte.
    const fresh = old ? (light ? old.next : null) : drawn;
    if (fresh) stage('letras', () => {
      const { frame, small, raining } = fresh;
      scenery.letters({ ...pass, frame, cues: this.cues('scenery'), occluder: null });
      raining?.letters({ ...pass, frame, cues: { ...this.cues('scenery'), occlusion: 0 }, occluder: { layer: scenery, shift: { x: 0, y: 0 } } });
      if (fresh.detailed) detail.letters({ ...pass, frame: small, cues: this.cues('detail'), occluder: behind('detail', small, frame) }); else detail.skip();
    });
    // O que se vê, em letras, e a cena que está nas amostras: a mesma, ou uma mais nova.
    const { frame, small, raining, detailed } = fresh ?? old!, deep = drawn ?? fresh ?? old!.next ?? old!;
    this.detailed = detailed;
    const anchor = this.characterAnchor && ANCHOR.setFromMatrixPosition(this.characterAnchor.matrixWorld);
    const actor = this.camera.align(this.width, this.height, actorWidth, actorHeight, anchor);
    stage('gente', () => character.render({
      ...pass, scene: this.stage.character, frame: actor, cues: this.cues('character'),
      occluder: behind('character', actor, frame, deep.frame), detail: detailed ? { layer: detail, shift: apart(small, actor) } : null,
    }));
    if (this.tear && this.tear.amount > 0) this.rip(this.tear, character, actor, anchor, view);
    this.scene.matrixWorldAutoUpdate = true;
    this.frames = { scenery: frame, detail: small, character: actor };
    if (!old) this.held = { ...drawn!, key: this.heldKey(), of: this.layers, next: null, turn: 'tudo' };
    else if (!between) this.held = { ...this.held!, ...(light && this.held!.next), next: drawn, turn: drawn ? 'cena' : 'letras' };

    this.mask ??= new WebGLRenderTarget(1, 1, { count: 2, type: UnsignedByteType, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false });
    this.mask.textures[1]!.type = HalfFloatType;
    this.mask.setSize(scenery.cols, scenery.rows);
    const k = this.maskPass.uniforms;
    k.tSceneInk.value = scenery.ink;
    k.tActorGlyph.value = character.glyphs;
    k.tActorInk.value = character.ink;
    k.tDetailGlyph.value = detail.glyphs;
    k.tDetailInk.value = detail.ink;
    k.uDetailed.value = this.detailed;
    k.uOffset.value.set(frame.x.offset, frame.y.offset);
    k.uCell.value.set(cellWidth, cellHeight);
    k.uFine.value.set(fineWidth, fineHeight);
    k.uActorCell.value.set(actorWidth, actorHeight);
    k.uActorOffset.value.set(actor.x.offset, actor.y.offset);
    k.uDetailOffset.value.set(small.x.offset, small.y.offset);
    k.uRaining.value = raining !== null;
    k.tRainGlyph.value = raining?.glyphs ?? null;
    k.tRainInk.value = raining?.ink ?? null;
    this.maskPass.render(this.renderer, this.mask);

    const u = this.compose.uniforms;
    u.tMask.value = this.mask.texture;
    u.uHalo.value = this.depth.halo;
    u.uWash.value = this.wash;
    u.tSceneGlyph.value = scenery.glyphs;
    u.tSceneInk.value = scenery.ink;
    u.tMaterials.value = scenery.materialTexture;
    u.tActorGlyph.value = character.glyphs;
    u.tActorInk.value = character.ink;
    u.tDetailGlyph.value = detail.glyphs;
    u.tDetailInk.value = detail.ink;
    u.uRaining.value = raining !== null;
    u.tDrop.value = this.mask.textures[1]!;
    u.uOffset.value.set(frame.x.offset, frame.y.offset);
    u.uCell.value.set(cellWidth, cellHeight);
    u.uFine.value.set(fineWidth, fineHeight);
    u.uActorCell.value.set(actorWidth, actorHeight);
    u.uDetailOffset.value.set(small.x.offset, small.y.offset);
    u.uActorOffset.value.set(actor.x.offset, actor.y.offset);
    const mask = this.mask.texture, wide = light ? stage('lente', () => this.lookThrough(view, mask)) : this.tint();
    // Os glifos das grades cabem numa textura só; ela é refeita quando a célula muda ou a grade grande entra.
    if (this.sheet?.of !== scenery || this.sheet.actor !== character || this.sheet.wide !== wide) {
      this.sheet?.texture.dispose();
      this.sheet = { of: scenery, actor: character, wide, texture: sheetTexture([scenery.atlas, detail.atlas, character.atlas, ...(wide ? [wide] : [])]) };
    }
    u.tSheet.value = this.sheet.texture;
    u.uSheet.value.set(cellHeight, cellHeight + fineHeight, cellHeight + fineHeight + actorHeight);
    stage('imagem', () => this.compose.render(this.renderer, null));
    if (this.swarms.length) {
      this.loosePass ??= new LoosePass(this.weather, this.lights);
      const loose = this.loosePass;
      stage('folhas', () => loose.render(this.renderer, this.swarms, { camera: this.camera, width: this.width, height: this.height, layers: { scenery, detail: this.detailed ? detail : null, character }, frames: this.frames, deep: { scenery: deep.frame, detail: deep.small } }));
    }
    this.stats.end();
  }

  /** Um personagem cuja imagem falha; ver `Tear`. `null` quando ninguém falha, e aí nada disto roda. */
  tear: Tear | null = null;
  private tearPass: TearPass | null = null;
  /** Monta o shader da falha já, numa hora em que ninguém vê. */
  prepareTear(): void { if (!this.tearPass) { this.tearPass = new TearPass(); this.tearPass.compile(this.renderer); } }
  private rip(tear: Tear, layer: AsciiLayer, { x, y }: GridFrame, anchor: Vector3 | null, { right, up }: { right: Vector3; up: Vector3 }): void {
    this.prepareTear();
    const { cellWidth, cellHeight } = layer.options, ppu = this.camera.pixelsPerUnit, { glyphs, ink, cols, rows } = layer;
    const origin = { x: (anchor ? anchor.dot(right) * ppu : 0) + x.cell * cellWidth, y: (anchor ? anchor.dot(up) * ppu : 0) + y.cell * cellHeight };
    this.tearPass!.render(this.renderer, tear, { glyphs, ink, cols, rows, cellWidth, cellHeight, origin, ppu, right, up }, (name) => this.materials.get(name).id);
    layer.shown = this.tearPass!.target;
  }

  /** O último desenho do mundo, já no lugar em que a câmera está agora; `null` se ele, ou o que vem depois dele, não cobre mais a tela. */
  private slide(now: { x: number; y: number; step: number }): Held | null {
    const h = this.held;
    if (!h || h.of !== this.layers || h.key !== this.heldKey() || h.step !== now.step) return null;
    const { scenery, detail } = this.layers;
    const fits = (f: GridFrame, l: AsciiLayer) => f.x.offset >= 0 && f.y.offset >= 0 && f.x.offset + this.width <= f.x.count * l.options.cellWidth && f.y.offset + this.height <= f.y.count * l.options.cellHeight;
    const move = <T extends Drawn>(d: T): T | null => {
      const moved = (f: GridFrame): GridFrame => ({ x: { ...f.x, offset: f.x.offset + now.x - d.x }, y: { ...f.y, offset: f.y.offset + now.y - d.y } }), frame = moved(d.frame), small = moved(d.small);
      return fits(frame, scenery) && fits(small, detail) ? { ...d, frame, small } : null;
    };
    const shown = move(h), next = h.next && move(h.next);
    return shown && (next || !h.next) ? { ...shown, next } : null;
  }
  /** Células do cenário desenhadas além da tela, de cada lado, para o mundo poder deslizar. */
  private get spare(): number { return this.relay || this.generate ? SPARE : 0; }
  private heldKey(): string { return `${this.viewKey}|${this.width}x${this.height}|${this.spare}`; }

  /** A cor geral do quadro. */
  private tint(): null {
    const { grade } = this, u = this.compose.uniforms;
    u.uTone.value.set(grade.saturation, grade.contrast);
    u.uLight.value.copy(grade.light);
    u.uShadow.value.copy(grade.shadow);
    return null;
  }

  /** Luz e lente deste quadro, e a cor geral, para a composição. Devolve o atlas da grade grande, se ela entrou. */
  private lookThrough(view: ReturnType<GridCamera['view']>, mask: Texture): GlyphAtlas | null {
    const { optics: o, frames, passed } = this, { scenery, detail, character } = this.layers, u = this.compose.uniforms, ppu = this.camera.pixelsPerUnit;
    this.tint();
    const x = view.center.dot(view.right) * ppu, y = view.center.dot(view.up) * ppu, dt = this.weather.time - passed.time;
    // Um salto da câmera (outro lugar) não é velocidade.
    const steps = dt > 0 && dt < 0.2 ? dt * 60 : 1, jump = Math.hypot(x - passed.x, y - passed.y) / steps > 160, still = !passed.valid || jump;
    const velocity = { x: still ? 0 : (x - passed.x) / steps, y: still ? 0 : (y - passed.y) / steps };
    Object.assign(passed, { x, y, time: this.weather.time, valid: true });
    const any = o.glow > 0 || o.reflections > 0 || o.blur > 0 || o.motion > 0 || o.shafts > 0 || o.halos > 0 || o.mix > 0;
    u.uAired.value = u.uMirrored.value = u.uLensed.value = u.uMixed.value = false;
    if (!any) return null;
    this.opticsPass ??= new OpticsPass(this.lights, this.weather.uniforms);
    const { focus, range, air } = this.cues('scenery'), eye = view.back.dot(this.camera.object.position), at = this.focusOn ? eye - view.back.dot(this.focusOn) : focus;
    const r = this.opticsPass.render(o, {
      renderer: this.renderer, camera: this.camera, layers: { scenery, detail: this.detailed ? detail : null, character }, frames, mask,
      focus: at, range, velocity, wet: Math.min(1, Math.max(0, this.weather.wet)), rain: this.weather.uniforms.uRain.value, shelter: this.weather.rain.shelter, air,
    });
    u.uAired.value = r.air !== null; u.tAir.value = r.air;
    u.uMirrored.value = r.mirror !== null; u.tMirror.value = r.mirror; u.tLetter.value = r.mirrored;
    u.uLensed.value = r.lens !== null; u.tLens.value = r.lens;
    u.uFocus.value.set(at, range, o.sharp, o.blur);
    u.uMixed.value = r.coarse !== null; u.tPlace.value = r.place;
    if (r.coarse) u.uParity.value.copy(r.coarse.parity);
    return r.coarse?.atlas ?? null;
  }

  /** Libera tudo que a engine criou na GPU. As geometrias do jogo ficam com ele. */
  dispose(): void {
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onRestored);
    for (const l of [...Object.values(this.layers), ...this.shelf.values()]) l.dispose();
    this.rainLayer?.dispose();
    this.rain.dispose();
    this.shadow?.dispose();
    this.pointShadows?.dispose();
    for (const scene of this.casting) (scene.overrideMaterial as Material).dispose();
    for (const m of [...this.surfaces.values(), ...this.ready.kinds.values()]) m.dispose();
    this.compose.dispose();
    this.maskPass.dispose();
    this.tearPass?.dispose();
    this.loosePass?.dispose();
    this.opticsPass?.dispose();
    this.mask?.dispose();
    this.sheet?.texture.dispose();
    this.renderer.dispose();
  }

  /** O navegador devolveu a GPU (o computador dormiu, o driver reiniciou): nada do que havia nela vale. */
  private readonly onRestored = (): void => {
    this.viewKey = ''; // descarta o histórico das duas grades
    this.pointShadows?.invalidate();
    this.stats.gpu.restore();
  };

  /** Sem material ASCII a malha não grava os dados que a engine lê, e simplesmente não aparece. */
  /**
   * O que cada etapa desenha, numa cena só dela. O Three.js percorre a cena toda a cada passada para achar umas poucas centenas de malhas entre milhares
   * de objetos; com a lista pronta, uma volta só serve às cinco. As malhas seguem sendo filhas de quem são: aqui só se guarda quem elas são.
   */
  private readonly stage: Record<LayerName, Scene> = { scenery: listing(), detail: listing(), character: listing() };
  private readonly stages = Object.entries(THREE_LAYER).map(([name, layer]) => ({ bit: 1 << layer, scene: this.stage[name as LayerName] }));
  /** Quem faz sombra, separado por feitio, cada um com o seu material de profundidade: a ordem não muda o mapa, e nenhum shader é trocado à toa. */
  private readonly shades: Record<Kind, Scene> = { '': listing(true), 'muitos:': listing(true), 'ossos:': listing(true) };
  private readonly casting = Object.values(this.shades);
  /** Tem um pai que é desenhado na mesma etapa? Então vai junto com ele. */
  private inside(o: Object3D, bit: number): boolean {
    for (let p = o.parent; p && p !== this.scene; p = p.parent) if ((p as Mesh).isMesh && p.layers.mask & bit) return true;
    return false;
  }
  /** O que está à vista neste quadro: luzes, malhas e glifos soltos. */
  private readonly found: Object3D[] = [];
  private readonly inspect = (o: Object3D): void => {
    if ((o as LooseGlyphs).isLooseGlyphs) { if ((o as LooseGlyphs).playing(this.weather.time)) this.swarms.push(o as LooseGlyphs); return; }
    if (this.originals.has(o)) {
      const { mask } = o.layers;
      if (mask & (1 << CASTERS)) { this.casters.push(o as Mesh); if (!this.inside(o, 1 << CASTERS)) this.shades[kindOf(o as Mesh)].children.push(o); }
      if (mask & (1 << THREE_LAYER.detail)) this.detailed = true;
      for (const { bit, scene } of this.stages) if (mask & bit && !this.inside(o, bit)) scene.children.push(o);
      return;
    }
    if (this.strangers.has(o)) return;
    this.strangers.add(o);
    console.warn(`glifo3d: ${o.type} "${o.name}" está na cena sem material ASCII e não aparece. Só malhas são desenhadas, e elas entram com engine.add()`);
  };

  private hideSilhouette(object: Object3D): void {
    const s = this.silhouettes.get(object);
    if (!s) return;
    for (const t of s.twins) t.removeFromParent();
    for (const [mesh, order] of s.covers) mesh.renderOrder = order;
    this.silhouettes.delete(object);
  }

  private release(object: Object3D): void {
    this.hideSilhouette(object);
    object.traverse((o) => {
      const material = this.originals.get(o);
      if (!material) return;
      (o as Mesh).material = material;
      o.onBeforeRender = () => {};
      this.originals.delete(o);
    });
  }

  private castShadows(): void {
    const u = this.lights.uniforms, index = u.uShadowLight.value;
    const lamps = u.uPointShadow.value.map((reach, i) => (i < u.uPointCount.value && reach > 0 ? { position: u.uPointPosition.value[i]!, distance: reach } : null));
    if (lamps.some(Boolean)) {
      this.pointShadows ??= new PointShadows(CASTERS, MAX_POINT);
      this.pointShadows.budget = EFFORT[this.work].lamps;
      this.pointShadows.render(this.renderer, this.casting, lamps, this.casters);
      u.tPointShadow.value = this.pointShadows.texture;
    }
    if (index < 0) return;
    const { sun } = EFFORT[this.work];
    if (this.shadow && this.shadow.size !== sun) { this.shadow.dispose(); this.shadow = null; }
    this.shadow ??= new ShadowMap(CASTERS, sun);
    this.shadow.render(this.renderer, this.casting, u.uDirDirection.value[index]!, this.camera.view(this.width, this.height), this.stillShadows);
    u.tShadow.value = this.shadow.texture;
    u.uShadowMatrix.value.copy(this.shadow.matrix);
    u.uShadowOffset.value = this.shadow.offset;
  }

  /** O foco é o centro da tela; no alto dela, o chão já está apagado por inteiro. De perto, a névoa não encolhe junto. */
  private cues(layer: LayerName): DepthCues {
    const { camera, depth } = this, { center, back, height } = camera.view(this.width, this.height);
    // `object` fica à frente de tudo; a profundidade gravada é a distância até ele.
    const focus = back.dot(camera.object.position) - back.dot(center);
    // O ar tem a cor do céu, clareada até o brilho 1: a névoa muda o tom, e `fade` cuida do brilho.
    const air = this.air.copy(this.lights.uniforms.uSky.value).convertLinearToSRGB(), shine = air.r * 0.299 + air.g * 0.587 + air.b * 0.114;
    if (shine > 1e-3) air.multiplyScalar(1 / shine); else air.setRGB(1, 1, 1);
    return { occlusion: depth.occlusion, reach: REACH[layer], fade: depth.fade, haze: depth.haze, air, focus, range: Math.max(4.5, (height / 2 / Math.tan(camera.pitch)) * 1.15) };
  }

  private drawRain(frame: GridFrame): AsciiLayer | null {
    if (this.weather.rain.amount <= 0) return null;
    const { scenery } = this.layers, o = scenery.options, ppu = this.camera.pixelsPerUnit;
    this.rainLayer ??= this.grid('rain', { width: o.cellWidth, height: o.cellHeight });
    // Uma gota anda mais de uma célula por quadro: não há glifo anterior a preservar.
    this.rainLayer.useHistory = false;
    const sample = { x: o.cellWidth / o.samplesX / ppu, y: o.cellHeight / o.samplesY / ppu };
    this.rain.update(this.camera, this.width, this.height, sample, this.materials, scenery.gbuffer.normalDepth);
    this.rainLayer.scene({ renderer: this.renderer, scene: this.rain.scene, camera: this.camera.object, frame });
    return this.rainLayer;
  }

  /** Um material de cada feitio de shader, guardado enquanto a engine viver: é por ele que o shader não se perde quando o último objeto sai de cena. */
  private readonly ready = { version: -1, kinds: new Map<string, ShaderMaterial>() };
  /**
   * Monta de antemão os shaders de tudo que a biblioteca de materiais sabe desenhar, em malha comum, em instâncias e com ossos. Sem isso, cada feitio
   * de telhado ou de muro trava o quadro em que aparece pela primeira vez. Não espera: o navegador monta em segundo plano. Chamar de novo só cuida do
   * que entrou na biblioteca desde a última vez.
   */
  prepareSurfaces(): void {
    const { ready, renderer } = this;
    if (ready.version === this.materials.version) return;
    ready.version = this.materials.version;
    const stage = new Scene(), shape = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(9), 3)).setAttribute('normal', new BufferAttribute(new Float32Array(9), 3)), bones = new Skeleton([new Bone()]);
    for (const def of this.materials.all) {
      const m = createSurfaceMaterial(def, this.lights, this.weather.uniforms, this.occlusion.scenery), kind = `${m.fragmentShader}|${Object.keys(m.defines)}`;
      if (ready.kinds.has(kind)) continue;
      ready.kinds.set(kind, m);
      stage.add(new Mesh(shape, m), new InstancedMesh(shape, m, 1));
      if (!def.water) { const skinned = new SkinnedMesh(shape, m); skinned.bind(bones, new Matrix4()); stage.add(skinned); }
    }
    if (!stage.children.length) return;
    // O shader sai conforme o alvo em que se desenha: tem de ser o mesmo do passe de cena.
    const target = renderer.getRenderTarget();
    renderer.setRenderTarget(this.layers.scenery.gbuffer.target);
    renderer.compile(stage, this.camera.object);
    renderer.compile(this.rain.scene, this.camera.object);
    renderer.setRenderTarget(target);
  }

  private surface(layer: LayerName, name: string, silhouette = false, kind: Kind = ''): ShaderMaterial {
    const key = `${kind}${silhouette ? 'vulto:' : ''}${layer}:${name}`;
    let m = this.surfaces.get(key);
    if (!m) {
      const def = this.materials.get(name), own = this.occlusion[layer];
      m = silhouette ? createSilhouetteMaterial(def, own) : createSurfaceMaterial(def, this.lights, this.weather.uniforms, own);
      this.surfaces.set(key, m);
    }
    return m;
  }
}
