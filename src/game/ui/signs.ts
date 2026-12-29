/**
 * Os sinais das skills no painel: um desenho em cor para cada uma, passado para células miúdas. O tom enche a célula e a letra marca a forma por
 * cima, como nos desenhos da bolsa: é o tom que deixa ler a figura de relance, no meio da luta.
 */
import { GlyphAtlas } from '../../engine/atlas/glyph-atlas';
import { gear } from '../../models/gear';
import { type Cells, clamp, glyph, mix, MOONLIGHT, NIGHT, PALE, type Rgb } from './cells';
import { type Drawing as Plain, sketch } from './icons';
import type { AshSkill } from '../ashes';
import type { Power } from './plate';
import type { Art } from './trade';

type Pen = CanvasRenderingContext2D;
const STEEL = '#eef3ff', MOON = '#79a4ff', DEEP = '#2f58d8', GOLD = '#e6b877', RED = '#f0566c';
/** Tinta que vai de uma cor a outra, de um ponto a outro. */
const fade = (g: Pen, x0: number, y0: number, x1: number, y1: number, ...stops: readonly string[]) => { const f = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => f.addColorStop(i / (stops.length - 1), s)); return f; };
const fill = (g: Pen, path: string, ink: string | CanvasGradient) => { g.fillStyle = ink; g.fill(new Path2D(path)); };
const line = (g: Pen, path: string, ink: string | CanvasGradient, wide: number) => { g.strokeStyle = ink; g.lineWidth = wide; g.stroke(new Path2D(path)); };
/** Um giro de lâmina: um arco que começa largo e termina em ponta. `flat` o deita no chão. */
const whirl = (g: Pen, x: number, y: number, r: number, flat: number, from: number, span: number, wide: number) => {
  const at = (a: number, d: number): [number, number] => [x + Math.cos(a) * d, y + Math.sin(a) * d * flat], n = 14;
  g.beginPath();
  for (let i = 0; i <= n; i++) g.lineTo(...at(from + (span * i) / n, r));
  for (let i = n; i >= 0; i--) g.lineTo(...at(from + (span * i) / n, r - wide * (i / n) ** 0.8));
  g.closePath();
  g.fillStyle = fade(g, ...at(from, r), ...at(from + span, r), DEEP, MOON, STEEL);
  g.fill();
};

/** Num quadro de 24 por 24. O ouro é o da foice dele; o vermelho, só o que marca um inimigo. */
export const SIGNS: Readonly<Record<Exclude<Power, 'frasco'>, (g: Pen) => void>> = {
  // Três vultos seguidos: o da frente é ele.
  investida(g) { for (const [i, ink] of [DEEP, MOON, STEEL].entries()) fill(g, `M${1.500 + i * 6.200} 3.500l4.600 0 5.600 8.500-5.600 8.500-4.600 0 5-8.500z`, ink); },
  // Chega correndo e já corta.
  encalco(g) { for (const [y, x, w] of [[7, 0.8, 6.500], [12, 0.5, 9], [17, 0.8, 6]] as const) line(g, `M${x} ${y}h${w}`, fade(g, x, 0, x + w, 0, DEEP, MOON), 1.700); fill(g, 'M15 .8C26 6.500 25 19 9.500 23.200C18 17.500 19.500 8.500 15 .8Z', fade(g, 14, 0, 14, 23, STEEL, MOON)); },
  // A bota de salto, com a beira de ouro, e o estalo na ponta.
  chute(g) { fill(g, 'M4 1.500h7.500l.7 9.500 7 3.200c2 1 2.200 4.300 .6 5.300H9.500L9 17H7.500v4.500H4.400Z', fade(g, 4, 2, 12, 21, '#7f95d8', '#4058a8')); line(g, 'M4 3h7.700M9.500 19.400h10', GOLD, 1.700); fill(g, 'M20.500 5.500l1 3.200 3 .3-2.700 1.500 .8 3-2.600-2-2.400 1.600 .9-2.900-2.200-1.800 2.900 0z', STEEL); },
  // A maré que sobe e leva o inimigo junto.
  preamar(g) { fill(g, 'M12 .5l6.800 8.200h-3.900V21H9.100V8.700H5.200Z', fade(g, 0, 1, 0, 21, STEEL, MOON)); for (const s of [1, -1]) { g.save(); g.translate(12, 0); g.scale(s, 1); line(g, 'M10.500 23c-5.500-.5-6.500-5-3.800-7.200c2.300-1.500 4 .8 2.600 2.200', fade(g, 0, 14, 0, 23, MOON, DEEP), 1.900); g.restore(); } },
  // Tudo se encolhe num ponto, e estoura.
  condensacao(g) { for (let i = 0; i < 8; i++) { g.save(); g.translate(12, 12); g.rotate((i * Math.PI) / 4); fill(g, i % 2 ? 'M-1-6.200L0-10L1-6.200Z' : 'M-1.500-6.200L0-12L1.500-6.200Z', i % 2 ? DEEP : MOON); g.restore(); } const f = g.createRadialGradient(12, 12, 0.5, 12, 12, 5.200); f.addColorStop(0, '#ffffff'); f.addColorStop(0.55, STEEL); f.addColorStop(1, MOON); g.fillStyle = f; g.beginPath(); g.arc(12, 12, 5.200, 0, 7); g.fill(); },
  // As lâminas em roda.
  colheita(g) { for (let i = 0; i < 3; i++) whirl(g, 12, 12, 11.4, 1, (i * Math.PI * 2) / 3 - 1.1, 1.95, 6.2); g.fillStyle = GOLD; g.beginPath(); g.arc(12, 12, 2.3, 0, 7); g.fill(); },
  // A lâmina passa rente ao chão, e quem está no caminho tomba.
  vazante(g) { g.fillStyle = MOON; g.beginPath(); g.arc(19, 4.800, 2.700, 0, 7); g.fill(); line(g, 'M15.600 7.400L8.800 10.600', MOON, 4.200); line(g, 'M8 10.400L2.200 7.600M8.400 11.400L3 13', DEEP, 2.300); fill(g, 'M.2 15C5 24.500 19 25.500 23.800 14.500C18 20 7 20 .2 15Z', fade(g, 0, 0, 24, 0, DEEP, STEEL)); },
  // A mira que fica no inimigo.
  marca(g) { g.strokeStyle = RED; g.lineWidth = 1.900; g.beginPath(); g.arc(12, 12, 8, 0, 7); g.stroke(); line(g, 'M12 .5v6M12 17.500v6M.5 12h6M17.500 12h6', RED, 1.900); fill(g, 'M12 8.200L15.800 12L12 15.800L8.200 12Z', STEEL); },
  // O chapéu, partido por um corte só.
  caca(g) {
    fill(g, 'M13.800 .6C16 2 16.600 3.800 15.900 6.400L18.600 15.500H5.400L9.600 5.600C10.400 3.300 11.900 1.300 13.800 .6Z', fade(g, 6, 2, 17, 16, '#8f86ee', '#4a40ae'));
    g.fillStyle = fade(g, 1, 0, 23, 0, '#4a40ae', '#8f86ee', '#4a40ae'); g.beginPath(); g.ellipse(12, 17.600, 11.400, 3.300, 0, 0, 7); g.fill();
    line(g, 'M6.900 13.600h10.500', GOLD, 2.300);
    // O corte abre um vão no desenho antes de passar por ele.
    g.globalCompositeOperation = 'destination-out'; line(g, 'M-1 23L25 4.500', '#000', 5.200); g.globalCompositeOperation = 'source-over';
    fill(g, 'M.2 22.900C8 14.500 16 8.500 23.900 5C18 11.800 9.500 18.300 .2 22.900Z', STEEL);
  },
};
const SOOT = '#7d6860', COAL = '#4a3a38', LIVE = '#ff5a24', HOT = '#ffc48a', BLOOD = '#d8260f';
const dot = (g: Pen, x: number, y: number, r: number, ink: string | CanvasGradient) => { g.fillStyle = ink; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const gem = (g: Pen, x: number, y: number, w: number, h: number, ink: string | CanvasGradient) => fill(g, `M${x} ${y - h}L${x + w} ${y}L${x} ${y + h}L${x - w} ${y}Z`, ink);
/** Um giro de cinza, com a brasa na frente. */
const swirl = (g: Pen, x: number, y: number, r: number, from: number, span: number, wide: number) => {
  const at = (a: number, d: number): [number, number] => [x + Math.cos(a) * d, y + Math.sin(a) * d], n = 14;
  g.beginPath();
  for (let i = 0; i <= n; i++) g.lineTo(...at(from + (span * i) / n, r));
  for (let i = n; i >= 0; i--) g.lineTo(...at(from + (span * i) / n, r - wide * (i / n) ** 0.8));
  g.closePath();
  g.fillStyle = fade(g, ...at(from, r), ...at(from + span, r), COAL, SOOT, LIVE);
  g.fill();
};
/** Os do Ashband, no mesmo quadro: cinza no corpo, brasa no que fere. `esquiva` é o passo dele, um vulto só. */
export const ASH_SIGNS: Readonly<Record<AshSkill | 'esquiva', (g: Pen) => void>> = {
  // O próprio anel: o aro largo, e a brasa presa em cima.
  toque(g) { g.strokeStyle = fade(g, 3, 8, 21, 23, '#c9b3a6', SOOT, COAL); g.lineWidth = 4.200; g.beginPath(); g.ellipse(12, 15.200, 7.800, 6.600, 0, 0, 7); g.stroke(); fill(g, 'M7.500 6.500L16.500 6.500L15 11L9 11Z', SOOT); gem(g, 12, 5, 5.200, 5, fade(g, 7, 0, 17, 10, HOT, LIVE, BLOOD)); },
  // Sai da mão em arco e se espalha onde cai.
  punhado(g) { line(g, 'M2 14C5 4 13 1.500 17.500 12', fade(g, 2, 14, 18, 8, COAL, SOOT, LIVE), 3.200); g.fillStyle = fade(g, 7, 0, 24, 0, COAL, SOOT, COAL); g.beginPath(); g.ellipse(15.500, 19.300, 8.200, 3.500, 0, 0, 7); g.fill(); line(g, 'M10.500 19.500c2-1.800 7.500-1.800 10 0', LIVE, 1.700); for (const [x, y, r] of [[13, 13.500, 1.300], [20.500, 12.500, 1.400], [17.500, 14.800, 1.700]] as const) dot(g, x, y, r, r > 1.500 ? HOT : LIVE); },
  // Estilhaços que sobem da cinza.
  brasas(g) { g.fillStyle = fade(g, 1, 0, 23, 0, COAL, SOOT, COAL); g.beginPath(); g.ellipse(12, 20.600, 10.600, 2.900, 0, 0, 7); g.fill(); gem(g, 12, 7.500, 3.300, 6.800, fade(g, 0, 1, 0, 14, HOT, LIVE)); gem(g, 4.800, 12, 2.400, 4.800, BLOOD); gem(g, 19.200, 11.400, 2.400, 5, BLOOD); dot(g, 8, 17, 1, LIVE); dot(g, 16, 16.500, 1.100, LIVE); },
  // O estalo: a estrela dos dedos e as ondas que saem dela.
  estalo(g) { fill(g, 'M12 0L14.700 9.300L24 12L14.700 14.700L12 24L9.300 14.700L0 12L9.300 9.300Z', fade(g, 0, 0, 24, 24, LIVE, BLOOD)); for (const a of [0.785, 2.356, 3.927, 5.498]) line(g, `M${12 + Math.cos(a) * 7} ${12 + Math.sin(a) * 7}L${12 + Math.cos(a) * 11.5} ${12 + Math.sin(a) * 11.5}`, SOOT, 2.400); dot(g, 12, 12, 3.500, HOT); },
  // Uma atrás da outra, todas para a frente.
  rajada(g) { for (const [y, x, w] of [[5, 1, 12], [12, 4, 13], [19, 0, 12]] as const) { line(g, `M${x} ${y}h${w}`, fade(g, x, 0, x + w, 0, COAL, SOOT, LIVE), 2.900); fill(g, `M${x + w - 1} ${y - 3.400}L${x + w + 6.500} ${y}L${x + w - 1} ${y + 3.400}Z`, y === 12 ? HOT : LIVE); } },
  roda(g) { for (let i = 0; i < 3; i++) swirl(g, 12, 12, 11.600, (i * Math.PI * 2) / 3 - 1.1, 1.950, 5.400); dot(g, 12, 12, 2.700, HOT); },
  // O arco de cinza, e a flecha já na corda.
  flecha(g) { line(g, 'M5.500 1.500C18.500 3.500 20.500 5.500 22.500 18.500', fade(g, 5, 1, 22, 18, SOOT, '#b39a8c', SOOT), 3.300); line(g, 'M5.500 2L22 18.500', COAL, 1.200); line(g, 'M1.500 22.500L17 7', LIVE, 2.500); fill(g, 'M22.500 1.500L19.800 9.200L14.800 4.200Z', HOT); line(g, 'M1 17.500l1 5l5 1', BLOOD, 2); },
  // A bolinha acesa, a volta que ela dá, e os dois tiros que saem dela.
  esfera(g) { g.strokeStyle = fade(g, 1, 20, 20, 4, COAL, SOOT); g.lineWidth = 2; g.beginPath(); g.ellipse(9.500, 13.500, 9, 4.600, -0.35, 0.5, 5.6); g.stroke(); dot(g, 9.500, 13, 5.800, fade(g, 4, 7, 15, 19, SOOT, COAL)); dot(g, 9, 12.500, 3.900, fade(g, 5, 8, 13, 17, HOT, LIVE, BLOOD)); dot(g, 7.800, 11.200, 1.300, '#fff0d8'); for (const [x, y] of [[15.500, 6.500], [18, 13]] as const) line(g, `M${x} ${y}l6-3.500`, fade(g, x, 0, x + 6, 0, LIVE, HOT), 2.500); },
  // Sobe, cai em cima e volta para onde estava.
  salto(g) { line(g, 'M4 18C4.500 5 12 1.500 17 11.500', fade(g, 4, 18, 17, 6, COAL, SOOT), 3); fill(g, 'M13 11.500L20.800 8.700L18.800 16.500Z', SOOT); for (let i = 0; i < 7; i++) { const a = Math.PI + (i * Math.PI) / 6; line(g, `M${17.500 + Math.cos(a) * 2.500} ${20 + Math.sin(a) * 2}L${17.500 + Math.cos(a) * 6.500} ${20 + Math.sin(a) * 5}`, i % 2 ? LIVE : BLOOD, 1.900); } dot(g, 17.500, 20.500, 2.300, HOT); line(g, 'M12.500 21.500H5M7.600 18.800L4.300 21.500L7.600 24', LIVE, 1.900); },
  esquiva(g) { fill(g, 'M10 2.500l6.500 0 6 9.500-6 9.500-6.500 0 5.500-9.500z', fade(g, 10, 0, 23, 0, '#b39a8c', LIVE)); for (const [x, y, r] of [[8, 6, 1.700], [4.500, 10, 1.400], [8.500, 12.500, 1.900], [3, 14.500, 1.100], [7.500, 18, 1.600], [1.500, 7, 1]] as const) dot(g, x, y, r, r > 1.600 ? SOOT : COAL); },
};
/** O encaixe da foice, num quadro de 10 por 9: o sol de ouro, as volutas, a contralâmina e o pingente, como na dele. A lâmina sai à direita. */
const GUARD = (g: Pen) => {
  const gold = fade(g, 1, 0, 9, 9, '#ffe0a8', '#e0a858', '#9a6628'), curl = (path: string, wide = 0.36) => line(g, path, gold, wide);
  // A contralâmina, curta, para o outro lado.
  fill(g, 'M6.200 3.900C4.700 2 2.500 1.600 .3 3.700C2.400 3 4.200 3.500 5.700 5.300Z', fade(g, 0, 2, 6, 4, '#dbe6ff', '#7f91c8', '#46568c'));
  // As volutas: uma para cima, outra para baixo, cada uma enrolada na ponta.
  curl('M7 3.200C7.200 1.500 8.600 .5 9.700 1.100C10.500 1.700 9.900 2.800 9.100 2.500C8.600 2.200 8.900 1.700 9.300 1.800');
  curl('M7.400 5.700C8.700 6.100 9.400 7.200 8.600 7.900C7.800 8.500 6.900 7.700 7.400 7.100C7.800 6.700 8.200 7.100 7.900 7.400');
  curl('M5.700 5.800C4.700 6.800 3.500 6.600 3.500 5.700C3.500 5 4.400 4.900 4.500 5.400');
  // O pingente: a corrente e a estrela de quatro pontas.
  curl('M6.200 6.200C6 6.700 5.900 6.900 5.900 7.300', 0.24);
  fill(g, 'M5.900 7.100L6.250 7.900L5.900 9L5.550 7.900Z', '#ffe9c0');
  // O sol: raios e o miolo claro.
  g.save(); g.translate(6.700, 4.500); g.fillStyle = gold;
  for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(-0.300, -0.900); g.lineTo(0, i % 2 ? -1.500 : -1.950); g.lineTo(0.300, -0.900); g.closePath(); g.fill(); }
  g.beginPath(); g.arc(0, 0, 1.080, 0, 7); g.fill(); g.fillStyle = '#dfe9ff'; g.beginPath(); g.arc(0, 0, 0.560, 0, 7); g.fill(); g.restore();
};

/** O desenho da bolsa e mais uma coisa: se a célula é de beira, onde a letra marca a forma. */
export interface Drawing extends Plain { rims: Uint8Array }
const RAMP = '.:=+xo8', LINES = "/\\|-_()<>LJTYV'`".split('').map(glyph);
/** Só traço, sem letra: para o que é uma beira comprida. */
export const STROKES = "/\\|-_=^'.".split('').map(glyph);
/** Um desenho de tela em células: cor de cada uma, letra pela forma na beira e pelo brilho no meio. */
export function cut(atlas: GlyphAtlas, cols: number, rows: number, box: readonly [number, number], draw: (g: Pen) => void, pale = 0.22, lines: readonly number[] = LINES): Drawing {
  const { samplesX: sx, samplesY: sy, sampleCount, shapes } = atlas, over = 2, sheet = document.createElement('canvas'), W = (sheet.width = cols * sx * over), H = (sheet.height = rows * sy * over), g = sheet.getContext('2d', { willReadFrequently: true })!;
  g.scale(W / box[0], H / box[1]);
  g.lineCap = g.lineJoin = 'round';
  draw(g);
  const { data } = g.getImageData(0, 0, W, H), out: Drawing = { cols, rows, glyphs: new Uint8Array(cols * rows), rims: new Uint8Array(cols * rows), ink: [], tone: [] }, shape = new Float32Array(sampleCount), none: Rgb = [0, 0, 0];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    let sum = 0, r = 0, gr = 0, b = 0;
    // A forma do atlas começa pela linha de baixo.
    for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) {
      let a = 0;
      for (let q = 0; q < over; q++) for (let p = 0; p < over; p++) { const k = (((y * sy + (sy - 1 - j)) * over + q) * W + (x * sx + i) * over + p) * 4, v = data[k + 3]! / 255; a += v; r += data[k]! * v; gr += data[k + 1]! * v; b += data[k + 2]! * v; }
      sum += shape[j * sx + i] = a / (over * over);
    }
    const at = y * cols + x, cover = sum / sampleCount;
    out.ink[at] = out.tone[at] = none;
    if (cover < 0.12) continue;
    const n = sum * over * over * 255, color: Rgb = [r / n, gr / n, b / n], light = Math.max(...color);
    out.tone[at] = cover > 0.34 ? mix(none, color, 0.5) : none;
    if (cover < 0.8) { out.rims[at] = 1; let best = -Infinity; for (const e of lines) { let dot = 0; for (let k = 0; k < sampleCount; k++) dot += (shape[k]! - cover) * shapes[e * sampleCount + k]!; if (dot > best) { best = dot; out.glyphs[at] = e; } } }
    else out.glyphs[at] = glyph(RAMP[Math.round(clamp(light * 1.05 - 0.1) * (RAMP.length - 1))]!);
    out.ink[at] = mix(color, PALE, pale);
  }
  return out;
}

/** Os sinais prontos para um tamanho de tela. O frasco e o que está nas teclas rápidas são os mesmos desenhos da bolsa. */
export class Signs {
  private readonly made = new Map<string, Plain>();
  constructor(private readonly atlas: GlyphAtlas) {}
  private size(side: number): readonly [number, number] { return [Math.round(side / this.atlas.cellWidth), Math.round(side / this.atlas.cellHeight)]; }
  private keep(key: string, make: () => Plain): Plain { let d = this.made.get(key); if (!d) this.made.set(key, (d = make())); return d; }
  power(id: Exclude<Power, 'frasco'>, side: number): Plain { return this.keep(`skill:${id}`, () => cut(this.atlas, ...this.size(side), [24, 24], SIGNS[id])); }
  ash(id: keyof typeof ASH_SIGNS, side: number): Plain { return this.keep(`cinza:${id}`, () => cut(this.atlas, ...this.size(side), [24, 24], ASH_SIGNS[id])); }
  thing(id: Art, side: number): Plain { return this.keep(`coisa:${id}`, () => sketch(gear(id), this.atlas, ...this.size(side))); }
  guard(wide: number, tall: number): Plain { return this.keep('copo', () => cut(this.atlas, Math.round(wide / this.atlas.cellWidth), Math.round(tall / this.atlas.cellHeight), [10, 9], GUARD, 0.04)); }
}

/** Põe um sinal na folha. `share` é quanto da espera já passou; `poor`, falta luar; `flash`, o clarão de quando volta; `alpha`, quanto se vê. */
export function stamp(c: Cells, d: Plain, px: number, py: number, { share = 1, poor = false, flash = 0, alpha = 1, night = 0.84 }: { share?: number; poor?: boolean; flash?: number; alpha?: number; night?: number } = {}): void {
  const x0 = Math.round(px / c.w), y0 = Math.round(py / c.h), ready = share >= 1, level = d.rows * (1 - share);
  for (let y = -2; y < d.rows + 2; y++) for (let x = -3; x < d.cols + 3; x++) {
    const i = y * d.cols + x, inside = x >= 0 && y >= 0 && x < d.cols && y < d.rows, far = Math.hypot((x + 0.5) / d.cols - 0.5, (y + 0.5) / d.rows - 0.5) * 2, shade = night * clamp((1.32 - far) * 2.2);
    // Uma sombra redonda de noite solta o sinal do chão; ela clareia quando ele volta.
    if (night && shade > 0.03) c.tone(x0 + x, y0 + y, mix(NIGHT, MOONLIGHT, 0.5 * flash), Math.max(shade, 0.7 * flash * clamp(1.5 - far)) * alpha);
    if (!inside || !d.glyphs[i]) continue;
    const ink = d.ink[i]!, tone = d.tone[i]!, grey = 0.3 * ink[0] + 0.59 * ink[1] + 0.11 * ink[2], risen = y >= level;
    // Esperando, a cor sai e volta de baixo para cima. Sem luar, fica só o azul.
    const cold: Rgb = poor ? mix(NIGHT, MOONLIGHT, 0.2 + 0.4 * grey) : mix(NIGHT, PALE, 0.1 + 0.24 * grey), at = ready ? ink : risen ? mix(cold, ink, poor ? 0.12 : 0.55) : cold;
    if (tone[0] + tone[1] + tone[2] > 0) c.tone(x0 + x, y0 + y, mix(ready ? tone : mix(NIGHT, at, 0.34), PALE, flash * 0.7), 0.96 * alpha);
    c.ink(x0 + x, y0 + y, d.glyphs[i]!, mix(at, PALE, flash), alpha);
  }
}
