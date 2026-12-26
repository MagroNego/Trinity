import { afterEach, expect, it } from 'vitest';
import { denser, density, fine } from '../../src/models/density';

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
