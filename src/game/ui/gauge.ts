/** As barras do painel, em células miúdas: a lâmina em brasa da vida dele, a do chefe, e as de quem está na briga. */
import type { GlyphAtlas } from '../../engine/atlas/glyph-atlas';
import { BLOOD, type Cells, clamp, GOLD, mix, NIGHT, noise, PALE, type Rgb, rgb, smooth, wild } from './cells';
import { cut, type Drawing, STROKES } from './signs';

const WINE = rgb('#7c1d35'), ROSE = rgb('#ff8f9d'), ASH = rgb('#39426a');
/** Do vão ao cheio: letra larga, para a barra se ler como um corpo só. */
const BODY = 'x%8@&8', EMBER = ':+xo%8&@';

/** O arco da lâmina, em `rem`, no quadro do desenho: o dorso e a grossura em cada ponto, do encaixe (0) à ponta (1). `y` cresce para baixo. */
export const ARC = { wide: 57, tall: 6.75, from: 1, long: 55.2 } as const;
const back = (s: number) => (s < 0.4 ? 1.5 + 2.2 * ((0.4 - s) / 0.4) ** 2 : 1.5 + 4.5 * ((s - 0.4) / 0.6) ** 2.1), thick = (s: number) => 2.35 * (0.62 + 0.38 * Math.sin(Math.PI * Math.min(0.5, s / 0.62))) * (1 - s ** 2.7) * (0.45 + 0.55 * smooth(0, 0.05, s));
const THORNS = [0.25, 0.5, 0.75] as const;
/** A lâmina fria, como a da foice dele: dorso escuro com três espinhos, um por quarto da vida, faixas de aço, o fio claro e o ramo gravado. */
function steel(g: CanvasRenderingContext2D): void {
  const n = 90, at = (s: number, d: number): [number, number] => [ARC.from + ARC.long * s, back(s) + thick(s) * d];
  const band = (a: number, b: number, ink: string) => { g.fillStyle = ink; g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(...at(i / n, a)); for (let i = n; i >= 0; i--) g.lineTo(...at(i / n, b)); g.closePath(); g.fill(); };
  g.fillStyle = '#5b6ca6';
  for (const s of THORNS) { const [x, y] = at(s, 0.1), size = 1.5 - 0.5 * s; g.beginPath(); g.moveTo(x - 2.3 * size, y + 0.2); g.quadraticCurveTo(x - 0.6 * size, y - 0.2, x + 0.5 * size, y - 1.05 * size); g.quadraticCurveTo(x + 0.35 * size, y - 0.1, x + 1.1 * size, y + 0.3); g.closePath(); g.fill(); }
  band(0, 1, '#6d7fb8'); band(0, 0.22, '#46568c'); band(0.36, 0.62, '#8c9dd0'); band(0.78, 1, '#dbe6ff');
  g.strokeStyle = '#2c3868'; g.lineWidth = 0.34; g.beginPath(); for (let i = 0; i <= 200; i++) { const s = 0.03 + 0.62 * (i / 200); g.lineTo(...at(s, 0.5 + 0.17 * Math.sin(s * 74))); } g.stroke();
}

const COAL = rgb('#4a0f22'), CRIMSON = rgb('#c92742'), FLARE = rgb('#ff7a4d'), WHITE_HOT = rgb('#ffe9c4');
/** Do quase apagado ao branco de forja. */
const forge = (v: number): Rgb => (v < 0.4 ? mix(COAL, CRIMSON, v / 0.4) : v < 0.76 ? mix(CRIMSON, FLARE, (v - 0.4) / 0.36) : mix(FLARE, WHITE_HOT, (v - 0.76) / 0.24));
/**
 * A vida é a brasa na lâmina da foice: arde do encaixe até onde ela chega, e o que ele perde esfria e volta a ser aço. `cold` é a lâmina fria já em
 * células, com o canto em `(px, py)`; `ghost`, até onde ainda está branca do golpe que levou; `low`, de 0 a 1, o quanto pulsa quando resta pouco.
 */
export function emberBlade(c: Cells, cold: Drawing, px: number, py: number, u: number, now: number, ghost: number, low: number, t: number): void {
  const x0 = Math.round(px / c.w), y0 = Math.round(py / c.h), sx = c.w / u, sy = c.h / u;
  for (let x = 0; x < cold.cols; x++) {
    const s = ((x + 0.5) * sx - ARC.from) / ARC.long, top = back(clamp(s)), tall = Math.max(0.01, thick(clamp(s))), near = Math.exp(-Math.abs(now - s) * 30);
    for (let y = 0; y < cold.rows; y++) {
      // A brasa não termina em linha reta: ela rói o aço.
      const lit = s < now + (now < 1 ? (noise(y * 0.8, t * 1.6, 8) - 0.5) * 0.02 : 0), hit = !lit && s < ghost, cooling = lit ? 0 : Math.exp(-Math.max(0, s - now) * 16);
      const i = y * cold.cols + x, d = ((y + 0.5) * sy - top) / tall;
      if (!cold.glyphs[i]) {
        // Noite em volta, para a lâmina se soltar do chão; e, em cima do que arde, a luz e as pontas de fogo.
        const away = d < 0 ? (top - (y + 0.5) * sy) / 0.75 : ((y + 0.5) * sy - top - tall) / 0.75;
        if (s < 0 || s > 1 || away > 2.6) continue;
        c.tone(x0 + x, y0 + y, lit ? mix(NIGHT, CRIMSON, 0.34 * Math.exp(-away * 0.9) * (0.8 + 0.6 * low)) : NIGHT, 0.72 * clamp(1.25 - away * 0.45));
        const lick = (noise(x * 0.16 - t * 0.7, t * 1.7) * noise(x * 0.42, t * 2.9, 5) - 0.16) * (2.6 + 2.2 * near + 1.6 * low);
        if (lit && d < 0 && away < lick) c.ink(x0 + x, y0 + y, away < lick * 0.35 ? '^' : away < lick * 0.7 ? "'" : '.', forge(0.78 - 0.4 * (away / Math.max(0.01, lick))), 0.95);
        continue;
      }
      const edge = clamp(d), rim = cold.rims[i]!, plain = cold.ink[i]!;
      if (!lit && !hit) {
        // Frio: o mesmo aço da foice, a meia luz; perto da brasa ainda guarda calor.
        const ink = mix(mix(NIGHT, plain, 0.6), CRIMSON, 0.75 * cooling);
        c.tone(x0 + x, y0 + y, mix(NIGHT, ink, 0.34), 0.94);
        c.ink(x0 + x, y0 + y, cold.glyphs[i]!, ink);
        continue;
      }
      // O calor corre do encaixe para a ponta, em veios; o fio é o mais quente, o dorso o mais escuro, e o ramo gravado fica em sombra.
      const vein = noise(s * 34 - t * 1.1, d * 2.2 + t * 0.25), fine = noise(x * 0.55 - t * 3.2, y * 0.9, 3), carved = plain[2] < 0.5 && d > 0.25 && d < 0.75;
      const heat = clamp(0.2 + 0.34 * edge + 0.3 * smooth(0.72, 1, edge) + 0.5 * (vein - 0.42) + 0.2 * (fine - 0.5) + 0.34 * near + 0.3 * low - (carved ? 0.15 : 0)), color = hit ? mix(WHITE_HOT, CRIMSON, clamp((s - now) / Math.max(0.02, ghost - now)) * 0.6) : forge(heat);
      c.tone(x0 + x, y0 + y, mix(NIGHT, color, hit ? 0.72 : 0.36 + 0.34 * heat), 0.97);
      c.ink(x0 + x, y0 + y, rim ? cold.glyphs[i]! : EMBER[Math.floor(clamp(hit ? 0.95 : heat, 0, 0.99) * EMBER.length)]!, mix(color, WHITE_HOT, 0.18));
    }
  }
  // Fagulhas: sobem do que arde, e saltam mais de onde a brasa termina.
  const many = Math.round(6 + 16 * now + 8 * low);
  for (let i = 0; i < many; i++) {
    const turn = t * (0.35 + 0.4 * wild(i, 5)) + wild(i, 6), k = turn % 1, seed = Math.floor(turn) * 7 + i, s = i % 3 ? wild(seed, 1) * now : now - 0.02 * wild(seed, 2), x = ARC.from + ARC.long * s + Math.sin(k * 5 + i) * 0.5 + k * 1.2, y = back(s) - 0.2 - k * (1.4 + 2.4 * wild(seed, 3));
    c.ink(x0 + Math.floor(x / sx), y0 + Math.floor(y / sy), k < 0.25 ? '*' : k < 0.6 ? '+' : '.', forge(1 - 0.62 * k), Math.sin(Math.PI * k) ** 0.6 * 0.95);
  }
}
/** A lâmina fria em células. A letra tem um tamanho mínimo: em tela pequena são menos células, e não uma lâmina maior. `u` são os pixels por `rem`. */
export const coldBlade = (atlas: GlyphAtlas, u: number): Drawing => cut(atlas, Math.round((ARC.wide * u) / atlas.cellWidth), Math.round((ARC.tall * u) / atlas.cellHeight), [ARC.wide, ARC.tall], steel, 0.06, STROKES);

/** A do chefe: afina nas duas pontas, com um losango de ouro no meio, onde ele muda de fase. */
export function bossBar(c: Cells, px: number, py: number, long: number, thick: number, now: number, ghost: number, color: Rgb, t: number): void {
  const n = Math.round(long / c.w), x0 = Math.round((px - long / 2) / c.w), dark = mix(NIGHT, color, 0.4);
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) / n, half = thick * 0.5 * Math.min(1, 0.24 + 3.6 * Math.min(s, 1 - s)) , top = Math.round((py - half) / c.h), foot = Math.max(top, Math.round((py + half) / c.h) - 1), wave = Math.exp(-(((s - ((t * 0.26) % 1.6)) / 0.05) ** 2)), centre = Math.abs(i - n / 2) < 3;
    for (let y = top; y <= foot; y++) {
      const rim = foot - top > 1 && (y === top || y === foot);
      if (centre && Math.abs(i + 0.5 - n / 2) * 0.7 + Math.abs(y + 0.5 - (top + foot + 1) / 2) < 2.6) { c.tone(x0 + i, y, mix(NIGHT, GOLD, 0.45), 0.96); c.ink(x0 + i, y, 'o', mix(GOLD, PALE, 0.4)); continue; }
      if (rim) { c.tone(x0 + i, y, mix(NIGHT, GOLD, 0.16), 0.92); c.ink(x0 + i, y, y === top ? '=' : '-', mix(NIGHT, GOLD, clamp(0.55 + 0.45 * wave))); continue; }
      if (s < now) { const heat = clamp(0.62 + 0.3 * (wild(i, y) - 0.5) + 0.5 * wave + 0.2 * Math.sin(i * 0.17 - t * 1.6)); c.tone(x0 + i, y, mix(dark, color, 0.3 * heat), 0.97); c.ink(x0 + i, y, BODY[Math.floor(clamp(heat, 0, 0.99) * BODY.length)]!, mix(color, PALE, clamp((heat - 0.5) * 1.1))); }
      else if (s < ghost) { c.tone(x0 + i, y, mix(NIGHT, BLOOD, 0.55), 0.95); c.ink(x0 + i, y, '%', ROSE); }
      else { c.tone(x0 + i, y, NIGHT, 0.88); if ((i + y) % 3 === 0) c.ink(x0 + i, y, '.', mix(NIGHT, color, 0.45)); }
    }
  }
  for (const [side, sign] of [[x0 - 1, -1], [x0 + n, 1]] as const) for (const [k, ch] of ['o', '=', '-', '.'].entries()) { const x = side + sign * k, y = Math.round(py / c.h - 0.5); c.tone(x, y, NIGHT, 0.8 - 0.16 * k); c.ink(x, y, ch, mix(NIGHT, GOLD, 1 - 0.2 * k)); }
}

export interface FoeBar { x: number; y: number; life: number; ghost: number; posture: number; open: boolean; hunt: boolean; big: boolean }
/** Em cima de cada um: a vida, e embaixo dela a postura, um fio de ouro que enche e pisca inteiro quando a guarda abre. Marcado, a mira o abraça. */
export function foeBar(c: Cells, f: FoeBar, t: number): void {
  const wide = f.big ? 27 : 19, x0 = Math.round(f.x * c.cols - wide / 2), y = Math.round(f.y * c.rows), left = Math.max(1, Math.ceil(f.life * wide)), was = Math.ceil(f.ghost * wide), full = Math.round(f.posture * wide), blink = f.open ? 0.6 + 0.4 * Math.sin(t * 14) : 0;
  for (let i = -1; i <= wide; i++) for (let j = -2; j <= 1; j++) if (i < 0 || i === wide || j === -2 || j === 1) c.tone(x0 + i, y + j, NIGHT, 0.62);
  for (let i = 0; i < wide; i++) {
    const alive = i < left, fell = !alive && i < was, color = mix(BLOOD, ROSE, clamp(0.12 + 0.5 * (1 - i / wide) * f.life + (i === left - 1 ? 0.5 : 0)));
    c.tone(x0 + i, y - 1, alive ? mix(NIGHT, color, 0.62) : fell ? mix(NIGHT, PALE, 0.55) : mix(NIGHT, WINE, 0.22), 0.96);
    if (alive || fell) c.ink(x0 + i, y - 1, alive ? '8' : '%', alive ? color : PALE);
    const on = f.open || i < full, gold = f.open ? mix(GOLD, PALE, blink) : GOLD;
    c.tone(x0 + i, y, on ? mix(NIGHT, gold, f.open ? 0.6 : 0.34) : NIGHT, 0.92);
    c.ink(x0 + i, y, on ? '=' : '.', on ? gold : ASH);
  }
  if (f.hunt) for (const s of [-1, 1]) { const x = s < 0 ? x0 - 3 : x0 + wide + 2; for (const [dx, dy, ch] of [[0, -1, s < 0 ? '/' : '\\'], [0, 0, s < 0 ? '\\' : '/'], [-s, -1, '+'], [-s, 0, '+']] as const) { c.tone(x + dx, y + dy, NIGHT, 0.7); c.ink(x + dx, y + dy, ch, ROSE); } }
}
