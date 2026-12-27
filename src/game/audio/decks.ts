/** Quem toca as músicas gravadas: uma por vez, cada uma dando a volta sem emenda, e a que sai some por baixo da que entra. */
import type { Loop } from './pack';

/** Voltando a uma música dentro deste tempo, ela continua de onde parou; depois disso, recomeça. */
const REMEMBER = 90;
/** O volume das gravações no canal da música: elas saem do pacote baixas, com folga para os picos. */
const LEVEL = 1.55;
/** Em que segundo do trecho está quem tocou por `t` segundos a partir de `start`: ao chegar em `to`, volta a `from`. */
export const spot = ({ from, to }: Pick<Loop, 'from' | 'to'>, start: number, t: number): number => { const at = start + t; return at < to ? at : from + ((at - from) % (to - from)); };

interface Deck { name: string; loop: Loop; source: AudioBufferSourceNode; gain: GainNode; began: number; start: number }
export interface Fades { in: number; out: number }

export class Decks {
  private now: Deck | null = null;
  private wanted = '';
  private readonly left = new Map<string, { at: number; when: number }>();
  constructor(private readonly ctx: BaseAudioContext, private readonly out: AudioNode, private readonly find: (name: string) => Promise<Loop | null>) {}

  get playing(): string { return this.now?.name ?? ''; }
  /** Pede uma música. A que toca só começa a sair quando a outra já está aberta: nunca fica um buraco no meio. */
  want(name: string, fades: Fades): void {
    if (name === this.wanted) return;
    this.wanted = name;
    void this.find(name).then((loop) => { if (loop && this.wanted === name && this.now?.name !== name) this.swap(name, loop, fades); });
  }
  private swap(name: string, loop: Loop, fades: Fades): void {
    const { ctx } = this, t = ctx.currentTime, old = this.now;
    if (old) {
      this.left.set(old.name, { at: spot(old.loop, old.start, t - old.began), when: t });
      old.gain.gain.cancelScheduledValues(t);
      old.gain.gain.setTargetAtTime(0, t, fades.out / 3);
      old.source.stop(t + fades.out * 1.6);
    }
    const source = ctx.createBufferSource(), gain = ctx.createGain(), was = this.left.get(name), start = was && t - was.when < REMEMBER ? was.at : 0;
    Object.assign(source, { buffer: loop.buffer, loop: true, loopStart: loop.from, loopEnd: loop.to });
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.setTargetAtTime(LEVEL, t, fades.in / 3);
    source.connect(gain).connect(this.out);
    source.start(t, start);
    this.now = { name, loop, source, gain, began: t, start };
  }
}
