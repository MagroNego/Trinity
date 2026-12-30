/**
 * A luz de cada hora. O ar que cada lugar tem é o do meio do dia, como foi desenhado; aqui se diz o que a madrugada, o poente e a noite fazem com ele. Só a cor
 * e a força da luz mudam: o sol não sai do lugar, porque sombra que gira faria as letras da beira dela trocarem o dia inteiro. Chuva, vento e neblina
 * são do lugar, e a neblina escurece sozinha, porque recebe a mesma luz.
 */
import { Color } from 'three';
import type { Air } from './common';

const one = new Color(), two = new Color();
const line = (a: number, b: number, k: number): number => a + (b - a) * k;
const tint = (a: string, b: string, k: number): string => `#${one.set(a).lerp(two.set(b), k).getHexString()}`;
type Three = readonly [number, number, number];
const each = (a: Three, b: Three, k: number): Three => [line(a[0], b[0], k), line(a[1], b[1], k), line(a[2], b[2], k)];
/** O ar no meio do caminho entre dois. O que é da lente e da lanterna, e o lugar do sol, continuam os do primeiro. */
export const between = (a: Air, b: Air, k: number): Air => ({
  sun: { color: tint(a.sun.color, b.sun.color, k), intensity: line(a.sun.intensity, b.sun.intensity, k), from: a.sun.from }, sky: { color: tint(a.sky.color, b.sky.color, k), ground: tint(a.sky.ground, b.sky.ground, k), intensity: line(a.sky.intensity, b.sky.intensity, k) },
  fill: { color: tint(a.fill.color, b.fill.color, k), intensity: line(a.fill.intensity, b.fill.intensity, k) }, wet: line(a.wet, b.wet, k), rain: line(a.rain, b.rain, k), wind: [line(a.wind[0], b.wind[0], k), line(a.wind[1], b.wind[1], k)],
  fog: { density: line(a.fog.density, b.fog.density, k), height: line(a.fog.height, b.fog.height, k), patches: line(a.fog.patches, b.fog.patches, k), color: tint(a.fog.color, b.fog.color, k) },
  grade: { saturation: line(a.grade.saturation, b.grade.saturation, k), contrast: line(a.grade.contrast, b.grade.contrast, k), light: each(a.grade.light, b.grade.light, k), shadow: each(a.grade.shadow, b.grade.shadow, k) },
  shafts: a.shafts, halos: a.halos, lamp: a.lamp,
});

/** O que uma hora quer da luz. `over` é quanto dela passa por cima da cor do lugar: o resto continua sendo dele. */
interface Mood { readonly over: number; readonly sun: Omit<Air['sun'], 'from'>; readonly sky: Air['sky']; readonly fill: Air['fill']; readonly grade: Air['grade']; readonly halos: number; readonly lamp: number }
const DAWN: Mood = {
  over: 0.6, sun: { color: '#ffc3a4', intensity: 1.9 }, sky: { color: '#949ccc', ground: '#574f66', intensity: 0.66 }, fill: { color: '#8f8fc4', intensity: 0.3 },
  grade: { saturation: 0.98, contrast: 1.05, light: [1.02, 0.99, 1], shadow: [0.012, 0.008, 0.04] }, halos: 0.6, lamp: 0.35,
};
const DUSK: Mood = {
  over: 0.65, sun: { color: '#ff9a62', intensity: 2.5 }, sky: { color: '#8878b8', ground: '#5c4450', intensity: 0.66 }, fill: { color: '#8a6fae', intensity: 0.3 },
  grade: { saturation: 1.05, contrast: 1.07, light: [1.04, 0.98, 0.96], shadow: [0.016, 0.004, 0.04] }, halos: 0.75, lamp: 0.4,
};
/** Noite de lua: azul, e clara o bastante para se ver quem vem. A luz é a da arena da lua, um pouco mais fraca. */
const NIGHT: Mood = {
  over: 0.88, sun: { color: '#a9c0f4', intensity: 1.5 }, sky: { color: '#5a78c0', ground: '#2c3350', intensity: 0.5 }, fill: { color: '#5a78c8', intensity: 0.2 },
  grade: { saturation: 0.98, contrast: 1.07, light: [0.98, 1, 1.04], shadow: [0, 0.006, 0.034] }, halos: 0.95, lamp: 0.55,
};
/** O dia, em horas. Entre dois momentos a luz vai de um ao outro; `null` é a do lugar, sem nada por cima. */
const DAYLIGHT: readonly (readonly [hour: number, mood: Mood | null])[] = [[0, NIGHT], [5.2, NIGHT], [6.4, DAWN], [7.6, null], [16.6, null], [18.2, DUSK], [19.7, NIGHT], [24, NIGHT]];

/** Entre que momentos se está e quanto do segundo já chegou, em passos de 1%: menos que isso não se vê, e refaria a conta à toa. */
export interface Tone { readonly from: Mood | null; readonly to: Mood | null; readonly k: number; /** O mesmo texto, a mesma luz. */ readonly key: string }
export function toneAt(hour: number): Tone {
  const i = Math.max(1, DAYLIGHT.findIndex(([h]) => h > hour)), [h0, from] = DAYLIGHT[i - 1]!, [h1, to] = DAYLIGHT[i]!;
  if (from === to) return { from, to, k: 0, key: from ? 'noite' : 'dia' };
  const t = Math.min(1, Math.max(0, (hour - h0) / (h1 - h0))), k = Math.round(t * t * (3 - 2 * t) * 100) / 100;
  return { from, to, k, key: `${i}:${k}` };
}

const under = (air: Air, mood: Mood | null): Air => {
  if (!mood) return air;
  const k = mood.over * air.open!, { over: _, sun, ...rest } = mood, full: Air = { ...air, ...rest, sun: { ...sun, from: air.sun.from } };
  return { ...between(air, full, k), halos: line(air.halos, mood.halos, k), lamp: Math.max(air.lamp, line(air.lamp, mood.lamp, k)) };
};
const kept = new WeakMap<Air, { key: string; air: Air }>();
/** O ar de um lugar nesta hora. Onde a hora não chega, e de dia, é o mesmo objeto que entrou. */
export function lit(air: Air, tone: Tone): Air {
  if (!air.open || (!tone.from && !tone.to)) return air;
  const old = kept.get(air);
  if (old?.key === tone.key) return old.air;
  const a = under(air, tone.from), b = tone.k ? under(air, tone.to) : a, now: Air = tone.k ? { ...between(a, b, tone.k), halos: line(a.halos, b.halos, tone.k), lamp: line(a.lamp, b.lamp, tone.k) } : a;
  kept.set(air, { key: tone.key, air: now });
  return now;
}

/** Quanto do brilho do dia resta no que voa solto e tem luz própria (folha, papel, floco): sem isto, uma folha seca de noite pareceria brasa. */
export const gleam = (hour: number): number => { const { from, to, k } = toneAt(hour), of = (m: Mood | null) => (m === NIGHT ? 0.34 : m ? 0.75 : 1); return line(of(from), of(to), k); };
