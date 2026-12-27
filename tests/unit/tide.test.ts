/** Os atlantes: a maré que atrasa o que está voltando, e o mareante que faz tudo voltar devagar. */
import { beforeEach, describe, expect, it } from 'vitest';
import { EBB, TOUCH } from '../../src/game/foes';
import { ARENA } from '../../src/game/place';
import { Fight, type Foe } from '../../src/game/rules';
import { MOVES } from '../../src/game/skills';

const STEP = 1 / 60;
let f: Fight;
const wash = () => (f as unknown as { touch(what: string): void }).touch('mare');
const put = (kind: Foe['kind'], away: number): Foe => { (f as unknown as { spawn(k: Foe['kind'], at: object): void }).spawn(kind, { x: ARENA.x, z: ARENA.z + away }); const o = f.foes.at(-1)!; Object.assign(o, { state: 'anda', t: 0, rest: 99, x: ARENA.x, z: ARENA.z + away }); return o; };
beforeEach(() => { f = new Fight({ x: ARENA.x, z: ARENA.z, heading: 0 }, 3); f.kit = 'nove'; Object.assign(f.hero, { x: ARENA.x, z: ARENA.z, safe: 1e9 }); });
describe('a maré', () => {
  it('empurra para mais longe só o que já estava voltando, e nunca além da espera inteira', () => {
    Object.assign(f.hero.moves, { colheita: 1, preamar: MOVES.preamar.rest - 0.2, encalco: 0 });
    wash();
    expect(f.hero.moves.colheita).toBeCloseTo(1 + TOUCH.mare.late);
    expect([f.hero.moves.preamar, f.hero.moves.encalco]).toEqual([MOVES.preamar.rest, 0]);
    expect(f.hero.chill).toBeGreaterThan(0);
    expect(f.events.at(-1)?.type).toBe('marulhou');
  });
  it('com um mareante por perto tudo volta mais devagar; longe dele, ou caído, volta na hora', () => {
    const lost = (seconds: number) => { f.hero.moves.colheita = 3; for (let t = 0; t < seconds; t += STEP) f.update(STEP, { x: 0, z: 0 }); return 3 - f.hero.moves.colheita; };
    expect(lost(1)).toBeCloseTo(1, 1);
    const o = put('mareante', 5);
    expect(f.ebbing).toBe(true);
    expect(lost(1)).toBeCloseTo(EBB.slow, 1);
    o.z = ARENA.z + EBB.reach + 4;
    expect(f.ebbing).toBe(false);
    Object.assign(o, { z: ARENA.z + 5, state: 'morto', t: 0 });
    expect(f.ebbing).toBe(false);
  });
  it('o atlante comum atrasa quando acerta, e não só por estar ali', () => { put('atlante', 3); expect(f.ebbing).toBe(false); });
});
