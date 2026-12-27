import { afterEach, expect, it } from 'vitest';
import { BUILDING_MATERIALS } from '../../src/models/buildings';
import { denser, density, fine } from '../../src/models/density';
import { HAVEN_MATERIALS } from '../../src/models/haven';
import { LAMP_MATERIALS } from '../../src/models/lamps';

afterEach(() => { density.dense = false; });
/** Quem fica na mesma altura de um piso fino some debaixo dele se continuar na grade grande. */
const LAID = [
  ['praca', ['canal', 'friso-torre']],
  ['andar-piso', ['andar-faixa', 'andar-fluxo', 'andar-enfeite', 'andar-brilho', 'andar-pano']],
  ['andar-tabua', ['andar-faixa', 'andar-enfeite']],
  ['assoalho', ['tapete']],
] as const;
it('o que se deita sobre um piso fino também é fino', () => {
  density.dense = true;
  for (const [floor, over] of LAID) for (const name of [floor, ...over]) expect(fine(name), name).toBe(true);
});
it('casa, telhado, poste e toldo também; névoa e fumaça continuam em letra grande', () => {
  density.dense = true;
  for (const name of ['alvenaria', 'reboco', 'telha', 'viga', 'poste', 'toldo-azul', 'muro-claro', 'grama-outono', 'terra']) expect(fine(name), name).toBe(true);
  for (const name of ['fumaca', 'mar-nuvem']) expect(fine(name), name).toBe(false);
});
it('na letra pequena, a parede tem tom por baixo, e barra, traço e parêntese seguem só no contorno', () => {
  density.dense = true;
  for (const [name, def] of Object.entries({ ...BUILDING_MATERIALS, ...LAMP_MATERIALS, ...HAVEN_MATERIALS })) {
    const thin = denser(name, def);
    expect(/[\\/|()-]/.test(thin.glyphs), name).toBe(false);
    if (/^(alvenaria|reboco|telha|tabua|chamine)$/.test(name)) expect(thin.fill, name).toBeGreaterThan(0.5);
    if (def.pattern) expect(thin.pattern?.kind, name).toBe(def.pattern.kind);
  }
});
it('desligada, nada muda de grade nem de aparência', () => {
  const def = { glyphs: ' .:=', color: '#fff', gamma: 2 };
  expect(fine('praca')).toBe(false);
  expect(denser('praca', def)).toBe(def);
});
it('ligada, a pedra ganha tom e o resto continua como foi definido', () => {
  density.dense = true;
  const def = { glyphs: ' .:=', color: '#fff', gamma: 2 };
  expect(denser('praca', def).gamma).toBeGreaterThan(2);
  expect(denser('canal', def)).toBe(def);
});
