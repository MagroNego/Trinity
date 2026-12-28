/** Que modo de imagem cabe em que placa, só pelo nome dela. É conselho, escrito na tela para quem escolhe: o jogo nunca troca a imagem sozinho. */
import type { Quality } from './graphics';

/** Do mais específico ao mais geral: vale a primeira linha que combina. Os cortes são estimativa pela potência conhecida de cada família, e não medida nossa. */
const FAMILIES: readonly (readonly [RegExp, Quality])[] = [
  [/swiftshader|basic render|llvmpipe|warp/, 'fraco'],
  // Intel: as Arc de placa, as integradas novas, e todas as outras.
  [/arc\W*(tm)?\W*[ab][57]\d0/, 'cinema'], [/arc\W*(tm)?\W*[ab]3\d0/, 'equilibrado'], [/iris\W*(r\W*)?xe|intel.*\barc\b/, 'leve'], [/intel/, 'fraco'],
  // Nvidia.
  [/rtx/, 'cinema'], [/gtx 1(0[78]0|66\d)/, 'cinema'], [/gtx (9[5-9]0(?!m)|1050|1060|16[35]0)/, 'equilibrado'], [/gtx (9\d0m|[67]\d0)|\bmx ?\d{3}/, 'leve'], [/geforce|quadro|nvidia/, 'fraco'],
  // AMD: as de placa pelo número; as que vêm no processador, pelo nome sem número ou com M no fim.
  [/rx (5[789]0|vega|5[67]\d0|6[6-9]\d0|7[6-9]\d0|9\d{3})/, 'cinema'], [/rx (4[678]0|5[56]0|5[35]\d0|6[45]\d0)/, 'equilibrado'], [/radeon.*(vega|\d{3}m\b)|radeon\W*(tm)?\W*graphics/, 'leve'], [/radeon|amd/, 'fraco'],
  [/apple m\d/, 'equilibrado'],
];
/** Telas de até isto são pequenas (1366 x 768), e acima do outro, grandes (2560 x 1440): os mesmos modos pesam a metade, ou perto do dobro, do que em 1920 x 1080. */
const SMALL = 1.2e6, LARGE = 3e6;
/** O modo que se aconselha, ou nulo quando a placa não diz quem é. `dots` é quantos pontos a tela tem. */
export function advise(card: string, dots = 1920 * 1080): Quality | null {
  const name = card.toLowerCase().replace(/\((r|tm)\)/g, ''), fit = FAMILIES.find(([like]) => like.test(name))?.[1] ?? null;
  // Numa tela pequena o Leve custa o mesmo que o mais leve numa comum, e desenha melhor. Numa grande, quem estava no limite desce um degrau.
  if (dots <= SMALL && fit === 'fraco' && !/swiftshader|basic render|llvmpipe|warp/.test(name)) return 'leve';
  if (dots > LARGE) return fit === 'equilibrado' ? 'leve' : fit === 'leve' ? 'fraco' : fit;
  return fit;
}
