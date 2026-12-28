import { describe, expect, it } from 'vitest';
import { FACES, fits, haunts, sources } from '../../src/game/bounty';
import { FOES } from '../../src/game/foes';
import { LOOT, LOOTS, SPOILS } from '../../src/game/journey';
import { bosqueLand as land } from '../../src/world/bosque';

const mark = (id: string) => land.marks.find((m) => m.id === id)!;
describe('o que se caça em cada lugar', () => {
  it('todo lugar de caça tem nível, bicho, despojo e a peça de alguém que mora mesmo ali', () => {
    for (const m of land.marks.filter((k) => k.kind === 'ronda')) {
      const [h] = haunts(m), kinds = land.rounds.find((r) => r.id === m.id)!.packs.flatMap((p) => p.foes.map(([k]) => k));
      expect(h!.level).toEqual(land.rounds.find((r) => r.id === m.id)!.level);
      expect([h!.foes.length > 0, h!.drops.length > 0], m.id).toEqual([true, true]);
      expect(kinds, m.id).toContain(FACES[m.id]);
    }
    // Cada lugar com nome no mapa tem a sua miniatura; o toco divide o lugar com a Derrubada.
    expect(Object.keys(FACES).sort()).toEqual(land.rounds.filter((r) => land.marks.some((m) => m.id === r.id)).map((r) => r.id).sort());
  });
  it('as chances são as das regras: o raro entra no lugar do de sempre, e a maior vale quando há mais de uma fonte', () => {
    const [h] = haunts(mark('barranca')), couro = h!.drops.find((d) => d.loot === 'couro')!, { chance, rare } = SPOILS.urso;
    expect(couro).toMatchObject({ upto: false, from: [FOES.urso.name] });
    expect(couro.chance).toBeCloseTo(chance * (1 - rare![1]));
    const veio = haunts(mark('mina')).find((o) => o.id === 'veio')!.drops[0]!;
    expect(veio).toMatchObject({ loot: 'adamantita', upto: true, chance: SPOILS['urso-veio'].rare![1] });
  });
  it('masmorra mostra as partes dela, com nome; o que não é caça não mostra nada', () => {
    for (const id of ['mina', 'cisterna', 'pomar']) { const all = haunts(mark(id)); expect(all.length).toBeGreaterThan(1); for (const h of all) expect(h.name).not.toBe(h.id); }
    for (const id of ['lago', 'pouso-lago', 'vila', 'moinho']) expect(haunts(mark(id))).toEqual([]);
  });
  it('tudo o que se leva na bolsa diz onde cai, e a pluma é da Escadaria da Lua', () => {
    for (const l of LOOTS) expect(sources(l), LOOT[l].name).not.toHaveLength(0);
    expect(sources('pluma')).toEqual(['Valquíria do Inverno (Escadaria da Lua)']);
    expect(sources('adamantita')[0]).toBe('Ninho do Dragão (Mina das Raízes)');
  });
  it('o nível dele se compara com o do lugar', () => { expect([2, 3, 6, 7].map((n) => fits(n, [3, 6]))).toEqual(['cedo', 'justo', 'justo', 'facil']); });
});
