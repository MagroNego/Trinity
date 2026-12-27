/**
 * Os espaços de jornada: três, cada um com a sua, guardados neste computador. O primeiro é o lugar onde a jornada sempre ficou, então quem já jogava a encontra nele. Trocar de espaço
 * recarrega o jogo: nada de uma jornada sobra na outra.
 */
import { type Journey, restoreJourney } from './journey';

export const SLOTS = ['I', 'II', 'III'] as const;
const KEYS = ['trinity.jornada.1', 'trinity.jornada.1.ii', 'trinity.jornada.1.iii'] as const, NOW = 'trinity.espaco';
type Shelf = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export class Saves {
  /** Trocado ou apagado o espaço da vez, nada mais se guarda até a página recarregar. */
  private sealed = false;
  constructor(private readonly shelf: Shelf | null) {}
  private read(key: string): string | null { try { return this.shelf?.getItem(key) ?? null; } catch { return null; } }
  private write(key: string, text: string | null): void { try { if (text === null) this.shelf?.removeItem(key); else this.shelf?.setItem(key, text); } catch { /* sem permissão: vale só agora */ } }
  /** O espaço em que se está jogando. */
  get now(): number { const n = Number(this.read(NOW)); return KEYS[n] ? n : 0; }
  /** O que há num espaço, ou nada se ninguém começou ali. */
  peek(slot: number): Journey | null {
    const text = this.read(this.key(slot));
    if (!text) return null;
    const j = restoreJourney(text);
    return j.spot || j.level > 1 || j.sparks > 0 || j.diary.done.length ? j : null;
  }
  load(): Journey { return restoreJourney(this.read(this.key(this.now))); }
  /** A chave de um espaço, com um acréscimo se for a cópia. */
  private key(slot: number, more = ''): string { return (KEYS[slot] ?? KEYS[0]) + more; }
  save(j: Journey): void { if (this.sealed) return; j.when = Date.now(); this.write(this.key(this.now), JSON.stringify(j)); }
  /** Passa a jogar em outro espaço. */
  take(slot: number): void { this.sealed = true; this.write(NOW, String(slot)); }
  /** Uma jornada nova num espaço. A que estava ali fica guardada ao lado, uma só, para quem se arrepender. */
  begin(slot: number): void { const old = this.read(this.key(slot)); if (old && this.peek(slot)) this.write(this.key(slot, '.antiga'), old); this.write(this.key(slot), null); this.take(slot); }
}
export const saves = new Saves((() => { try { return localStorage; } catch { return null; } })());

/** Quanto tempo se jogou, em palavras curtas. */
export const hours = (s: number): string => (s < 60 ? 'agora há pouco' : s < 3600 ? `${Math.floor(s / 60)} min` : `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}`);
/** O dia e a hora em que foi guardada. */
export const dated = (when: number): string => { const d = new Date(when), two = (n: number) => String(n).padStart(2, '0'); return when ? `${two(d.getDate())}/${two(d.getMonth() + 1)} às ${two(d.getHours())}:${two(d.getMinutes())}` : ''; };
