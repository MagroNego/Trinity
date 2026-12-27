/** Os desenhos da interface, todos em células: a lua que separa o menu do mundo, os arcos de pedra, a lâmina, o manto e a cortina. */
import { ELEMENTS } from '../guardians';
import type { RealmId } from '../realms';
import { type FloorId, FLOORS } from '../tower';
import { BLOOD, type Cells, clamp, DEEP, type Engraving, GOLD, mix, MOONLIGHT, NIGHT, noise, PALE, ramp, type Rgb, rgb, smooth, wild } from './cells';

/** A cor e o que cai do céu em cada lugar: é o que a interface toma emprestado do mundo. */
export interface Look { accent: Rgb; bright: Rgb; dark: Rgb; falls: string; count: number; drop: number; drift: number; sway: number }
/** O que cai na cortina de cada andar da torre. */
const FALLS = [".'", "~'", "*'.", ".'o", '=#o', '*o~', ".'", '*.+', 'o*~', "*'."];
const floors = Object.fromEntries(FLOORS.map((f, i) => { const { color, core } = ELEMENTS[f.guard.element]; return [f.id, { accent: mix(rgb(color), rgb(core), 0.2), bright: rgb(core), dark: mix(NIGHT, rgb(color), 0.22), falls: FALLS[i]!, count: 48, drop: 0.09, drift: 0.05, sway: 1.2 }]; })) as Record<FloorId, Look>;
export const LOOKS: Record<RealmId | 'queda', Look> = {
  ...floors,
  bosque: { accent: rgb('#e59a4a'), bright: rgb('#ffe3b3'), dark: rgb('#2a1710'), falls: 'v*^oY', count: 44, drop: 0.055, drift: 0.05, sway: 1.6 },
  vila: { accent: rgb('#86a9f2'), bright: rgb('#ffdca0'), dark: rgb('#0f1a35'), falls: "'|'!", count: 120, drop: 0.75, drift: 0.06, sway: 0 },
  passo: { accent: rgb('#a9d2f5'), bright: rgb('#ffffff'), dark: rgb('#1a2847'), falls: '*.+.o', count: 110, drop: 0.12, drift: 0.2, sway: 1.2 },
  lua: { accent: rgb('#8a9dff'), bright: rgb('#f2f0ff'), dark: rgb('#15143a'), falls: '.*.+', count: 26, drop: 0.02, drift: 0.01, sway: 0.5 },
  refugio: { accent: rgb('#e8a676'), bright: rgb('#ffe9c9'), dark: rgb('#2b1a22'), falls: 'v*.o', count: 30, drop: 0.045, drift: 0.05, sway: 1.5 },
  queda: { accent: BLOOD, bright: rgb('#ffc0b8'), dark: rgb('#26080f'), falls: '.:.', count: 40, drop: 0.05, drift: 0.02, sway: 0.8 },
};

/** O que cai, em qualquer região: `inside` diz se a célula é da interface. */
function weather(c: Cells, look: Look, t: number, alpha: number, inside: (x: number, y: number) => boolean): void {
  for (let i = 0; i < look.count; i++) {
    const speed = 0.7 + 0.6 * wild(i, 3), x = Math.floor((((wild(i, 1) - look.drift * t * speed) % 1) + 1) % 1 * c.cols + look.sway * Math.sin(t * 1.3 + i)), y = Math.floor(((wild(i, 2) + look.drop * t * speed) % 1) * (c.rows + 2)) - 1;
    if (inside(x, y)) c.ink(x, y, look.falls[Math.floor(wild(i, 4) * look.falls.length)]!, look.accent, alpha * (0.45 + 0.55 * wild(i, 5)));
  }
}

/** A lua enorme atrás do menu: a noite dela é o papel, e a borda acesa é a divisa com o mundo. Medidas em pixels. `k` é quanto já entrou. */
export function moon(c: Cells, look: Look, cx: number, cy: number, radius: number, k: number, t: number): void {
  const { w, h } = c, r = radius * (0.55 + 0.45 * k), ox = r * 0.075, oy = r * 0.045, inner = r * 0.992, thick = Math.hypot(ox, oy) + r - inner, dark = mix(NIGHT, look.dark, 0.35);
  for (let y = 0; y < c.rows; y++) for (let x = 0; x < c.cols; x++) {
    const px = (x + 0.5) * w - cx, py = (y + 0.5) * h - cy, d = Math.hypot(px, py), out = d - r;
    if (out > 0) { const a = 0.42 * Math.exp(-out / (w * 7)) * k; if (a > 0.02) c.tone(x, y, look.dark, a); continue; }
    const lit = Math.hypot(px + ox, py - oy) - inner, grain = noise(x * 0.23, y * 0.3, 7), r1 = wild(x, y);
    if (lit <= 0) {
      // Lado escuro: só tom, com as manchas da lua bem apagadas, e umas poucas estrelas.
      const sea = smooth(0.45, 0.75, noise(x * 0.055 + 3, y * 0.085, 2)), near = Math.exp(lit / (w * 5));
      c.tone(x, y, mix(mix(dark, DEEP, 0.5 * sea), look.accent, 0.16 * near), 0.985 * k);
      if (r1 < 0.006) c.ink(x, y, r1 < 0.0012 ? '+' : r1 < 0.003 ? '*' : '.', MOONLIGHT, (0.25 + 0.3 * (0.5 + 0.5 * Math.sin(t * (1 + r1 * 300) + x))) * k);
      continue;
    }
    const s = clamp(lit / thick), crater = smooth(0.62, 0.8, noise(x * 0.31, y * 0.42, 5)), v = clamp(0.2 + 0.95 * s - 0.4 * crater + 0.14 * (grain - 0.5));
    c.tone(x, y, mix(look.dark, look.accent, 0.5 * v), 0.96 * k);
    c.ink(x, y, ramp(0.25 + 0.75 * v, r1), mix(look.accent, look.bright, v * v * 1.15), k);
  }
  weather(c, look, t, 0.3 * k, (x, y) => Math.hypot((x + 0.5) * w - cx + ox, (y + 0.5) * h - cy - oy) < inner - w);
}

export interface Arch { x: number; half: number; spring: number; look: Look; open: number }
/** Distância até a borda do arco, em pixels: negativa dentro dele. */
function archEdge(px: number, py: number, half: number, spring: number, floor: number): number {
  if (py > spring) return Math.max(Math.abs(px) - half, py - floor);
  const r = half * 1.5, side = r - half;
  return Math.max(Math.hypot(px + side, py - spring) - r, Math.hypot(px - side, py - spring) - r);
}
/** A parede de pedra com um arco para cada capítulo. O arco aberto deixa ver o lugar, vivo. */
export function wall(c: Cells, arches: readonly Arch[], floor: number, k: number, t: number): void {
  const { w, h } = c;
  for (let y = 0; y < c.rows; y++) for (let x = 0; x < c.cols; x++) {
    const px = (x + 0.5) * w, py = (y + 0.5) * h, r = wild(x, y);
    let best = Infinity, arch = arches[0]!;
    for (const a of arches) { const e = archEdge(px - a.x, py, a.half, a.spring, floor); if (e < best) { best = e; arch = a; } }
    const { look, open, spring } = arch;
    if (best < 0) {
      // Fechado, o arco mostra só a cor do céu de lá.
      const down = clamp((py - (spring - arch.half)) / (floor - spring + arch.half)), a = (1 - open) * k;
      if (a > 0.02) c.tone(x, y, mix(mix(look.dark, look.accent, 0.42 * (1 - down) ** 1.5), NIGHT, 0.25 + 0.4 * down), a);
      continue;
    }
    // Aduelas: a pedra em volta do vão pega a luz do lugar.
    const rim = best / w;
    if (rim < 2.6) {
      const v = clamp(0.9 - rim * 0.22 + 0.25 * (noise(x * 0.5, y * 0.5, 3) - 0.5) - (py > spring ? 0.25 * ((py - spring) / (floor - spring)) : 0)), c1 = mix(look.accent, look.bright, 0.5 * open);
      c.tone(x, y, mix(NIGHT, c1, 0.1 + 0.28 * v * (0.5 + 0.5 * open)), k);
      c.ink(x, y, 'nxos#%08'[Math.floor(clamp(v * 0.9 + r * 0.1) * 7.99)]!, mix(NIGHT, c1, (0.35 + 0.65 * v) * (0.6 + 0.4 * open)), k);
      continue;
    }
    // Parede: blocos em tom, sem letra; um ou outro ponto quebra a pedra.
    const row = Math.floor(y / 4), bx = (x + (row % 2) * 6) % 12, seam = y % 4 === 0 || bx === 0, block = wild(Math.floor((x + (row % 2) * 6) / 12), row, 9);
    // Cada vão ilumina a pedra em volta; as luzes se somam, sem emenda.
    let stone = mix(NIGHT, DEEP, seam ? 0.05 : 0.3 + 0.35 * block), lightOf = 0;
    for (const a of arches) { const l = Math.exp(-(archEdge(px - a.x, py, a.half, a.spring, floor) / w - 2.6) / 8) * (0.3 + 0.7 * a.open); lightOf = Math.max(lightOf, l); stone = mix(stone, a.look.accent, 0.17 * l * (seam ? 0.3 : 1)); }
    c.tone(x, y, stone, k);
    if (!seam && r > 0.93) c.ink(x, y, r > 0.985 ? ':' : '.', mix(DEEP, look.accent, 0.3 + 0.4 * lightOf), 0.8 * k);
  }
  for (const a of arches) if (a.open < 0.95) weather(c, a.look, t, (1 - a.open) * k, (x, y) => archEdge((x + 0.5) * w - a.x, (y + 0.5) * h, a.half, a.spring, floor) < -w);
}

/** Uma lâmina de foice deitada: grossa na base, à esquerda, e fina na ponta, que sobe. `k` é quanto dela já passou. */
export function blade(c: Cells, x: number, y: number, long: number, thick: number, k: number, from: Rgb, to: Rgb, t: number, alpha = 1, fill: (s: number) => 'cheia' | 'vazia' | 'perdida' = () => 'cheia'): void {
  const { w, h } = c, n = Math.ceil((long * clamp(k)) / w);
  for (let i = 0; i < n; i++) {
    const s = (i * w) / long, mid = y - thick * 1.1 * s ** 2.2 + thick * 0.35 * Math.sin(Math.PI * s), half = (thick / 2) * Math.min(1, s * 9 + 0.35) * (1 - s) ** 0.7;
    const cx = Math.floor((x + i * w) / w), top = Math.floor((mid - half) / h), low = Math.max(top, Math.floor((mid + half) / h));
    const what = fill(s);
    const wave = Math.exp(-(((s - ((t * 0.55) % 1.8)) / 0.07) ** 2)), tip = k < 1 ? Math.exp(-(n - i) / 5) : 0;
    for (let cy = top; cy <= low; cy++) {
      if (what === 'vazia') { c.tone(cx, cy, NIGHT, 0.8 * alpha); c.ink(cx, cy, cy === low ? ':' : '.', mix(NIGHT, MOONLIGHT, 0.45), alpha); continue; }
      if (what === 'perdida') { c.tone(cx, cy, mix(NIGHT, BLOOD, 0.5), 0.95 * alpha); c.ink(cx, cy, '%', BLOOD, alpha); continue; }
      const v = clamp(1.05 - 0.75 * s - (cy === low && low > top ? 0.25 : 0) + 0.5 * wave + tip);
      c.tone(cx, cy, mix(NIGHT, to, 0.4 * v), 0.85 * alpha);
      c.ink(cx, cy, ramp(0.35 + 0.65 * v, wild(cx, cy)), mix(to, from, v), alpha);
    }
  }
}

const STAR = [[0, 0, 1], [-1, 0, 0.7], [1, 0, 0.7], [0, -1, 0.6], [0, 1, 0.6], [-2, 0, 0.35], [2, 0, 0.35], [0, -2, 0.2], [0, 2, 0.2]] as const;
export function star(c: Cells, px: number, py: number, power: number, color: Rgb, t: number): void {
  const x = Math.floor(px / c.w), y = Math.floor(py / c.h), beat = 0.85 + 0.15 * Math.sin(t * 5 + x);
  for (const [dx, dy, v] of STAR) { const a = v * power * beat; if (a > 0.24) c.ink(x + dx, y + dy, a > 0.8 ? '8' : a > 0.5 ? 'x' : a > 0.32 ? '+' : '.', mix(color, PALE, a), Math.min(1, a + 0.2)); }
}
/** Linha de constelação: pontos espaçados, como no chão da arena. */
export function thread(c: Cells, a: readonly [number, number], b: readonly [number, number], color: Rgb, k: number): void {
  const n = Math.ceil(Math.max(Math.abs(b[0] - a[0]) / c.w, Math.abs(b[1] - a[1]) / c.h));
  for (let i = 3; i < n * clamp(k) - 2; i++) if (i % 3) c.ink(Math.floor((a[0] + ((b[0] - a[0]) * i) / n) / c.w), Math.floor((a[1] + ((b[1] - a[1]) * i) / n) / c.h), i % 3 === 1 ? ':' : '.', color, 1);
}

/** Letras gravadas: surgem célula a célula, da esquerda para a direita, com um brilho que as percorre. `cut` abre o golpe de foice. */
export function letters(c: Cells, e: Engraving, px: number, py: number, time: number, from: Rgb, to: Rgb, cut = 0, alpha = 1): void {
  const x0 = Math.round(px / c.w), y0 = Math.round(py / c.h), shine = ((time * 0.42) % 3.2) * e.cols - e.cols * 0.3, flash = cut > 0 ? Math.exp(-cut * 5) : 0, open = cut > 0 ? 1 - Math.exp(-cut * 9) : 0;
  for (let y = 0; y < e.rows; y++) for (let x = 0; x < e.cols; x++) {
    const i = y * e.cols + x, cv = e.cover[i]!;
    if (cv === 0 || time < 0.04 + (x / e.cols) * 0.45 + wild(x, y) * 0.18) continue;
    const side = y - (e.rows * 0.74 - (x / e.cols) * e.rows * 0.44), up = side < 0;
    if (cut > 0 && Math.abs(side) < 0.7) continue;
    const dx = cut > 0 ? Math.round((up ? 1.4 : -1.4) * open) : 0, gleam = Math.exp(-(((x + (e.rows - y) * 0.7 - shine) / 5) ** 2)), v = clamp(1 - y / e.rows + 0.1), tone = mix(to, from, cut > 0 && !up ? 0.3 : 0.35 + 0.75 * v);
    const col = mix(tone, PALE, gleam + flash);
    c.tone(x0 + x + dx, y0 + y, mix(NIGHT, col, 0.55 * cv), Math.min(1, cv * 1.5) * 0.92 * alpha);
    c.ink(x0 + x + dx, y0 + y, e.glyphs[i]!, col, (cv > 0.8 ? 1 : 0.55 + 0.45 * cv) * alpha);
  }
}

/** O manto da valquíria atravessando a tela: vermelho dobrado, barra de ouro, borda que ondula. `k` entra, `gone` sai. */
export function cape(c: Cells, top: number, tall: number, k: number, gone: number, t: number): void {
  const rows = Math.round(tall / c.h), y0 = Math.round(top / c.h), RED = rgb('#c4253c'), DARK = rgb('#4c0d1c');
  for (let x = 0; x < c.cols; x++) {
    const s = x / c.cols, front = k * 1.25 - s, back = gone * 1.25 - s;
    if (front < 0 || back > 0) continue;
    const loose = Math.exp(-front * 14) + Math.exp(back * 14), wave = Math.sin(x * 0.055 - t * 3.4) * (1.2 + 3 * loose) + Math.sin(x * 0.021 - t * 1.7) * 1.6, lift = -s * rows * 0.16;
    const a = Math.round(y0 + lift + wave * 0.5 + loose * rows * 0.35), b = Math.round(y0 + lift + rows + wave - loose * rows * 0.35);
    // As dobras correm ao longo do pano.
    const fold = 0.5 + 0.5 * Math.sin(x * 0.12 - t * 2.1 + 1.4 * Math.sin(x * 0.031));
    for (let y = a; y <= b; y++) {
      const e = b - y, v = clamp(0.28 + 0.62 * fold * (0.65 + 0.35 * Math.sin(y * 0.35 + x * 0.05)) + 0.1 * (wild(x, y) - 0.5));
      if (e < 3) { c.tone(x, y, mix(NIGHT, GOLD, 0.3), 0.98); c.ink(x, y, '%#8'[e]!, mix(rgb('#8a6a2c'), GOLD, 0.35 + 0.65 * fold)); }
      else { c.tone(x, y, mix(DARK, RED, v * 0.75), 0.98); c.ink(x, y, '+=xsoz3'[Math.floor(clamp(v) * 6.99)]!, mix(RED, rgb('#ff6b78'), v * 0.7), 0.55); }
    }
  }
}

/** Tarja de cinema: noite que desfia para dentro da cena. `k` de 0 a 1. */
export function letterbox(c: Cells, tall: number, k: number): void {
  const n = (tall / c.h) * k;
  if (n < 0.05) return;
  for (let x = 0; x < c.cols; x++) {
    const m = n + (noise(x * 0.35, 1, 4) - 0.5) * 1.6;
    for (let y = 0; y < n + 2; y++) { const a = clamp(m - y); for (const v of [y, c.rows - 1 - y]) { if (a > 0) c.tone(x, v, NIGHT, 0.98 * a); } }
  }
}

/** A cortina: o céu do lugar para onde se vai toma a tela, célula por célula. `k` de 0 a 1 fecha, de 1 a 2 abre. */
export function curtain(c: Cells, look: Look, k: number, t: number): void {
  const open = k > 1, p = open ? k - 1 : k, cx = c.cols / 2, cy = c.rows / 2, r = c.rows * 0.24;
  for (let y = 0; y < c.rows; y++) for (let x = 0; x < c.cols; x++) {
    // Entra pela direita, em rajada, e sai pelo mesmo lado para onde ia.
    const at = 0.62 * (1 - x / c.cols) + 0.1 * (y / c.rows) + 0.28 * noise(x * 0.11, y * 0.17, 6), d = (p * 1.12 - at) / 0.1, there = open ? 1 - clamp(d) : clamp(d);
    if (there <= 0) continue;
    const edge = there < 1 ? 1 : Math.exp(-Math.abs(d - 1) * 0.8), g = wild(x, y, 1);
    // No meio da noite, a lua do lugar.
    const mx = (x - cx) * (c.w / c.h), my = y - cy, disc = Math.hypot(mx, my) - r, dark = Math.hypot(mx + r * 0.42, my - r * 0.14) - r * 0.94, lit = disc < 0 && dark > 0 && there === 1;
    c.tone(x, y, mix(NIGHT, look.dark, 0.35 + 0.5 * edge), there);
    if (lit) { const v = clamp(0.35 + dark / (r * 0.45) - 0.3 * smooth(0.6, 0.8, noise(x * 0.4, y * 0.5, 5))); c.tone(x, y, mix(look.dark, look.accent, 0.55 * v), 1); c.ink(x, y, ramp(0.3 + 0.7 * v, g), mix(look.accent, look.bright, v)); }
    else if (g < 0.03 + 0.5 * edge) c.ink(x, y, look.falls[Math.floor(wild(x, y, 2 + Math.floor(t * 9)) * look.falls.length)]!, mix(look.accent, look.bright, edge), 0.25 + 0.75 * edge);
  }
}

/** A noite que cai sobre a cena parada: mais fechada à esquerda, onde estão as palavras, e aberta em volta de quem luta, o tanto que `open` diz. Em pixels. */
export function dusk(c: Cells, px: number, py: number, radius: number, open: number, k: number, beside = false, lit: readonly [x: number, y: number, r: number] | null = null): void {
  for (let y = 0; y < c.rows; y++) for (let x = 0; x < c.cols; x++) {
    const s = x / c.cols, d = Math.hypot((x + 0.5) * c.w - px, (y + 0.5) * c.h - py) / radius, a = (beside ? 0.94 - 0.66 * (lit ? smooth(0.62, 0.76, s) : smooth(0.5, 0.68, s)) : 0.7 + 0.26 * smooth(0.62, 0.2, s)) * (1 - 0.72 * open * Math.exp(-d * d) * smooth(0.3, 0.55, s));
    // Na vitrine, uma clareira em volta do item.
    const near = lit ? smooth(1.15, 0.45, Math.hypot((x + 0.5) * c.w - lit[0], (y + 0.5) * c.h - lit[1]) / lit[2]) : 0;
    c.tone(x, y, NIGHT, a * k * (1 - 0.92 * near));
  }
}

/** Um pedaço de noite sem borda, só em tom, para o que vem por cima ser lido. Centro e raios em pixels. */
export function shade(c: Cells, px: number, py: number, rx: number, ry: number, color: Rgb, alpha: number): void {
  const x1 = Math.min(c.cols - 1, Math.ceil((px + rx) / c.w)), y1 = Math.min(c.rows - 1, Math.ceil((py + ry) / c.h));
  for (let y = Math.max(0, Math.floor((py - ry) / c.h)); y <= y1; y++) for (let x = Math.max(0, Math.floor((px - rx) / c.w)); x <= x1; x++) {
    const d = Math.hypot(((x + 0.5) * c.w - px) / rx, ((y + 0.5) * c.h - py) / ry), a = alpha * smooth(1, 0.35, d);
    if (a > 0.02) c.tone(x, y, color, a);
  }
}

/** Uma lança de vida: afina nas duas pontas, arrematadas em ouro. */
export function spear(c: Cells, px: number, py: number, long: number, share: number, ghost: number, color: Rgb, t: number): void {
  const n = Math.round(long / c.w), x0 = Math.round((px - long / 2) / c.w), y0 = Math.round(py / c.h);
  for (let i = -3; i < n + 3; i++) for (let j = 0; j < 2; j++) {
    const s = (i + 0.5) / n, end = i < 0 ? -i : i >= n ? i - n + 1 : 0;
    if (end) { if (end < 3 || j === 0) { c.tone(x0 + i, y0 + j, NIGHT, 0.85); c.ink(x0 + i, y0 + j, end === 3 ? 'o' : '#', GOLD); } continue; }
    const half = Math.abs(s - 0.5) < 0.5 / n + 0.001, wave = Math.exp(-(((s - ((t * 0.3) % 1.6)) / 0.05) ** 2));
    c.tone(x0 + i, y0 + j, s < share ? mix(NIGHT, color, 0.42) : s < ghost ? mix(NIGHT, BLOOD, 0.5) : NIGHT, 0.9);
    if (half) c.ink(x0 + i, y0 + j, '#', GOLD);
    else if (s < share) c.ink(x0 + i, y0 + j, '8@&8%8'[Math.floor(wild(i, j) * 6)]!, mix(color, PALE, 0.25 + 0.5 * (1 - j) + wave));
    else if (s < ghost) c.ink(x0 + i, y0 + j, '%', BLOOD);
    else if (j) c.ink(x0 + i, y0 + j, '.', mix(NIGHT, color, 0.5));
  }
}

/** Um sinal gravado, com um halo de noite atrás, aceso de baixo para cima até `share`. */
export function sign(c: Cells, e: Engraving, px: number, py: number, share: number, flash: number): void {
  const x0 = Math.round(px / c.w), y0 = Math.round(py / c.h);
  for (let y = -1; y <= e.rows; y++) for (let x = -1; x <= e.cols; x++) {
    const d = Math.hypot((x + 0.5) / e.cols - 0.5, (y + 0.5) / e.rows - 0.5) * 1.75, i = y * e.cols + x;
    if (d < 1.12) c.tone(x0 + x, y0 + y, mix(NIGHT, MOONLIGHT, (share >= 1 ? 0.2 : 0.04) + 0.6 * flash), 0.86 * clamp((1.12 - d) * 5));
    if (x < 0 || y < 0 || x >= e.cols || y >= e.rows || !e.cover[i]) continue;
    const on = share >= 1 || 1 - (y + 0.5) / e.rows < share;
    c.ink(x0 + x, y0 + y, e.glyphs[i]!, mix(on ? (share >= 1 ? PALE : MOONLIGHT) : mix(NIGHT, MOONLIGHT, 0.4), PALE, flash), 1);
  }
}

/** As línguas da chama, de trás para a frente: para que lado pende, onde nasce, a altura e a grossura, em partes da maior. */
const TONGUES = [[0, 0, 1, 0.92], [-0.62, 0.05, 0.66, 0.5], [0.6, 0.08, 0.76, 0.46], [-0.3, 0, 0.44, 0.46], [0.36, 0.01, 0.52, 0.42]] as const;
const INDIGO = rgb('#1f3fc4'), AZURE = rgb('#4b86ff');
/**
 * A chama dele, com a altura do luar que resta. `(px, base)` é o pé dela; cheia, `tall` de altura por `wide` de meia largura. São línguas
 * sobrepostas, cada uma no próprio passo: traço no contorno, como nos objetos da cena, veios de calor que sobem por dentro, miolo branco, pé
 * escuro, e labaredas que se soltam da ponta.
 */
export function flame(c: Cells, px: number, base: number, tall: number, wide: number, share: number, t: number): void {
  const high = tall * (0.24 + 0.76 * share), girth = wide * (0.46 + 0.54 * share), beat = share >= 1 ? 0.5 + 0.5 * Math.sin(t * 4) : 0;
  const top = Math.floor((base - tall * 1.3) / c.h), rows = Math.ceil((base + wide * 0.8) / c.h) - top, x0 = Math.floor((px - wide * 2.4) / c.w), x1 = Math.ceil((px + wide * 2.4) / c.w);
  // Meio, meia largura e altura relativa de cada língua em cada linha: o resto da conta é barato.
  const parts: { mid: number[]; half: number[]; up: number[] }[] = [];
  const add = (foot: number, length: number, thick: number, place: (v: number) => number) => {
    const part = { mid: [] as number[], half: [] as number[], up: [] as number[] };
    for (let j = 0; j < rows; j++) {
      const v = (foot - (top + j + 0.5) * c.h) / length, body = v < 0 || v > 1 ? 0 : v < 0.28 ? Math.sqrt(1 - ((0.28 - v) / 0.31) ** 2) : Math.cos(((v - 0.28) / 0.72) * Math.PI * 0.5) ** 1.3;
      part.up.push(v); part.half.push(body * thick); part.mid.push(px + place(v));
    }
    parts.push(part);
  };
  // As labaredas soltas ficam atrás de tudo: nascem na ponta, sobem e encolhem.
  for (let i = 0; i < 3; i++) { const s = (t * 0.55 + i / 3) % 1, k = Math.sin(Math.PI * s) ** 0.7 * (0.25 + 0.75 * share), a = (wild(Math.floor(t * 0.55 + i / 3), i, 21) - 0.5) * girth * 1.1; add(base - high * (0.74 + 0.34 * s), high * 0.24 * k + 1, girth * 0.24 * k, (v) => a + Math.sin(t * 3 + i * 2 + v * 2) * girth * 0.12); }
  const loose = parts.length;
  TONGUES.forEach(([lean, from, h, thick], i) => add(base - from * high, high * h * (0.84 + 0.32 * noise(t * 1.9, i * 5, 13)), girth * thick, (v) => girth * (lean * (0.7 + 0.5 * v) + (noise(v * 1.8 - t * 1.5, i * 3, 11) - 0.5) * 1.3 * Math.max(0, v) ** 1.2)));
  // De quem é cada célula: da língua mais à frente que passa por ela.
  const owner = (x: number, j: number): number => { if (j < 0 || j >= rows) return -1; const X = (x + 0.5) * c.w; for (let i = parts.length - 1; i >= 0; i--) if (Math.abs(X - parts[i]!.mid[j]!) < parts[i]!.half[j]!) return i; return -1; };
  for (let j = 0; j < rows; j++) for (let x = x0; x <= x1; x++) {
    const y = top + j, dx = (x + 0.5) * c.w - px, rise = base - (y + 0.5) * c.h, me = owner(x, j);
    if (me < 0) { const glow = (0.18 + 0.36 * share + 0.14 * beat) * Math.exp(-((dx / wide) ** 2) * 0.62 - ((rise - high * 0.32) / wide) ** 2 * 0.26); if (glow > 0.02) c.tone(x, y, mix(NIGHT, MOONLIGHT, 0.45), glow); continue; }
    const { mid, half, up } = parts[me]!, side = (x + 0.5) * c.w - mid[j]!, d = Math.abs(side) / half[j]!, v = up[j]!, left = owner(x - 1, j), right = owner(x + 1, j);
    // O miolo é da chama inteira, e não de cada língua: branco no centro, a um terço da altura.
    const core = Math.exp(-((dx / (girth * 0.5)) ** 2) - ((rise / high - 0.3) / 0.27) ** 2), vein = noise(dx / (c.w * 1.7), (rise - t * high * 0.95) / (c.h * 3.4), 17), foot = smooth(0.13, 0, rise / high);
    const heat = clamp(0.36 + 0.62 * core + 0.24 * (1 - d) - 0.34 * v + 0.62 * (vein - 0.5) - 0.34 * foot + 0.12 * beat);
    const color = mix(heat < 0.45 ? mix(INDIGO, AZURE, heat / 0.45) : mix(AZURE, MOONLIGHT, (heat - 0.45) / 0.2), PALE, smooth(0.6, 0.95, heat));
    c.tone(x, y, mix(NIGHT, mix(INDIGO, MOONLIGHT, heat), 0.2 + 0.42 * heat), 0.94);
    // Por dentro, o traço só separa uma língua da outra onde não há miolo: o branco fica inteiro.
    const out = left < me ? -1 : right < me ? 1 : 0, rim = left < 0 || right < 0;
    if (out && (rim || core < 0.42)) {
      // Quanto a beira anda para o lado de uma linha para a outra diz o traço.
      const edge = (r: number) => (parts[me]!.half[r] ? mid[r]! + out * half[r]! : mid[j]!), run = (edge(Math.max(0, j - 1)) - edge(Math.min(rows - 1, j + 1))) / 2 / c.w, mark = left < me && right < me ? (v > 0.8 ? '^' : "'") : Math.abs(run) < 0.22 ? (v < 0.45 ? (out < 0 ? '(' : ')') : '|') : run > 0 ? '/' : '\\';
      c.ink(x, y, mark, mix(color, mix(MOONLIGHT, PALE, 0.35), rim ? 0.35 : 0.6), me < loose ? 0.85 : 1);
    } else c.ink(x, y, ramp(0.16 + 0.84 * heat, 0.5), color, me < loose ? 0.8 : 1);
  }
  // Fagulhas: sobem em caracol e se apagam. São mais, e vão mais alto, com a lua cheia.
  const many = Math.round(7 + 13 * share);
  for (let i = 0; i < many; i++) {
    const turn = t * (0.3 + 0.34 * wild(i, 2)) + wild(i, 1), s = turn % 1, seed = Math.floor(turn) * 3 + i, a = (wild(seed, 3) - 0.5) * girth * 1.5 + Math.sin(s * 7 + i * 2.4) * girth * (0.16 + 0.34 * s);
    c.ink(Math.floor((px + a) / c.w), Math.floor((base - high * (0.42 + (0.55 + 0.6 * wild(seed, 4)) * s)) / c.h), s < 0.3 ? '*' : s < 0.62 ? '+' : s < 0.85 ? "'" : '.', mix(MOONLIGHT, PALE, 1 - s), Math.sin(Math.PI * s) ** 0.7 * (0.4 + 0.6 * share));
  }
  // De tempo em tempo uma estrela abre ao lado dela e fecha.
  for (let i = 0; i < 3; i++) {
    const turn = t * 0.62 + i / 3, s = turn % 1, seed = Math.floor(turn) * 5 + i, k = Math.sin(Math.PI * Math.min(1, s * 2.2)), side = wild(seed, 8) < 0.5 ? -1 : 1;
    if (s > 0.45 || share < 0.08) continue;
    const x = Math.floor((px + side * girth * (0.95 + 0.5 * wild(seed, 6))) / c.w), y = Math.floor((base - high * (0.2 + 0.7 * wild(seed, 7))) / c.h);
    c.ink(x, y, k > 0.6 ? '*' : '+', PALE, k);
    if (k > 0.75) for (const [dx, dy, ch] of [[-1, 0, '-'], [1, 0, '-'], [0, -1, '|'], [0, 1, '|']] as const) c.ink(x + dx, y + dy, ch, MOONLIGHT, (k - 0.75) * 3.4);
  }
}

/** A moldura de um espaço da bolsa: uma volta de letras, com um clarão que corre por ela. `shown` a acende a partir de um canto. */
export function frame(c: Cells, b: { x: number; y: number; width: number; height: number }, color: Rgb, t: number, k = 1, shown = 1): void {
  const x0 = Math.round(b.x / c.w) - 1, x1 = Math.round((b.x + b.width) / c.w), y0 = Math.round(b.y / c.h) - 1, y1 = Math.round((b.y + b.height) / c.h), wide = x1 - x0, tall = y1 - y0, round = 2 * (wide + tall);
  const put = (x: number, y: number, n: number, ch: string) => {
    if (n / round > shown) return;
    const run = (((n / round - t * 0.22) % 1) + 1) % 1, hot = Math.max(0, 1 - run * 5);
    c.ink(x, y, hot > 0.55 ? '*' : ch, mix(mix(NIGHT, color, 0.55), PALE, hot), (0.6 + 0.4 * hot) * k);
  };
  for (let i = 1; i < wide; i++) { put(x0 + i, y0, i, '-'); put(x1 - i, y1, wide + tall + i, '-'); }
  for (let i = 1; i < tall; i++) { put(x1, y0 + i, wide + i, '|'); put(x0, y1 - i, 2 * wide + tall + i, '|'); }
  for (const [x, y, n] of [[x0, y0, 0], [x1, y0, wide], [x1, y1, wide + tall], [x0, y1, 2 * wide + tall]] as const) put(x, y, n, '+');
}
