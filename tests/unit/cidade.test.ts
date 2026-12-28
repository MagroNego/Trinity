/** Montferraz: anda-se por ela inteira, quem passa na rua não atravessa nada, e o que ela pede leva a algum lugar. */
import { describe, expect, it } from 'vitest';
import { LAYOUT } from '../../src/game/realms/bosque';
import { layPlace } from '../../src/game/realms/common';
import { freshJourney } from '../../src/game/journey';
import { CITY_SCENES } from '../../src/game/stories/cidade';
import { cue, settle } from '../../src/game/talk';
import { SCENES } from '../../src/game/stories';
import { bosqueLand as land, regionAt } from '../../src/world/bosque';
import { CANAL, CITY, CITY_BLOCKS, CITY_FOLK, ROAD_LAMPS, STREETLAMPS, STROLLS } from '../../src/world/cidade';
import { Router } from '../../src/world/route';

const at = (u: number, v: number) => land.at(CITY.at[0] + u, CITY.at[1] + v);
describe('Montferraz', () => {
  it('da estrada do oeste e da vila se chega andando à praça, ao cais, ao parque e à escadinha do rio', () => {
    const router = new Router(land);
    for (const from of [land.at(104, 214), land.at(121, 274)]) for (const [u, v] of [[0, 5], [-30, 1], [34, 1], [-24, 26], [24, 26], [-14, 50.5], [-28, 31.6]] as const) {
      const to = at(u, v), way = router.find(from, to), end = way.at(-1);
      expect(end && Math.hypot(end.x - to.x, end.z - to.z), `${u}, ${v}`).toBeLessThan(1.2);
    }
  });
  it('quem passa na rua anda por onde se pode andar, longe de parede, poste e banco, e de quem está parado', () => {
    for (const [i, { way, loop }] of STROLLS.entries()) {
      const points = loop ? [...way, way[0]!] : way;
      for (let k = 0; k + 1 < points.length; k++) for (let t = 0; t <= 1; t += 0.02) {
        const p = at(points[k]![0] + (points[k + 1]![0] - points[k]![0]) * t, points[k]![1] + (points[k + 1]![1] - points[k]![1]) * t), q = land.stand(p, 0.24);
        expect(Math.hypot(p.x - q.x, p.z - q.z), `passante ${i}, trecho ${k}, em ${JSON.stringify(land.from(p.x, p.z))}`).toBeLessThan(0.05);
        for (const [who, [u, v]] of Object.entries(CITY_FOLK)) { const f = at(u, v); expect(Math.hypot(p.x - f.x, p.z - f.z), `passante ${i} e ${who}`).toBeGreaterThan(0.8); }
      }
    }
  });
  it('no rio da cidade só se entra pela escadinha, e a ponte passa por cima dele', () => {
    const wet = (u: number) => { const p = at(u, CANAL.v); return land.wading(p.x, p.z); };
    expect([wet((CANAL.steps[0] + CANAL.steps[1]) / 2), wet(-12), wet(14), wet(34)]).toEqual([true, false, false, false]);
    const bridge = land.bridges.find((b) => b.id === 'ponte-ferro')!, q = at(0, CANAL.v);
    expect(Math.hypot(bridge.x - q.x, bridge.z - q.z)).toBeLessThan(0.5);
  });
  it('nela ninguém luta, nenhum grupo nasce perto, e o acampamento do cerco fica do lado de fora', () => {
    const place = layPlace(LAYOUT), safe = place.havens![1]!, away = (p: { x: number; z: number }) => Math.hypot(p.x - safe.x, p.z - safe.z) - safe.r;
    for (const c of land.camps) expect(away(c), c.id).toBeGreaterThan(8);
    for (const r of land.rounds) for (const p of r.packs) expect(away(p), p.id).toBeGreaterThan(5);
    for (const [u, v] of STREETLAMPS) { const p = at(u, v); expect(regionAt(p.x, p.z), `${u}, ${v}`).toBe('cidade'); }
    for (const [u, v] of ROAD_LAMPS) { const p = land.at(u, v); expect(land.roads.near(p.x, p.z).edge, `lampião da estrada em ${u}`).toBeGreaterThan(0.2); }
    expect(CITY_BLOCKS.length).toBeGreaterThan(18);
  });
  it('o primeiro ato: cada um se apresenta sem que se tenha feito nada antes, e Dalva só confia depois da estrada livre', () => {
    // Os pedidos dela e do Quim são para quem já aguenta a estrada.
    const j = Object.assign(freshJourney(), { level: 12 });
    for (const who of ['zulmira', 'quim', 'dalva', 'caetano'] as const) { const s = cue(j, who, SCENES)!; expect(s.id).toBe(who); settle(j, s); }
    expect(cue(j, 'dalva', SCENES)).toBeFalsy();
    settle(j, cue(j, 'quim', SCENES)!);
    expect(j.diary.open).toContain('lampioes');
    j.diary.tally['lampioes'] = 15;
    settle(j, cue(j, 'quim', SCENES)!);
    expect(j.diary.done).toContain('lampioes');
    expect(cue(j, 'dalva', SCENES)!.id).toBe('caldeira:pede');
    // O acendedor só pergunta à lanterna o que ela é depois que o herói já sabe.
    expect(cue(j, 'quim', SCENES)).toBeFalsy();
    j.heard.push('cena:lua:fogueira');
    expect(cue(j, 'quim', SCENES)!.id).toBe('quim:poste');
    expect(CITY_SCENES.every((s) => s.beats.length > 3)).toBe(true);
  });
});
