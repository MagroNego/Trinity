/**
 * O painel da luta, desenhado como a cena: só caracteres, na grade dos personagens. O contorno é traço (`/ \ | - _`), a luz é `8`, e o
 * brilho se espalha de célula em célula. Os desenhos são feitos à mão, letra por letra: em tão poucas células, reduzir um desenho liso não fecha.
 */
import { GlyphAtlas } from '../../engine/atlas/glyph-atlas';
import { Cells, clamp, ICE, mix, MOONLIGHT, NIGHT, PALE, type Rgb, rgb, smooth, wild } from './cells';
import type { Skin } from './skin';

/** Célula em `rem`: 6 x 10 pixels em 1080p, e cresce com a tela, para o desenho ter sempre o mesmo tamanho aparente. */
const CELL = { w: 0.375, h: 0.625 };
const art = (s: TemplateStringsArray): string[] => String.raw(s).split('\n').slice(1);
/** Os poderes. `8` e `*` são luz; o resto é traço. */
export const SIGNS = {
  // A estrela em que ele se desfaz, e o vento atrás dela.
  investida: art`
          |
        \ 8 /
  -----  888
------- 88*88-
  -----  888
        / 8 \
          |`,
  crescente: art`
   ____
   \888\_
     \888\
      |888|
      |888|
    _/888/
   /888_/`,
  constelacao: art`
           \|/
   \|/    --*--
  --*--   //|\
  //|\\  //
 //   \|//
\|/  --*--
-*--   |`,
  // O disco fica vazio: quem brilha é a beira, mais grossa de um lado.
  eclipse: art`
     _______
   /888---\8\
  /88/     \8\
 |88|       |8|
 |88|       |8|
  \88\_   _/8/
   \_888888_/`,
  encanto: art`
   _______
 _/8888888\_
/88/---\888|
/-      /8/-
       /8/
      /8/
     /8/`,
  lua: art`
     ______
   /88888888\
  /88  888888\
 |888888888  8|
 |88888888   8|
  \88  888888/
   \_888888_/`,
} as const;
export type Power = keyof typeof SIGNS;
export const POWERS = Object.keys(SIGNS) as Power[];
/** Largura do lugar de cada poder, em células. */
export const SLOT = 17;
const LAMP = art`
     __
    (__)
   __||__
  /888888\
 /88888888\
 |--------|
 |        |
 |        |
 |        |
 |        |
 |________|
 \88888888/
   \_88_/`;
/** Meia largura da chama, de baixo para cima, cheia. */
const FLAME = [1.6, 2.6, 2.3, 1.4, 0.6];
/** Letras e algarismos em pontos de luz, 5 de altura; cada ponto são duas células, para ficar quadrado. Só o que os avisos usam. */
export const DOTS: Readonly<Record<string, readonly string[]>> = Object.fromEntries(Object.entries({
  0: '### # # # # # # ###', 1: ' #  ##   #   #  ###', 2: '###   # ### #   ###', 3: '###   #  ##   # ###', 4: '# # # # ###   #   #', 5: '### #   ###   # ###', 6: '### #   ### # # ###', 7: '###   #   #  #   # ', 8: '### # # ### # # ###', 9: '### # # ###   # ###',
  A: ' #  # # ### # # # #', B: '##  # # ##  # # ## ', C: ' ## #   #   #    ##', D: '##  # # # # # # ## ', E: '### #   ##  #   ###', G: ' ## #   # # # #  ##', I: '#|#|#|#|#', L: '#   #   #   #   ###', M: '#   #|## ##|# # #|#   #|#   #', N: '#  #|## #|# ##|#  #|#  #', O: '### # # # # # # ###', P: '### # # ### #   #  ', Q: ' ## |#  #|#  #|# # | # #', R: '##  # # ##  # # # #', S: ' ## #    #    # ## ', T: '###  #   #   #   # ', U: '# # # # # # # # ###', V: '# # # # # # # #  # ', X: '# # # #  #  # # # #', ' ': '  |  |  |  |  ',
}).map(([k, v]) => [k, v.includes('|') ? v.split('|') : [0, 4, 8, 12, 16].map((i) => v.slice(i, i + 3))]));

const BRASS = rgb('#d9b878'), RUST = rgb('#6d5733'), STEEL = rgb('#8b9cc8'), DEEP = rgb('#0d1535'), RED = rgb('#e8324a'), WOUND = rgb('#4a0f1f'), GLOW = rgb('#4468e0'), EMBER = rgb('#c02a44');
/** Do começo da casa ao fim: o caractere da ponta da barra diz a fração. */
const TIP = ':+x8';
interface Tint { dim: Rgb; bright: Rgb; low: Rgb; high: Rgb; glow: Rgb }
export const LIFE: Tint = { dim: rgb('#8fa8ec'), bright: PALE, low: rgb('#1b2c6e'), high: rgb('#4766c8'), glow: GLOW };
export const FROST: Tint = { dim: rgb('#7cc4e8'), bright: rgb('#f2fbff'), low: rgb('#123c5c'), high: rgb('#3a86b0'), glow: rgb('#2f86b8') };
export const weak = (beat: number): Tint => ({ dim: mix(rgb('#b04a60'), RED, beat), bright: mix(rgb('#ff9aa6'), PALE, beat), low: rgb('#4a0f1f'), high: rgb('#9c2238'), glow: EMBER });

export class Plate {
  readonly cells: Cells;
  private atlas: GlyphAtlas;
  /** Luz de cada célula nas vizinhas (três cores) e o quanto ela escurece a cena em volta. */
  private halo = new Float32Array(0);
  private readonly near = new Set<number>();

  constructor() {
    this.atlas = Plate.grid(16);
    this.cells = new Cells(this.atlas, 'folha');
  }
  private static grid(u: number): GlyphAtlas { return new GlyphAtlas({ cellWidth: Math.max(4, Math.round(CELL.w * u)), cellHeight: Math.max(7, Math.round(CELL.h * u)), samplesX: 5, samplesY: 8, weight: 'heavy' }); }

  resize({ u, width, height }: Skin): void {
    const atlas = Plate.grid(u);
    if (atlas.cellWidth !== this.atlas.cellWidth || atlas.cellHeight !== this.atlas.cellHeight) { this.atlas = atlas; this.cells.use(atlas); }
    this.cells.resize(width, height, devicePixelRatio || 1);
    this.halo = new Float32Array(this.cells.cols * this.cells.rows * 4);
  }

  /** Um caractere. `shine` é a luz que ele joga em volta, de 0 a 1; `tone`, o fundo da própria célula. */
  private put(x: number, y: number, ch: string, color: Rgb, alpha = 1, shine = 0, glow: Rgb = GLOW, tone?: Rgb, solid = 0.95): void {
    const { cells: c, halo, near } = this;
    c.ink(x, y, ch, color, alpha);
    for (let j = -2; j <= 2; j++) for (let i = -3; i <= 3; i++) {
      const p = x + i, q = y + j;
      if (p < 0 || q < 0 || p >= c.cols || q >= c.rows) continue;
      const at = q * c.cols + p, fall = Math.exp(-(i * i * 0.36 + j * j) / 2.2), k = at * 4;
      for (let n = 0; n < 3; n++) halo[k + n]! += glow[n]! * shine * fall;
      halo[k + 3] = Math.max(halo[k + 3]!, fall * alpha);
      near.add(at);
    }
    if (tone) { c.tone(x, y, tone, solid * alpha); this.own.add(y * c.cols + x); }
  }
  private readonly own = new Set<number>();

  /** Espalha a luz pelas células que não têm fundo próprio. */
  spread(): void {
    const { cells: c, halo, near, own } = this;
    for (const at of near) {
      const k = at * 4, sum = Math.max(halo[k]!, halo[k + 1]!, halo[k + 2]!), lit = 1 - Math.exp(-sum * 0.55), dark = halo[k + 3]!;
      if (!own.has(at) && (lit > 0.02 || dark > 0.05)) {
        const v = sum > 0 ? (lit * 0.62) / sum : 0;
        c.tone(at % c.cols, Math.floor(at / c.cols), [NIGHT[0] + halo[k]! * v, NIGHT[1] + halo[k + 1]! * v, NIGHT[2] + halo[k + 2]! * v], clamp(Math.max(0.8 * smooth(0.1, 0.8, dark), 0.75 * lit)));
      }
      halo.fill(0, k, k + 4);
    }
    near.clear();
    own.clear();
  }

  /** Um trecho cheio de `now`, o que acabou de sair até `ghost`, e o resto vazio. `rows` linhas a partir de `(x, y)`; `slant` encurta as de baixo. */
  private band(x: number, y: number, long: number, rows: number, now: number, ghost: number, t: Tint, slant = 0): void {
    const end = now * long, back = Math.max(end, ghost * long);
    for (let j = 0; j < rows; j++) for (let i = 0; i < long - j * slant; i++) {
      const front = smooth(end - long * 0.3, end, i + 0.5), part = end - i;
      if (part > 0.12) this.put(x + i, y + j, part >= 1 ? '8' : TIP[Math.floor(part * 4)]!, mix(t.dim, t.bright, front), 1, 0.12 + 0.32 * front, t.glow, mix(t.low, t.high, front));
      else if (i < back) this.put(x + i, y + j, 'x', RED, 1, 0.1, EMBER, WOUND);
      else this.put(x + i, y + j, ':', STEEL, 0.32, 0, GLOW, DEEP, 1.8);
    }
  }

  /** A vida e, por baixo dela, o luar, numa moldura só de traço. */
  vitals(x: number, y: number, long: number, life: number, ghost: number, moon: number, t: Tint): void {
    const line = mix(RUST, BRASS, 0.55), short = Math.round(long * 0.64), full = moon >= 1;
    for (let i = 0; i <= long; i++) this.put(x + i, y - 1, '_', line, 0.9);
    this.band(x, y, long, 2, life, ghost, t, 1);
    for (let j = 0; j < 3; j++) this.put(x - 1, y + j, '|', line, 0.9);
    for (let j = 0; j < 2; j++) this.put(x + long - j, y + j, '/', line, 0.9);
    for (let i = short; i < long - 2; i++) this.put(x + i, y + 2, '-', line, 0.75 * (1 - (i - short) / (long - short)));
    for (let i = 0; i < short; i++) {
      if (i < moon * short) this.put(x + i, y + 2, '=', full ? PALE : mix(rgb('#4a72e0'), rgb('#a9c4ff'), i / (moon * short)), 1, full ? 0.3 : 0.12, GLOW, full ? rgb('#2c49a8') : rgb('#14245c'));
      else this.put(x + i, y + 2, '-', STEEL, 0.32, 0, GLOW, DEEP, 1.8);
    }
  }

  /** A lanterna dele. A chama tem a altura do luar que resta. */
  lantern(x: number, y: number, moon: number, time: number): void {
    LAMP.forEach((row, j) => [...row].forEach((ch, i) => {
      if (ch === ' ') return;
      const lit = smooth(7, 0, Math.abs(j - 8)), body = ch === '8';
      this.put(x + i, y + j, body ? 'x' : ch, mix(RUST, BRASS, 0.35 + 0.65 * lit), 1, 0, GLOW, body ? mix(NIGHT, BRASS, 0.26) : undefined);
    }));
    const tall = 1.2 + 3.8 * moon, gust = 0.35 * Math.sin(time * 5.1) * Math.sin(time * 2.3);
    for (let j = 0; j < 4 + 1; j++) for (let i = 2; i < 10; i++) {
      const up = 4 - j, at = (up / tall) * 5, wide = at < 5 ? FLAME[Math.min(4, Math.floor(at))]! * (0.55 + 0.45 * moon) : 0, off = Math.abs(i - 5.5 - gust * up * 0.5), hot = clamp(1 - off / 3.2);
      // O vidro: o fundo já é azul, mais claro perto da chama.
      const glass = mix(NIGHT, MOONLIGHT, 0.08 + 0.16 * moon * hot);
      if (off < wide) this.put(x + i, y + 6 + j, '8', mix(MOONLIGHT, PALE, clamp(0.25 + hot * 0.8)), 1, 0.35 + 0.65 * moon, GLOW, mix(NIGHT, MOONLIGHT, 0.35 + 0.5 * hot));
      else if (j < 4) this.put(x + i, y + 6 + j, ' ', NIGHT, 1, 0, GLOW, glass);
    }
    // Cheia, ela solta umas faíscas.
    if (moon >= 1) for (let n = 0; n < 4; n++) { const s = (time * 0.45 + n * 0.25) % 1, i = Math.round(5.5 + Math.sin(time * 1.3 + n * 2.1) * 3.4); this.put(x + i, y + Math.round(4 - s * 6), wild(n, 1) > 0.5 ? '+' : '.', mix(MOONLIGHT, PALE, 0.5), Math.sin(Math.PI * s), 0.2); }
  }

  /** Um poder. `share` é o quanto já recarregou: as células acendem uma a uma, de baixo para cima. */
  sign(id: Power, x: number, y: number, share: number, ready: boolean, hot: number): void {
    const rows = SIGNS[id], wide = Math.max(...rows.map((r) => r.trimEnd().length)), left = x + Math.floor((SLOT - wide) / 2), marks: [number, number, string][] = [];
    for (let j = rows.length - 1; j >= 0; j--) [...rows[j]!].forEach((ch, i) => { if (ch !== ' ') marks.push([i, j, ch]); });
    marks.forEach(([i, j, ch], n) => {
      const on = ready || n < marks.length * share, light = ch === '8' || ch === '*';
      const color = ready || hot > 0 && on ? mix(light ? PALE : rgb('#9db8ff'), PALE, hot) : on ? rgb(light ? '#7f9be0' : '#5a74b8') : rgb('#46538a');
      const shine = on && (ready || hot > 0) ? (light ? 0.3 : 0.1) + 0.8 * hot : on ? 0.05 : 0;
      this.put(left + i, y + j, ch, color, 1, shine, GLOW, light ? mix(NIGHT, rgb('#4468e0'), on ? (ready || hot > 0 ? 0.42 + 0.4 * hot : 0.24) : 0.1) : undefined);
    });
  }

  /** A vida dela: a mesma barra, em gelo, fechada nas duas pontas. */
  lady(x: number, y: number, long: number, now: number, ghost: number): void {
    const line = mix(ICE, STEEL, 0.5);
    for (let i = 0; i < long; i++) this.put(x + i, y - 1, '_', line, 0.35 + 0.5 * Math.sin((Math.PI * i) / long));
    this.band(x, y, long, 2, now, ghost, FROST);
    this.put(x - 1, y, '/', line); this.put(x - 1, y + 1, '\\', line);
    this.put(x + long, y, '\\', line); this.put(x + long, y + 1, '/', line);
  }

  /**
   * Letras de luz a partir de `(x, y)`; `side` diz se o texto começa ali (0), se centra (0.5) ou se termina (1). `shown` é o quanto já
   * acendeu, da esquerda para a direita, e `beat`, o clarão.
   */
  words(text: string, x: number, y: number, side: number, beat: number, alpha: number, shown = 1): void {
    const letters = [...text.toUpperCase()].map((ch) => DOTS[ch] ?? DOTS[' ']!), wide = letters.reduce((n, l) => n + (l[0]!.length + 1) * 2, -2);
    let at = Math.round(x - wide * side), done = 0;
    for (const l of letters) {
      l.forEach((row, j) => [...row].forEach((dot, i) => {
        if (dot !== '#') return;
        for (let s = 0; s < 2; s++) {
          const k = (done + i * 2 + s) / wide, late = clamp((shown * 1.25 - k) * 5 - wild(at + i, j) * 0.6), hot = Math.max(beat, late * (1 - late) * 4);
          if (late > 0) this.put(at + i * 2 + s, y + j, '8', mix(mix(MOONLIGHT, PALE, 0.35 + 0.35 * (1 - j / 4)), PALE, hot), alpha * late, (0.22 + 0.7 * hot) * alpha * late, GLOW, mix(rgb('#1b2c6e'), rgb('#6f92f0'), hot));
        }
      }));
      at += (l[0]!.length + 1) * 2;
      done += (l[0]!.length + 1) * 2;
    }
  }
}
