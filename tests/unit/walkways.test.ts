import { expect, it } from 'vitest';
import { layPlace } from '../../src/game/realms/common';
import { LAYOUT } from '../../src/game/realms/bosque';
import { MINE_LAYOUT } from '../../src/game/realms/masmorra';
import { Fight } from '../../src/game/rules';
import { bosqueLand as land } from '../../src/world/bosque';
import { MINE, mina } from '../../src/world/mina';

/** Anda de ponto em ponto no passo de verdade; devolve o ponto em que ficou preso, ou nada. */
function walk(f: Fight, points: readonly { x: number; z: number }[]): number | null {
  for (const [i, p] of points.entries()) {
    let left = 60 * 30;
    for (; left > 0; left--) { const dx = p.x - f.hero.x, dz = p.z - f.hero.z, d = Math.hypot(dx, dz); if (d < 0.9) break; f.update(1 / 60, { x: dx / d, z: dz / d }); }
    if (!left) return i;
  }
  return null;
}
const calm = (layout: typeof LAYOUT) => { const place = { ...layPlace(layout), rounds: [], fields: undefined }, f = new Fight(place.start, 3, place); for (const c of place.camps ?? []) f.woken.add(c.id); return f; };

it('toda estrada do mapa se percorre de ponta a ponta, nos dois sentidos, sem nada no caminho', () => {
  land.def.roads.forEach((r, n) => {
    for (const back of [false, true]) {
      // Dentro do templo começa a luta e o portão fecha: a estrada acaba na porta dele.
      const { arena } = calm(LAYOUT).place, points = r.points.map(([u, v]) => land.at(u, v)).filter((p) => Math.hypot(p.x - arena.x, p.z - arena.z) > arena.r + 0.5 && !(land.def.posts.some(([u, v, q]) => { const o = land.at(u, v); return Math.hypot(p.x - o.x, p.z - o.z) < q + 0.4; })));
      if (points.length < 2) continue;
      if (back) points.reverse();
      const f = calm(LAYOUT);
      Object.assign(f.hero, land.stand(points[0]!, 0.36));
      const stuck = walk(f, points.slice(1)), at = stuck === null ? null : land.from(points[stuck + 1]!.x, points[stuck + 1]!.z);
      expect(at && `${at.u.toFixed(1)}, ${at.v.toFixed(1)}`, `estrada ${n}${back ? ', de volta' : ''}`).toBeNull();
    }
  });
}, 60_000);
it('na mina se vai da porta à raiz e à arca no passo do jogo', () => {
  const at = (i: number, j: number) => mina.at(i, j), hall = [at(43, 33.5), at(30, 33.4), at(22.5, 31)];
  for (const way of [[...hall, at(22.5, 22), at(22, 16), at(MINE.chest[0] + 0.4, MINE.chest[1] + 0.8)], [...hall, at(17, 32.5), at(9, 32.5), at(3.5, 30), at(3.5, 20), at(3.4, 12), at(MINE.root[0] + 0.4, MINE.root[1] + 2.4)]]) { const f = calm(MINE_LAYOUT); expect(walk(f, way)).toBeNull(); }
});
