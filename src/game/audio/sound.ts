/** O som do jogo: três canais (golpes, música e ambiente), a música que acompanha a luta e o que se ouve em cada lugar. */
import { blowOf, type Boss, type Foe, FOES, type GameEvent, isWolf } from '../rules';
import { ASH } from '../ashes';
import { Decks } from './decks';
import { type Ground, SOUNDS, type SoundName, STEPS_ON } from './effects';
import { noise, strike, tone } from './instruments';
import { type Body, bossBody, FIGHT_SONGS, cryOf, FOE_BODIES, type Layer, MIXES, songOf } from './layers';
import { Pack } from './pack';
import { Speech } from './speech';
import { notesAt, stepTime, type Tension, themeOf } from './score';

export interface Volumes { efeitos: number; musica: number; ambiente: number; /** A Lua, falando. */ voz: number }
/** Quanto as gravações sobem no canal dos golpes: saem do pacote com folga, para não estourar. */
const TAPE = 0.85;
/** Quanto um passo pesa perto das outras gravações, e até que altura cada chão soa. */
const TREAD = 0.5, DULL: Readonly<Record<Ground, number>> = { folha: 5200, relva: 3600, pedra: 3800, madeira: 3000, neve: 4600, agua: 6000 };
/** O que se ouve de fundo, de 0 a 1: chuva, vento, água, fogo e o vão de uma torre. Os quatro últimos só existem gravados: folhas, vento de neve, vento de altura e água funda. */
export interface Ambience { rain?: number; wind?: number; water?: number; fire?: number; hollow?: number; leaves?: number; snow?: number; sky?: number; deep?: number; ground: Ground }
type Bed = Exclude<keyof Ambience, 'ground'>;
/** A gravação de cada fundo, e o volume dela. O vento não tem uma: ele é de folha, de neve ou de altura, e o feito na hora fica baixo por trás. */
export const TAPES: Readonly<Partial<Record<Bed, readonly [name: string, loud: number]>>> = {
  rain: ['fundo-chuva', 1.1], water: ['fundo-agua', 0.9], fire: ['fundo-fogo', 1], hollow: ['fundo-caverna', 1.5], leaves: ['fundo-mata', 1.5], snow: ['fundo-neve', 1.2], sky: ['fundo-ceu', 1.3], deep: ['fundo-submerso', 1.3],
};
const BEDS = ['rain', 'wind', 'water', 'fire', 'hollow'] as const, HUM = 0.3;
/** O volume de cada fundo, para nenhum tapar o outro. */
const LOUD = { rain: 0.1, wind: 0.24, water: 0.13, fire: 0.3, hollow: 0.5 } as const;
export const AMBIENCES: Readonly<Record<string, Ambience>> = {
  vila: { rain: 0.8, wind: 0.2, leaves: 0.15, fire: 0.2, ground: 'pedra' }, bosque: { wind: 0.4, water: 0.2, leaves: 0.8, ground: 'folha' }, passo: { wind: 0.85, snow: 1, ground: 'neve' }, lua: { wind: 0.35, water: 0.35, sky: 0.4, ground: 'relva' },
  pomar: { wind: 0.8, sky: 0.9, leaves: 0.3, ground: 'folha' }, mina: { hollow: 0.55, ground: 'pedra' }, cisterna: { hollow: 0.4, water: 0.4, deep: 0.9, ground: 'pedra' }, capela: { hollow: 0.3, fire: 0.2, ground: 'pedra' }, casa: { fire: 0.6, ground: 'madeira' },
  amparo: { wind: 0.34, leaves: 0.5, fire: 0.14, water: 0.06, ground: 'relva' },
  crowford: { wind: 0.42, fire: 0.26, hollow: 0.22, ground: 'pedra' },
  cidade: { wind: 0.16, water: 0.24, fire: 0.42, hollow: 0.18, ground: 'pedra' },
  refugio: { wind: 0.12, leaves: 0.3, fire: 0.5, water: 0.18, ground: 'pedra' }, andar1: { wind: 0.3, hollow: 0.5, fire: 0.3, ground: 'pedra' }, andar2: { hollow: 0.5, ground: 'pedra' }, andar3: { hollow: 0.5, fire: 1, ground: 'pedra' },
  andar4: { water: 0.5, hollow: 0.4, deep: 0.9, ground: 'agua' }, andar5: { hollow: 0.35, fire: 0.2, ground: 'madeira' }, andar6: { wind: 0.4, water: 0.25, leaves: 0.6, ground: 'relva' }, andar7: { wind: 0.5, sky: 0.5, hollow: 0.5, ground: 'pedra' },
  farol: { wind: 0.5, hollow: 0.85, ground: 'pedra' },
  andar8: { wind: 0.35, sky: 0.4, hollow: 0.7, ground: 'pedra' }, andar9: { hollow: 0.5, fire: 0.35, ground: 'pedra' }, andar10: { wind: 0.9, sky: 1, ground: 'pedra' },
};
/** Quanto a música é escrita à frente do relógio, em segundos: sobra para um quadro atrasado. */
const AHEAD = 0.28;
/** Quantos sons do mesmo nome cabem em `GAP` segundos: dez acertos juntos soam como um só, forte. */
const GAP = 0.035;
/** Num giro no meio de muita gente, só os primeiros `most` impactos dentro de `within` segundos soam inteiros; o resto entraria como ruído. */
const CROWD = { most: 3, within: 0.05 } as const;
/** Quem apanha reclama no máximo a cada tantos segundos, todos juntos. */
const MOAN = 0.42;
/** Quanto a música da luta fica depois que o último cai, em segundos: entre um grupo e outro ela não vai e volta. */
const LINGER = 6;
/** O coração começa a bater abaixo desta fração da vida. */
const HEART = 0.28;
/** O que o som precisa saber da luta, além da tensão: se quem ataca é bicho, e quanta vida o herói tem, de 0 a 1. */
export interface Fray { wild: boolean; life: number }

export class Sound {
  private ctx: AudioContext | null = null;
  private buses: { efeitos: GainNode; musica: GainNode; ambiente: GainNode; voz: GainNode; score: GainNode; duck: GainNode; muffle: BiquadFilterNode } | null = null;
  private pack: Pack | null = null;
  private decks: Decks | null = null;
  private readonly tapes = new Map<Bed, GainNode | null>();
  /** Quanto de cada fundo o lugar pede agora. */
  private want: Partial<Record<Bed, number>> = {};
  private readonly crowd = { t: -1, n: 0 };
  private moaned = -1;
  private beat = 0;
  private fray = { song: '', calm: 0 };
  private readonly turn = new Map<string, number>();
  private readonly beds = new Map<string, GainNode>();
  private place = 'vila';
  private tune = 'vila';
  private song = { place: '', step: 0, at: 0, tension: 0 as Tension };
  private readonly last = new Map<string, number>();
  /** Quando a última matilha uivou: uma voz por matilha, e não uma por lobo. */
  private howled = -1e9;
  private crackle = 0;
  private hushed = false;

  constructor(private volumes: Volumes) {}

  /** O navegador só deixa tocar depois que alguém aperta alguma coisa: chame no primeiro toque. */
  wake(): void {
    if (this.ctx) { if (this.ctx.state === 'suspended') void this.ctx.resume(); return; }
    const make = window.AudioContext as typeof AudioContext | undefined;
    if (!make) return;
    this.wire(new make({ latencyHint: 'interactive' }));
  }
  private wire(ctx: AudioContext): void {
    this.ctx = ctx;
    const g = (v: number) => { const n = ctx.createGain(); n.gain.value = v; return n; }, press = ctx.createDynamicsCompressor(), master = g(0.9), muffle = ctx.createBiquadFilter(), score = g(1), duck = g(1);
    press.threshold.value = -12; press.knee.value = 10; press.ratio.value = 8; press.attack.value = 0.003; press.release.value = 0.16;
    master.connect(press).connect(ctx.destination);
    // A sala: um eco feito de ruído que morre em dois segundos e meio.
    const room = ctx.createConvolver(), long = Math.round(ctx.sampleRate * 2.5), tail = ctx.createBuffer(2, long, ctx.sampleRate), src = noise(ctx).getChannelData(0);
    for (let ch = 0; ch < 2; ch++) { const d = tail.getChannelData(ch); let soft = 0; for (let i = 0; i < long; i++) { const k = i / long; soft += (src[(i * (ch ? 3 : 1) + ch * 977) % src.length]! - soft) * (0.75 - 0.6 * k); d[i] = soft * (1 - k) ** 3.2; } }
    room.buffer = tail;
    room.normalize = true;
    const wet = g(0.42);
    room.connect(wet).connect(master);
    const efeitos = g(0), musica = g(0), ambiente = g(0), voz = g(0), glass = g(1);
    muffle.type = 'lowpass'; muffle.frequency.value = 18000; muffle.Q.value = 0.3;
    efeitos.connect(master); ambiente.connect(master); score.connect(muffle); duck.connect(muffle); muffle.connect(musica).connect(master);
    const a = g(0.28), b = g(0.55);
    efeitos.connect(a).connect(room); musica.connect(b).connect(room);
    // A voz sai de dentro da lanterna: menos grave, um brilho de vidro, e o metal devolvendo logo atrás. Pouco: tem de se entender tudo.
    const thin = ctx.createBiquadFilter(), bright = ctx.createBiquadFilter(), hall = g(0.14);
    thin.type = 'highpass'; thin.frequency.value = 150; bright.type = 'peaking'; bright.frequency.value = 2700; bright.Q.value = 1; bright.gain.value = 2.5;
    voz.connect(thin).connect(bright).connect(glass).connect(master);
    for (const [late, much] of [[0.007, 0.2], [0.013, 0.14], [0.031, 0.08]] as const) { const d = ctx.createDelay(0.1), k = g(much); d.delayTime.value = late; bright.connect(d).connect(k).connect(master); }
    glass.connect(hall).connect(room);
    this.buses = { efeitos, musica, ambiente, voz, score, duck, muffle };
    this.lay();
    this.fit();
    this.level(this.volumes);
    this.scene(this.place, this.tune);
  }
  /** Busca as gravações por trás. Pode ser chamado antes do primeiro toque de quem joga. */
  async load(): Promise<void> { void Speech.load().then((s) => { this.speech = s; }); this.pack = await Pack.load(); this.fit(); }
  private speech: Speech | null = null;
  /** A Lua diz uma fala. Devolve quanto ela dura; zero, se não vai soar. Enquanto fala, a música se afasta um pouco. */
  speak(voice: string): number {
    const { ctx, buses, speech } = this;
    if (!ctx || !buses || !speech || ctx.state !== 'running' || this.volumes.voz <= 0) return 0;
    const long = speech.long(voice);
    if (!long) return 0;
    speech.say(voice, ctx, buses.voz);
    const t = ctx.currentTime, { gain } = buses.duck;
    gain.cancelScheduledValues(t);
    gain.setTargetAtTime(0.55, t, 0.12);
    gain.setTargetAtTime(1, t + long + 0.2, 0.5);
    return long;
  }
  /** Ela se cala no meio. */
  hushVoice(): void { if (this.ctx) { this.speech?.hush(this.ctx); this.buses?.duck.gain.setTargetAtTime(1, this.ctx.currentTime, 0.3); } }
  /** Com o áudio aberto e o pacote na mão, as gravações entram no lugar do que era feito na hora. */
  private fit(): void {
    if (!this.ctx || !this.buses || !this.pack || this.decks) return;
    const { pack, buses } = this;
    this.decks = new Decks(this.ctx, buses.duck, (name) => pack.loop(name));
    buses.score.gain.setTargetAtTime(0, this.ctx.currentTime, 0.4);
    this.air(1.2);
  }
  /** Se já toca pelas gravações. */
  get recorded(): boolean { return !!this.decks; }
  get ready(): boolean { return this.ctx?.state === 'running'; }

  level(v: Volumes): void {
    this.volumes = v;
    if (!this.ctx || !this.buses) return;
    // O ouvido mede em dobros: a régua de 0 a 1 vira uma curva.
    for (const k of ['efeitos', 'musica', 'ambiente', 'voz'] as const) this.buses[k].gain.setTargetAtTime(v[k] ** 1.7 * (k === 'musica' ? 0.62 : k === 'ambiente' ? 0.7 : k === 'voz' ? 1.5 : 0.85), this.ctx.currentTime, 0.05);
  }

  /** Um som. `pan` é onde ele está na tela, de -1 a 1. */
  play(name: SoundName, v = 1, pan = 0): void {
    const { ctx, buses } = this;
    if (!ctx || !buses || ctx.state !== 'running') return;
    const t = ctx.currentTime, before = this.last.get(name) ?? -1;
    if (t - before < GAP) return;
    this.last.set(name, t);
    const mix = this.pack ? MIXES[name] : undefined;
    for (const l of mix?.layers ?? []) this.tape(l, v, pan);
    const under = mix?.synth ?? 1;
    if (under > 0) SOUNDS[name](ctx, buses.efeitos, t + 0.002, v * under * (0.92 + 0.16 * Math.random()), Math.max(-0.8, Math.min(0.8, pan)));
  }
  /** Uma gravação: a cada vez outra tomada, e cada uma um pouco mais aguda ou mais grave, para duas pancadas nunca serem a mesma. */
  private tape([take, gain, rate = 1]: Layer, v: number, pan: number, low = 0): void {
    const { ctx, buses, pack } = this, all = pack?.of(take);
    if (!ctx || !buses || !all?.length) return;
    const i = all.length < 2 ? 0 : ((this.turn.get(take) ?? Math.floor(Math.random() * all.length)) + 1 + Math.floor(Math.random() * (all.length - 1))) % all.length, src = ctx.createBufferSource(), g = ctx.createGain(), side = ctx.createStereoPanner();
    this.turn.set(take, i);
    src.buffer = all[i]!;
    src.playbackRate.value = rate * (0.94 + 0.12 * Math.random());
    g.gain.value = v * gain * TAPE * (0.9 + 0.2 * Math.random());
    side.pan.value = Math.max(-0.8, Math.min(0.8, pan));
    if (low) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low; f.Q.value = 0.4; src.connect(f).connect(g); } else src.connect(g);
    g.connect(side).connect(buses.efeitos);
    src.start();
  }
  private bodyOf(who: Foe | Boss): Body { return 'kind' in who ? FOE_BODIES[who.kind] : bossBody(who.guard.id); }
  /**
   * O golpe que entrou, em camadas: a matéria de quem apanhou, um baque grave que se sente mais do que se ouve, o estalo do crítico e, às vezes, a
   * voz dele. Nos pesados a música abaixa por um instante, e é esse vazio que faz o golpe parecer maior.
   */
  private hit(e: Extract<GameEvent, { type: 'acerto' }>, pan: number): void {
    const { ctx, buses } = this;
    if (!ctx || !buses || ctx.state !== 'running') return;
    if (!this.pack) { this.play(e.magic ? 'acertoMagia' : e.heavy ? 'acertoForte' : 'acerto', e.heavy ? 0.95 : 0.8, pan); if (e.crit) this.play('critico', 0.9, pan); return; }
    const t = ctx.currentTime, { crowd } = this, body = this.bodyOf(e.target), big = e.heavy || e.crit;
    if (t - crowd.t > CROWD.within) Object.assign(crowd, { t, n: 0 });
    const rank = crowd.n++, v = rank < CROWD.most ? 1 - 0.22 * rank : e.crit ? 0.4 : 0;
    if (!v) return;
    this.tape([`golpe-${body.matter}`, big ? 1.15 : 0.85, e.heavy ? 0.9 : 1.04], v, pan);
    if (body.under) this.tape(body.under, big ? v : 0.7 * v, pan);
    tone(ctx, buses.efeitos, { t: t + 0.002, f: big ? 118 : 150, to: big ? 36 : 58, fall: big ? 0.24 : 0.11, peak: (big ? 0.6 : 0.26) * v, pan: pan * 0.4 });
    if (e.magic) this.play('acertoMagia', 0.5, pan);
    if (e.crit) this.play('critico', 1, pan);
    if (e.back && !e.crit) this.tape(['golpe-carne', 0.5, 0.72], v, pan);
    if (big) this.dip(e.crit ? 0.42 : 0.6);
    if (body.hurt && e.target.life > 0 && t - this.moaned > MOAN && Math.random() < (big ? 0.75 : 0.3)) { this.moaned = t; this.tape(body.hurt, 0.9, pan); }
  }
  /** A música some de uma vez e só volta depois do estouro. */
  private still(to: number): void {
    const { ctx, buses } = this;
    if (!ctx || !buses) return;
    const t = ctx.currentTime, { gain } = buses.duck;
    gain.cancelScheduledValues(t); gain.setTargetAtTime(to, t, 0.004); gain.setTargetAtTime(1, t + 0.32, 0.4);
  }
  /** A música se encolhe até `to` e volta. */
  private dip(to: number): void {
    const { ctx, buses } = this;
    if (!ctx || !buses) return;
    const t = ctx.currentTime, { gain } = buses.duck;
    gain.cancelScheduledValues(t); gain.setTargetAtTime(to, t, 0.008); gain.setTargetAtTime(1, t + 0.09, 0.16);
  }

  // ------------------------------------------------------------------------------------------------------------ ambiente

  /** Os fundos contínuos: tocam sempre, e cada lugar abre os seus. */
  private lay(): void {
    const ctx = this.ctx!, out = this.buses!.ambiente, bed = (name: string, type: BiquadFilterType, f: number, q: number, sway = 0, rate = 0.1) => {
      const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noise(ctx); s.loop = true; s.playbackRate.value = 0.9 + this.beds.size * 0.07;
      b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0;
      if (sway) { const o = ctx.createOscillator(), k = ctx.createGain(); o.frequency.value = rate; k.gain.value = sway; o.connect(k).connect(b.frequency); o.start(); }
      s.connect(b).connect(g).connect(out);
      s.start(0, this.beds.size * 0.3);
      this.beds.set(name, g);
    };
    bed('rain', 'highpass', 1500, 0.3);
    bed('wind', 'bandpass', 420, 1.6, 230, 0.09);
    bed('water', 'bandpass', 900, 0.5, 220, 0.31);
    bed('fire', 'lowpass', 260, 0.6, 60, 1.7);
    bed('hollow', 'bandpass', 110, 4, 22, 0.05);
  }
  /** Troca de lugar: o fundo e a música passam aos poucos. Numa sala, `outside` é a terra de fora: a música continua a dela. */
  scene(place: string, outside = place): void {
    this.place = place;
    this.tune = outside;
    this.want = { ...(AMBIENCES[place] ?? AMBIENCES['vila']!) };
    this.air(0.7);
  }
  /** Andando, ele entrou noutra parte da mesma terra: a música é a de lá. O fundo já veio vindo, com o ar. */
  region(place: string): void { this.tune = place; }
  /** Perto de uma divisa: o fundo do vizinho já se ouve um pouco. */
  border(place: string | null, k: number, rain = 1): void {
    const a = AMBIENCES[this.place] ?? AMBIENCES['vila']!, b = place ? AMBIENCES[place] ?? a : a;
    for (const s of [...BEDS, 'leaves', 'snow', 'sky', 'deep'] as const) this.want[s] = (a[s] ?? 0) * (1 - k) + (b[s] ?? 0) * k * (s === 'rain' ? Math.min(1, rain * 1.4) : 1);
    this.air(0.4);
  }
  /** Leva cada fundo ao que o lugar pede. Os gravados abrem na primeira vez que são precisos. */
  private air(ease: number): void {
    const { ctx, want, pack } = this;
    if (!ctx || !this.buses) return;
    for (const k of BEDS) this.beds.get(k)!.gain.setTargetAtTime((want[k] ?? 0) * LOUD[k] * (!this.decks ? 1 : k === 'wind' ? HUM : 0), ctx.currentTime, ease);
    if (!this.decks || !pack) return;
    for (const [k, [name, loud]] of Object.entries(TAPES) as [Bed, readonly [string, number]][]) {
      const level = (want[k] ?? 0) * loud, on = this.tapes.get(k);
      if (on) on.gain.setTargetAtTime(level, ctx.currentTime, ease);
      else if (level > 0.01 && on === undefined) {
        this.tapes.set(k, null);
        void pack.loop(name).then((l) => {
          if (!l || !this.buses) return;
          const src = ctx.createBufferSource(), g = ctx.createGain();
          Object.assign(src, { buffer: l.buffer, loop: true, loopStart: l.from, loopEnd: l.to });
          g.gain.value = 0;
          src.connect(g).connect(this.buses.ambiente);
          src.start(0, Math.random() * l.to);
          this.tapes.set(k, g);
          g.gain.setTargetAtTime((this.want[k] ?? 0) * loud, ctx.currentTime, 0.8);
        });
      }
    }
  }
  /** O corpo caindo na água: uma investida é 2. */
  splash(force: number, pan: number): void { if (this.ready && this.ctx && this.buses) STEPS_ON.agua(this.ctx, this.buses.efeitos, this.ctx.currentTime, 0.75 * force, pan); }
  /** Um pé no chão. Quem chama sabe a hora; aqui, só do que é o chão e quanto pesa: correndo, mais. */
  step(speed: number, foot: 0 | 1, wet: boolean, pan: number, under?: Ground): void {
    if (!this.ready || !this.ctx || !this.buses) return;
    const ground = wet ? 'agua' : under ?? (AMBIENCES[this.place] ?? AMBIENCES['vila']!).ground, weight = speed > 7 ? 1.1 : speed > 3 ? 0.85 : 0.55, take = `passo-${ground}`;
    // Gravado, e abafado conforme o passo: devagar, o pé quase não faz o agudo do atrito. É som de fundo, bem abaixo de qualquer golpe.
    if (this.pack?.of(take)?.length) { this.tape([take, TREAD * (foot ? 1 : 0.93)], weight, pan + (foot ? 0.06 : -0.06), DULL[ground] * (0.55 + 0.45 * weight)); return; }
    STEPS_ON[ground](this.ctx, this.buses.efeitos, this.ctx.currentTime, weight * (0.88 + 0.24 * Math.random()) * (foot ? 1 : 0.92), pan + (foot ? 0.05 : -0.05));
  }

  // -------------------------------------------------------------------------------------------------------------- música

  /** Uma vez por quadro. `menu` abafa a música, como quem fecha uma porta. */
  update(dt: number, tension: Tension, menu: boolean, { wild, life }: Fray = { wild: false, life: 1 }): void {
    const { ctx, buses, song } = this;
    if (!ctx || !buses || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (menu !== this.hushed) { this.hushed = menu; buses.muffle.frequency.setTargetAtTime(menu ? 620 : 18000, now, 0.18); }
    if (life > 0 && life < HEART && !menu && (this.beat -= dt) <= 0) {
      this.beat = 0.62 + 1.1 * (life / HEART);
      for (const [d, k] of [[0, 1], [0.17, 0.7]] as const) tone(ctx, buses.efeitos, { t: now + 0.01 + d, f: 62, to: 38, attack: 0.012, fall: 0.16, peak: 0.5 * k * (1.15 - life / HEART) });
    }
    if (this.decks) return this.sing(dt, tension, wild);
    if (song.place !== this.tune) {
      // A que tocava some por baixo da outra.
      buses.score.gain.setTargetAtTime(0, now, 0.25);
      Object.assign(song, { place: this.tune, step: 0, at: now + 1.1, tension });
      buses.score.gain.setTargetAtTime(1, now + 1, 0.35);
    }
    // Atrasou demais (a aba ficou escondida): recomeça de agora, sem despejar tudo de uma vez.
    if (song.at < now - 0.4) song.at = now + 0.05;
    while (song.at < now + AHEAD) {
      // Subir é na hora, no próximo tempo forte; descer espera o compasso acabar.
      if (tension !== song.tension && song.step % (tension > song.tension ? 4 : 16) === 0) song.tension = tension;
      const theme = themeOf(song.place), time = stepTime(theme, song.tension);
      for (const n of notesAt(song.place, song.step, song.tension)) strike(ctx, buses.score, n.inst, song.at, n.midi, n.long * time, n.vel, n.pan);
      song.at += time;
      song.step++;
    }
    const fire = (AMBIENCES[this.place] ?? {} as Ambience).fire ?? 0;
    if (fire && !this.decks && (this.crackle -= dt) <= 0) { this.crackle = 0.05 + Math.random() * 0.4 / fire; const t = now + 0.01; strike(ctx, buses.ambiente, 'chocalho', t, 0, 0, 1.6 * fire * Math.random(), Math.random() * 1.4 - 0.7); }
  }

  /** A música gravada: a do lugar, e por cima dela a da luta, que entra na hora e sai devagar. */
  private sing(dt: number, tension: Tension, wild: boolean): void {
    const { fray, decks } = this;
    if (tension > 0) {
      fray.calm = 0;
      const want = tension === 3 ? FIGHT_SONGS.furia : tension === 2 ? FIGHT_SONGS.chefe : fray.song === FIGHT_SONGS.gente || fray.song === FIGHT_SONGS.bicho ? fray.song : wild ? FIGHT_SONGS.bicho : FIGHT_SONGS.gente;
      if (want !== fray.song) { fray.song = want; decks!.want(want, { in: 0.35, out: 0.7 }); }
    } else if (fray.song) {
      const boss = fray.song === FIGHT_SONGS.chefe || fray.song === FIGHT_SONGS.furia;
      if ((fray.calm += dt) > (boss ? 0.4 : LINGER)) { fray.song = ''; decks!.want(songOf(this.tune), { in: 3.5, out: boss ? 2.2 : 3.5 }); }
    } else decks!.want(songOf(this.tune), { in: 2.4, out: 2 });
  }

  /** Ele está com o Ashband: os golpes comuns e a esquiva são de cinza. */
  ringed = false;
  /** O que aconteceu na luta. `side` diz de que lado da tela está um ponto; `boss`, o chefe de agora. */
  react(events: readonly GameEvent[], side: (at: { x: number; z: number }) => number, boss: Boss | null = null): void {
    if (!this.ready) return;
    const roar = (v: number) => { const l = boss && this.bodyOf(boss).roar; if (l) this.tape(l, v, side(boss) * 0.6); };
    for (const e of events) switch (e.type) {
      case 'golpe': if (this.ringed) this.play('maoCinza', 0.85); else this.play([2, 3, 5].includes(e.index) ? 'corteForte' : 'corte', 0.8, 0); break;
      case 'contra': this.play('corteForte'); break;
      case 'cinza': { const cry = ({ punhado: 'punhado', estalo: 'giroCinza', salto: 'giroCinza', flecha: 'esquivaCinza', esfera: 'esferaCinza' } as const)[e.ash as 'punhado']; if (cry) this.play(cry, 0.9, side(e)); break; }
      case 'cinza-sai': { const hit = ({ brasas: 'brasas', roda: 'rodaCinza', flecha: 'flechaCinza', rajada: 'tiroCinza' } as const)[e.ash as 'brasas']; if (hit) this.play(e.ash === 'rajada' && e.n === ASH.rajada.hits - 1 ? 'tiroForte' : hit, 0.9, side(e)); break; }
      case 'cinzas-caem': this.play('cinzaCai', 0.9, side(e)); break;
      // Os dedos vêm sozinhos: tudo o mais se cala até a explosão.
      case 'estala': this.play('estalo', e.ash === 'estalo' ? 1.2 : 1, 0); this.still(e.ash === 'estalo' ? 0.03 : 0.35); break;
      case 'explode': this.play(e.force > 0.9 ? 'explosao' : 'explosaoMenor', 0.62 + 0.45 * e.force, side(e)); break;
      case 'esfera-atira': this.play('tiroCinza', 0.5, side(e)); break;
      case 'skill': { const cry = ({ encalco: 'investida', condensacao: 'silencio', colheita: 'giro', reversa: 'giro', caca: 'enche', vazante: 'corteForte' } as const)[e.move as 'encalco']; if (cry) this.play(cry, 0.85, side(e)); break; }
      case 'solta': if (e.move === 'vazante' && e.n === 1) this.play('rasteira', 1); if (e.n === 0) { const hit = ({ encalco: 'corteForte', chute: 'corte', preamar: 'arrebenta', condensacao: 'colapso', caca: 'noite', marca: 'crescente' } as const)[e.move as 'encalco']; if (hit) this.play(hit, 0.95, side(e)); if (e.move === 'caca') this.play('impactoLua', 0.7); } break;
      case 'lumen': this.play('investida', 0.7); this.play('encanto', 0.35); break;
      case 'derrubou': this.play('baque', 0.6, side(e.foe)); break;
      case 'cacado': this.play('uniao', 0.5, side(e.target)); break;
      case 'afiou': this.tape(['aparo', 0.35, 1.4], 1, 0); break;
      case 'interrompeu': this.play('chute', 1, side(e.foe)); break;
      case 'quebrou': this.play('quebra', 1, side(e.target)); break;
      case 'desafio': this.play('passagem', 0.7, side(e.foe)); break;
      case 'leu': this.play('revida', 1, side(e.foe)); break;
      case 'devolve': this.play('crescente', 0.7, side(e.foe)); break;
      case 'barrou': this.play('guarda', 1, side(e.foe)); break;
      case 'porteira': this.play('guarda', 0.7, side(e.foe)); break;
      case 'semporta': this.tape(['arvore-cai', 0.7, 1.3], 1, side(e.foe)); break;
      case 'fechou': this.play('acertoMagia', e.hit ? 1 : 0.6, side(e.sign)); break;
      case 'encheu': this.play('baque', 0.8, side(e.foe)); this.splash(2.4, side(e.foe)); break;
      case 'aqueceu': this.play('colhe', 0.3, side(e.foe)); break;
      case 'roubou': this.play('silencio', 0.5, side(e.foe)); break;
      case 'fogueira': this.play('quebra', 0.7, side(e)); break;
      case 'mira': this.play('chao', 0.5 + 0.5 * (1 - Math.max(0, e.left) / 3.2), side(e.foe)); break;
      case 'selou': this.play('chefeBate', 1.1, side(e.foe)); this.play('passagem', 0.8); break;
      case 'dardo': this.play('corte', 0.7, side(e.foe)); break;
      case 'fisgou': this.play('revida', 0.8, side(e.foe)); break;
      // Sumiu e apareceu: o sopro do portal, fora de altura.
      case 'falha': if (e.foe.kind === 'cientista') this.tape(['teleporte', 0.75, 1.35], 1, side(e.foe)); break;
      case 'desvio': this.play('investida', 0.4, side(e.foe)); break;
      case 'metade':
      case 'firmou': { const { roar } = FOE_BODIES[e.foe.kind]; this.play('revida', 1, side(e.foe)); if (roar) this.tape(roar, 1.1, side(e.foe)); break; }
      case 'segurou': this.play('guarda', 1); this.play('baque', 0.4); break;
      case 'falta': this.play('nega', 0.8); break;
      case 'arte': if (e.art !== 'arrebenta') this.play(({ redemoinho: 'giro', eco: 'eco', noite: 'silencio' } as const)[e.art], 0.9); break;
      case 'arrebenta': this.play('arrebenta', 0.9 + 0.1 * e.load); break;
      case 'redemoinho': this.play('baque', 0.85, side(e)); this.play('corteForte', 0.8, side(e)); break;
      case 'eco-corta': this.play('corteForte', 1, side(e.echo)); this.play('crescente', 0.5, side(e.echo)); break;
      case 'noite': this.play('noite', 1); break;
      case 'rasgo': this.play('corte', 1); break;
      case 'investida': this.play(this.ringed ? 'esquivaCinza' : 'investida', 0.8); break;
      case 'acerto': this.hit(e, side(e)); break;
      case 'guarda': this.play('guarda'); break;
      case 'aparou': this.play('aparo', 1, side(e)); break;
      case 'esquiva': this.play('esquiva'); break;
      // Apanhar também se ouve de dentro: a música abafa por um instante.
      case 'ferido': this.play('ferido'); this.dip(0.45); break;
      case 'queda': this.play('queda'); break;
      case 'crescente': this.play('crescente', 0.8, side(e.shot)); break;
      case 'constelacao': this.play('constelacao'); break;
      case 'estouro': this.play('estouroEstrelas', 0.9); break;
      case 'eclipse': this.play('eclipse', 0.9); break;
      case 'colapso': this.play('colapso', 0.95, side(e.well)); break;
      case 'encanto': this.play('encanto'); break;
      case 'lua': this.play('lua'); break;
      case 'impacto-lua': this.play('impactoLua', 0.95); break;
      case 'uniao': this.play('uniao', 0.9, side(e)); break;
      case 'carregado': this.play('carregado'); break;
      case 'arremesso': this.play('arremesso'); break;
      case 'volta': this.play('volta'); break;
      case 'sobe': this.play('sobe', 0.9, side(e.foe)); break;
      case 'baque': this.play('baque', 0.9, side(e)); break;
      case 'fenda': this.play('fenda', 0.8, side(e)); break;
      case 'morte': { const { dies } = FOE_BODIES[e.foe.kind]; this.play('morte', 0.9, side(e.foe)); if (dies) this.tape(dies, 1, side(e.foe)); break; }
      case 'nasce':
        if (!isWolf(e.foe.kind)) this.play('nasce', 0.7, side(e.foe));
        else if (performance.now() - this.howled > 4000) { this.howled = performance.now(); this.play('uivo', 0.9, side(e.foe)); }
        break;
      case 'bote': { const cry = isWolf(e.foe.kind) ? null : cryOf(e.foe.kind, e.foe.blow); if (cry) this.tape(cry, 0.8, side(e.foe)); else this.play('rosna', 0.8, side(e.foe)); break; }
      // Quem se levanta para avisar tem de ser ouvido: é a chance de recuar.
      case 'avisa': { const cry = cryOf(e.foe.kind); if (cry) this.tape(cry, 1, side(e.foe)); break; }
      case 'cristal': this.tape(['cristal-parte', e.left ? 1 : 1.3, e.left ? 1 : 0.8], 1, side(e)); if (!e.left) this.tape(['dragao-ruge', 0.9, 1.25], 1, side(e)); break;
      case 'sopro': if (e.foe.t < blowOf(e.foe).from + 0.05) this.tape(['ar-pesado', 1, 0.7], 1, side(e.foe)); break;
      case 'trombou': this.play('baque', 0.8, side(e.foe)); break;
      case 'gelou': case 'marulhou': this.play('gela', 0.9, 0); break;
      case 'raizes': if (e.water) { this.splash(2.4, side(e)); this.play('baque', 0.6, side(e)); } else { this.tape(['golpe-madeira', 1, 0.7], 1, side(e)); this.play('fenda', 0.5, side(e)); } break;
      case 'abafou': if (FOES[e.foe.kind].hide) this.tape(['golpe-pedra', 0.4, 1.3], 1, side(e.foe)); else this.splash(0.8, side(e.foe)); break;
      case 'racha': this.tape(['golpe-pedra', 0.9, 0.7], 1, side(e)); break;
      case 'desaba': this.play('quebra', 0.8, side(e)); break;
      case 'prendeu': this.tape(['gigante-ruge', 0.7, 0.9], 1, side(e.foe)); break;
      case 'encalhou': this.splash(2.6, side(e.foe)); this.tape(['dragao-ruge', 0.9, 0.7], 1, side(e.foe)); this.play('baque', 1, side(e.foe)); break;
      case 'mergulhou': this.splash(3, side(e.foe)); this.tape(['dragao-ruge', 0.7, 0.86], 1, side(e.foe)); break;
      case 'enraizou': if (e.water) this.splash(1.4, 0); else this.play('folha', 0.9, 0); break;
      case 'cantou': this.play('folha', 0.9, side(e.foe)); break;
      case 'murchou': this.tape(['arvore-geme', 1.1, 0.72], 1, side(e.foe)); this.play('folha', 0.8, side(e.foe)); break;
      case 'bebeu': this.play('gole', e.alone ? 0.35 : 0.9, 0); break;
      case 'naoBebeu': this.play('nega', 0.8); break;
      case 'revida': { const { roar } = FOE_BODIES[e.foe.kind]; this.play('revida', 1, side(e.foe)); if (roar) this.tape(roar, 0.9, side(e.foe)); break; }
      case 'aviso': this.play('chefeArma', 0.9, side(e)); if (Math.random() < 0.3) roar(0.55); break;
      case 'pancada': this.play('chefeBate', 0.9, side(e)); break;
      case 'pouso': this.play('chefePousa'); roar(1); break;
      case 'furia': this.play('furia'); roar(1.2); this.dip(0.3); break;
      case 'joelhos': this.play('joelhos'); break;
      case 'gelo': this.play('chao', 0.55, side(e.hazard)); break;
      case 'fervor': this.play('fervor', 0.6 + 0.15 * e.level); break;
      case 'senta': this.play('descansa'); this.play('acende', 0.6); break;
      case 'colhe': this.play('colhe'); break;
      case 'coleta': this.play('coleta'); break;
      case 'vitoria': this.play('vitoria'); { const l = boss && this.bodyOf(boss).dies; if (l) this.tape(l, 1, 0); } break;
      case 'passagem': this.play('passagem'); break;
      case 'travessia': this.play('passagem', 0.8); break;
      case 'portao': this.play('portao', 0.8); break;
    }
  }
}
