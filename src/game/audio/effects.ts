/** Os sons do jogo, um por acontecimento. `v` é a força e `p` o lado, de -1 a 1. */
import { type Audio, gust, hz, ring, tone } from './instruments';

type Sound = (ctx: Audio, out: AudioNode, t: number, v: number, p: number) => void;
/** Um acorde que sobe ou desce em vidro: a luz da lanterna. */
const shimmer = (ctx: Audio, out: AudioNode, t: number, notes: readonly number[], gap: number, peak: number, p: number, fall = 0.9) => notes.forEach((n, i) => { tone(ctx, out, { t: t + i * gap, f: hz(n), attack: 0.01, fall, peak, pan: p + (i % 2 ? 0.25 : -0.25) }); tone(ctx, out, { t: t + i * gap, f: hz(n) * 2.01, attack: 0.006, fall: fall * 0.5, peak: peak * 0.3, pan: p }); });
/** A lâmina cortando o ar: quanto mais pesada, mais grave e mais longa. */
const swish = (ctx: Audio, out: AudioNode, t: number, v: number, p: number, weight: number) => { gust(ctx, out, { t, f: 900 - 420 * weight, to: 3400 - 1900 * weight, q: 1.6, attack: 0.045 + 0.05 * weight, fall: 0.13 + 0.14 * weight, peak: (0.34 + 0.16 * weight) * v, pan: p }); gust(ctx, out, { t: t + 0.02, type: 'highpass', f: 5200, attack: 0.03, fall: 0.08, peak: 0.05 * v, pan: p }); };

/** Brasa que estala: `n` pontinhos secos espalhados por `long` segundos, cada vez mais raros. */
const crackle = (ctx: Audio, out: AudioNode, t: number, n: number, long: number, peak: number, p: number) => { for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, q = Math.abs(Math.sin(i * 12.9 + n)); gust(ctx, out, { t: t + long * k * k + 0.03 * q, f: 2400 + 3600 * q, q: 5, attack: 0.001, fall: 0.012 + 0.02 * q, peak: peak * (1 - 0.7 * k) * (0.5 + 0.5 * q), pan: Math.max(-0.8, Math.min(0.8, p + (q - 0.5) * 0.9)), at: q }); } };
/** Areia: um chiado seco, sem nota. */
const sand = (ctx: Audio, out: AudioNode, t: number, peak: number, attack: number, fall: number, p: number) => { gust(ctx, out, { t, type: 'highpass', f: 3400, to: 2200, attack, fall, peak: 0.5 * peak, pan: p }); gust(ctx, out, { t, f: 1500, to: 700, q: 0.7, attack, fall: fall * 0.7, peak: 0.45 * peak, pan: p }); };

export const SOUNDS = {
  corte: (c, o, t, v, p) => swish(c, o, t, v, p, 0),
  corteForte: (c, o, t, v, p) => { swish(c, o, t, v, p, 1); tone(c, o, { t, f: 90, to: 58, attack: 0.05, fall: 0.25, peak: 0.16 * v }); },
  acerto(c, o, t, v, p) { gust(c, o, { t, f: 1900, to: 420, q: 0.8, fall: 0.09, peak: 0.55 * v, pan: p }); tone(c, o, { t, f: 170, to: 62, fall: 0.13, peak: 0.42 * v, pan: p }); ring(c, o, { t, f: 1180, fall: 0.12, peak: 0.035 * v, pan: p }); },
  // O crítico: um estalo seco em cima do golpe, e um metal curto que sobe.
  critico(c, o, t, v, p) { gust(c, o, { t, f: 5200, to: 1500, q: 1.4, fall: 0.06, peak: 0.5 * v, pan: p }); ring(c, o, { t: t + 0.01, f: 1480, fall: 0.32, peak: 0.16 * v, pan: p }); tone(c, o, { t, f: 90, to: 42, fall: 0.2, peak: 0.5 * v, pan: p }); },
  acertoForte(c, o, t, v, p) { gust(c, o, { t, f: 1300, to: 180, q: 0.6, fall: 0.2, peak: 0.7 * v, pan: p }); tone(c, o, { t, f: 140, to: 38, fall: 0.34, peak: 0.72 * v, pan: p }); ring(c, o, { t, f: 620, fall: 0.4, peak: 0.07 * v, pan: p }); },
  acertoMagia(c, o, t, v, p) { tone(c, o, { t, f: 1500, to: 380, type: 'triangle', fall: 0.16, peak: 0.18 * v, pan: p }); gust(c, o, { t, f: 3800, to: 900, q: 1.2, fall: 0.14, peak: 0.22 * v, pan: p }); },
  aparo(c, o, t, v, p) { ring(c, o, { t, f: 1244, fall: 1.1, peak: 0.24 * v, pan: p }); ring(c, o, { t: t + 0.012, f: 1865, fall: 0.8, peak: 0.12 * v, pan: -p }); gust(c, o, { t, type: 'highpass', f: 3500, fall: 0.07, peak: 0.4 * v, pan: p }); tone(c, o, { t, f: 110, to: 55, fall: 0.3, peak: 0.4 * v }); },
  guarda(c, o, t, v, p) { gust(c, o, { t, f: 2400, to: 1500, q: 3, fall: 0.07, peak: 0.16 * v, pan: p }); },
  esquiva(c, o, t, v) { shimmer(c, o, t, [81, 88, 93], 0.03, 0.09 * v, 0, 1.3); gust(c, o, { t, f: 5200, to: 380, q: 1, attack: 0.02, fall: 0.6, peak: 0.24 * v }); },
  investida(c, o, t, v, p) { gust(c, o, { t, f: 520, to: 2600, q: 0.9, attack: 0.03, fall: 0.2, peak: 0.36 * v, pan: p }); shimmer(c, o, t, [86, 91], 0.05, 0.022 * v, p, 0.35); },
  crescente(c, o, t, v, p) { tone(c, o, { t, f: hz(74), to: hz(62), type: 'triangle', attack: 0.012, fall: 0.42, peak: 0.16 * v, pan: p }); shimmer(c, o, t, [86, 93], 0.04, 0.05 * v, p, 0.6); gust(c, o, { t, f: 2600, to: 900, q: 1.4, attack: 0.03, fall: 0.36, peak: 0.28 * v, pan: p }); },
  constelacao(c, o, t, v) { shimmer(c, o, t, [74, 81, 84, 86, 93, 98], 0.075, 0.07 * v, 0, 1.4); },
  estouroEstrelas(c, o, t, v) { shimmer(c, o, t, [98, 93, 86, 81], 0.018, 0.08 * v, 0, 1); gust(c, o, { t, f: 3200, to: 500, q: 0.7, fall: 0.4, peak: 0.36 * v }); tone(c, o, { t, f: 150, to: 50, fall: 0.35, peak: 0.34 * v }); },
  eclipse(c, o, t, v) { tone(c, o, { t, f: 38, to: 76, attack: 0.25, hold: 0.5, fall: 0.6, peak: 0.5 * v }); tone(c, o, { t, f: hz(50) * 1.01, to: hz(38), type: 'sawtooth', low: 500, attack: 0.2, hold: 0.5, fall: 0.6, peak: 0.12 * v }); gust(c, o, { t, f: 260, to: 1500, q: 3, attack: 0.9, fall: 0.3, peak: 0.3 * v }); },
  colapso(c, o, t, v) { tone(c, o, { t, f: 120, to: 30, fall: 0.8, peak: 0.8 * v }); gust(c, o, { t, f: 2200, to: 120, q: 0.5, fall: 0.6, peak: 0.6 * v }); shimmer(c, o, t + 0.02, [62, 69, 74, 81], 0.02, 0.06 * v, 0, 1.2); },
  encanto(c, o, t, v) { shimmer(c, o, t, [62, 69, 74, 78, 81, 86], 0.045, 0.06 * v, 0, 1.1); gust(c, o, { t, f: 700, to: 4200, q: 1.2, attack: 0.3, fall: 0.35, peak: 0.18 * v }); },
  lua(c, o, t, v) { tone(c, o, { t, f: hz(98), to: hz(50), attack: 0.1, fall: 1.1, peak: 0.12 * v }); gust(c, o, { t, f: 3000, to: 160, q: 0.8, attack: 0.6, fall: 0.5, peak: 0.34 * v }); },
  impactoLua(c, o, t, v) { tone(c, o, { t, f: 92, to: 24, fall: 1.4, peak: 1 * v }); gust(c, o, { t, type: 'lowpass', f: 3600, to: 90, fall: 1, peak: 0.8 * v }); shimmer(c, o, t, [50, 57, 62, 69, 74, 81], 0.012, 0.07 * v, 0, 2.2); },
  /** Duas magias se encontram: uma quinta aberta, bem clara, por cima de um baque. */
  uniao(c, o, t, v) { shimmer(c, o, t, [74, 81, 86, 90, 98], 0.022, 0.1 * v, 0, 1.5); tone(c, o, { t, f: 130, to: 44, fall: 0.5, peak: 0.55 * v }); gust(c, o, { t, f: 4200, to: 600, q: 0.8, fall: 0.35, peak: 0.36 * v }); },
  carregado(c, o, t, v) { shimmer(c, o, t, [81, 86], 0.03, 0.09 * v, 0, 0.7); },
  /** A onda que quebra: um sopro que cresce, o estalo da crista e o peso da água. */
  arrebenta(c, o, t, v, p) { swish(c, o, t, v, p, 1); gust(c, o, { t: t + 0.03, type: 'lowpass', f: 2600, to: 160, attack: 0.03, fall: 0.5, peak: 0.6 * v, pan: p }); tone(c, o, { t: t + 0.03, f: 118, to: 34, fall: 0.46, peak: 0.6 * v, pan: p }); shimmer(c, o, t + 0.02, [81, 88], 0.03, 0.04 * v, p, 0.8); },
  /** Voltas no ar, cada uma um pouco mais aguda, de um ouvido ao outro. */
  giro(c, o, t, v) { for (let i = 0; i < 6; i++) gust(c, o, { t: t + i * 0.135, f: 520 + 90 * i, to: 1500 + 190 * i, q: 1.8, attack: 0.05, fall: 0.09, peak: 0.26 * v, pan: i % 2 ? 0.55 : -0.55 }); tone(c, o, { t, f: 62, to: 96, attack: 0.15, hold: 0.4, fall: 0.35, peak: 0.2 * v }); },
  /** O uivo: uma voz que sobe, segura e cai, e outra que responde um pouco fora do tom. */
  uivo(c, o, t, v, p) { for (const [d, k, g] of [[0, 1, 0.2], [0.34, 1.19, 0.12]] as const) { tone(c, o, { t: t + d, f: 250 * k, to: 415 * k, attack: 0.34, hold: 0.42, fall: 0.8, peak: g * v, pan: p * (1 - d) }); tone(c, o, { t: t + d, f: 502 * k, to: 828 * k, attack: 0.4, hold: 0.35, fall: 0.6, peak: 0.22 * g * v, pan: -p * d }); } gust(c, o, { t, f: 700, to: 1100, q: 3, attack: 0.4, fall: 0.9, peak: 0.06 * v, pan: p }); },
  /** O rosnado de quem se abaixa para o bote. */
  rosna(c, o, t, v, p) { for (let i = 0; i < 7; i++) tone(c, o, { t: t + i * 0.042, f: 92 + 9 * (i % 3), to: 64, fall: 0.05, peak: (0.2 + 0.03 * i) * v, pan: p }); gust(c, o, { t, f: 420, to: 900, q: 2.6, attack: 0.18, fall: 0.16, peak: 0.24 * v, pan: p }); },
  /** O frasco: a rolha, dois goles, e a chama que sobe. */
  gole(c, o, t, v) { gust(c, o, { t, f: 1900, to: 700, q: 3, fall: 0.05, peak: 0.4 * v }); for (const d of [0.09, 0.2]) tone(c, o, { t: t + d, f: 210, to: 330, fall: 0.08, peak: 0.22 * v }); shimmer(c, o, t + 0.26, [74, 81, 86, 93], 0.05, 0.05 * v, 0, 0.7); },
  /** Uma folha de papel grosso: roça, corre no ar e assenta. */
  folha(c, o, t, v) { for (let i = 0; i < 6; i++) gust(c, o, { t: t + 0.04 * i + 0.012 * (i % 2), f: 2300 + 620 * (i % 3), to: 5200 - 420 * i, q: 1.1, attack: 0.014, fall: 0.05, peak: (0.07 + 0.026 * i) * v, pan: 0.36 - 0.14 * i }); gust(c, o, { t: t + 0.33, f: 940, to: 280, q: 0.8, fall: 0.08, peak: 0.2 * v, pan: -0.3 }); },
  /** O frio que pega no tornozelo. */
  gela(c, o, t, v, p) { shimmer(c, o, t, [88, 95, 83], 0.05, 0.05 * v, p, 0.5); gust(c, o, { t, type: 'highpass', f: 3800, fall: 0.3, peak: 0.16 * v, pan: p }); },
  /** A sola no peito: um tranco surdo e o couro estalando. */
  chute(c, o, t, v, p) { tone(c, o, { t, f: 150, to: 46, fall: 0.16, peak: 0.7 * v, pan: p }); gust(c, o, { t, f: 1500, to: 340, q: 0.9, fall: 0.08, peak: 0.55 * v, pan: p }); },
  /** A guarda que se parte: metal que racha, e o ar que sobra. */
  quebra(c, o, t, v, p) { ring(c, o, { t, f: 392, fall: 0.9, peak: 0.2 * v, pan: p }); ring(c, o, { t: t + 0.03, f: 587, fall: 0.7, peak: 0.14 * v, pan: -p }); gust(c, o, { t, type: 'highpass', f: 2600, fall: 0.16, peak: 0.45 * v, pan: p }); tone(c, o, { t, f: 110, to: 40, fall: 0.4, peak: 0.5 * v, pan: p }); },
  /** A lâmina enchendo por um segundo e meio. */
  enche(c, o, t, v) { tone(c, o, { t, f: 58, to: 116, attack: 0.9, hold: 0.45, fall: 0.2, peak: 0.36 * v }); gust(c, o, { t, f: 420, to: 3600, q: 2.2, attack: 1.35, fall: 0.12, peak: 0.24 * v }); shimmer(c, o, t + 0.4, [62, 69, 74, 81, 86], 0.24, 0.035 * v, 0, 0.8); },
  eco(c, o, t, v, p) { gust(c, o, { t, f: 2800, to: 480, q: 1.1, attack: 0.02, fall: 0.24, peak: 0.34 * v, pan: p }); shimmer(c, o, t, [90, 86, 81], 0.045, 0.045 * v, -p, 0.5); },
  /** O fôlego preso antes do fio da noite; e os cortes, que chegam todos juntos. */
  silencio(c, o, t, v) { gust(c, o, { t, f: 2400, to: 260, q: 2.4, attack: 0.04, fall: 0.3, peak: 0.2 * v }); ring(c, o, { t: t + 0.02, f: 2093, fall: 0.6, peak: 0.05 * v, parts: [1, 2.01] }); },
  rasteira: (c, o, t, v, p) => { swish(c, o, t, v, p, 0.7); gust(c, o, { t: t + 0.03, f: 1400, to: 380, q: 0.9, fall: 0.22, peak: 0.3 * v, pan: p }); },
  noite(c, o, t, v) { for (let i = 0; i < 9; i++) gust(c, o, { t: t + i * 0.026, f: 2300 + 480 * (i % 4), to: 5200 - 260 * i, q: 2.6, attack: 0.008, fall: 0.055, peak: 0.3 * v, pan: ((i * 5) % 9) / 4.5 - 1 }); ring(c, o, { t: t + 0.05, f: 1480, fall: 1.2, peak: 0.11 * v }); tone(c, o, { t: t + 0.2, f: 98, to: 30, fall: 0.6, peak: 0.6 * v }); },
  arremesso(c, o, t, v, p) { for (let i = 0; i < 4; i++) gust(c, o, { t: t + i * 0.085, f: 1200, to: 2600, q: 2, attack: 0.03, fall: 0.06, peak: 0.24 * v * (1 - i * 0.16), pan: p * (1 - i * 0.2) }); },
  volta(c, o, t, v, p) { ring(c, o, { t, f: 880, fall: 0.25, peak: 0.08 * v, pan: p }); gust(c, o, { t, f: 1600, to: 500, fall: 0.08, peak: 0.24 * v, pan: p }); },
  sobe(c, o, t, v, p) { gust(c, o, { t, f: 420, to: 3000, q: 1, attack: 0.02, fall: 0.3, peak: 0.36 * v, pan: p }); tone(c, o, { t, f: 90, to: 240, fall: 0.24, peak: 0.24 * v, pan: p }); },
  baque(c, o, t, v, p) { tone(c, o, { t, f: 105, to: 32, fall: 0.5, peak: 0.78 * v, pan: p }); gust(c, o, { t, type: 'lowpass', f: 1800, to: 140, fall: 0.34, peak: 0.6 * v, pan: p }); },
  fenda(c, o, t, v, p) { gust(c, o, { t, f: 700, to: 180, q: 0.7, fall: 0.45, peak: 0.42 * v, pan: p }); for (let i = 0; i < 5; i++) gust(c, o, { t: t + 0.03 + i * 0.045, f: 2600 - i * 260, q: 4, fall: 0.03, peak: 0.2 * v, pan: p }); },
  ferido(c, o, t, v) { tone(c, o, { t, f: 210, to: 74, type: 'triangle', fall: 0.24, peak: 0.42 * v }); gust(c, o, { t, f: 800, to: 260, q: 0.8, fall: 0.18, peak: 0.44 * v }); },
  queda(c, o, t, v) { tone(c, o, { t, f: hz(50), to: hz(26), attack: 0.02, hold: 0.2, fall: 2.4, peak: 0.42 * v }); shimmer(c, o, t + 0.15, [74, 69, 65, 62], 0.24, 0.06 * v, 0, 2); },
  /** Três ou quatro grasnos roucos, cada um de um lado, e o bater de asas. */
  corvo(c, o, t, v) { [[0, 560, -0.4], [0.16, 640, 0.3], [0.3, 510, 0], [0.52, 600, 0.6]].forEach(([d, f, p]) => { tone(c, o, { t: t + d!, f: f!, to: f! * 0.66, type: 'sawtooth', low: 1500, attack: 0.012, fall: 0.13, peak: 0.07 * v, pan: p! }); gust(c, o, { t: t + d!, f: 1900, to: 1100, q: 2.4, fall: 0.12, peak: 0.1 * v, pan: p! }); }); for (let i = 0; i < 9; i++) gust(c, o, { t: t + 0.05 + i * 0.075, f: 620, to: 260, q: 0.9, fall: 0.05, peak: 0.12 * v * (1 - i / 11), pan: ((i * 0.37) % 1) - 0.5 }); },
  morte(c, o, t, v, p) { gust(c, o, { t, f: 900, to: 220, q: 1.4, attack: 0.05, fall: 0.6, peak: 0.24 * v, pan: p }); shimmer(c, o, t + 0.08, [79, 74], 0.09, 0.025 * v, p, 0.9); },
  nasce(c, o, t, v, p) { gust(c, o, { t, type: 'lowpass', f: 160, to: 900, attack: 0.3, fall: 0.35, peak: 0.3 * v, pan: p }); },
  /** Quem vai bater: um tique seco, sempre igual, para se ouvir sem olhar. */
  aviso(c, o, t, v, p) { ring(c, o, { t, f: 1568, fall: 0.16, peak: 0.085 * v, pan: p, parts: [1, 2.01] }); },
  revida(c, o, t, v, p) { tone(c, o, { t, f: 150, to: 210, type: 'sawtooth', low: 900, attack: 0.02, fall: 0.22, peak: 0.24 * v, pan: p }); ring(c, o, { t, f: 1568, fall: 0.2, peak: 0.1 * v, pan: p, parts: [1, 2.01] }); },
  chefeArma(c, o, t, v, p) { tone(c, o, { t, f: 70, to: 104, type: 'sawtooth', low: 420, attack: 0.25, fall: 0.3, peak: 0.26 * v, pan: p }); },
  chefeBate(c, o, t, v, p) { tone(c, o, { t, f: 84, to: 28, fall: 0.7, peak: 0.9 * v, pan: p }); gust(c, o, { t, type: 'lowpass', f: 2600, to: 120, fall: 0.5, peak: 0.66 * v, pan: p }); },
  chefePousa(c, o, t, v) { SOUNDS.chefeBate(c, o, t, v, 0); [38, 45, 50].forEach((n) => tone(c, o, { t: t + 0.05, f: hz(n), type: 'sawtooth', low: 700, attack: 0.05, hold: 0.5, fall: 1.6, peak: 0.12 * v })); },
  furia(c, o, t, v) { [38, 39, 45].forEach((n, i) => tone(c, o, { t, f: hz(n) * 0.94, to: hz(n), type: 'sawtooth', low: 1100, attack: 0.12, hold: 0.6, fall: 0.8, peak: 0.16 * v, pan: (i - 1) * 0.6 })); gust(c, o, { t, f: 300, to: 1600, q: 1, attack: 0.3, fall: 0.6, peak: 0.36 * v }); },
  joelhos(c, o, t, v) { SOUNDS.baque(c, o, t, v, 0); ring(c, o, { t: t + 0.04, f: 311, fall: 1.4, peak: 0.12 * v }); },
  chao(c, o, t, v, p) { gust(c, o, { t, f: 1100, to: 240, q: 0.8, fall: 0.24, peak: 0.34 * v, pan: p }); tone(c, o, { t, f: 120, to: 50, fall: 0.2, peak: 0.26 * v, pan: p }); },
  fervor(c, o, t, v) { shimmer(c, o, t, [74, 78, 81, 86], 0.05, 0.07 * v, 0, 0.9); },
  /** Colher: primeiro o sopro para dentro, depois as peças tilintando uma a uma. */
  colhe(c, o, t, v) { gust(c, o, { t, f: 380, to: 2800, q: 2.2, attack: 0.34, fall: 0.12, peak: 0.34 * v }); shimmer(c, o, t, [62, 66, 69, 74, 78], 0.06, 0.03 * v, 0, 0.6); },
  coleta(c, o, t, v) { [86, 93, 90, 98].forEach((n, i) => ring(c, o, { t: t + i * 0.055, f: hz(n), fall: 0.5, peak: 0.07 * v, pan: (i % 2 ? 1 : -1) * 0.3, parts: [1, 2.4] })); },
  vitoria(c, o, t, v) { [[50, 0], [57, 0.12], [62, 0.24], [66, 0.36], [74, 0.52], [81, 0.7]].forEach(([n, d]) => { tone(c, o, { t: t + d!, f: hz(n!), type: 'triangle', attack: 0.02, hold: 0.5, fall: 2.2, peak: 0.11 * v }); }); shimmer(c, o, t + 0.7, [86, 90, 93, 98], 0.08, 0.05 * v, 0, 2.4); },
  passagem(c, o, t, v) { shimmer(c, o, t, [50, 57, 62, 69, 74, 81, 86], 0.07, 0.06 * v, 0, 1.8); gust(c, o, { t, f: 300, to: 1800, q: 1.5, attack: 0.7, fall: 0.8, peak: 0.22 * v }); },
  portao(c, o, t, v) { gust(c, o, { t, f: 240, to: 420, q: 2, attack: 0.05, hold: 0.25, fall: 0.2, peak: 0.34 * v }); SOUNDS.baque(c, o, t + 0.42, v * 0.8, 0); },
  /** O ferrolho, o rangido da madeira e a batida surda da folha. */
  porta(c, o, t, v) { ring(c, o, { t, f: 620, fall: 0.07, peak: 0.12 * v }); tone(c, o, { t: t + 0.09, f: 210, to: 290, type: 'sawtooth', low: 800, attack: 0.09, hold: 0.12, fall: 0.2, peak: 0.05 * v }); tone(c, o, { t: t + 0.46, f: 105, to: 52, fall: 0.22, peak: 0.42 * v }); gust(c, o, { t: t + 0.46, type: 'lowpass', f: 900, to: 140, fall: 0.18, peak: 0.3 * v }); },
  descansa(c, o, t, v) { shimmer(c, o, t, [53, 57, 60, 65, 69], 0.16, 0.06 * v, 0, 2.4); },
  acende(c, o, t, v, p) { gust(c, o, { t, f: 500, to: 2400, q: 0.8, attack: 0.04, fall: 0.5, peak: 0.4 * v, pan: p }); tone(c, o, { t, f: 90, to: 160, attack: 0.04, fall: 0.4, peak: 0.2 * v, pan: p }); },
  // ---------------------------------------------------------------------------------------------- o Ashband
  /**
   * Os dedos que estalam. No jogo quem toca é a gravação (`assets/som/estalo.flac`); este fica no lugar dela se ela faltar, com o mesmo desenho: o dedo que escorrega, a
   * batida na palma doze milésimos depois, quase toda a força entre 2 e 6 mil hertz, e nada de grave.
   */
  estalo(c, o, t, v, p) {
    for (const [d, k] of [[0, 0.45], [0.012, 1]] as const) {
      gust(c, o, { t: t + d, f: 4600, to: 4000, q: 1.5, attack: 0.0008, fall: 0.05 * k + 0.012, peak: 0.95 * k * v, pan: p, at: 0.31 + d });
      gust(c, o, { t: t + d, f: 2700, to: 2400, q: 2.2, attack: 0.001, fall: 0.06 * k + 0.012, peak: 0.42 * k * v, pan: p, at: 0.77 + d });
    }
    gust(c, o, { t: t + 0.03, f: 3600, to: 2800, q: 0.9, attack: 0.006, fall: 0.14, peak: 0.07 * v, pan: p });
  },
  /** A cinza que explode: o chão que afunda, o estouro, e a brasa estalando enquanto a areia cai. */
  explosao(c, o, t, v, p) {
    tone(c, o, { t, f: 104, to: 23, fall: 1.35, peak: 1 * v, pan: p * 0.4 }); tone(c, o, { t, f: 230, to: 44, fall: 0.3, peak: 0.6 * v, pan: p });
    gust(c, o, { t, type: 'lowpass', f: 5200, to: 90, fall: 0.95, peak: 0.95 * v, pan: p }); gust(c, o, { t, f: 820, to: 160, q: 0.6, fall: 0.5, peak: 0.5 * v, pan: p });
    crackle(c, o, t + 0.12, 26, 1.3, 0.3 * v, p); sand(c, o, t + 0.1, 0.34 * v, 0.12, 1.1, p);
  },
  explosaoMenor(c, o, t, v, p) { tone(c, o, { t, f: 118, to: 34, fall: 0.6, peak: 0.8 * v, pan: p * 0.5 }); gust(c, o, { t, type: 'lowpass', f: 4000, to: 140, fall: 0.5, peak: 0.75 * v, pan: p }); crackle(c, o, t + 0.07, 12, 0.6, 0.24 * v, p); sand(c, o, t + 0.05, 0.22 * v, 0.06, 0.5, p); },
  /** O punhado sai da mão, e chega ao chão. */
  punhado(c, o, t, v, p) { sand(c, o, t + 0.09, 0.62 * v, 0.05, 0.2, p); gust(c, o, { t: t + 0.08, f: 700, to: 2400, q: 1, attack: 0.05, fall: 0.12, peak: 0.24 * v, pan: p }); },
  cinzaCai(c, o, t, v, p) { sand(c, o, t, 0.7 * v, 0.008, 0.55, p); tone(c, o, { t, f: 120, to: 44, fall: 0.24, peak: 0.42 * v, pan: p }); crackle(c, o, t + 0.1, 9, 0.7, 0.16 * v, p); },
  /** As brasas sobem: um sopro que acende, e três notas graves e quentes, meio fora do tom. */
  brasas(c, o, t, v, p) { gust(c, o, { t, f: 380, to: 2600, q: 0.9, attack: 0.16, fall: 0.34, peak: 0.4 * v, pan: p }); [45, 52, 57.2].forEach((n, i) => tone(c, o, { t: t + i * 0.05, f: hz(n), to: hz(n + 0.6), type: 'triangle', attack: 0.09, hold: 0.1, fall: 0.6, peak: 0.12 * v, pan: (i - 1) * 0.4 })); crackle(c, o, t + 0.1, 18, 0.9, 0.24 * v, p); },
  tiroCinza(c, o, t, v, p) { gust(c, o, { t, f: 2700, to: 700, q: 1.1, attack: 0.001, fall: 0.075, peak: 0.42 * v, pan: p }); tone(c, o, { t, f: 210, to: 78, fall: 0.07, peak: 0.34 * v, pan: p }); },
  tiroForte(c, o, t, v, p) { SOUNDS.tiroCinza(c, o, t, v, p); tone(c, o, { t, f: 132, to: 38, fall: 0.4, peak: 0.7 * v, pan: p }); gust(c, o, { t, type: 'lowpass', f: 3600, to: 200, fall: 0.3, peak: 0.6 * v, pan: p }); crackle(c, o, t + 0.05, 8, 0.4, 0.2 * v, p); },
  /** A roda: areia que passa de um ouvido ao outro, cada volta um pouco mais depressa. */
  rodaCinza(c, o, t, v, p) { let at = 0; for (let i = 0; i < 9; i++) { const long = 0.33 - 0.015 * i; gust(c, o, { t: t + at, f: 460 + 60 * i, to: 1500 + 140 * i, q: 1.1, attack: long * 0.45, fall: long * 0.6, peak: 0.24 * v, pan: i % 2 ? 0.6 : -0.6 }); at += long * 0.86; } tone(c, o, { t, f: 48, to: 74, attack: 0.3, hold: 1.5, fall: 0.4, peak: 0.3 * v, pan: p * 0.3 }); crackle(c, o, t + 0.1, 14, 2.1, 0.14 * v, p); },
  /** A corda de cinza que se solta. */
  flechaCinza(c, o, t, v, p) { tone(c, o, { t, f: 236, to: 92, type: 'sawtooth', low: 1300, attack: 0.002, fall: 0.16, peak: 0.26 * v, pan: p }); gust(c, o, { t, f: 900, to: 4600, q: 1.3, attack: 0.008, fall: 0.2, peak: 0.42 * v, pan: p }); },
  /** A bolinha que se junta na palma: a areia que roda e se aperta, e duas notas quentes quando ela acende. */
  esferaCinza(c, o, t, v, p) { sand(c, o, t, 0.4 * v, 0.24, 0.06, p); gust(c, o, { t, f: 520, to: 2100, q: 2, attack: 0.24, fall: 0.08, peak: 0.26 * v, pan: p }); [57, 64.2].forEach((n, i) => tone(c, o, { t: t + 0.26 + i * 0.06, f: hz(n), to: hz(n + 0.4), type: 'triangle', attack: 0.012, hold: 0.05, fall: 0.5, peak: 0.16 * v, pan: p })); crackle(c, o, t + 0.27, 9, 0.6, 0.2 * v, p); },
  /** O giro do corpo antes do estalo e do salto: a areia sobe com ele. */
  giroCinza(c, o, t, v, p) { gust(c, o, { t, f: 480, to: 2300, q: 1.4, attack: 0.2, fall: 0.1, peak: 0.34 * v, pan: p }); sand(c, o, t, 0.36 * v, 0.24, 0.08, p); },
  esquivaCinza(c, o, t, v, p) { sand(c, o, t, 0.6 * v, 0.02, 0.32, p); gust(c, o, { t, f: 340, to: 1700, q: 0.9, attack: 0.03, fall: 0.22, peak: 0.36 * v, pan: p }); },
  maoCinza(c, o, t, v, p) { gust(c, o, { t: t + 0.05, f: 760, to: 2100, q: 1.2, attack: 0.05, fall: 0.11, peak: 0.3 * v, pan: p }); sand(c, o, t + 0.08, 0.34 * v, 0.02, 0.14, p); },
  // Na interface, tudo curto e baixo.
  passaItem(c, o, t, v) { ring(c, o, { t, f: hz(86), fall: 0.08, peak: 0.035 * v, parts: [1, 2.5] }); },
  confirma(c, o, t, v) { shimmer(c, o, t, [74, 81], 0.05, 0.06 * v, 0, 0.4); },
  volta1(c, o, t, v) { shimmer(c, o, t, [74, 67], 0.05, 0.045 * v, 0, 0.3); },
  nega(c, o, t, v) { tone(c, o, { t, f: 150, to: 120, type: 'triangle', fall: 0.14, peak: 0.16 * v }); },
  compra(c, o, t, v) { [98, 93, 102].forEach((n, i) => ring(c, o, { t: t + i * 0.05, f: hz(n) * 0.98, fall: 0.35, peak: 0.07 * v, parts: [1, 2.76] })); },
  nivel(c, o, t, v) { shimmer(c, o, t, [62, 66, 69, 74, 78, 81, 86], 0.06, 0.07 * v, 0, 1.6); },
} as const satisfies Record<string, Sound>;
export type SoundName = keyof typeof SOUNDS;

/** Do que é feito o chão: cada passo soa como o lugar. */
export type Ground = 'pedra' | 'folha' | 'neve' | 'madeira' | 'relva' | 'agua';
export const STEPS_ON: Readonly<Record<Ground, Sound>> = {
  pedra(c, o, t, v, p) { gust(c, o, { t, f: 1500, to: 700, q: 1.6, fall: 0.05, peak: 0.13 * v, pan: p }); tone(c, o, { t, f: 130, to: 80, fall: 0.05, peak: 0.1 * v, pan: p }); },
  folha(c, o, t, v, p) { for (let i = 0; i < 3; i++) gust(c, o, { t: t + i * 0.022, f: 3200 + i * 900, q: 2, fall: 0.04, peak: 0.075 * v, pan: p }); },
  neve(c, o, t, v, p) { gust(c, o, { t, f: 1100, to: 2300, q: 1.2, attack: 0.03, fall: 0.09, peak: 0.13 * v, pan: p }); },
  madeira(c, o, t, v, p) { tone(c, o, { t, f: 210, to: 140, type: 'triangle', fall: 0.07, peak: 0.16 * v, pan: p }); gust(c, o, { t, f: 900, q: 2, fall: 0.03, peak: 0.08 * v, pan: p }); },
  relva(c, o, t, v, p) { gust(c, o, { t, f: 2100, to: 1300, q: 1, attack: 0.012, fall: 0.07, peak: 0.09 * v, pan: p }); },
  agua(c, o, t, v, p) { tone(c, o, { t, f: 520, to: 880, fall: 0.07, peak: 0.05 * v, pan: p }); gust(c, o, { t, f: 1700, to: 700, q: 1.4, fall: 0.12, peak: 0.13 * v, pan: p }); },
};
