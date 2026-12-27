/** A mina funda: o que só se abre depois do outono, as paredes que não são parede, e o que há atrás delas. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CHESTS, chestAt, freshJourney, itemOf, openChest } from '../../src/game/journey';
import { MINE_LAYOUT } from '../../src/game/realms/masmorra';
import { layPlace } from '../../src/game/realms/common';
import { Fight, FOES } from '../../src/game/rules';
import { FALSE_WALL, MINE, mina, ZONES } from '../../src/world/mina';

const place = layPlace(MINE_LAYOUT), STEP = 1 / 60;
beforeEach(() => mina.reset(false, []));
afterEach(() => mina.reset(false, []));
/** Todas as células a que se chega a pé da entrada, do jeito que a mina está agora. */
const reached = (): Set<string> => { const seen = new Set<string>(), next: [number, number][] = [[45, 33]]; for (let at = next.pop(); at; at = next.pop()) { const [i, j] = at; if (seen.has(`${i},${j}`) || !mina.open(i, j)) continue; seen.add(`${i},${j}`); next.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); } return seen; };
const inside = (seen: Set<string>, [i, j]: readonly [number, number]) => seen.has(`${Math.floor(i)},${Math.floor(j)}`);

describe('o que se abre', () => {
  it('antes do outono só há a mina de sempre; depois, tudo menos as salas escondidas; derrubadas as paredes, tudo', () => {
    const { 'mina-parede': wall, 'mina-veio': vein, 'mina-ninho': nest } = MINE.chests;
    let seen = reached();
    expect([inside(seen, MINE.chest), inside(seen, nest), inside(seen, wall), inside(seen, vein)]).toEqual([true, false, false, false]);
    mina.reset(true, []);
    seen = reached();
    expect([inside(seen, nest), inside(seen, wall), inside(seen, vein)]).toEqual([true, false, false]);
    mina.reset(true, ['mina-parede', 'mina-veio', 'outra coisa']);
    seen = reached();
    expect([inside(seen, wall), inside(seen, vein)]).toEqual([true, true]);
    expect(seen.size).toBe([...mina.digs()].length);
  });
  it('a parede falsa cede no terceiro golpe, de perto e de frente; de costas ou de longe, não', () => {
    mina.reset(true, []);
    const [i, j] = ZONES['mina-parede'].face!, near = mina.at(i + 1.2, j), far = mina.at(i + 5, j), WEST = -Math.PI / 2;
    expect([mina.knock(far, WEST), mina.knock(near, Math.PI / 2)]).toEqual([null, null]);
    const falls = Array.from({ length: FALSE_WALL.blows }, () => mina.knock(near, WEST)?.fell);
    expect(falls).toEqual([false, false, true]);
    expect(mina.knock(near, WEST)).toBeNull();
    expect(mina.open(19, 22)).toBe(true);
  });
  it('antes de a raiz secar não há bicho nenhum lá embaixo', () => {
    const spots = () => { const f = new Fight(place.start, 3, place); f.kit = 'nove'; for (const c of place.camps ?? []) f.woken.add(c.id); Object.assign(f.hero, mina.at(-6, 9), { safe: 99 }); for (let t = 0; t < 1; t += STEP) f.update(STEP, { x: 0, z: 0 }); return f.foes.length; };
    expect(spots()).toBe(0);
    mina.reset(true, []);
    expect(spots()).toBeGreaterThan(0);
  });
});

it('todo bicho nasce em chão firme, longe das paredes, e os grupos não se misturam', () => {
  mina.reset(true, ['mina-parede', 'mina-veio']);
  for (const r of mina.rounds) for (const p of r.packs) for (const [kind, dx, dz] of p.foes) { const at = { x: p.x + dx, z: p.z + dz }, to = mina.stand(at, FOES[kind].radius); expect(Math.hypot(at.x - to.x, at.z - to.z), `${p.id} ${kind}`).toBeLessThan(0.05); }
  const packs = mina.rounds.flatMap((r) => r.packs);
  for (const [n, a] of packs.entries()) for (const b of packs.slice(n + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.id} e ${b.id}`).toBeGreaterThan(15);
});

it('as arcas escondidas rendem mais que a do caminho, uma vez só, e as peças delas não se vendem', () => {
  const j = freshJourney(), hidden = ['mina-parede', 'mina-veio', 'mina-ninho'];
  expect(chestAt('bau', 'mina')).toBe('mina');
  expect(chestAt('bau:mina-veio', 'mina')).toBe('mina-veio');
  for (const id of hidden) { expect(CHESTS[id]!.sparks).toBeGreaterThan(CHESTS['mina']!.sparks); expect(openChest(j, id)).toBe(true); expect(openChest(j, id)).toBe(false); }
  expect(j.owned).toEqual(['capataz', 'picareta']);
  for (const id of j.owned) expect(itemOf(id).found).toBe(true);
  expect(j.bag.adamantita).toBe(4);
});
