/**
 * O nome do que está no chão, em cima de cada peça, e a colheita: as letras do nome se soltam e são sugadas para dentro da lanterna,
 * uma atrás da outra, em espiral.
 */
import { LOOT } from '../journey';
import type { Drop, Fight } from '../rules';
import type { Cells, Rgb } from './cells';
import { clamp, GOLD, mix, MOONLIGHT, PALE, smooth, wild } from './cells';
import { el } from './dom';

/** Até onde se lê um nome, em metros, e quantos cabem na tela. */
const READ = 11, MOST = 9;
/** Quanto uma letra leva do chão à lanterna. */
const FLY = 0.5;
interface Letter { ch: string; from: readonly [number, number]; wait: number; t: number; side: number; color: Rgb }
type Spot = (who: { x: number; z: number }, up?: number) => readonly [x: number, y: number];

/** O que uma peça diz de si. */
export const nameOf = (d: Pick<Drop, 'loot' | 'count' | 'coins'>): string => (d.loot ? (d.count > 1 ? `${d.count} ${LOOT[d.loot].many}` : LOOT[d.loot].name) : `${d.coins} moedas`);
/** A folha só tem as letras do teclado: nela o nome voa sem acento. */
const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export class Spoils {
  readonly root = el('div', 'espolios');
  private readonly tags = Array.from({ length: MOST }, () => { const e = el('div', 'nome'); this.root.append(e); return e; });
  private readonly said = new Map<HTMLElement, string>();
  private letters: Letter[] = [];

  /** Os nomes, cada um sobre a peça dele. `key` é a marca da tecla de colher, com a peça já ao alcance. */
  update(fight: Fight, spot: Spot, key: string, dt: number): void {
    const near = fight.stage === 'refugio' ? [] : fight.within(READ).slice(0, MOST), taken: { x: number; y: number }[] = [], reach = fight.within(6).length > 0 && !fight.hero.act;
    this.tags.forEach((e, i) => {
      const d = near[i];
      e.classList.toggle('on', !!d && d.t > 0.35);
      if (!d) return;
      const [x, y] = spot(d, 1.15);
      // Dois nomes no mesmo lugar: o segundo sobe uma linha.
      let up = y;
      for (let k = 0; k < 6 && taken.some((t) => Math.abs(t.x - x) < 0.1 && Math.abs(t.y - up) < 0.024); k++) up -= 0.025;
      taken.push({ x, y: up });
      e.style.transform = `translate(${(x * innerWidth).toFixed(1)}px, ${(up * innerHeight).toFixed(1)}px) translate(-50%, -100%)`;
      const text = `${i === 0 && reach ? `<b>${key}</b>` : ''}<span class="${d.loot ?? 'moeda'}">${nameOf(d)}</span>${d.loot ? `<i>${d.coins}</i>` : ''}`;
      if (this.said.get(e) !== text) { this.said.set(e, text); e.innerHTML = text; }
    });
    for (const l of this.letters) l.t += dt;
    this.letters = this.letters.filter((l) => l.t < l.wait + FLY);
  }

  /** Solta as letras do que acabou de ser colhido. `cell` é o tamanho de uma célula da folha, em fração da tela. */
  gather(drops: readonly Drop[], spot: Spot, cell: readonly [w: number, h: number]): void {
    drops.forEach((d, n) => {
      const text = plain(nameOf(d)).toUpperCase(), [x, y] = spot(d, 1.15);
      [...text].forEach((ch, i) => {
        if (ch !== ' ') this.letters.push({ ch, from: [x + (i - text.length / 2) * cell[0] * 1.35, y - cell[1]], wait: 0.05 * n + 0.018 * i, t: 0, side: wild(i, n) < 0.5 ? -1 : 1, color: d.loot ? GOLD : MOONLIGHT });
      });
    });
  }

  /** Uma palavra solta no ar, a `up` metros do chão, que a lanterna puxa letra por letra. */
  pull(text: string, at: { x: number; z: number }, up: number, spot: Spot, cell: readonly [w: number, h: number]): void {
    const [x, y] = spot(at, up);
    [...plain(text)].forEach((ch, i) => this.letters.push({ ch, from: [x + (i - text.length / 2) * cell[0] * 1.35, y], wait: 0.5 + 0.09 * i, t: 0, side: i % 2 ? 1 : -1, color: i % 2 ? GOLD : PALE }));
  }

  /** `to` é a chama da lanterna, de 0 a 1 na tela. */
  paint(c: Cells, to: readonly [number, number]): void {
    for (const l of this.letters) {
      const k = clamp((l.t - l.wait) / FLY), go = k * k * (1.6 - 0.6 * k), [fx, fy] = l.from, dx = to[0] - fx, dy = to[1] - fy, swirl = l.side * Math.sin(Math.PI * Math.min(1, k * 1.15)) * 0.2 * (1 - 0.6 * k);
      // Três cópias, cada vez mais fracas, atrás de cada uma: a letra deixa rastro.
      for (let s = 0; s < 3; s++) {
        const q = Math.max(0, go - s * 0.05 * smooth(0, 0.3, k)), x = Math.round((fx + dx * q - dy * swirl) * c.cols), y = Math.round((fy + dy * q + dx * swirl * 0.8) * c.rows);
        if (x >= 0 && y >= 0 && x < c.cols && y < c.rows) c.ink(x, y, l.ch, mix(l.color, PALE, 0.25 + 0.75 * k), (1 - s * 0.36) * (1 - smooth(0.92, 1, k)));
      }
    }
  }
  clear(): void { this.letters = []; }
}
