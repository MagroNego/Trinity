import { describe, expect, it } from 'vitest';
import { createBot } from '../../src/game/bot';
import { freshJourney, might } from '../../src/game/journey';
import { LAYOUT } from '../../src/game/realms/bosque';
import { CISTERN_LAYOUT } from '../../src/game/realms/cisterna';
import { layPlace } from '../../src/game/realms/common';
import { MINE_LAYOUT } from '../../src/game/realms/masmorra';
import { ORCHARD_LAYOUT } from '../../src/game/realms/pomar';
import { Fight } from '../../src/game/rules';
import { cisterna } from '../../src/world/cisterna';

/** Nas estradas se entra sem nada; numa masmorra, no nível seis e com o que se compra primeiro. Quem chega antes disso apanha, e é para ser assim. */
const seasoned = might(Object.assign(freshJourney(), { level: 6, owned: ['dente', 'cobre', 'sal', 'lamelar'], worn: ['dente', 'cobre', 'sal', 'lamelar'] }));
/** O Pomar é dos gigantes: ninguém os derruba no nível seis. */
const able = might(Object.assign(freshJourney(), { level: 10, skills: { ...freshJourney().skills, foice: 3, encalco: 2, colheita: 3, condensacao: 3, preamar: 2 }, owned: ['galho', 'sal', 'orvalho', 'musgo', 'mare', 'bigorna'], worn: ['galho', 'sal', 'orvalho', 'musgo', 'mare', 'bigorna'] }));
describe.each(['nove', 'antigo'] as const)('com os golpes de %s', (kit) => {
it.each([['terra', LAYOUT], ['mina', MINE_LAYOUT], ['cisterna', CISTERN_LAYOUT], ['pomar', ORCHARD_LAYOUT]] as const)('%s: todo grupo se vence, e ninguém fica preso em água, parede ou beira', (_, layout) => {
  // Só os grupos do caminho: os lugares de caça têm prova própria, no nível deles.
  const place = { ...layPlace(layout), ...(layout !== LAYOUT && { rounds: [] }) };
  for (const camp of place.camps!) {
    cisterna.level = cisterna.want = camp.id === 'cis-fundo' ? 0 : 1;
    let won = 0;
    for (const seed of [1, 2, 3]) {
      const f = new Fight(place.start, seed, place), bot = createBot();
      f.kit = kit;
      if (layout !== LAYOUT) { f.might = layout === ORCHARD_LAYOUT ? able : seasoned; f.hero.life = f.might.life; }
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
