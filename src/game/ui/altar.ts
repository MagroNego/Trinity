/**
 * A igreja onde se sobe de nível: uma rosácea de vitral, com um vidro por nível, e dez nichos na parede, um por poder. Cada ponto é uma vela acesa no
 * nicho dele. A pedra, o vidro e as velas ficam numa folha que só se refaz quando algo muda; o fogo fica em outra, por cima, e anda sozinho.
 */
import { GlyphAtlas } from '../../engine/atlas/glyph-atlas';
import { type Skill, SKILLS, TOP_LEVEL, TOP_SKILL } from '../journey';
import { Cells, clamp, GOLD, mix, NIGHT, noise, PALE, type Rgb, rgb, smooth, wild } from './cells';
import type { Drawing } from './icons';
import { FINE } from './plate';
import { cut, SIGNS, stamp } from './signs';
import type { Skin } from './skin';

type Pen = CanvasRenderingContext2D;
/** Onde fica cada coisa, em `rem`, a partir do canto de cima. O que se lê fica em `ui.css`, nas mesmas medidas. */
export const ALTAR = {
  rose: { x: 23.4, y: 32.4, r: 15 },
  niche: { x: 45.6, y: 13.8, wide: 12.4, tall: 16, dx: 14.3, dy: 20.4, across: 5 },
  sign: { side: 5.8, y: 6.9 },
  candle: { first: 2.2, step: 2, foot: 14.5, tall: [2.1, 2.9, 3.4, 2.7, 2.2] },
} as const;
/** O canto de cima, à esquerda, do nicho `i`. */
export const nicheAt = (i: number): readonly [x: number, y: number] => [ALTAR.niche.x + (i % ALTAR.niche.across) * ALTAR.niche.dx, ALTAR.niche.y + Math.floor(i / ALTAR.niche.across) * ALTAR.niche.dy];

/** Seis cores de vidro, uma a cada cinco níveis. */
const GLASS = ['#3d74ee', '#27b0b0', '#e9b93f', '#ee7f33', '#e2404f', '#a366ee'] as const;
const STONE = ['#7681ab', '#3e4870', '#232b4e'] as const, LEAD = '#0a0e20', BLIND = '#19214a';
const shine = (g: Pen, x: number, y: number, r: number, ...stops: readonly string[]) => { const f = g.createRadialGradient(x, y, 0, x, y, r); stops.forEach((s, i) => f.addColorStop(i / (stops.length - 1), s)); return f; };
const slope = (g: Pen, x0: number, y0: number, x1: number, y1: number, ...stops: readonly string[]) => { const f = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => f.addColorStop(i / (stops.length - 1), s)); return f; };
const css = (c: Rgb, a = 1) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')} / ${a})`;

/** Um vidro da roda: estreito no pé, em ponta no alto. `half` é a meia abertura, em radianos. */
function pane(g: Pen, angle: number, from: number, to: number, half: number): void {
  const at = (r: number, a: number): [number, number] => [20 + Math.cos(angle + a) * r, 20 + Math.sin(angle + a) * r], waist = from + (to - from) * 0.62;
  g.beginPath();
  g.moveTo(...at(from, -half * 0.86));
  g.lineTo(...at(waist, -half));
  g.quadraticCurveTo(...at(to - 0.2, -half * 0.8), ...at(to, 0));
  g.quadraticCurveTo(...at(to - 0.2, half * 0.8), ...at(waist, half));
  g.lineTo(...at(from, half * 0.86));
  g.closePath();
}
/** A rosácea, num quadro de 40 por 40: trinta vidros por fora, dez pétalas por dentro, que acendem a cada três níveis. `share` enche o próximo vidro. */
export const rose = (level: number, share: number) => (g: Pen): void => {
  g.fillStyle = shine(g, 20, 20, 19.6, LEAD, LEAD, '#10163a');
  g.beginPath(); g.arc(20, 20, 19.2, 0, 7); g.fill();
  for (let i = 0; i < TOP_LEVEL; i++) {
    const angle = -Math.PI / 2 + ((i + 0.5) / TOP_LEVEL) * Math.PI * 2, color = GLASS[Math.floor((i * GLASS.length) / TOP_LEVEL)]!, half = (Math.PI / TOP_LEVEL) * 0.84;
    pane(g, angle, 12.5, 17.7, half);
    g.fillStyle = BLIND;
    g.fill();
    const part = i < level ? 1 : i === level ? share : 0;
    if (part <= 0) continue;
    g.save();
    g.clip();
    g.beginPath(); g.arc(20, 20, 12.4 + 5.4 * part, 0, 7);
    g.fillStyle = shine(g, 20, 20, 18, color, color, css(mix(rgb(color), PALE, i < level ? 0.42 : 0.05)), color);
    g.globalAlpha = i < level ? 1 : 0.62;
    g.fill();
    g.restore();
  }
  for (let k = 0; k < 10; k++) {
    const angle = -Math.PI / 2 + ((k + 0.5) / 10) * Math.PI * 2, lit = level >= (k + 1) * 3, color = k % 2 ? '#e9b04a' : '#4f7df0';
    pane(g, angle, 6.9, 11.3, 0.235);
    g.fillStyle = lit ? shine(g, 20, 20, 11.4, color, color, css(mix(rgb(color), PALE, 0.4)), color) : BLIND;
    g.fill();
    // Entre duas pétalas, um vidro redondo.
    const a = angle + Math.PI / 10;
    g.beginPath(); g.arc(20 + Math.cos(a) * 10.4, 20 + Math.sin(a) * 10.4, 0.85, 0, 7);
    g.fillStyle = lit ? '#ff6a72' : BLIND;
    g.fill();
  }
  const ring = (r: number, wide: number) => { g.strokeStyle = slope(g, 6, 4, 34, 36, ...STONE); g.lineWidth = wide; g.beginPath(); g.arc(20, 20, r, 0, 7); g.stroke(); };
  ring(18.9, 1.5);
  ring(11.95, 0.62);
  ring(6.1, 0.8);
  g.fillStyle = shine(g, 20, 20, 5.7, '#141b40', '#0a0e22');
  g.beginPath(); g.arc(20, 20, 5.7, 0, 7); g.fill();
};

const ARCH = 'M.3 15.900V6.700C.3 3.500 3.200 1.300 6.200 .1C9.200 1.300 12.100 3.500 12.100 6.700V15.900Z', RECESS = 'M1.450 14.600V6.900C1.450 4.500 3.700 2.700 6.200 1.600C8.700 2.700 10.950 4.500 10.950 6.900V14.600Z';
/** Um nicho com `lit` velas acesas: quanto mais velas, mais quente a pedra lá dentro. */
export const niche = (lit: number) => (g: Pen): void => {
  const warm = lit / TOP_SKILL, { first, step, foot, tall } = ALTAR.candle, amber = rgb('#c4702c');
  g.fillStyle = slope(g, 0, 0, 12, 16, ...STONE); g.fill(new Path2D(ARCH));
  g.fillStyle = shine(g, 6.2, 12.6, 11.5, css(mix(rgb('#1a2148'), amber, 0.18 + 0.5 * warm)), css(mix(rgb('#121838'), amber, 0.24 * warm)), '#0b1026'); g.fill(new Path2D(RECESS));
  // Os capitéis, e a laje em que as velas ficam.
  g.fillStyle = STONE[0]; g.fillRect(0, 6.5, 1.75, 0.75); g.fillRect(10.65, 6.5, 1.75, 0.75);
  g.fillStyle = slope(g, 0, 14.5, 0, 16, '#8a94bd', '#454f79'); g.fillRect(0, 14.55, 12.4, 1.45);
  for (let i = 0; i < TOP_SKILL; i++) {
    const x = first + i * step, h = tall[i]!, on = i < lit;
    g.fillStyle = on ? slope(g, x, foot - h, x, foot, '#fff3d2', '#e3c491', '#a5794c') : slope(g, x, foot - h, x, foot, '#5b6590', '#363f68');
    g.fillRect(x - 0.5, foot - h, 1, h);
    // Um fio de cera que escorreu.
    if (on) { g.fillRect(x + (i % 2 ? -0.72 : 0.42), foot - h + 0.2, 0.32, h * (0.35 + 0.1 * (i % 3))); }
    g.fillStyle = on ? '#6a4326' : '#232b50'; g.fillRect(x - 0.12, foot - h - 0.45, 0.24, 0.5);
  }
};
/** Só a beira do arco, para o nicho escolhido. */
const rim = (g: Pen): void => { g.strokeStyle = slope(g, 0, 0, 12, 16, '#fff2cc', '#e8c874', '#c08a3c'); g.lineWidth = 0.55; g.stroke(new Path2D('M.4 15.600V6.700C.4 3.600 3.200 1.500 6.200 .35C9.200 1.500 12 3.600 12 6.700V15.600')); };

const STEEL = '#eef3ff', MOON = '#79a4ff', DEEP = '#2f58d8';
/** Os dois poderes que não são skill de tecla, no mesmo quadro de 24 dos outros sinais. */
const MORE: Readonly<Record<'foice' | 'aparo', (g: Pen) => void>> = {
  foice(g) {
    g.strokeStyle = slope(g, 17, 4, 5, 23, '#e6b877', '#8a5f36'); g.lineWidth = 1.9; g.lineCap = 'round'; g.stroke(new Path2D('M17.800 5L6.200 22.600'));
    g.fillStyle = slope(g, 1, 10, 20, 3, STEEL, MOON, DEEP); g.fill(new Path2D('M20.600 4.300C14.500 .2 5 1.300 .6 11.800C6 6.600 12.500 5.700 18.300 8.300Z'));
    g.fillStyle = '#e6b877'; g.beginPath(); g.arc(18.700, 5.400, 1.900, 0, 7); g.fill();
  },
  aparo(g) {
    g.fillStyle = slope(g, 4, 2, 20, 22, MOON, DEEP, '#1c3790'); g.fill(new Path2D('M12 1.200L21 4.600C21 12.600 18.400 18.900 12 22.900C5.600 18.900 3 12.600 3 4.600Z'));
    g.fillStyle = STEEL; g.fill(new Path2D('M12 4.300L6 6.600C6.200 12 8.100 16.500 12 19.500Z'));
    g.strokeStyle = '#e6b877'; g.lineWidth = 1.300; g.stroke(new Path2D('M12 1.200L21 4.600C21 12.600 18.400 18.900 12 22.900C5.600 18.900 3 12.600 3 4.600Z'));
  },
};
const HOT = rgb('#fff8e2'), FLAME = rgb('#ffd069'), EMBER = rgb('#ee7d2c'), GLOW = rgb('#d9782e'), FIRE = '.:+*o8@';

export interface Church { level: number; /** Quanto do próximo nível já se tem, de 0 a 1. */ share: number; free: number; skills: Readonly<Record<Skill, number>>; /** O nicho escolhido; -1 é a rosácea, e -2, nada daqui. */ chosen: number }

export class Altar {
  private atlas: GlyphAtlas | null = null;
  private wall!: Cells;
  private fire!: Cells;
  private readonly made = new Map<string, Drawing>();
  private size = '';
  private seen = '';
  private last = 0;
  /** Quando cada vela acendeu ou se apagou, e quando o último vidro acendeu. */
  private readonly lit = new Map<Skill, { n: number; at: number; from: number }>();
  private glass = { level: 0, at: -1e6 };

  /** Põe as duas folhas atrás do que se lê. */
  hang(screen: HTMLElement): void { this.seen = this.size = ''; this.lit.clear(); this.glass = { level: 0, at: -1e6 }; this.host = screen; }
  private host: HTMLElement | null = null;

  private fit({ u, width, height }: Skin): void {
    const key = `${u}|${width}|${height}`;
    if (key === this.size && this.wall?.canvas.isConnected) return;
    this.size = key;
    this.seen = '';
    this.made.clear();
    this.atlas = new GlyphAtlas({ cellWidth: Math.max(3, Math.round(FINE.w * u)), cellHeight: Math.max(5, Math.round(FINE.h * u)), samplesX: 4, samplesY: 6, weight: 'heavy' });
    this.wall?.canvas.remove();
    this.fire?.canvas.remove();
    this.wall = new Cells(this.atlas, 'folha');
    this.fire = new Cells(this.atlas, 'folha');
    for (const c of [this.wall, this.fire]) c.resize(width, height, devicePixelRatio || 1);
    this.host?.prepend(this.wall.canvas, this.fire.canvas);
  }
  private keep(key: string, wide: number, tall: number, u: number, box: readonly [number, number], draw: (g: Pen) => void, pale = 0.16): Drawing {
    let d = this.made.get(key);
    if (!d) { const { cellWidth: w, cellHeight: h } = this.atlas!; this.made.set(key, (d = cut(this.atlas!, Math.round((wide * u) / w), Math.round((tall * u) / h), box, draw, pale))); }
    return d;
  }

  /** `now` em milissegundos. O fogo anda a uns vinte e quatro quadros por segundo: mais que isso não se nota numa vela. */
  paint(skin: Skin, church: Church, now: number): void {
    this.fit(skin);
    for (const s of SKILLS) { const n = church.skills[s], was = this.lit.get(s); if (!was) this.lit.set(s, { n, at: -1e6, from: n }); else if (was.n !== n) this.lit.set(s, { n, at: now, from: was.n }); }
    if (this.glass.level !== church.level) this.glass = { level: church.level, at: this.glass.level ? now : -1e6 };
    this.build(skin, church);
    if (now - this.last < 40) return;
    this.last = now;
    this.burn(skin, church, now);
  }

  /** A pedra, o vidro, os sinais e a cera. */
  private build({ u }: Skin, { level, share, skills }: Church): void {
    const { wall: c } = this, key = `${level}|${Math.round(share * 24)}|${SKILLS.map((s) => skills[s]).join('')}`, { rose: r, niche: n, sign } = ALTAR;
    if (key === this.seen) return;
    this.seen = key;
    c.clear();
    // A parede: blocos de pedra quase apagados, mais claros perto de onde há luz.
    const joint = rgb('#27315c'), low = rgb('#070a18'), high = rgb('#111739'), row = 4.1, long = 9.2;
    for (let y = 0; y < c.rows; y++) for (let x = 0; x < c.cols; x++) {
      const px = ((x + 0.5) * c.w) / u, py = ((y + 0.5) * c.h) / u, k = Math.floor(py / row), side = (px + (k % 2) * long * 0.5) / long, near = Math.exp(-(((px - r.x) / 24) ** 2) - ((py - r.y) / 22) ** 2) * (0.25 + 0.6 * (level / TOP_LEVEL)) + 0.4 * Math.exp(-(((px - 80) / 34) ** 2) - ((py - 36) / 18) ** 2);
      c.tone(x, y, mix(low, high, clamp(near + 0.35 * (noise(Math.floor(side) * 3.7, k * 5.1) - 0.5))), 0.955);
      const top = ((y * c.h) / u) % row < c.h / u, left = (side % 1) * long < c.w / u;
      if (top || left) c.ink(x, y, left ? '|' : wild(x, y) < 0.8 ? '-' : ' ', joint, 0.2 + 0.5 * near);
    }
    stamp(c, this.keep(`rosa:${key.split('|').slice(0, 2).join()}`, r.r * 2, r.r * 2, u, [40, 40], rose(level, share)), (r.x - r.r) * u, (r.y - r.r) * u, { night: 0 });
    SKILLS.forEach((s, i) => {
      const [x, y] = nicheAt(i);
      stamp(c, this.keep(`nicho:${skills[s]}`, n.wide, n.tall, u, [n.wide, n.tall], niche(skills[s])), x * u, y * u, { night: 0 });
      stamp(c, this.keep(`sinal:${s}`, sign.side, sign.side, u, [24, 24], s in MORE ? MORE[s as 'foice'] : SIGNS[s as 'chute'], 0.22), (x + (n.wide - sign.side) / 2) * u, (y + sign.y - sign.side / 2) * u, { night: 0 });
    });
    c.flush();
  }

  private burn({ u }: Skin, { free, chosen, skills, level, share }: Church, now: number): void {
    const { fire: c } = this, t = now / 1000, { niche: n, candle, rose: r } = ALTAR;
    c.clear();
    SKILLS.forEach((s, i) => {
      const [x, y] = nicheAt(i), here = this.lit.get(s)!, since = (now - here.at) / 1000, on = i === chosen, many = skills[s];
      // A luz das velas nas paredes do nicho, num sopro só.
      const breath = 0.86 + 0.14 * Math.sin(t * 3.1 + i * 1.7) * Math.sin(t * 1.3 + i), x0 = Math.floor(((x + 1.4) * u) / c.w), x1 = Math.ceil(((x + n.wide - 1.4) * u) / c.w), y0 = Math.floor(((y + 2) * u) / c.h), y1 = Math.floor(((y + 14.4) * u) / c.h);
      for (let q = y0; q <= y1; q++) for (let p = x0; p < x1; p++) {
        const px = ((p + 0.5) * c.w) / u - x, py = ((q + 0.5) * c.h) / u - y, arch = 1.6 + 5.2 * Math.abs((px - n.wide / 2) / (n.wide / 2 - 1.2)) ** 1.7;
        if (py < arch) continue;
        const d = Math.hypot((px - (candle.first + ((many - 1) * candle.step) / 2)) / (3 + many), (py - 11.4) / 6.4), a = (0.1 + 0.055 * many) * breath * smooth(1.15, 0, d);
        if (a > 0.015) c.tone(p, q, GLOW, a);
      }
      for (let k = 0; k < TOP_SKILL; k++) {
        const px = x + candle.first + k * candle.step, py = y + candle.foot - candle.tall[k]! - 0.35, fresh = k >= here.from && k < here.n, gone = k >= here.n && k < here.from;
        if (k < many) this.flame(px * u, py * u, u * (fresh ? smooth(0, 0.45, since) * (1 + 0.5 * Math.max(0, 1 - since / 0.7)) : 1), t, i * 5 + k);
        // Apagada, sobe um fio de fumaça.
        else if (gone && since < 1.1) for (let q = 0; q < 5; q++) { const up = since * 2.4 - q * 0.3; if (up > 0) c.ink(Math.round((px * u + Math.sin(up * 4 + q) * 0.25 * u) / c.w), Math.round((py * u - up * u) / c.h), '~', mix(PALE, NIGHT, 0.45), (1 - since / 1.1) * 0.8); }
        // Há ponto para gastar: o pavio da próxima chama por ele.
        else if (on && free > 0 && k === many) { const beat = 0.5 + 0.5 * Math.sin(t * 5); c.ink(Math.round((px * u) / c.w) - 1, Math.round((py * u) / c.h) - 1, beat > 0.5 ? '*' : '+', mix(GOLD, PALE, beat), 0.55 + 0.45 * beat); }
      }
      if (on) this.trace(this.keep('beira', n.wide, n.tall, u, [n.wide, n.tall], rim, 0.1), x * u, y * u, t);
    });
    // O vidro que acabou de acender clareia a roda inteira por um instante; escolhida e com centelhas que bastem, a roda ganha um cordão de luz.
    const flash = Math.max(0, 1 - (now - this.glass.at) / 900), able = share >= 1;
    if (flash > 0) {
      const at = -Math.PI / 2 + ((level - 0.5) / TOP_LEVEL) * Math.PI * 2;
      for (let q = Math.floor(((r.y - r.r) * u) / c.h); q < ((r.y + r.r) * u) / c.h; q++) for (let p = Math.floor(((r.x - r.r) * u) / c.w); p < ((r.x + r.r) * u) / c.w; p++) {
        const px = (((p + 0.5) * c.w) / u - r.x) / r.r, py = (((q + 0.5) * c.h) / u - r.y) / r.r, d = Math.hypot(px, py);
        if (d > 0.97) continue;
        const off = Math.abs(Math.atan2(Math.sin(Math.atan2(py, px) - at), Math.cos(Math.atan2(py, px) - at))), near = Math.exp(-((off / 0.13) ** 2)) * smooth(0.55, 0.7, d);
        if (d > 0.31) c.tone(p, q, mix(EMBER, PALE, 0.15 + 0.7 * near), flash * (0.16 + 0.74 * near));
      }
    }
    if (chosen === -1) for (let i = 0; i < 150; i++) {
      const a = (i / 150) * Math.PI * 2, run = 0.5 + 0.5 * Math.sin(a * 3 - t * (able ? 3.4 : 1.5)), x = Math.round(((r.x + Math.cos(a) * (r.r + 0.25)) * u) / c.w), y = Math.round(((r.y + Math.sin(a) * (r.r + 0.25)) * u) / c.h);
      if (run > 0.25) c.ink(x, y, run > 0.85 ? '*' : run > 0.55 ? '+' : '.', mix(GOLD, PALE, run * run), (able ? 1 : 0.7) * run);
    }
    c.flush();
  }

  /** O arco escolhido, em ouro, com um brilho que corre por ele. */
  private trace(d: Drawing, px: number, py: number, t: number): void {
    const { fire: c } = this, x0 = Math.round(px / c.w), y0 = Math.round(py / c.h);
    for (let y = 0; y < d.rows; y++) for (let x = 0; x < d.cols; x++) {
      const i = y * d.cols + x;
      if (!d.glyphs[i]) continue;
      const run = Math.max(0, Math.sin((x / d.cols) * 3 + (y / d.rows) * 2.4 - t * 2.6)) ** 6;
      c.tone(x0 + x, y0 + y, mix(NIGHT, GOLD, 0.34 + 0.3 * run), 0.9);
      c.ink(x0 + x, y0 + y, d.glyphs[i]!, mix(d.ink[i]!, PALE, run), 1);
    }
  }

  /** Uma chama de vela, com o pé em `(px, py)`; `u` é o tamanho dela. */
  private flame(px: number, py: number, u: number, t: number, seed: number): void {
    const { fire: c } = this, tall = u * (1.95 + 0.22 * Math.sin(t * 7.3 + seed * 2.1)), wide = u * 0.52;
    if (tall < c.h) return;
    for (let y = Math.floor((py - tall) / c.h); y <= Math.floor(py / c.h); y++) for (let x = Math.floor((px - u * 0.9) / c.w); x <= Math.ceil((px + u * 0.9) / c.w); x++) {
      const v = (py - (y + 0.5) * c.h) / tall;
      if (v < 0 || v > 1) continue;
      const lean = u * 0.26 * v * v * Math.sin(t * 4.1 + seed * 1.3 + v * 2), half = wide * Math.sin(Math.PI * Math.min(1, v * 0.8 + 0.2)) ** 0.8, d = Math.abs((x + 0.5) * c.w - px - lean) / Math.max(half, c.w * 0.55);
      if (d >= 1) continue;
      const heat = (1 - d * d) * (1 - 0.62 * v), ink = heat > 0.62 ? mix(FLAME, HOT, (heat - 0.62) * 2.6) : mix(EMBER, FLAME, heat / 0.62);
      c.tone(x, y, mix(EMBER, FLAME, heat), 0.35 + 0.6 * heat);
      c.ink(x, y, FIRE[Math.round(clamp(heat * 1.15) * (FIRE.length - 1))]!, ink, 1);
    }
  }
}
