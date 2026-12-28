/** O lugar dos textos soltos na tela, como os números de dano e os nomes do que caiu: cada um ocupa a caixa dele, e o próximo sobe até caber. */

/** Uma caixa em pixels. `x` é o meio dela, e `y`, a base. */
export interface Box { x: number; y: number; w: number; h: number }
/** O respiro entre dois textos, em pixels. */
const GAP = 3;

export const meet = (a: Box, b: Box): boolean => Math.abs(a.x - b.x) * 2 < a.w + b.w + GAP * 2 && a.y - a.h < b.y + GAP && b.y - b.h < a.y + GAP;

export class Room {
  readonly boxes: Box[] = [];
  /** Recomeça, já com o que outros puseram na tela. */
  clear(others: readonly Box[] = []): void { this.boxes.length = 0; this.boxes.push(...others); }
  /** Guarda o lugar de `box`, o mais perto possível de onde ela pediu, e só para cima. Devolve a base em que ela ficou. */
  put(box: Box): number {
    const b = { ...box };
    // Cada volta passa por cima de um dos que estão no caminho, e nunca desce: acaba em no máximo uma volta por caixa.
    for (let hit = this.boxes.find((o) => meet(b, o)); hit; hit = this.boxes.find((o) => meet(b, o))) b.y = hit.y - hit.h - GAP;
    this.boxes.push(b);
    return b.y;
  }
}
