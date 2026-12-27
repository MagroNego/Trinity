/**
 * Densidade: ligada, o mundo inteiro vai para a grade fina, com quatro letras no lugar de uma. Na grande a letra engole a forma: a torre, que já
 * estava na fina, fazia o resto parecer rascunho. Só vale para o que for montado depois de ligada.
 */
import type { AsciiMaterialDef } from '../engine';

export const density = { dense: false };
/** Pisos: a laje aparece pelo tom e pela junta, e a letra, só onde a pedra pega luz. */
const FLOOR = /^(piso-cisterna|piso-fundo|chao-mina|piso-capela|praca-ouro|andar-piso|piso-arena|faixa-arena|ruina|calcada|praca|laje|laje-lago|assoalho|andar-tabua|gelo-lago)$/;
/** Paredes e rocha perto da câmera: um pouco mais de letra, que é ela que separa a parede do chão. */
const WALL = /^(muro-cisterna|muro-fundo|pedra-mina|terra-solta|parede-dentro|tijolo-torre|andar-parede|muro)$/;
/**
 * O que foi desenhado para a letra grande e, na pequena, viraria sopa de letras: aqui a forma vem do desenho da peça (fiada, telha, tábua) e do tom
 * por baixo, e a letra só marca onde pega luz. São os mesmos números da torre, que é o que ficou melhor.
 */
const BRICK = '.:=+oxs8%#', RAFTER = '.:=+xoH#';
const DENSE: Readonly<Record<string, Partial<AsciiMaterialDef>>> = {
  alvenaria: { glyphs: BRICK, ink: [0.04, 0.9], gamma: 1.6, fill: 0.54, variety: 0.4, pattern: { kind: 'stones', size: [0.42, 0.24], strength: 1, relief: 0.9, tint: '#857c73' } },
  reboco: { glyphs: '.:=+oxs', ink: [0.06, 0.86], gamma: 1.75, fill: 0.6, variety: 0.3, contour: 0.9, pattern: { kind: 'stones', size: [0.74, 0.32], strength: 0.42, relief: 0.75, tint: '#cbbfa8' } },
  chamine: { glyphs: BRICK, ink: [0.06, 0.9], gamma: 1.6, fill: 0.54, variety: 0.4, crease: 0.4, pattern: { kind: 'stones', size: [0.36, 0.22], strength: 1, relief: 0.9, tint: '#817269' } },
  telha: { glyphs: '.:=+noux8%#', ink: [0.06, 0.92], gamma: 1.55, fill: 0.54, variety: 0.4, crease: 0.5, pattern: { kind: 'tiles', size: [0.3, 0.27], strength: 1, relief: 0.95, tint: '#6e5652' } },
  viga: { glyphs: RAFTER, ink: [0.12, 0.8], gamma: 1.2, fill: 0.5, variety: 0.3, crease: 0.3 },
  travessa: { glyphs: RAFTER, ink: [0.16, 0.84], gamma: 1.2, fill: 0.5, variety: 0.3, crease: 0.3 },
  tabua: { glyphs: RAFTER, ink: [0.06, 0.88], gamma: 1.5, fill: 0.54, variety: 0.4, pattern: { kind: 'planks', size: [0.2, 1.7], strength: 1, relief: 0.8, tint: '#655a51' } },
  'tabua-velha': { glyphs: RAFTER, ink: [0.06, 0.92], gamma: 1.5, fill: 0.54, variety: 0.4, pattern: { kind: 'planks', size: [0.24, 1.5], strength: 1, relief: 0.8, tint: '#898786' } },
  porta: { glyphs: RAFTER, ink: [0.1, 0.86], gamma: 1.3, fill: 0.54, variety: 0.3, pattern: { kind: 'planks', size: [0.2, 1.7], strength: 1, relief: 0.8, tint: '#5a6b5f' } },
  veneziana: { fill: 0.5, ink: [0.2, 0.76] }, lenha: { glyphs: RAFTER, fill: 0.45, ink: [0.14, 0.9] }, ferragem: { fill: 0.4 },
  poste: { glyphs: RAFTER, ink: [0.14, 0.9], gamma: 1.2, fill: 0.48, variety: 0.3 }, estaca: { glyphs: RAFTER, ink: [0.14, 0.9], gamma: 1.2, fill: 0.48, variety: 0.3 }, soco: { glyphs: BRICK, ink: [0.1, 0.92], gamma: 1.3, fill: 0.5, variety: 0.4 },
  ferro: { glyphs: '.:=+xH#8', ink: [0.2, 0.92], fill: 0.42, variety: 0.2 },
  'muro-claro': { glyphs: BRICK, ink: [0.05, 0.92], gamma: 1.55, fill: 0.56, variety: 0.3, contour: 0.6, crease: 0.2 }, 'passagem-pedra': { glyphs: BRICK, ink: [0.05, 0.92], gamma: 1.55, fill: 0.54, variety: 0.3 },
  'toldo-vinho': { fill: 0.46 }, 'toldo-azul': { fill: 0.46 }, 'toldo-musgo': { fill: 0.46 }, 'toldo-claro': { fill: 0.46 },
};

/** O que fica na grade grande mesmo assim: água, que é tom e não letra, e o que é só névoa. */
const COARSE = /^(mar-nuvem|fumaca|escuro)$/;
export const fine = (name: string): boolean => density.dense && !COARSE.test(name);
/** O mesmo material, ajustado para a letra pequena. */
export function denser(name: string, def: AsciiMaterialDef): AsciiMaterialDef {
  if (!density.dense) return def;
  const own = DENSE[name], floor = FLOOR.test(name);
  if (own) return { ...def, ...own };
  if (!(floor || WALL.test(name))) return def;
  const [low, high] = def.ink ?? [0, 1];
  return {
    ...def, fill: Math.max(def.fill ?? 0, floor ? 0.62 : 0.56), gamma: (def.gamma ?? 1) * (floor ? 1.53 : 1.4), ink: [low * 0.4, high * (floor ? 0.88 : 0.94)], variety: (def.variety ?? 0.5) * 0.5,
    ...(def.pattern && { pattern: { ...def.pattern, strength: 1, relief: Math.max(def.pattern.relief ?? 0.5, floor ? 1 : 0.9) } }),
  };
}
