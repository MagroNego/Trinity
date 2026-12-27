import { describe, expect, it } from 'vitest';
import { createBot } from '../../src/game/bot';
import { LAYOUT } from '../../src/game/realms/bosque';
import { CISTERN_LAYOUT } from '../../src/game/realms/cisterna';
import { layPlace } from '../../src/game/realms/common';
import { MINE_LAYOUT } from '../../src/game/realms/masmorra';
import { ORCHARD_LAYOUT } from '../../src/game/realms/pomar';
import { Fight } from '../../src/game/rules';
import { cisterna } from '../../src/world/cisterna';

describe.each(['nove', 'antigo'] as const)('com os golpes de %s', (kit) => {
it.each([['terra', LAYOUT], ['mina', MINE_LAYOUT], ['cisterna', CISTERN_LAYOUT], ['pomar', ORCHARD_LAYOUT]] as const)('%s: todo grupo se vence, e ninguém fica preso em água, parede ou beira', (_, layout) => {
  const place = layPlace(layout);
  for (const camp of place.camps!) {
    cisterna.level = cisterna.want = camp.id === 'cis-fundo' ? 0 : 1;
    let won = 0;
    for (const seed of [1, 2, 3]) {
      const f = new Fight(place.start, seed, place), bot = createBot();
      f.kit = kit;
      for (const c of place.camps!) if (c !== camp) f.woken.add(c.id);
      Object.assign(f.hero, place.land!.stand({ x: camp.x + 0.6, z: camp.z + 0.6 }, 0.36));
      for (let t = 0; t < 60 * 60 && f.stage !== 'derrota' && (t < 6 || f.fighting); t++) f.update(1 / 60, bot(f));
      expect(f.fighting && f.stage !== 'derrota', `${camp.id} sem fim`).toBe(false);
      if (f.stage !== 'derrota') won++;
    }
    expect(won, camp.id).toBeGreaterThan(0);
  }
  cisterna.reset(false);
}, 60_000);
});
