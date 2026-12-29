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
  farol: { accent: rgb('#6f9cf2'), bright: rgb('#e2efff'), dark: rgb('#0b1020'), falls: ".'*", count: 30, drop: 0.03, drift: 0.02, sway: 0.8 },
  amparo: { accent: rgb('#a9c27a'), bright: rgb('#f2f6d8'), dark: rgb('#141c14'), falls: '*o.\'', count: 20, drop: 0.05, drift: 0.09, sway: 2 },
  cidade: { accent: rgb('#d9a05a'), bright: rgb('#ffe7b8'), dark: rgb('#14201f'), falls: 'oO~.', count: 26, drop: -0.05, drift: 0.05, sway: 1.8 },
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

const VIOLET = rgb('#5b3fe0'), INDIGO = rgb('#2346d8'), AZURE = rgb('#4b8cff'), FROST = rgb('#b4e2ff');
/** Da ponta ao miolo: violeta, azul de noite, azul claro, gelo e branco. */
const fire = (v: number): Rgb => (v < 0.22 ? mix(VIOLET, INDIGO, v / 0.22) : v < 0.5 ? mix(INDIGO, AZURE, (v - 0.22) / 0.28) : v < 0.78 ? mix(AZURE, FROST, (v - 0.5) / 0.28) : mix(FROST, PALE, (v - 0.78) / 0.22));
const FIRE = '.:=+xo%8@';
/** As línguas: onde nascem, até onde sobem e a meia largura, em partes da chama. */
const TONGUES = [[0.02, 0.98, 0.6], [-0.44, 0.7, 0.42], [0.46, 0.78, 0.4], [-0.78, 0.42, 0.26], [0.8, 0.48, 0.25]] as const;
/**
 * A chama dele, com a altura do luar que resta. `(px, base)` é o pé dela; cheia, `tall` de altura por `wide` de meia largura. É fogo de verdade:
 * cinco línguas, cada uma no seu passo, viram um campo de calor que a corrente rasga por cima; das pontas se soltam pedaços. `gust`, de 0 a 1, é o
 * sopro de quando ele gasta luar; `flare`, o clarão de quando ele volta.
 */
export function flame(c: Cells, px: number, base: number, tall: number, wide: number, share: number, t: number, { gust = 0, flare = 0 }: { gust?: number; flare?: number } = {}): void {
  const high = tall * (0.3 + 0.7 * share) * (1 + 0.16 * flare - 0.12 * gust), girth = wide * (0.5 + 0.5 * share) * (1 + 0.1 * flare), full = share >= 1 ? 0.5 + 0.5 * Math.sin(t * 4) : 0;
  const x0 = Math.floor((px - wide * 2.3) / c.w), y0 = Math.floor((base - tall * 1.32) / c.h), cols = Math.ceil((wide * 4.6) / c.w), rows = Math.ceil((base + wide * 0.7) / c.h) - y0, heat = new Float32Array(cols * rows);
  // O desenho do fogo não depende do tamanho da tela: as correntes têm sempre o mesmo tanto de voltas.
  const slim = high / girth;
  for (let j = 0; j < rows; j++) {
    const v = (base - (y0 + j + 0.5) * c.h) / high;
    if (v < -0.02 || v > 1.35) continue;
    const climb = Math.max(0, v), rise = v * slim;
    // Onde cada língua passa nesta linha: o meio, a meia largura e quanto dela já subiu.
    const here = TONGUES.map(([x, tip, wide], k) => {
      const reach = tip * (0.7 + 0.6 * noise(t * 1.7, k * 9.3, 13)), up = v / reach, bend = (noise(rise * 0.42 - t * 1.5, k * 5.7, 11) - 0.5) * 1.5 * climb + 0.3 * Math.sin(rise * 1.5 - t * 3.2 + k * 2.1) * climb ** 1.3;
      return up > 1 ? null : { x: x * (1 - 0.34 * climb) + bend, half: wide * (v < 0 ? 1 : (1 - up) ** 0.95 * (1 + 0.9 * Math.min(1, up * 3) * (1 - up))), up };
    });
    // O pé é um só, redondo: as línguas saem dele.
    const bowl = v < 0.24 ? 1.02 * Math.sqrt(Math.max(0, 1 - ((0.24 - v) / 0.265) ** 2)) : 9;
    for (let i = 0; i < cols; i++) {
      const x = ((x0 + i + 0.5) * c.w - px) / girth;
      if (Math.abs(x) > Math.min(2.1, bowl)) continue;
      // A corrente miúda lambe a beira; o sopro deita tudo para o lado.
      const X = x + (noise(x * 2.1 + 7, rise * 1.7 - t * 3.4, 2) - 0.5) * 0.42 * climb ** 0.6 - gust * 0.8 * climb ** 1.4;
      let most = 0, next = 0;
      for (const o of here) { if (!o || o.half <= 0.01) continue; const h = (1 - (Math.abs(X - o.x) / o.half) ** 1.8) * (1 - 0.45 * o.up); if (h > most) { next = most; most = h; } else if (h > next) next = h; }
      // Onde duas se encontram, esquenta; no vão entre as pontas, a noite aparece.
      const tear = noise(X * 4.2, rise * 1.1 - t * 4.4, 6);
      heat[j * cols + i] = most + 0.28 * next - 0.5 * climb * tear + 0.07 * flare * Math.sign(most);
    }
  }
  // Os pedaços que se soltam: nascem nas pontas, sobem, encolhem e somem.
  for (let k = 0; k < 4; k++) {
    const turn = t * 0.75 + k / 4, s = turn % 1, seed = Math.floor(turn) * 4 + k, size = Math.sin(Math.PI * s) ** 0.6 * (0.5 + 0.5 * share) * (0.6 + 0.6 * wild(seed, 22)), X = px + ((wild(seed, 21) - 0.5) * 1.2 + Math.sin(turn * 5 + k) * 0.18 - gust * s) * girth, Y = base - high * (0.74 + 0.44 * s + 0.14 * wild(seed, 23)), rx = wide * 0.13 * size, ry = wide * 0.5 * size;
    for (let j = Math.max(0, Math.floor((Y - ry) / c.h) - y0); j <= Math.min(rows - 1, Math.floor((Y + ry) / c.h) - y0); j++) for (let i = Math.max(0, Math.floor((X - rx) / c.w) - x0); i <= Math.min(cols - 1, Math.floor((X + rx) / c.w) - x0); i++) {
      const dy = ((y0 + j + 0.5) * c.h - Y) / ry, lean = Math.sin(dy * 2 + turn * 6) * 0.35, h = 1 - (((x0 + i + 0.5) * c.w - X) / rx + lean) ** 2 / Math.max(0.08, (1 + dy) * 0.62) - dy * dy;
      if (h > 0) heat[j * cols + i] = Math.max(heat[j * cols + i]!, 0.6 * h);
    }
  }
  const at = (i: number, j: number) => (i < 0 || j < 0 || i >= cols || j >= rows ? 0 : heat[j * cols + i]!);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const h = at(i, j), x = x0 + i, y = y0 + j, dx = ((x + 0.5) * c.w - px) / wide, up = (base - (y + 0.5) * c.h) / high;
    if (h <= 0.03) {
      // A luz em volta respira com ela, e pontilha a noite.
      const glow = (0.16 + 0.34 * share + 0.12 * full + 0.4 * flare) * (0.88 + 0.12 * Math.sin(t * 7.3)) * Math.exp(-(dx ** 2) * 0.55 - ((up - 0.34) * (high / wide)) ** 2 * 0.17);
      if (glow > 0.025) c.tone(x, y, mix(NIGHT, AZURE, 0.42), glow);
      if (glow > 0.1 && wild(x, y) < glow * 0.42) { const blink = Math.sin(t * (1.4 + 2 * wild(y, x)) + 40 * wild(x, y, 3)); if (blink > 0.1) c.ink(x, y, blink > 0.86 ? '+' : '.', mix(AZURE, FROST, blink), blink * Math.min(0.9, glow * 2.4)); }
      continue;
    }
    // O miolo branco fica no terço de baixo; o pé, sobre o qual ela flutua, volta ao azul.
    const core = Math.exp(-(((dx * wide) / (girth * 0.46)) ** 2) - ((up - 0.27) / 0.25) ** 2), vein = noise(dx * wide / (c.w * 2.1), (up * high) / (c.h * 3) - t * 3.6, 9), v = clamp(0.62 * h ** 0.8 + 0.46 * core + 0.42 * (vein - 0.5) - 0.24 * Math.max(0, up - 0.3) - 0.5 * smooth(0.1, 0, up) + 0.1 * full + 0.14 * flare), color = fire(v);
    const l = at(i - 1, j), r = at(i + 1, j), a = at(i, j - 1), b = at(i, j + 1), out = l <= 0.03 || r <= 0.03 || a <= 0.03 || b <= 0.03;
    c.tone(x, y, mix(NIGHT, fire(v * 0.92), 0.26 + 0.44 * v), out ? 0.72 : 0.95);
    if (out) {
      // Na beira a letra acompanha o rumo dela: é o que faz a língua parecer riscada, e não borrada.
      const gx = (r - l) / c.w, gy = (b - a) / c.h, turn = Math.abs(gx) / (Math.abs(gx) + Math.abs(gy) + 1e-6), mark = up < 0.12 && gy < 0 && turn < 0.62 ? "'" : turn > 0.8 ? (up < 0.34 ? (gx > 0 ? '(' : ')') : '|') : turn > 0.3 ? (gx * gy > 0 ? '/' : '\\') : gy > 0 ? '^' : "'";
      c.ink(x, y, mark, mix(color, FROST, 0.42), 0.95);
    } else c.ink(x, y, FIRE[Math.floor(clamp(v + 0.1 * (vein - 0.5), 0, 0.999) * FIRE.length)]!, mix(color, PALE, 0.12));
  }
  // Fagulhas com rastro: nascem no corpo, sobem em caracol e se apagam. São mais quando sobra luar, e saltam todas no sopro e no clarão.
  const many = Math.round(8 + 14 * share + 12 * Math.max(gust, flare));
  for (let i = 0; i < many; i++) {
    const turn = t * (0.34 + 0.38 * wild(i, 2)) + wild(i, 1), s = turn % 1, seed = Math.floor(turn) * 3 + i, a0 = (wild(seed, 3) - 0.5) * girth * 1.5, reach = 0.62 + 0.62 * wild(seed, 4), fade = Math.sin(Math.PI * s) ** 0.7 * (0.5 + 0.5 * share);
    for (let k = 0; k < 3; k++) {
      const q = s - k * 0.035;
      if (q < 0) break;
      const x = Math.floor((px + a0 + Math.sin(q * 8 + i * 2.4) * girth * (0.12 + 0.42 * q) - gust * girth * 1.3 * q) / c.w), y = Math.floor((base - high * (0.36 + reach * q)) / c.h);
      c.ink(x, y, k ? (k === 1 ? "'" : '.') : s < 0.4 ? '*' : s < 0.75 ? '+' : '.', mix(AZURE, PALE, (1 - s) * (1 - 0.3 * k)), fade * (1 - 0.34 * k));
    }
  }
  // De tempo em tempo uma estrela de quatro pontas abre ao lado dela e fecha.
  for (let i = 0; i < 4; i++) {
    const turn = t * 0.7 + i / 4, s = turn % 1, seed = Math.floor(turn) * 5 + i, k = Math.sin(Math.PI * Math.min(1, s * 2.2)), side = wild(seed, 8) < 0.5 ? -1 : 1;
    if (s > 0.45 || share < 0.08) continue;
    const x = Math.floor((px + side * girth * (1.05 + 0.6 * wild(seed, 6))) / c.w), y = Math.floor((base - high * (0.2 + 0.8 * wild(seed, 7))) / c.h);
    c.ink(x, y, k > 0.6 ? '*' : '+', PALE, k);
    if (k > 0.6) for (const [dx, dy, ch] of [[-1, 0, '-'], [1, 0, '-'], [0, -1, '|'], [0, 1, '|'], [-2, 0, '-'], [2, 0, '-']] as const) c.ink(x + dx, y + dy, ch, FROST, (k - 0.6) * (Math.abs(dx) > 1 ? 1.2 : 2.4));
  }
}

/** O diário, em `rem` a partir do meio da tela: meia largura e alturas da capa e do papel. A folha de estilo escreve nestas mesmas medidas. */
export const BOOK = { cover: { half: 40.4, top: 4.3, foot: 60.7 }, page: { half: 37.8, top: 6.5, foot: 58.4 } } as const;
const PAPER = rgb('#dccba2'), WORN = rgb('#b7986a'), LEATHER = rgb('#4a261d'), HIDE = rgb('#8a4a38'), BRASS = rgb('#a87830');
/**
 * O caderno aberto: capa de couro com cantos de ouro, o miolo em degraus e as duas páginas, que escurecem no vão da lombada e na beira. `open`, de 0 a
 * 1, é quanto já apareceu; `flip`, também de 0 a 1, é a folha que vira da direita para a esquerda, e -1, nenhuma.
 */
export function notebook(c: Cells, mid: number, u: number, open: number, flip: number): void {
  const { cover, page } = BOOK, X = Math.round(mid / c.w), wide = Math.round((cover.half * u) / c.w), half = Math.round((page.half * u) / c.w), top = Math.round((cover.top * u) / c.h), foot = Math.round((cover.foot * u) / c.h), p0 = Math.round((page.top * u) / c.h), p1 = Math.round((page.foot * u) / c.h), k = open * open * (3 - 2 * open);
  // Onde está a beira da folha que vira, e quanto ela está de pé.
  const edge = flip < 0 ? 0 : Math.round(half * Math.cos(Math.PI * flip)), tall = flip < 0 ? 0 : Math.sin(Math.PI * flip);
  for (let y = top; y <= foot; y++) for (let x = -wide; x <= wide; x++) {
    const far = Math.abs(x), cx = X + x;
    if (y < p0 || y > p1 || far > half) {
      const side = far > half ? far - half : 0, rim = y === top || y === foot || far === wide, down = Math.min(y - top, foot - y), across = wide - far, corner = across * c.w + down * c.h < 5.6 * u;
      // Entre a capa e o papel, a beira das folhas de baixo.
      if (!rim && !corner && ((side > 0 && side < 3) || (side < 3 && (y === p1 + 1 || y === p0 - 1)))) { c.tone(cx, y, mix(LEATHER, WORN, 0.62), 0.98 * k); c.ink(cx, y, side ? '|' : '=', mix(WORN, NIGHT, 0.35), k); continue; }
      const grain = wild(cx, y), color = corner ? mix(GOLD, PALE, 0.35 * grain) : mix(LEATHER, HIDE, grain * 0.7);
      c.tone(cx, y, mix(NIGHT, corner ? BRASS : LEATHER, corner ? 0.86 : 0.85), 0.98 * k);
      c.ink(cx, y, rim ? (y === top || y === foot ? '=' : '|') : corner ? (grain > 0.5 ? 'o' : '=') : grain > 0.62 ? 'x' : grain > 0.3 ? '+' : '.', rim ? mix(HIDE, PALE, 0.14) : color, k);
      continue;
    }
    // O papel: sobe da lombada, clareia no alto da barriga e escurece até a beira. As manchas são da idade.
    const s = far / half, on = flip >= 0 && x * Math.sign(edge || 1) > 0 && far <= Math.abs(edge), blot = noise(cx * 0.05, y * 0.09, 31) * 0.6 + noise(cx * 0.21, y * 0.34, 32) * 0.4;
    let shade = 0.5 * Math.exp(-s * 11) + 0.2 * s ** 7 + 0.17 * Math.max(0, blot - 0.52) * 2 + 0.1 * Math.max(0, 1 - Math.min(y - p0, p1 - y) / 4);
    if (on) shade = 0.34 * tall * (1 - far / Math.max(1, Math.abs(edge))) + 0.06;
    // A folha de pé faz sombra na que está embaixo.
    else if (flip >= 0 && x * Math.sign(edge || 1) > 0) shade += 0.32 * tall * Math.exp(-(far - Math.abs(edge)) / (0.12 * half));
    c.tone(cx, y, mix(PAPER, LEATHER, clamp(shade, 0, 0.86)), k);
    if (on && far === Math.abs(edge)) c.ink(cx, y, '|', mix(WORN, NIGHT, 0.3), k);
    else if (x === 0) c.ink(cx, y, '|', mix(LEATHER, NIGHT, 0.35), k);
    else if (wild(cx, y, 7) > 0.93) c.ink(cx, y, wild(cx, y, 8) > 0.5 ? '.' : "'", mix(PAPER, LEATHER, 0.3 + 0.3 * shade), 0.7 * k);
  }
  // A fita que marca o lugar, saindo por baixo.
  for (let i = 0; i < Math.round((4.4 * u) / c.h); i++) for (let j = 0; j < 3; j++) { const x = X + 3 + j + Math.round(0.9 * Math.sin(i * 0.55)), y = p1 + 1 + i; c.tone(x, y, mix(BLOOD, NIGHT, 0.5 + 0.06 * j), 0.97 * k); c.ink(x, y, j === 1 ? 'x' : '+', mix(BLOOD, NIGHT, 0.22), k); }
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
