import type { PatternKind } from './patterns';
import { MAX_MATERIALS } from '../ascii/ids';
import { Color, type ColorRepresentation, DataTexture, FloatType, NearestFilter, RGBAFormat, Vector2, Vector3 } from 'three';
import { CHARSET, CONTOUR_ONLY, type GlyphAtlas } from '../atlas/glyph-atlas';

export interface SurfaceDetail {
  /** Tamanho do grão em unidades de mundo, por eixo do objeto. Valores diferentes criam fibras. */
  size: [number, number, number];
  /** Quanto o grão clareia/escurece a superfície, 0..1. */
  strength: number;
  /** Para onde o grão corre, em unidades por segundo de `weather.time`. É o que faz o fogo subir. */
  flow?: [number, number, number];
}

/** Peças que se repetem na superfície, presas ao objeto. Precisam ser maiores que uma célula para aparecer. */
export interface SurfacePattern {
  /**
   * `stones`: fiadas de pedra; `cells`: placas irregulares; `planks`: tábuas no sentido do maior lado;
   * `tiles`: telhas; `tufts`: tufos de grama.
   */
  kind: PatternKind;
  /** Largura e altura da peça, em unidades de mundo. */
  size: [number, number];
  /** Contraste entre as peças e nas juntas, 0..1. Padrão 0,8. */
  strength?: number;
  /** Quanto a borda da peça tomba e responde à luz, 0..1. Padrão 0,5. */
  relief?: number;
  /**
   * Quanto cada célula sorteia o próprio glifo, 0..1. Em 0 (padrão) a peça inteira usa o mesmo, como um
   * tijolo; perto de 1 os glifos se misturam dentro dela, como em grama, terra e folhagem.
   */
  grain?: number;
  /** Segunda cor: parte das peças puxa para ela. */
  tint?: ColorRepresentation;
}

export interface WaterDef {
  /** Força das ondas, 0..2. */
  waves?: number;
  /** Concentração dos reflexos das luzes: maior, pontos menores e mais raros. */
  shine?: number;
  /** Quanto a água espelha as luzes, 0..1. Padrão 1. Baixo, ela guarda a própria cor perto do fogo. */
  mirror?: number;
  /**
   * Água clara: por ela se vê o fundo, com pedras desta cor sobre areia da outra. Só com `current`, e a malha precisa também do
   * atributo `shoal`, a distância até a margem: é dela que sai a profundidade.
   */
  clear?: { stone: ColorRepresentation; sand: ColorRepresentation; /** Quanto do céu ela devolve, de 0 (debaixo da terra) a 1. Sem isto, 1. */ sky?: number };
  /**
   * Cor dos riscos que descem com a corrente. Sem ela, a água é parada. A malha precisa do atributo `flow`, com
   * quatro números por vértice: posição de margem a margem, posição rio abaixo (as duas em unidades de mundo),
   * força da corrente e espuma, estas de 0 a 1.
   */
  current?: ColorRepresentation;
  /** Velocidade da corrente, em unidades por segundo. Padrão 1. */
  speed?: number;
  /** Queda d'água: fios soltos na cor do material, com a cor de `current` nas beiradas; nos vãos se vê o que há atrás. */
  fall?: boolean;
}

export interface AsciiMaterialDef {
  /** Glifos do volume, em qualquer ordem; o espaço vale. Os de contorno (/ \ | - ( )) são recusados. */
  glyphs: string;
  color: ColorRepresentation;
  /** Brilho da tinta no ponto mais escuro e no mais claro, 0..1. */
  ink?: [number, number];
  /** >1 usa glifos mais vazios no meio-tom; <1, mais cheios. */
  gamma?: number;
  /**
   * Quanto o sorteio mistura os glifos. Até 1, só os de densidade parecida; acima disso (3 a 6) a densidade
   * vira um pontilhado, bom quando o conjunto dá um salto. Padrão 0,5.
   */
  variety?: number;
  detail?: SurfaceDetail;
  pattern?: SurfacePattern;
  /** Brilho extra do contorno; 0 desliga os contornos deste material. */
  contour?: number;
  /** Peso das dobras internas, 0..1. Em 0 sobra só a silhueta (folhagem, por exemplo). */
  crease?: number;
  /**
   * Força do contorno entre partes do mesmo objeto (um tufo na frente de outro). 1 é igual ao de
   * fora; 0 deixa só a silhueta contra outro objeto, e a luz e a densidade mostram o volume. Padrão 1.
   */
  inner?: number;
  /**
   * Quanto o glifo anterior resiste à troca, 0..1. Padrão 1: superfície parada não cintila. O que se
   * move sozinho precisa de menos, ou congela; água já usa 0,25.
   */
  hold?: number;
  /** Brilho próprio, somado à luz da cena. Não ilumina os outros: para isso, junte uma PointLight. */
  glow?: number;
  /**
   * Cor do brilho próprio onde a superfície encara a câmera; na borda fica `color`. Dá o miolo claro de
   * uma chama ou de uma lâmpada. Sem ela, o brilho inteiro tem a cor do material.
   */
  core?: ColorRepresentation;
  /**
   * Quanto da cor da célula enche o fundo dela, 0..1. Padrão 0: vale o `engine.wash`, que é leve. Perto de 1 a superfície
   * fica lisa, sem glifo à vista: é para água limpa. Não vale para personagem: para ele há `body`.
   */
  fill?: number;
  /**
   * O `fill` de quem está na camada de personagens: quanto do tom da superfície enche o fundo da célula, 0..1. De longe, a letra miúda é quase toda vão, e uma
   * roupa escura vira um buraco com contorno; com 0,4 as dobras aparecem. Padrão 0.
   */
  body?: number;
  /**
   * Quanto a sombra apaga o glifo, 0..1. Padrão 0. Em 1, onde a luz direta não chega a célula fica só com o tom de fundo
   * (peça um espaço em `glyphs`, e um pouco de `fill` para o tom aparecer). O volume passa a ser lido pela sombra.
   */
  shade?: number;
  /**
   * Quanto a superfície espelha o que está em cima dela, 0..1, quando `engine.optics.reflections` está ligado. É para o que é
   * plano e deitado: gelo, água parada, piso polido. Padrão 0; água usa 0,55.
   */
  mirror?: number;
  /**
   * Quanto este material pesa a mais quando divide uma célula com outro, 0 (padrão) em diante. É para o que é mais fino que uma letra: com 1,5 um
   * bordado que cobre um terço da célula fica com ela, e a linha sai inteira em vez de pontilhada.
   */
  rank?: number;
  /** Superfície de água: ondas, reflexo das luzes e anéis de chuva. Pensada para malhas planas. */
  water?: WaterDef;
}

export interface AsciiMaterialRecord {
  id: number;
  name: string;
  glyphs: number[];
  color: Color;
  ink: [number, number];
  gamma: number;
  variety: number;
  detail: SurfaceDetail;
  pattern: { kind: PatternKind; size: [number, number]; strength: number; relief: number; grain: number; tint: Color | null } | null;
  contour: number;
  crease: number;
  inner: number;
  hold: number;
  glow: number;
  fill: number;
  body: number;
  shade: number;
  mirror: number;
  rank: number;
  core: Color;
  water: { waves: number; shine: number; mirror: number; current: Color | null; speed: number; fall: boolean; clear: { stone: Color; sand: Color; sky: number } | null } | null;
  /** @internal O que o shader da superfície lê: os mesmos objetos para todas as peças deste material. */
  live: Record<string, { value: unknown }>;
}
const alive = (r: Omit<AsciiMaterialRecord, 'live'>): AsciiMaterialRecord['live'] => ({
  uAlbedo: { value: r.color }, uCore: { value: r.core }, uGlow: { value: r.glow },
  uDetailSize: { value: new Vector3(...r.detail.size) }, uDetailStrength: { value: r.detail.strength }, uDetailFlow: { value: new Vector3(...(r.detail.flow ?? [0, 0, 0])) },
  uPatternSize: { value: new Vector2(...(r.pattern?.size ?? [1, 1])) }, uPatternStrength: { value: r.pattern?.strength ?? 0 }, uRelief: { value: r.pattern?.relief ?? 0 },
  uTint: { value: r.pattern?.tint ?? r.color }, uTintAmount: { value: r.pattern?.tint ? 1 : 0 },
});

/** @internal Máximo de glifos por material. */
export const MAX_SET = 28;
/** @internal Texels de cabeçalho por linha na textura de materiais. */
export const MATERIAL_HEADER = 4;

export class MaterialLibrary {
  private readonly records: AsciiMaterialRecord[] = [];
  private readonly byName = new Map<string, AsciiMaterialRecord>();
  /** @internal Incrementa a cada definição; as camadas usam para saber quando refazer a textura. */
  version = 0;

  /** Última passada em toda definição, na criação e na troca. Serve para um perfil gráfico ajustar materiais sem que ninguém mais saiba. */
  adapt: (name: string, def: AsciiMaterialDef) => AsciiMaterialDef = (_name, def) => def;

  define(name: string, def: AsciiMaterialDef): AsciiMaterialRecord {
    if (this.byName.has(name)) throw new Error(`Material "${name}" já foi definido`);
    def = this.adapt(name, def);
    const id = this.records.length;
    if (id >= MAX_MATERIALS) throw new Error(`Limite de ${MAX_MATERIALS} materiais`);
    const made = this.make(id, name, def), record = { ...made, live: alive(made) };
    this.records[id] = record;
    this.byName.set(name, record);
    this.version++;
    return record;
  }

  /**
   * Troca a aparência de um material já em uso: tudo que é feito dele muda junto, sem refazer malha nem shader. Serve para vestir um
   * lugar ou um personagem com outra paleta. O tipo do padrão não muda (ele faz parte do shader), e água fica de fora.
   */
  retune(name: string, def: AsciiMaterialDef): AsciiMaterialRecord {
    const old = this.get(name), next = this.make(old.id, name, this.adapt(name, def));
    if (old.water || next.water) throw new Error(`Material "${name}": água não troca de aparência`);
    if (old.pattern?.kind !== next.pattern?.kind) throw new Error(`Material "${name}": o padrão era "${old.pattern?.kind ?? 'nenhum'}" e não pode virar "${next.pattern?.kind ?? 'nenhum'}"`);
    // Só o que está dentro de cada objeto muda: as peças prontas apontam para ele.
    const fresh = alive(next);
    for (const [key, u] of Object.entries(old.live)) u.value = fresh[key]!.value;
    Object.assign(old, next);
    this.version++;
    return old;
  }

  private make(id: number, name: string, def: AsciiMaterialDef): Omit<AsciiMaterialRecord, 'live'> {
    const chars = [...new Set(def.glyphs)];
    const forbidden = chars.filter((c) => CONTOUR_ONLY.includes(c));
    if (forbidden.length) throw new Error(`Material "${name}": ${forbidden.join(' ')} só pode aparecer em contornos`);
    const unknown = chars.filter((c) => !CHARSET.includes(c));
    if (unknown.length) throw new Error(`Material "${name}": glifo fora do ASCII imprimível: ${unknown.join(' ')}`);
    if (chars.length < 2 || chars.length > MAX_SET) throw new Error(`Material "${name}": use de 2 a ${MAX_SET} glifos`);
    return {
      id, name,
      glyphs: chars.map((c) => CHARSET.indexOf(c)),
      color: new Color(def.color),
      ink: def.ink ?? [0.3, 1],
      gamma: def.gamma ?? 1,
      variety: def.variety ?? 0.5,
      detail: def.detail ?? { size: [1, 1, 1], strength: 0 },
      pattern: def.pattern ? { ...def.pattern, strength: def.pattern.strength ?? 0.8, relief: def.pattern.relief ?? 0.5, grain: def.pattern.grain ?? 0, tint: def.pattern.tint === undefined ? null : new Color(def.pattern.tint) } : null,
      contour: def.contour ?? 1.2,
      crease: def.crease ?? 0.8,
      inner: def.inner ?? 1,
      hold: def.hold ?? (def.water ? 0.25 : 1),
      glow: def.glow ?? 0,
      fill: def.fill ?? 0,
      body: def.body ?? 0,
      shade: def.shade ?? 0,
      mirror: def.mirror ?? (def.water && !def.water.fall ? 0.55 : 0),
      rank: def.rank ?? 0,
      core: new Color(def.core ?? def.color),
      water: def.water ? {
        waves: def.water.waves ?? 1, shine: def.water.shine ?? 70, mirror: def.water.mirror ?? 1, speed: def.water.speed ?? 1, fall: def.water.fall ?? false,
        current: def.water.current === undefined ? null : new Color(def.water.current),
        clear: def.water.clear ? { stone: new Color(def.water.clear.stone), sand: new Color(def.water.clear.sand), sky: def.water.clear.sky ?? 1 } : null,
      } : null,
    };
  }

  has(name: string): boolean { return this.byName.has(name); }

  get(name: string): AsciiMaterialRecord {
    const r = this.byName.get(name);
    if (!r) throw new Error(`Material ASCII não definido: "${name}"`);
    return r;
  }

  get all(): readonly AsciiMaterialRecord[] { return this.records; }

  /**
   * @internal
   * Uma linha por material, com os glifos já em ordem de densidade no atlas da camada.
   * [0] quantidade, densidade mínima, densidade máxima, gama
   * [1] tinta mínima, tinta máxima, variedade, contorno
   * [2] peso das dobras, resistência à troca de glifo, contorno interno, sorteio por célula
   * [3] fundo cheio, quanto a sombra apaga o glifo, quanto o brilho próprio vaza, quanto espelha
   * [4...] índice e densidade de cada glifo; no primeiro, também quanto o material pesa na disputa pela célula
   */
  toTexture(atlas: GlyphAtlas): DataTexture {
    const width = MATERIAL_HEADER + MAX_SET, height = Math.max(1, this.records.length);
    const data = new Float32Array(width * height * 4);
    for (const m of this.records) {
      const sorted = [...m.glyphs].sort((a, b) => atlas.density[a]! - atlas.density[b]!);
      const row = m.id * width * 4;
      data.set([sorted.length, atlas.density[sorted[0]!]!, atlas.density[sorted.at(-1)!]!, m.gamma], row);
      data.set([m.ink[0], m.ink[1], m.variety, m.contour], row + 4);
      data.set([m.crease, m.hold, m.inner, m.pattern?.grain ?? 0, m.fill, m.shade, Math.min(1.5, Math.max(0, m.glow - 0.25)), m.mirror], row + 8);
      sorted.forEach((g, i) => data.set([g, atlas.density[g]!, i ? 0 : m.rank, i ? 0 : m.body], row + (MATERIAL_HEADER + i) * 4));
    }
    const t = new DataTexture(data, width, height, RGBAFormat, FloatType);
    t.minFilter = t.magFilter = NearestFilter;
    t.needsUpdate = true;
    return t;
  }
}
