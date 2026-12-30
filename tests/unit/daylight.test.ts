/** O dia e a noite: de dia tudo é como foi desenhado, de noite ainda se enxerga, e quem não vê o céu não muda. */
import { Color } from 'three';
import { describe, expect, it } from 'vitest';
import { AMPARO_AIR } from '../../src/game/realms/amparo';
import { BOSQUE_AIR, RAINY } from '../../src/game/realms/bosque';
import { CIDADE_AIR } from '../../src/game/realms/cidade';
import type { Air } from '../../src/game/realms/common';
import { CROWFORD_AIR } from '../../src/game/realms/crowford';
import { gleam, lit, toneAt } from '../../src/game/realms/daylight';
import { BREJO_AIR, ESCURO_AIR } from '../../src/game/realms/leste';
import { COLD } from '../../src/game/realms/passo';
import { REFUGIO_AIR } from '../../src/game/realms/refugio';
import { floorAir } from '../../src/game/realms/torre';
import { lampLit, STREETLAMPS } from '../../src/world/cidade';

const OPEN = { bosque: BOSQUE_AIR, refugio: REFUGIO_AIR, cidade: CIDADE_AIR, amparo: AMPARO_AIR, brejo: BREJO_AIR, vila: RAINY, passo: COLD } as const, SHUT = { crowford: CROWFORD_AIR, escuro: ESCURO_AIR, torre: floorAir(1) } as const;
const HOURS = Array.from({ length: 24 * 60 }, (_, i) => i / 60);
/** A luz que chega a um chão plano, com as contas de `diffuseLight` na engine: o céu, mais o sol e o preenchimento pela altura de cada um. */
const ground = ({ sun, sky, fill }: Air): number => {
  const c = new Color(), sees = (color: string) => { c.set(color); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; }, up = (x: number, y: number, z: number) => y / Math.hypot(x, y, z);
  return sees(sky.color) * sky.intensity + sees(sun.color) * sun.intensity * up(...BOSQUE_AIR.sun.from) + sees(fill.color) * fill.intensity * up(5, 1.6, -0.6);
};

describe('a luz de cada hora', () => {
  it('das oito às quatro e meia o ar de cada lugar é o que foi desenhado, sem nenhuma conta por cima', () => {
    for (const [name, air] of Object.entries(OPEN)) for (const h of [8, 10, 12, 14.5, 16.5]) expect(lit(air, toneAt(h)), `${name} às ${h}`).toBe(air);
  });
  it('em Crowford, na estrada dos obscuros e na torre a hora não muda nada', () => {
    for (const [name, air] of Object.entries(SHUT)) for (const h of HOURS) expect(lit(air, toneAt(h)), `${name} às ${h}`).toBe(air);
  });
  it('de noite escurece e esfria, mas nunca fica mais escuro que a estrada dos obscuros, que é o lugar mais escuro em que se luta', () => {
    for (const [name, air] of Object.entries(OPEN)) {
      const night = lit(air, toneAt(0)), { r, b } = new Color(night.sun.color);
      expect(ground(night), name).toBeLessThan(ground(air));
      expect(b, name).toBeGreaterThan(r);
      for (const h of HOURS) expect(ground(lit(air, toneAt(h))), `${name} às ${h}`).toBeGreaterThan(ground(ESCURO_AIR));
    }
    expect(ground(lit(BOSQUE_AIR, toneAt(0)))).toBeLessThan(0.5 * ground(BOSQUE_AIR));
  });
  it('a luz muda devagar: de um minuto do mundo para o outro, que é um segundo de jogo, menos de 3%', () => {
    for (const [name, air] of Object.entries(OPEN)) {
      let was = ground(lit(air, toneAt(HOURS.at(-1)!)));
      for (const h of HOURS) { const now = ground(lit(air, toneAt(h))); expect(Math.abs(now / was - 1), `${name} às ${h}`).toBeLessThan(0.03); was = now; }
    }
  });
  it('a chuva, o vento, a neblina e o lugar do sol são do lugar, a qualquer hora', () => {
    for (const [name, air] of Object.entries(OPEN)) for (const h of [0, 6.4, 18.2, 19]) { const { rain, wet, wind, fog, sun } = lit(air, toneAt(h)); expect({ rain, wet, wind, fog, from: sun.from }, `${name} às ${h}`).toEqual({ rain: air.rain, wet: air.wet, wind: air.wind, fog: air.fog, from: air.sun.from }); }
  });
  it('a mesma hora devolve o mesmo ar, sem refazer a conta', () => {
    for (const h of [0, 6, 18.2, 19]) expect(lit(BOSQUE_AIR, toneAt(h))).toBe(lit(BOSQUE_AIR, toneAt(h)));
    expect([gleam(12), gleam(0)]).toEqual([1, 0.34]);
  });
});

describe('a ronda do Quim', () => {
  const lights = (h: number) => STREETLAMPS.filter((_, i) => lampLit(i, h)).length;
  it('o primeiro lampião acende às seis e quatro, e nenhum antes; à noite estão todos acesos, e de dia nenhum', () => {
    expect([lights(18 + 3 / 60), lights(18 + 4.1 / 60)]).toEqual([0, 1]);
    for (const h of [19.7, 21, 0, 3, 6]) expect(lights(h), `${h}`).toBe(STREETLAMPS.length);
    for (const h of [7.6, 9, 12, 15, 18]) expect(lights(h), `${h}`).toBe(0);
  });
  it('vai de um em um, na ordem, e demora no catorze', () => {
    const evening = Array.from({ length: 1200 }, (_, i) => 18 + i / 600), when = STREETLAMPS.map((_, i) => evening.find((h) => lampLit(i, h))!), gaps = when.slice(1).map((h, i) => h - when[i]!);
    for (const g of gaps) expect(g).toBeGreaterThan(0);
    expect(gaps.indexOf(Math.max(...gaps))).toBe(12);
  });
});
