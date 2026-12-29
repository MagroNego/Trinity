/**
 * Os sons gravados: um arquivo só, `assets/som/trinity.som`, feito por `tools/pack-sound.mjs`. Carrega por trás, sem segurar o jogo; enquanto não
 * chega, ou se não chegar, tudo toca pelos sons feitos na hora (`effects.ts` e `score.ts`).
 */
import snap from '../../../assets/som/estalo.flac?url';
import url from '../../../assets/som/trinity.som?url';

/** Gravações de domínio público, que podem andar soltas: não precisam ir no pacote. */
export const LOOSE: Readonly<Record<string, string>> = { estalo: snap };

type Place = readonly [at: number, size: number];
type Round = readonly [at: number, size: number, from: number, to: number];
export interface PackIndex { sons: Readonly<Record<string, readonly Place[]>>; fundos: Readonly<Record<string, Round>>; musicas: Readonly<Record<string, Round>> }
/** Um trecho que dá a volta: toca do começo até `to`, e dali volta a `from`. */
export interface Loop { buffer: AudioBuffer; from: number; to: number }

/** O mesmo embaralho da ferramenta: a chave é o lugar do byte no arquivo. */
export function veil(bytes: Uint8Array, start: number): Uint8Array {
  for (let i = 0; i < bytes.length; i++) { const k = start + i; bytes[i]! ^= (Math.imul(k ^ (k >>> 7), 0x9e3779b1) >>> 24) & 255; }
  return bytes;
}

/** Abre o arquivo: o índice, e uma função que devolve um trecho dele, já pronto para o decodificador. */
export function open(file: ArrayBuffer): { index: PackIndex; slice(place: readonly [number, number, ...number[]]): ArrayBuffer } {
  const view = new DataView(file);
  if (file.byteLength < 8 || String.fromCharCode(...new Uint8Array(file, 0, 4)) !== 'TRI1') throw new Error('trinity.som: não é um arquivo de som do jogo');
  const head = view.getUint32(4, true), part = (at: number, size: number) => veil(new Uint8Array(file.slice(8 + at, 8 + at + size)), at).buffer as ArrayBuffer;
  return { index: JSON.parse(new TextDecoder().decode(part(0, head))) as PackIndex, slice: ([at, size]) => part(head + at, size) };
}

/** Quantas músicas ficam abertas ao mesmo tempo: cada uma ocupa uns 30 MB depois de aberta. */
const KEPT = 3;

export class Pack {
  private readonly takes = new Map<string, readonly AudioBuffer[]>();
  private readonly loops = new Map<string, Promise<Loop | null>>();
  private readonly songs: string[] = [];
  /** Decodifica sem precisar de placa de som nem do primeiro toque de quem joga. */
  private readonly desk = new OfflineAudioContext(2, 1, 48000);
  private constructor(private readonly file: ReturnType<typeof open>) {}

  /** Busca o arquivo e abre os sons curtos, alguns por vez. `null` se algo falhar: o jogo segue com os sons feitos na hora. */
  static async load(): Promise<Pack | null> {
    try {
      const pack = new Pack(open(await (await fetch(url)).arrayBuffer())), names = Object.entries(pack.file.index.sons), line = names.values();
      await Promise.all(Array.from({ length: 4 }, async () => { for (const [name, places] of line) pack.takes.set(name, await Promise.all(places.map((p) => pack.desk.decodeAudioData(pack.file.slice(p))))); }));
      // Uma solta que falte não cala as outras: o som dela volta a ser o feito na hora.
      await Promise.all(Object.entries(LOOSE).map(async ([name, at]) => { try { pack.takes.set(name, [await pack.desk.decodeAudioData(await (await fetch(at)).arrayBuffer())]); } catch (e) { console.info('som solto indisponível:', name, e); } }));
      return pack;
    } catch (e) { console.warn('som gravado indisponível, fica o sintetizado:', e); return null; }
  }
  get names(): readonly string[] { return [...this.takes.keys()]; }
  of(name: string): readonly AudioBuffer[] { return this.takes.get(name) ?? []; }
  /** Um fundo ou uma música, aberto na primeira vez que se pede. Das músicas, só as últimas ficam. */
  loop(name: string): Promise<Loop | null> {
    const { fundos, musicas } = this.file.index, at = fundos[name] ?? musicas[name];
    if (!at) return Promise.resolve(null);
    let l = this.loops.get(name);
    if (!l) this.loops.set(name, l = this.desk.decodeAudioData(this.file.slice(at)).then((buffer) => ({ buffer, from: at[2], to: at[3] }), () => null));
    if (musicas[name]) {
      const i = this.songs.indexOf(name);
      if (i >= 0) this.songs.splice(i, 1);
      this.songs.push(name);
      while (this.songs.length > KEPT) this.loops.delete(this.songs.shift()!);
    }
    return l;
  }
}
