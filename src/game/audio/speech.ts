/**
 * A voz da Lua: as gravações de `assets/som/voz.som`, feitas por `tools/pack-voice.mjs`. O índice carrega com o arquivo; cada fala só é aberta na hora de
 * tocar, e a duração já está no índice, para a legenda andar com ela. Sem o arquivo, o jogo segue só com a legenda.
 */
import { voiceKey } from '../talk';
import url from '../../../assets/som/voz.som?url';
import { open } from './pack';

export interface SpeechIndex { readonly falas: Readonly<Record<string, readonly [at: number, size: number, long: number]>> }

export class Speech {
  private readonly file: { index: unknown; slice(place: readonly [number, number, ...number[]]): ArrayBuffer };
  private readonly index: SpeechIndex['falas'];
  private playing: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  private turn = 0;
  private constructor(bytes: ArrayBuffer) { this.file = open(bytes); this.index = (this.file.index as unknown as SpeechIndex).falas; }
  static async load(): Promise<Speech | null> { try { return new Speech(await (await fetch(url)).arrayBuffer()); } catch (e) { console.warn('voz gravada indisponível, fica a legenda:', e); return null; } }
  /** Quanto dura a gravação desta fala, em segundos; zero, se não há. */
  long(voice: string): number { return this.index[voiceKey(voice)]?.[2] ?? 0; }
  /** Diz uma fala, e cala a que estivesse em curso. */
  say(voice: string, ctx: AudioContext, out: AudioNode): void {
    const place = this.index[voiceKey(voice)], mine = ++this.turn;
    this.stop();
    if (!place) return;
    void ctx.decodeAudioData(this.file.slice(place)).then((buffer) => {
      // Se ela foi calada enquanto a fala abria, já não se diz.
      if (mine !== this.turn) return;
      const src = ctx.createBufferSource(), gain = ctx.createGain();
      src.buffer = buffer;
      src.connect(gain).connect(out);
      src.start();
      this.playing = { src, gain };
    }, () => {});
  }
  /** Cala, sem estalo. */
  hush(ctx: AudioContext): void { this.turn++; if (this.playing) { const { src, gain } = this.playing, t = ctx.currentTime; gain.gain.setTargetAtTime(0, t, 0.03); src.stop(t + 0.15); this.playing = null; } }
  private stop(): void { if (this.playing) { this.playing.src.stop(); this.playing = null; } }
}
