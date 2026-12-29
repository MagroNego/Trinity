/**
 * As velas da igreja: cada poder tem o seu sinal e cinco velinhas, e cada ponto acende uma. O resto da tela é texto, como nas lojas; aqui fica só o que é
 * desenhado em células, por cima dos lugares que a página reserva para ele.
 */
import { GlyphAtlas } from '../../engine/atlas/glyph-atlas';
import { type Craft, isAsh, TOP_SKILL } from '../journey';
import { Cells, clamp, GOLD, mix, NIGHT, PALE, rgb, smooth } from './cells';
import { FINE } from './plate';
import { ASH_SIGNS, cut, SIGNS, stamp } from './signs';
import type { Skin } from './skin';

type Pen = CanvasRenderingContext2D;
const slope = (g: Pen, x0: number, y0: number, x1: number, y1: number, ...stops: readonly string[]) => { const f = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => f.addColorStop(i / (stops.length - 1), s)); return f; };
const STEEL = '#eef3ff', MOON = '#79a4ff', DEEP = '#2f58d8', SHIELD = 'M12 1.200L21 4.600C21 12.600 18.400 18.900 12 22.900C5.600 18.900 3 12.600 3 4.600Z';
/** Os dois poderes que não são skill de tecla, no mesmo quadro de 24 dos outros sinais. */
const MORE: Readonly<Record<'foice' | 'aparo', (g: Pen) => void>> = {
  foice(g) {
    g.strokeStyle = slope(g, 17, 4, 5, 23, '#e6b877', '#8a5f36'); g.lineWidth = 1.9; g.lineCap = 'round'; g.stroke(new Path2D('M17.800 5L6.200 22.600'));
    g.fillStyle = slope(g, 1, 10, 20, 3, STEEL, MOON, DEEP); g.fill(new Path2D('M20.600 4.300C14.500 .2 5 1.300 .6 11.800C6 6.600 12.500 5.700 18.300 8.300Z'));
    g.fillStyle = '#e6b877'; g.beginPath(); g.arc(18.700, 5.400, 1.900, 0, 7); g.fill();
  },
  aparo(g) {
    g.fillStyle = slope(g, 4, 2, 20, 22, MOON, DEEP, '#1c3790'); g.fill(new Path2D(SHIELD));
    g.fillStyle = STEEL; g.fill(new Path2D('M12 4.300L6 6.600C6.200 12 8.100 16.500 12 19.500Z'));
    g.strokeStyle = '#e6b877'; g.lineWidth = 1.300; g.stroke(new Path2D(SHIELD));
  },
};
/** O lado do sinal, em `rem`; o mesmo que `.sinal` tem em `ui.css`. */
const SIDE = 3.9;
const HOT = rgb('#fff8e2'), FLAME = rgb('#ffd069'), EMBER = rgb('#ee7d2c'), WAX = rgb('#d9c096'), COLD = rgb('#46517f'), FIRE = '.:+*o8@';

export interface Church { /** Quanto do próximo nível já se tem, de 0 a 1. */ share: number; free: number; /** Os poderes da arma que está na mão, na ordem da tela, e quantas velas cada um tem. */ list: readonly Craft[]; level: (s: Craft) => number; /** O poder escolhido. */ chosen: Craft | null }

export class Altar {
  private fire: Cells | null = null;
  private host: HTMLElement | null = null;
  private size = '';
  private last = 0;
  /** Onde está cada vela e a linha do nível, em pixels: medido uma vez por tamanho de tela. */
  private spots: { candles: DOMRect[][]; line: DOMRect | null } = { candles: [], line: null };
  /** Quando cada vela acendeu ou se apagou. */
  private readonly lit = new Map<Craft, { n: number; at: number; from: number }>();

  /** Põe a folha atrás do que se lê. `.sinal`, `.vela` e `.linha-de-luz` são os lugares que a página guarda para o desenho. */
  hang(screen: HTMLElement): void { this.host = screen; this.size = ''; this.lit.clear(); }

  private fit(skin: Skin, list: readonly Craft[]): void {
    const { u, width, height } = skin, key = `${u}|${width}|${height}`, { host } = this, ratio = devicePixelRatio || 1;
    if (!host || (key === this.size && this.spots.candles.length)) return;
    this.size = key;
    this.fire?.canvas.remove();
    const atlas = new GlyphAtlas({ cellWidth: Math.max(3, Math.round(FINE.w * u)), cellHeight: Math.max(5, Math.round(FINE.h * u)), samplesX: 4, samplesY: 6, weight: 'heavy' });
    this.fire = new Cells(atlas, 'folha');
    this.fire.resize(width, height, ratio);
    host.prepend(this.fire.canvas);
    const cols = Math.round((SIDE * u) / atlas.cellWidth), rows = Math.round((SIDE * u) / atlas.cellHeight);
    host.querySelectorAll('.sinal').forEach((e, i) => {
      const s = list[i]!, c = new Cells(atlas, 'desenho');
      c.resize(cols * atlas.cellWidth, rows * atlas.cellHeight, ratio);
      stamp(c, cut(atlas, cols, rows, [24, 24], isAsh(s) ? ASH_SIGNS[s] : s in MORE ? MORE[s as 'foice'] : SIGNS[s as 'chute']), 0, 0, { night: 0 });
      c.flush();
      e.replaceChildren(c.canvas);
    });
    this.spots = { candles: [...host.querySelectorAll('.velas')].map((v) => [...v.children].map((e) => skin.box(e))), line: ((e) => e && skin.box(e))(host.querySelector('.linha-de-luz')) };
  }

  /** `now` em milissegundos. O fogo anda a uns vinte e quatro quadros por segundo: mais que isso não se nota numa vela. */
  paint(skin: Skin, church: Church, now: number): void {
    this.fit(skin, church.list);
    for (const s of church.list) { const n = church.level(s), was = this.lit.get(s); if (!was) this.lit.set(s, { n, at: -1e6, from: n }); else if (was.n !== n) this.lit.set(s, { n, at: now, from: was.n }); }
    if (now - this.last < 40 || !this.fire) return;
    this.last = now;
    const { fire: c, spots } = this, { u } = skin, t = now / 1000;
    c.clear();
    church.list.forEach((s, i) => {
      const here = this.lit.get(s)!, since = (now - here.at) / 1000, many = church.level(s);
      for (let k = 0; k < TOP_SKILL; k++) {
        const b = spots.candles[i]?.[k];
        if (!b) continue;
        const px = (Math.round((b.x + b.width / 2) / c.w) + 0.5) * c.w, foot = b.y + b.height, top = Math.round((foot - 0.85 * u) / c.h) * c.h, on = k < many, fresh = k >= here.from && k < here.n, gone = k >= here.n && k < here.from, x0 = Math.floor(px / c.w) - 1;
        // A cera: três letras de largura, acesa ou fria.
        for (let y = Math.round(top / c.h); y < Math.round(foot / c.h); y++) for (let x = 0; x < 3; x++) { const color = on ? mix(WAX, EMBER, 0.12 * x) : COLD; c.tone(x0 + x, y, mix(NIGHT, color, on ? 0.72 : 0.5), 0.95); c.ink(x0 + x, y, on ? '=' : ':', color, on ? 0.9 : 0.6); }
        if (on) this.flame(px, top, u * 0.72 * (fresh ? smooth(0, 0.4, since) * (1 + 0.5 * Math.max(0, 1 - since / 0.6)) : 1), t, i * 5 + k);
        // Apagada, sobe um fio de fumaça; e, havendo ponto, o pavio da próxima chama por ele.
        else if (gone && since < 0.9) for (let q = 0; q < 4; q++) { const up = since * 2 - q * 0.3; if (up > 0) c.ink(Math.round((px + Math.sin(up * 4 + q) * 0.2 * u) / c.w), Math.round((top - up * u) / c.h), '~', mix(PALE, NIGHT, 0.45), (1 - since / 0.9) * 0.8); }
        else if (s === church.chosen && church.free > 0 && k === many) { const beat = 0.5 + 0.5 * Math.sin(t * 5); c.ink(x0 + 1, Math.round(top / c.h) - 1, '+', mix(GOLD, PALE, beat), 0.4 + 0.6 * beat); }
      }
    });
    // Quanto falta para o próximo nível: um fio de luz.
    const b = spots.line;
    if (b) { const y = Math.round((b.y + b.height / 2) / c.h), x0 = Math.round(b.x / c.w), n = Math.floor(b.width / c.w), full = n * church.share; for (let x = 0; x < n; x++) { const on = x < full, run = church.share >= 1 ? Math.max(0, Math.sin(x * 0.05 - t * 3)) ** 8 : 0; c.ink(x0 + x, y, on ? '=' : '-', on ? mix(GOLD, PALE, run) : COLD, on ? 1 : 0.55); } }
    c.flush();
  }

  /** Uma chama de vela, com o pé em `(px, py)`; `u` é o tamanho dela. */
  private flame(px: number, py: number, u: number, t: number, seed: number): void {
    const c = this.fire!, tall = u * (1.95 + 0.22 * Math.sin(t * 7.3 + seed * 2.1)), wide = u * 0.56;
    if (tall < c.h) return;
    for (let y = Math.floor((py - tall) / c.h); y < Math.round(py / c.h); y++) for (let x = Math.floor((px - u * 0.9) / c.w); x <= Math.ceil((px + u * 0.9) / c.w); x++) {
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
