import { describe, expect, it } from 'vitest';
import { layPlace } from '../../src/game/realms/common';
import { LAYOUT as BOSQUE } from '../../src/game/realms/bosque';
import { LAYOUT as PASSO } from '../../src/game/realms/passo';
import { LAYOUT as REFUGIO } from '../../src/game/realms/refugio';
import { LAYOUT as VILA } from '../../src/game/realms/vila';
import { Fight } from '../../src/game/rules';
import { bosqueLand } from '../../src/world/bosque';

describe('as estradas entre os lugares', () => {
  const places = { bosque: layPlace(BOSQUE), vila: layPlace(VILA), passo: layPlace(PASSO), refugio: layPlace(REFUGIO) };
  it('do começo de cada lugar se anda até a estrada, e ela leva aonde diz', () => {
    for (const [from, to] of [['vila', 'bosque'], ['passo', 'vila'], ['refugio', 'bosque']] as const) {
      const place = places[from], door = place.doors!.find((d) => d.to === to)!, f = new Fight(place.start, 3, place);
      for (let i = 0; i < 60 * 8 && f.door !== door; i++) { const dx = door.x - f.hero.x, dz = door.z - f.hero.z, d = Math.hypot(dx, dz) || 1; f.update(1 / 60, { x: dx / d, z: dz / d }); }
      expect(f.door, `${from} -> ${to}`).toBe(door);
      f.update(1 / 60, { x: 0, z: 0, talk: true });
      expect(f.events).toContainEqual({ type: 'porta', to });
    }
  });
  it('no Passo, do caminho se chega ao degelo, e falar ali o colhe', () => {
    const place = places.passo, thaw = place.folk!.find((p) => p.id === 'degelo')!, f = new Fight(place.start, 3, place);
    f.ambushed = true;
    for (let i = 0; i < 60 * 12 && f.near !== 'degelo'; i++) { const dx = thaw.x - f.hero.x, dz = thaw.z - f.hero.z, d = Math.hypot(dx, dz) || 1; f.update(1 / 60, { x: dx / d, z: dz / d }); }
    expect(f.near).toBe('degelo');
    f.update(1 / 60, { x: 0, z: 0, talk: true });
    expect(f.events).toContainEqual({ type: 'conversa', id: 'degelo' });
  });
  it('quem volta ao Bosque chega pela estrada certa, em chão firme e ao lado da saída', () => {
    for (const to of ['vila', 'refugio'] as const) {
      const exit = bosqueLand.mark(`saida-${to}`), door = places.bosque.doors!.find((d) => d.to === to)!, at = bosqueLand.stand(exit, 0.36);
      expect(Math.hypot(at.x - exit.x, at.z - exit.z)).toBeLessThan(0.5);
      expect(Math.hypot(at.x - door.x, at.z - door.z)).toBeLessThan(4);
    }
  });
});
