/**
 * Densidade: o que vai para a grade fina, com quatro letras no lugar de uma. Serve ao que tem desenho próprio, como laje, tijolo, copa e pedra: na
 * grade grande a letra engole a forma. Só vale para o que for montado depois de ligada.
 */
import type { AsciiMaterialDef } from '../engine';

export const density = { dense: false };
/** Pisos: a laje aparece pelo tom e pela junta, e a letra, só onde a pedra pega luz. */
const FLOOR = /^(piso-cisterna|chao-mina|piso-capela|praca-ouro|andar-piso|piso-arena|faixa-arena|ruina|calcada|praca|laje|laje-lago|assoalho|andar-tabua|gelo-lago)$/;
/** Paredes e rocha perto da câmera: um pouco mais de letra, que é ela que separa a parede do chão. */
const WALL = /^(muro-cisterna|pedra-mina|terra-solta|parede-dentro|tijolo-torre|andar-parede|muro)$/;
/**
 * O que se deita sobre esses pisos: anéis, canais, tapetes, cartas de estrelas. Na mesma altura, a grade fina cobre a grande; se ficassem nela,
 * sumiriam debaixo da laje. Na torre isso é tudo.
 */
const INLAY = /^(andar-.*|canal|friso-torre|tapete|escuro|agua-parada|rejunte|neve-pisada)$/;
const WOODS = /^(capim.*|folha|folha-outono|folha-rubra|arbusto|tronco|pedra)$/;

export const fine = (name: string): boolean => density.dense && (FLOOR.test(name) || WALL.test(name) || INLAY.test(name) || WOODS.test(name));
/** O mesmo material, ajustado para a letra pequena. */
export function denser(name: string, def: AsciiMaterialDef): AsciiMaterialDef {
  const floor = FLOOR.test(name);
  if (!density.dense || !(floor || WALL.test(name))) return def;
  const [low, high] = def.ink ?? [0, 1];
  return {
    ...def, fill: Math.max(def.fill ?? 0, floor ? 0.62 : 0.56), gamma: (def.gamma ?? 1) * (floor ? 1.53 : 1.4), ink: [low * 0.4, high * (floor ? 0.88 : 0.94)], variety: (def.variety ?? 0.5) * 0.5,
    ...(def.pattern && { pattern: { ...def.pattern, strength: 1, relief: Math.max(def.pattern.relief ?? 0.5, floor ? 1 : 0.9) } }),
  };
}
