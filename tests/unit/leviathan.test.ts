import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { leviathan } from '../../src/models/leviathan';

type Prey = Parameters<ReturnType<typeof leviathan>['update']>[0];
const TAU = Math.PI * 2, near = (a: number) => a - TAU * Math.round(a / TAU);

/** Quanto o corpo gira ao todo, somando cada pedacinho de volta, enquanto `f` passa `time` segundos num estado. */
function turned(levi: ReturnType<typeof leviathan>, f: Prey, state: Prey['state'], time: number, hero: { x: number; z: number }): { total: number; most: number } {
  const head = new Vector3(), heading = () => { levi.root.updateMatrixWorld(true); levi.root.children[0]!.getWorldDirection(head); return Math.atan2(head.x, head.z); };
  let was = heading(), total = 0, most = 0;
  Object.assign(f, { state, t: 0 });
  for (let t = 0; t < time; t += 1 / 60) {
    (f as { t: number }).t = t;
    levi.update(f, 1 / 60, hero as never);
    const now = heading(), d = near(now - was);
    was = now; total += d; most = Math.max(most, Math.abs(d));
  }
  return { total: Math.abs(total), most };
}

describe('o leviatã sai da água', () => {
  // Quanto tempo ele esperou lá embaixo não pode importar: a volta que ele dá nadando se acumula.
  for (const wait of [3, 20, 60, 180]) it(`depois de ${wait} s nadando em roda, vira para o herói pelo lado curto`, () => {
    for (let k = 0; k < 6; k++) {
      const levi = leviathan(), a = (k / 6) * TAU, f = { x: 0, z: 0, heading: a, state: 'vigia', t: 0, side: 1, dry: false, blow: 0 } as unknown as Prey, hero = { x: Math.sin(a) * 6, z: Math.cos(a) * 6 };
      levi.reset(f);
      turned(levi, f, 'vigia', wait, hero);
      const up = turned(levi, f, 'avisa', 2.5, hero);
      expect(up.total, `virou ${(up.total / TAU).toFixed(2)} voltas`).toBeLessThan(Math.PI + 0.35);
      expect(up.most).toBeLessThan(0.3); // e sem salto de um quadro para o outro
      const back = turned(levi, f, 'retorna', 3, hero);
      expect(back.total).toBeLessThan(Math.PI + 0.42 * 3 + 0.35);
    }
  });
});
