import { expect, it } from 'vitest';
import { LAYOUT } from '../../src/game/realms/bosque';
import { layPlace } from '../../src/game/realms/common';
import { duelOf } from '../../src/game/duelists';
import type { FoeKind } from '../../src/world/land';
import { feintAt, Fight, FOES, PARRY } from '../../src/game/rules';

const STEP = 1 / 60, STILL = { x: 0, z: 0 };
/** Um inimigo sozinho, de frente para o herói parado, com o golpe já começado: quantos segundos até acertar. */
function strikeAfter(feint: number, flee = 0): { time: number; stopped: number; lit: boolean; hurt: boolean } {
  const place = layPlace(LAYOUT), f = new Fight(place.start, 1, place), camp = place.camps![0]!;
  for (const c of place.camps!) if (c !== camp) f.woken.add(c.id);
  Object.assign(f.hero, place.land!.stand({ x: camp.x, z: camp.z }, 0.36));
  for (let t = 0; t < 180 && !f.foes.length; t++) f.update(STEP, STILL);
  const foe = f.foes[0]!, k = FOES[foe.kind];
  f.foes = [foe];
  Object.assign(foe, { x: f.hero.x, z: f.hero.z + 1.2, y: 0, heading: Math.PI, state: 'golpe', t: 0, struck: false, feint });
  let time = 0, stopped = 0, lit = false;
  const life = f.hero.life;
  while (!foe.struck && time < 3 && foe.state === 'golpe') {
    const was = foe.t;
    if (flee && time < STEP) f.hero.z -= flee; // fugiu cedo, assim que a arma subiu
    f.update(STEP, STILL);
    time += STEP;
    if (foe.t === was) { stopped += STEP; lit ||= foe.t > k.from - PARRY.window; }
  }
  return { time, stopped, lit, hurt: f.hero.life < life };
}
it('segurar o golpe atrasa o acerto pelo tempo certo, e a hora de aparar não acende antes', () => {
  const plain = strikeAfter(0), held = strikeAfter(0.4);
  expect(plain.time).toBeLessThan(2);
  expect(plain.stopped).toBe(0);
  expect(held.time - plain.time).toBeCloseTo(0.4, 1);
  expect(held.lit).toBe(false);
});
it('a parada cai antes da hora de aparar em todo inimigo que segura golpe', () => {
  // Quem luta em duelo decide por conta própria e nunca segura.
  for (const [kind, k] of Object.entries(FOES)) {
    if (duelOf(kind as FoeKind)) continue;
    expect(feintAt(k.from)).toBeLessThan(k.from - PARRY.window); expect(feintAt(k.from)).toBeGreaterThan(k.from * 0.4);
  }
});
it('na arena da lua ninguém segura golpe', () => {
  const f = new Fight({ x: 0, z: 0, heading: 0 });
  for (let t = 0; t < 60 * 25; t++) { f.update(STEP, { x: 0, z: 0 }); f.hero.life = 100; for (const o of f.foes) expect(o.feint).toBe(0); }
});
it('fugir cedo escapa do golpe comum, e não do segurado, que salta atrás; longe de verdade escapa dos dois', () => {
  expect(strikeAfter(0, 2.6).hurt).toBe(false);
  expect(strikeAfter(0.4, 2.6).hurt).toBe(true);
  expect(strikeAfter(0.4, 7).hurt).toBe(false);
});
