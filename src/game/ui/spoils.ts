/**
 * O nome do que está no chão, em cima de cada peça, e a colheita: as letras do nome se soltam e são sugadas para dentro da lanterna,
 * uma atrás da outra, em espiral.
 */
import { CHARMS } from '../charms';
import { LOOT } from '../journey';
import type { Drop, Fight } from '../rules';
import type { Cells, Rgb } from './cells';
import { clamp, GOLD, mix, MOONLIGHT, NIGHT, PALE, smooth, wild } from './cells';
import { el } from './dom';
import { Room } from './room';

/** Até onde se lê um nome, em metros, e quantos cabem na tela. */
const READ = 11, MOST = 9;
/** Quanto uma letra leva do chão à lanterna. */
const FLY = 0.5;
interface Letter { ch: string; from: readonly [number, number]; wait: number; t: number; side: number; color: Rgb; /** Quando ela se acende, em segundos. */ born?: number }
type Spot = (who: { x: number; z: number }, up?: number) => readonly [x: number, y: number];

/** O que uma peça diz de si. */
export const nameOf = (d: Pick<Drop, 'loot' | 'count' | 'coins' | 'charm'>): string => (d.charm ? CHARMS[d.charm].name : d.loot ? (d.count > 1 ? `${d.count} ${LOOT[d.loot].many}` : LOOT[d.loot].name) : `${d.coins} moedas`);
/** A folha só tem as letras do teclado: nela o nome voa sem acento. */
const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** O desenho das letras grandes, de 5 por 7. Só as que os dons usam. */
const TALL = 14;
const SHAPES: Readonly<Record<string, readonly string[]>> = {
  A: [' ### ', '#   #', '#   #', '#####', '#   #', '#   #', '#   #'], C: [' ####', '#    ', '#    ', '#    ', '#    ', '#    ', ' ####'],
  H: ['#   #', '#   #', '#   #', '#####', '#   #', '#   #', '#   #'], L: ['#    ', '#    ', '#    ', '#    ', '#    ', '#    ', '#####'],
  N: ['#   #', '##  #', '##  #', '# # #', '#  ##', '#  ##', '#   #'], O: [' ### ', '#   #', '#   #', '#   #', '#   #', '#   #', ' ### '],
  R: ['#### ', '#   #', '#   #', '#### ', '# #  ', '#  # ', '#   #'], T: ['#####', '  #  ', '  #  ', '  #  ', '  #  ', '  #  ', '  #  '],
  U: ['#   #', '#   #', '#   #', '#   #', '#   #', '#   #', ' ### '], V: ['#   #', '#   #', '#   #', '#   #', '#   #', ' # # ', '  #  '],
};
/** As células que escrevem `text` em letras grandes. A célula é mais alta que larga: cada ponto do desenho ocupa quatro por duas. */
export function strokes(text: string): { ch: string; x: number; y: number }[] {
  return [...text].flatMap((ch, i) => SHAPES[ch]!.flatMap((row, y) => [...row].flatMap((dot, k) => (dot === '#' ? Array.from({ length: 8 }, (_, n) => ({ ch, x: i * 25 + k * 4 + (n % 4), y: y * 2 + (n >> 2) })) : []))));
}

export class Spoils {
  readonly root = el('div', 'espolios');
  private readonly tags = Array.from({ length: MOST }, () => { const e = el('div', 'nome'); this.root.append(e); return e; });
  private readonly said = new Map<HTMLElement, string>();
  private readonly size = new Map<HTMLElement, readonly [w: number, h: number]>();
  /** Onde cada nome está agora, para o que vem por cima desviar. */
  readonly room = new Room();
  private letters: Letter[] = [];

  /** Os nomes, cada um sobre a peça dele. `key` é a marca da tecla de colher, com a peça já ao alcance. */
  update(fight: Fight, spot: Spot, key: string, dt: number): void {
    const near = fight.stage === 'refugio' ? [] : fight.within(READ).slice(0, MOST), { room } = this, reach = fight.within(6).length > 0 && !fight.hero.act;
    this.tags.forEach((e, i) => {
      const d = near[i];
      e.classList.toggle('on', !!d && d.t > 0.35);
      if (!d) return;
      const text = `${i === 0 && reach ? `<b>${key}</b>` : ''}<span class="${d.charm ? 'amuleto' : d.loot ?? 'moeda'}">${nameOf(d)}</span>${d.loot ? `<i>${d.coins}</i>` : ''}`;
      if (this.said.get(e) !== text) { this.said.set(e, text); e.innerHTML = text; this.size.set(e, [e.offsetWidth, e.offsetHeight]); }
    });
    // O que caiu primeiro escolhe primeiro: os nomes não trocam de lugar enquanto ele anda. Dois juntos: o segundo sobe.
    room.clear();
    for (const [d, i] of near.map((d, i) => [d, i] as const).sort((a, b) => b[0].t - a[0].t)) {
      const e = this.tags[i]!, [w, h] = this.size.get(e)!, [x, y] = spot(d, 1.15), at = room.put({ x: x * innerWidth, y: y * innerHeight, w, h });
      e.style.transform = `translate(${(x * innerWidth).toFixed(1)}px, ${at.toFixed(1)}px) translate(-50%, -100%)`;
    }
    for (const l of this.letters) l.t += dt;
    this.letters = this.letters.filter((l) => l.t < l.wait + FLY);
  }

  /** Solta as letras do que acabou de ser colhido. `cell` é o tamanho de uma célula da folha, em fração da tela. */
  gather(drops: readonly Drop[], spot: Spot, cell: readonly [w: number, h: number]): void {
    drops.forEach((d, n) => {
      const text = plain(nameOf(d)).toUpperCase(), [x, y] = spot(d, 1.15);
      [...text].forEach((ch, i) => {
        if (ch !== ' ') this.letters.push({ ch, from: [x + (i - text.length / 2) * cell[0] * 1.35, y - cell[1]], wait: 0.05 * n + 0.018 * i, t: 0, side: wild(i, n) < 0.5 ? -1 : 1, color: d.loot || d.charm ? GOLD : MOONLIGHT });
      });
    });
  }

  /** Uma palavra solta no ar, a `up` metros do chão, que a lanterna puxa letra por letra. */
  pull(text: string, at: { x: number; z: number }, up: number, spot: Spot, cell: readonly [w: number, h: number]): void {
    const [x, y] = spot(at, up);
    [...plain(text)].forEach((ch, i) => this.letters.push({ ch, from: [x + (i - text.length / 2) * cell[0] * 1.35, y], wait: 0.5 + 0.09 * i, t: 0, side: i % 2 ? 1 : -1, color: i % 2 ? GOLD : PALE }));
  }
  /** O nome do dom, escrito grande no ar: cada letra é feita de muitas dela mesma, e a lanterna as desfia da esquerda para a direita. */
  proclaim(text: string, at: { x: number; z: number }, up: number, spot: Spot, cell: readonly [w: number, h: number]): void {
    const [x, y] = spot(at, up), spots = strokes(plain(text)), wide = Math.max(...spots.map((s) => s.x)) + 1;
    for (const s of spots) {
      const far = s.x / wide;
      this.letters.push({ ch: s.ch, from: [x + (s.x - wide / 2) * cell[0], y + (s.y - TALL) * cell[1]], born: 0.35 * far, wait: 0.95 + 0.8 * far + 0.08 * wild(s.x, s.y), t: 0, side: wild(s.y, s.x) < 0.5 ? -1 : 1, color: mix(PALE, GOLD, s.y / (TALL - 1)) });
    }
  }

  /** `to` é a chama da lanterna, de 0 a 1 na tela. */
  paint(c: Cells, to: readonly [number, number]): void {
    // Três cópias de cada letra: ela deixa rastro. Da mais fraca para a mais forte, senão o rastro apaga a própria letra.
    for (let s = 2; s >= 0; s--) for (const l of this.letters) {
      const lit = l.born === undefined ? 1 : smooth(l.born, l.born + 0.12, l.t), k = clamp((l.t - l.wait) / FLY);
      if (lit === 0 || (s && !k)) continue;
      const go = k * k * (1.6 - 0.6 * k), [fx, fy] = l.from, dx = to[0] - fx, dy = to[1] - fy, swirl = l.side * Math.sin(Math.PI * Math.min(1, k * 1.15)) * 0.2 * (1 - 0.6 * k);
      const q = Math.max(0, go - s * 0.05 * smooth(0, 0.3, k)), x = Math.round((fx + dx * q - dy * swirl) * c.cols), y = Math.round((fy + dy * q + dx * swirl * 0.8) * c.rows);
      // Parada, a letra grande tem corpo: um tom escuro da cor dela por trás, que a separa do que estiver atrás.
      if (l.born !== undefined && k < 0.15) c.tone(x, y, mix(NIGHT, l.color, 0.3), 0.92 * lit * (1 - k / 0.15));
      c.ink(x, y, l.ch, mix(l.color, PALE, k), lit * (1 - s * 0.36) * (1 - smooth(0.92, 1, k)));
    }
  }
  clear(): void { this.letters = []; }
}
