/** Os desenhos da interface, todos em células: a lua que separa o menu do mundo, os arcos de pedra, a lâmina, o manto e a cortina. */
import type { RealmId } from '../realms';
import { BLOOD, type Cells, clamp, DEEP, type Engraving, GOLD, mix, MOONLIGHT, NIGHT, noise, PALE, ramp, type Rgb, rgb, smooth, wild } from './cells';

/** A cor e o que cai do céu em cada lugar: é o que a interface toma emprestado do mundo. */
export interface Look { accent: Rgb; bright: Rgb; dark: Rgb; falls: string; count: number; drop: number; drift: number; sway: number }
export const LOOKS: Record<RealmId | 'queda', Look> = {
  bosque: { accent: rgb('#e59a4a'), bright: rgb('#ffe3b3'), dark: rgb('#2a1710'), falls: 'v*^oY', count: 44, drop: 0.055, drift: 0.05, sway: 1.6 },
  vila: { accent: rgb('#86a9f2'), bright: rgb('#ffdca0'), dark: rgb('#0f1a35'), falls: "'|'!", count: 120, drop: 0.75, drift: 0.06, sway: 0 },
  passo: { accent: rgb('#a9d2f5'), bright: rgb('#ffffff'), dark: rgb('#1a2847'), falls: '*.+.o', count: 110, drop: 0.12, drift: 0.2, sway: 1.2 },
  lua: { accent: rgb('#8a9dff'), bright: rgb('#f2f0ff'), dark: rgb('#15143a'), falls: '.*.+', count: 26, drop: 0.02, drift: 0.01, sway: 0.5 },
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
export function blade(c: Cells, x: number, y: number, long: number, thick: number, k: number, from: Rgb, to: Rgb, t: number, alpha = 1): void {
  const { w, h } = c, n = Math.ceil((long * clamp(k)) / w);
  for (let i = 0; i < n; i++) {
    const s = (i * w) / long, mid = y - thick * 1.1 * s ** 2.2 + thick * 0.35 * Math.sin(Math.PI * s), half = (thick / 2) * Math.min(1, s * 9 + 0.35) * (1 - s) ** 0.7;
    const cx = Math.floor((x + i * w) / w), top = Math.floor((mid - half) / h), low = Math.max(top, Math.floor((mid + half) / h));
    const wave = Math.exp(-(((s - ((t * 0.55) % 1.8)) / 0.07) ** 2)), tip = k < 1 ? Math.exp(-(n - i) / 5) : 0;
    for (let cy = top; cy <= low; cy++) {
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
export function dusk(c: Cells, px: number, py: number, radius: number, open: number, k: number): void {
  for (let y = 0; y < c.rows; y++) for (let x = 0; x < c.cols; x++) {
    const s = x / c.cols, d = Math.hypot((x + 0.5) * c.w - px, (y + 0.5) * c.h - py) / radius, a = (0.7 + 0.26 * smooth(0.62, 0.2, s)) * (1 - 0.72 * open * Math.exp(-d * d) * smooth(0.3, 0.55, s));
    c.tone(x, y, NIGHT, a * k);
  }
}

const BRASS = rgb('#d9b878'), RUST = rgb('#5d4a2a'), MOONFIRE = rgb('#9dbcff');
/** Os traços da lanterna num quadro de 1 x 1,6, com a argola no alto: `flame` é só a chama. Virada de `turn` radianos em volta da argola. */
export function lanternShape(flame: boolean, turn: number) {
  return (g: CanvasRenderingContext2D, width: number, height: number): void => {
    const u = Math.min(width, height / 1.6);
    g.translate(width / 2, u * 0.06);
    g.rotate(turn);
    g.scale(u, u);
    g.beginPath();
    if (flame) { g.moveTo(0, 0.6); g.bezierCurveTo(0.08, 0.75, 0.19, 0.82, 0.19, 0.98); g.bezierCurveTo(0.19, 1.22, -0.19, 1.22, -0.19, 0.98); g.bezierCurveTo(-0.19, 0.82, -0.08, 0.75, 0, 0.6); g.fill(); return; }
    g.moveTo(-0.05, 0.1); g.lineTo(0.05, 0.1); g.bezierCurveTo(0.08, 0.26, 0.24, 0.3, 0.4, 0.46); g.lineTo(0.4, 0.53); g.lineTo(-0.4, 0.53); g.lineTo(-0.4, 0.46); g.bezierCurveTo(-0.24, 0.3, -0.08, 0.26, -0.05, 0.1); g.fill();
    g.beginPath(); g.moveTo(-0.42, 1.2); g.lineTo(0.42, 1.2); g.lineTo(0.42, 1.27); g.lineTo(0.2, 1.36); g.lineTo(0, 1.5); g.lineTo(-0.2, 1.36); g.lineTo(-0.42, 1.27); g.fill();
    g.lineWidth = 0.06;
    g.beginPath(); g.moveTo(-0.33, 0.53); g.lineTo(-0.37, 1.2); g.moveTo(0.33, 0.53); g.lineTo(0.37, 1.2); g.stroke();
  };
}
/** A lanterna pendurada na folha fina: corrente desde o alto da tela, corpo de latão e a chama. A argola fica em `(px, py)`, e a corrente vem de `(topX, 0)`. */
export function lanternOn(c: Cells, frame: Engraving, flame: Engraving, px: number, py: number, topX: number, t: number, k: number): void {
  const x0 = Math.round(px / c.w - frame.cols / 2), y0 = Math.round(py / c.h), beat = 0.9 + 0.1 * Math.sin(t * 7.3) * Math.sin(t * 3.1);
  for (let y = 0; y < y0; y++) { const s = y / y0, x = Math.floor((topX + (px - topX) * s * s) / c.w), v = 0.35 + 0.65 * s ** 3; c.ink(x, y, y % 2 ? '8' : ':', mix(RUST, BRASS, v), k * (0.4 + 0.6 * v)); }
  for (let y = 0; y < frame.rows; y++) for (let x = 0; x < frame.cols; x++) {
    const i = y * frame.cols + x, f = flame.cover[i]!, b = frame.cover[i]!;
    if (b > 0) { const lit = clamp(1.25 - Math.abs(y / frame.rows - 0.6) * 1.5 - 0.35 * Math.abs(x / frame.cols - 0.42)); if (b > 0.6) c.tone(x0 + x, y0 + y, mix(NIGHT, BRASS, 0.42 * b * lit), k); c.ink(x0 + x, y0 + y, frame.glyphs[i]!, mix(RUST, mix(BRASS, PALE, 0.3), lit), k); }
    else if (f > 0) { const hot = clamp(f * beat); if (f > 0.6) c.tone(x0 + x, y0 + y, mix(NIGHT, MOONFIRE, 0.75 * hot), k); c.ink(x0 + x, y0 + y, flame.glyphs[i]!, mix(MOONFIRE, PALE, hot), k); }
  }
}
/** A luz dela na noite em volta, só em tom, e uns poucos ciscos que sobem nela. Por cima de `dusk`. */
export function lanternLight(c: Cells, px: number, py: number, radius: number, t: number, k: number): void {
  const r = radius * (1 + 0.025 * Math.sin(t * 7.3) * Math.sin(t * 3.1));
  for (let y = Math.max(0, Math.floor((py - r) / c.h)); y < Math.min(c.rows, (py + r) / c.h); y++) for (let x = Math.max(0, Math.floor((px - r) / c.w)); x < Math.min(c.cols, (px + r) / c.w); x++) {
    const d = Math.hypot((x + 0.5) * c.w - px, (y + 0.5) * c.h - py) / r, v = smooth(1, 0, d) ** 1.6;
    if (v > 0.01) c.tone(x, y, MOONFIRE, 0.36 * v * k);
  }
  for (let i = 0; i < 16; i++) {
    const s = (t * (0.05 + 0.05 * wild(i, 2)) + wild(i, 1)) % 1, a = (wild(i, 3) - 0.5) * 1.5, x = px + a * r * (0.5 + 0.2 * Math.sin(t * 0.7 + i)), y = py + (0.55 - 1.1 * s) * r;
    c.ink(Math.floor(x / c.w), Math.floor(y / c.h), wild(i, 5) > 0.7 ? '+' : '.', mix(MOONFIRE, PALE, 0.4), k * 0.75 * Math.sin(Math.PI * s) * smooth(1, 0.3, Math.hypot(x - px, y - py) / r));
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
