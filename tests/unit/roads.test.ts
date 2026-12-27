/** O mundo é um chão só: do lago se vai a pé ao Refúgio, à vila, ao portão, ao Passo e à escadaria, sem porta nem portal no caminho. */
import { describe, expect, it } from 'vitest';
import { LAYOUT } from '../../src/game/realms/bosque';
import { layPlace } from '../../src/game/realms/common';
import { Fight } from '../../src/game/rules';
import { arrival, bosqueLand as land, type Region, regionAt } from '../../src/world/bosque';
import { Router } from '../../src/world/route';

const router = new Router(land), place = layPlace(LAYOUT), start = arrival('bosque');
describe('o mundo sem portal', () => {
  it('de um lado ao outro há caminho a pé, e nenhuma porta leva a outra parte da terra', () => {
    for (const id of ['refugio', 'covil', 'eira', 'portao-sul', 'passo', 'lago-gelado', 'escadaria', 'branco', 'toca', 'vigilia', 'coro', 'varzea']) {
      const m = land.mark(id), path = router.find(start, m), end = path.at(-1);
      expect(path.length, id).toBeGreaterThan(1);
      expect(Math.hypot(end!.x - m.x, end!.z - m.z), id).toBeLessThan(4);
    }
    expect(place.doors!.map((d) => d.to).sort()).toEqual(['capela', 'casa', 'cisterna', 'lua', 'mina', 'pomar']);
  });
  it('a neve, os túmulos e a mata fecham um anel: do Passo se volta ao Refúgio pelo oeste', () => {
    const a = land.mark('escadaria'), b = land.mark('refugio'), path = router.find(a, b), west = path.some((p) => { const q = land.from(p.x, p.z); return q.u < -100 && q.v > 300; });
    expect(west).toBe(true);
  });
  it('cada parte da terra se chama pelo nome certo, e se chega nela em chão firme', () => {
    for (const r of ['bosque', 'vila', 'passo', 'refugio'] as const satisfies readonly Region[]) {
      const at = arrival(r), on = land.stand(at, 0.36);
      expect(Math.hypot(at.x - on.x, at.z - on.z), r).toBeLessThan(0.3);
      expect(regionAt(at.x, at.z), r).toBe(r);
    }
  });
  it('ninguém atravessa a mata fechada nem sai da terra, e na beira dela há árvore', () => {
    for (let k = 0; k < 4000; k++) {
      const u = -215 + 360 * ((k * 0.6180339) % 1), v = -30 + 490 * ((k * 0.4142135) % 1), at = land.at(u, v), deep = land.shut(at.x, at.z);
      // Um passo para dentro da mata, vindo de fora: ela o devolve.
      if (deep < -0.5 || deep > 0.5) continue;
      const p = land.stand(at, 0.36);
      expect(land.shut(p.x, p.z), `${u.toFixed(0)},${v.toFixed(0)}`).toBeLessThan(0.05);
    }
    let shut = 0, trees = 0;
    for (let i = -14; i < 40; i++) for (let j = -10; j < 40; j++) for (const o of land.flora(i, j)) if (land.shut(o.x, o.z) > 0.4) { shut++; if (o.kind === 'arvore') trees++; }
    expect(trees).toBeGreaterThan(900);
    expect(shut).toBeGreaterThan(trees);
  });
  it('no Passo se chega ao degelo, e falar ali o colhe; a escadaria só abre com o lago calado', () => {
    const f = new Fight(place.start, 3, place), thaw = place.folk!.find((p) => p.id === 'degelo')!, stairs = place.doors!.find((d) => d.to === 'lua')!;
    Object.assign(f.hero, land.stand({ x: thaw.x + 0.8, z: thaw.z }, 0.36));
    f.update(1 / 60, { x: 0, z: 0 });
    expect(f.near).toBe('degelo');
    f.update(1 / 60, { x: 0, z: 0, talk: true });
    expect(f.events).toContainEqual({ type: 'conversa', id: 'degelo' });
    expect(stairs.after).toBe('lago-gelado');
    expect(place.fields!.some((p) => p.field === stairs.after)).toBe(true);
  });
});
