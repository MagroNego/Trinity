/**
 * Os sons feitos na hora, com osciladores e ruído. As gravações (`pack.ts`) tocam por cima deles, e eles ficam no lugar delas se faltarem. Cada função toca uma vez, a partir do segundo `t`
 * do relógio do áudio, e se desfaz sozinha.
 */
export type Audio = BaseAudioContext;
export const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

const noises = new WeakMap<Audio, AudioBuffer>();
/** Dois segundos de ruído branco, sempre o mesmo. */
export function noise(ctx: Audio): AudioBuffer {
  let b = noises.get(ctx);
  if (!b) {
    b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = b.getChannelData(0);
    let s = 1234567;
    for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 1073741823.5) - 1; }
    noises.set(ctx, b);
  }
  return b;
}

interface Env { t: number; attack: number; hold?: number; fall: number; peak: number }
/** Sobe, segura e some. Devolve quando acaba. */
export function envelope(p: AudioParam, { t, attack, hold = 0, fall, peak }: Env): number {
  p.setValueAtTime(0.0001, t);
  p.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
  p.setValueAtTime(Math.max(0.0002, peak), t + attack + hold);
  p.exponentialRampToValueAtTime(0.0001, t + attack + hold + fall);
  return t + attack + hold + fall;
}
const chain = (...nodes: AudioNode[]) => { for (let i = 1; i < nodes.length; i++) nodes[i - 1]!.connect(nodes[i]!); return nodes[0]!; };
const gain = (ctx: Audio, v = 0) => { const g = ctx.createGain(); g.gain.value = v; return g; };
const filter = (ctx: Audio, type: BiquadFilterType, f: number, q = 0.7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
const pan = (ctx: Audio, v: number) => { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, v)); return p; };

/** Um tom que pode deslizar de `f` a `to`. */
export function tone(ctx: Audio, out: AudioNode, o: { t: number; f: number; to?: number; type?: OscillatorType; attack?: number; hold?: number; fall: number; peak: number; pan?: number; low?: number }): void {
  const osc = ctx.createOscillator(), g = gain(ctx), end = envelope(g.gain, { t: o.t, attack: o.attack ?? 0.004, hold: o.hold, fall: o.fall, peak: o.peak });
  osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(o.f, o.t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, end);
  chain(osc, ...(o.low ? [filter(ctx, 'lowpass', o.low)] : []), g, pan(ctx, o.pan ?? 0), out);
  osc.start(o.t);
  osc.stop(end + 0.02);
}
/** Ruído por um filtro que desliza de `f` a `to`: vento, corte, pancada, poeira. */
export function gust(ctx: Audio, out: AudioNode, o: { t: number; type?: BiquadFilterType; f: number; to?: number; q?: number; attack?: number; hold?: number; fall: number; peak: number; pan?: number; at?: number }): void {
  // Uma faixa estreita do ruído tem pouca força: quanto mais estreita, mais ela é reforçada.
  const kind = o.type ?? 'bandpass', q = o.q ?? 1, loud = kind === 'bandpass' ? 2.6 * Math.sqrt(Math.max(0.6, q)) * Math.min(1.8, Math.max(1, Math.sqrt(900 / o.f))) : 1.3;
  const src = ctx.createBufferSource(), b = filter(ctx, kind, o.f, q), g = gain(ctx), end = envelope(g.gain, { t: o.t, attack: o.attack ?? 0.004, hold: o.hold, fall: o.fall, peak: o.peak * loud });
  src.buffer = noise(ctx);
  src.loop = true;
  b.frequency.setValueAtTime(o.f, o.t);
  if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, end);
  chain(src, b, g, pan(ctx, o.pan ?? 0), out);
  src.start(o.t, o.at ?? (o.t * 7.3) % 1.7);
  src.stop(end + 0.02);
}
/** Metal ou vidro batido: parciais que não são múltiplos uns dos outros, os agudos morrendo antes. */
export function ring(ctx: Audio, out: AudioNode, o: { t: number; f: number; fall: number; peak: number; pan?: number; parts?: readonly number[] }): void {
  (o.parts ?? [1, 2.76, 5.4, 8.93]).forEach((p, i) => { if (o.f * p < 15000) tone(ctx, out, { t: o.t, f: o.f * p, fall: o.fall / (1 + i * 0.8), peak: o.peak / (1 + i * 1.3), attack: 0.002, pan: o.pan }); });
}

// ---------------------------------------------------------------------------------------------------------- instrumentos

export type Instrument = 'nevoa' | 'coro' | 'harpa' | 'sino' | 'flauta' | 'baixo' | 'arco' | 'bumbo' | 'tambor' | 'chocalho' | 'bigorna' | 'vidro' | 'orgao';
/** `v` é a força, de 0 a 1; `long`, quanto a nota dura, em segundos; `p`, o lado. */
export type Voice = (ctx: Audio, out: AudioNode, t: number, midi: number, long: number, v: number, p: number) => void;

const strings = new WeakMap<Audio, Map<number, AudioBuffer>>();
/** Corda dedilhada: um estalo de ruído que roda numa linha de atraso e vai perdendo o brilho. Uma vez por altura. */
function string(ctx: Audio, midi: number): AudioBuffer {
  let all = strings.get(ctx);
  if (!all) strings.set(ctx, (all = new Map()));
  let b = all.get(midi);
  if (b) return b;
  const rate = ctx.sampleRate, n = Math.max(2, Math.round(rate / hz(midi))), long = Math.round(rate * Math.min(2.6, 0.9 + 90 / hz(midi) * 1.6)), line = new Float32Array(n), src = noise(ctx).getChannelData(0);
  b = ctx.createBuffer(1, long, rate);
  const d = b.getChannelData(0);
  // Começa já meio abafado: dedo, e não palheta.
  let before = 0;
  for (let i = 0; i < n; i++) { before = before * 0.55 + src[(i * 13 + midi * 97) % src.length]! * 0.45; line[i] = before; }
  for (let i = 0, k = 0; i < long; i++, k = (k + 1) % n) { const next = (line[k]! + line[(k + 1) % n]!) * 0.4984; d[i] = line[k]!; line[k] = next; }
  for (let i = 0; i < 400 && i < long; i++) d[long - 1 - i]! *= i / 400;
  all.set(midi, b);
  return b;
}

export const VOICES: Readonly<Record<Instrument, Voice>> = {
  /** Acorde de fundo: três serras desafinadas, bem filtradas, que entram devagar. */
  nevoa(ctx, out, t, midi, long, v, p) {
    const low = filter(ctx, 'lowpass', 420 + 500 * v, 0.4), g = gain(ctx), end = envelope(g.gain, { t, attack: Math.min(1.4, long * 0.4), hold: long * 0.45, fall: Math.min(2.4, long * 0.7), peak: 0.062 * v });
    [-7, 0, 6].forEach((cents, i) => { const o = ctx.createOscillator(); o.type = i === 1 ? 'triangle' : 'sawtooth'; o.frequency.value = hz(midi); o.detune.value = cents; o.connect(low); o.start(t); o.stop(end + 0.05); });
    chain(low, g, pan(ctx, p), out);
  },
  /** Vozes: a mesma serra passando por três ressonâncias, que fazem um "a" fechado. */
  coro(ctx, out, t, midi, long, v, p) {
    const g = gain(ctx), end = envelope(g.gain, { t, attack: Math.min(0.5, long * 0.3), hold: long * 0.5, fall: Math.min(1.4, long * 0.6), peak: 0.34 * v }), shake = ctx.createOscillator(), deep = gain(ctx, 5);
    shake.frequency.value = 4.7 + (midi % 3) * 0.3;
    chain(shake, deep);
    shake.start(t); shake.stop(end + 0.05);
    const mouth = [[480, 5, 1], [980, 7, 0.55], [2350, 9, 0.16]].map(([f, q, a]) => { const b = filter(ctx, 'bandpass', f!, q!), k = gain(ctx, a!); chain(b, k, g); return b; });
    [-9, 8].forEach((cents) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(midi); o.detune.value = cents; deep.connect(o.detune); for (const m of mouth) o.connect(m); o.start(t); o.stop(end + 0.05); });
    chain(g, pan(ctx, p), out);
  },
  harpa(ctx, out, t, midi, _long, v, p) {
    const s = ctx.createBufferSource(), g = gain(ctx, 0.75 * v);
    s.buffer = string(ctx, midi);
    chain(s, filter(ctx, 'lowpass', 1400 + 4200 * v), g, pan(ctx, p), out);
    s.start(t);
  },
  sino(ctx, out, t, midi, _long, v, p) { ring(ctx, out, { t, f: hz(midi), fall: 2.4, peak: 0.17 * v, pan: p, parts: [1, 2, 3.01, 4.17, 5.43] }); },
  /** Sopro: triângulo com um fio de ar e um tremor que só chega depois. */
  flauta(ctx, out, t, midi, long, v, p) {
    const o = ctx.createOscillator(), g = gain(ctx), end = envelope(g.gain, { t, attack: 0.07, hold: long * 0.75, fall: 0.22 + long * 0.2, peak: 0.24 * v }), shake = ctx.createOscillator(), deep = gain(ctx, 0);
    o.type = 'triangle';
    o.frequency.setValueAtTime(hz(midi) * 0.985, t);
    o.frequency.exponentialRampToValueAtTime(hz(midi), t + 0.06);
    shake.frequency.value = 5.1;
    deep.gain.setValueAtTime(0, t + 0.2);
    deep.gain.linearRampToValueAtTime(11, t + 0.5);
    chain(shake, deep); deep.connect(o.detune);
    chain(o, filter(ctx, 'lowpass', 2600), g, pan(ctx, p), out);
    for (const x of [o, shake]) { x.start(t); x.stop(end + 0.05); }
    gust(ctx, out, { t, f: hz(midi) * 2, q: 6, attack: 0.03, hold: long * 0.5, fall: 0.2, peak: 0.02 * v, pan: p });
  },
  baixo(ctx, out, t, midi, long, v) {
    const low = filter(ctx, 'lowpass', 260 + 260 * v, 0.8), g = gain(ctx), end = envelope(g.gain, { t, attack: 0.02, hold: long * 0.6, fall: 0.12 + long * 0.4, peak: 0.19 * v });
    for (const [type, k] of [['triangle', 1], ['sawtooth', 0.35]] as const) { const o = ctx.createOscillator(), a = gain(ctx, k); o.type = type; o.frequency.value = hz(midi); chain(o, a, low); o.start(t); o.stop(end + 0.05); }
    chain(low, g, out);
  },
  /** Cordas curtas, para o que corre. */
  arco(ctx, out, t, midi, long, v, p) {
    const low = filter(ctx, 'lowpass', 1300 + 2900 * v, 0.9), g = gain(ctx), end = envelope(g.gain, { t, attack: 0.016, hold: long * 0.3, fall: 0.07 + long * 0.45, peak: 0.17 * v });
    for (const cents of [-6, 6]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(midi); o.detune.value = cents; o.connect(low); o.start(t); o.stop(end + 0.05); }
    chain(low, g, pan(ctx, p), out);
  },
  bumbo(ctx, out, t, _midi, _long, v) { tone(ctx, out, { t, f: 118, to: 43, fall: 0.42, peak: 0.46 * v }); gust(ctx, out, { t, type: 'lowpass', f: 1400, to: 200, fall: 0.06, peak: 0.22 * v }); },
  tambor(ctx, out, t, midi, _long, v, p) { tone(ctx, out, { t, f: 180 + midi * 1.2, to: 105, fall: 0.2, peak: 0.26 * v, pan: p }); gust(ctx, out, { t, f: 1300, to: 600, q: 0.8, fall: 0.1, peak: 0.12 * v, pan: p }); },
  chocalho(ctx, out, t, _midi, _long, v, p) { gust(ctx, out, { t, type: 'highpass', f: 6200, attack: 0.008, fall: 0.05, peak: 0.09 * v, pan: p }); },
  bigorna(ctx, out, t, midi, _long, v, p) { ring(ctx, out, { t, f: hz(midi), fall: 0.7, peak: 0.09 * v, pan: p, parts: [1, 1.48, 2.31, 3.88, 5.12] }); },
  vidro(ctx, out, t, midi, long, v, p) { tone(ctx, out, { t, f: hz(midi), attack: 0.12, hold: long * 0.4, fall: 1.6, peak: 0.13 * v, pan: p }); tone(ctx, out, { t, f: hz(midi) * 2.997, attack: 0.02, fall: 0.9, peak: 0.018 * v, pan: -p }); },
  orgao(ctx, out, t, midi, long, v, p) { [1, 2, 3, 4, 6].forEach((k, i) => tone(ctx, out, { t, f: hz(midi) * k, attack: 0.05, hold: long * 0.8, fall: 0.35, peak: (0.06 * v) / (1 + i * 0.8), pan: p * (i % 2 ? -0.4 : 1) })); },
};

// ------------------------------------------------------------------------------------------------------------ notas prontas

/** Quem toca muitas vezes a mesma nota curta. Estes são tocados uma vez para a memória, e depois só repetidos: custa uma fração. */
const REPEATS: ReadonlySet<Instrument> = new Set(['arco', 'baixo', 'bumbo', 'tambor', 'chocalho', 'bigorna']);
const kept = new Map<string, AudioBuffer | null>();
/** Toca uma nota, da memória se ela já estiver lá. */
export function strike(ctx: Audio, out: AudioNode, inst: Instrument, t: number, midi: number, long: number, v: number, p: number): void {
  if (!REPEATS.has(inst)) return VOICES[inst](ctx, out, t, midi, long, v, p);
  const pitched = inst !== 'bumbo' && inst !== 'chocalho', size = Math.round(long * 25) / 25, level = Math.max(1, Math.round(v * 4)) / 4, key = `${ctx.sampleRate} ${inst} ${pitched ? midi : 0} ${pitched ? size : 0} ${level}`, ready = kept.get(key);
  if (ready) {
    const s = ctx.createBufferSource(), g = gain(ctx, v / level);
    s.buffer = ready;
    chain(s, g, pan(ctx, p), out);
    s.start(t);
    return;
  }
  VOICES[inst](ctx, out, t, midi, long, v, p);
  if (ready === null || typeof OfflineAudioContext === 'undefined') return;
  kept.set(key, null); // já pedida
  const room = new OfflineAudioContext(1, Math.ceil(ctx.sampleRate * (size + 0.9)), ctx.sampleRate);
  VOICES[inst](room, room.destination, 0.001, midi, size, level, 0);
  void room.startRendering().then((b) => kept.set(key, b));
}
