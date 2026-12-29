/** Opções gráficas do jogador: cinco perfis prontos e cada efeito em separado. Quem multiplica pelo clima é o jogo. */
import { type AsciiEngine, type CellSize, DEFAULT_CELL } from '../engine';
import { braid, EMBROIDERY, embroidery } from '../models/noble/noble';
import type { Air } from './realms/common';

export interface Graphics {
  /** Resolução em relação à tela. Abaixo de 1 as letras ficam maiores, e o quadro, mais barato. */
  scale: number;
  /** Células menores no quadro inteiro: 10 x 16 no cenário e 5 x 8 nos personagens. São 44% de células a mais. */
  fine: boolean;
  /** A menor letra em toda distância, para imagem ampliada em pontos inteiros: de perto ela ficaria pequena demais, e ampliada fica do tamanho das outras. */
  tiny: boolean;
  /** Mata e pedra na grade fina. Só vale quando o jogo é montado. */
  dense: boolean;
  /** Letra própria no corpo de quem anda pelo mundo: 0 é a da grade fina, 1 é menor que ela, 2 encolhe mais um tamanho com ele longe. */
  body: number;
  glow: number;
  reflections: number;
  focus: number;
  motion: number;
  shafts: number;
  /** Quanto o fundo troca a grade M por letras maiores. */
  mix: number;
  /** A letra encolhe quando a câmera se afasta: a cena cabe mais na tela sem perder a forma. */
  keen: boolean;
  shadows: boolean;
  shake: number;
  /** A mesma letra com menos contas para escolhê-la: é o que mais alivia uma placa fraca sem mudar o desenho (`engine.effort`). */
  lean: boolean;
  /** Tela rápida: acima de 100, a cena e as letras dela se revezam entre os quadros (`engine.relay`), com a mesma imagem. 0 é cada quadro inteiro. */
  pace: number;
}
export type Quality = 'fraco' | 'leve' | 'equilibrado' | 'cinema' | 'fluido';
/**
 * Do mais leve ao mais pesado. Todos têm o mundo em letra miúda: é ela que faz a imagem ser esta, e um modo que a tirasse pareceria outro jogo. O que se
 * economiza é o que menos se vê: quantas contas escolhem cada letra, os efeitos de lente e, nos dois mais leves, os pontos da tela.
 */
export const PROFILES: Readonly<Record<Quality, Graphics>> = {
  /** Metade dos pontos de cada lado, na menor letra que há, ampliada em 2 vezes exatas: nada borra, e fica com cara de ponto grande. */
  fraco: { scale: 0.5, fine: true, tiny: true, dense: true, body: 2, glow: 0.7, reflections: 0, focus: 0, motion: 0, shafts: 0, mix: 0, keen: true, shadows: true, shake: 1, lean: true, pace: 144 },
  leve: { scale: 0.75, fine: true, tiny: false, dense: true, body: 2, glow: 0.8, reflections: 0, focus: 0, motion: 0, shafts: 0, mix: 0, keen: true, shadows: true, shake: 1, lean: true, pace: 144 },
  equilibrado: { scale: 1, fine: true, tiny: false, dense: true, body: 2, glow: 0.8, reflections: 1, focus: 0, motion: 0, shafts: 1, mix: 0, keen: true, shadows: true, shake: 1, lean: true, pace: 0 },
  cinema: { scale: 1, fine: true, tiny: false, dense: true, body: 2, glow: 0.8, reflections: 1, focus: 0.2, motion: 1, shafts: 1, mix: 0, keen: true, shadows: true, shake: 1, lean: false, pace: 0 },
  /** O cinema para tela de 144 Hz: a mesma imagem, sem o rastro de movimento, que a essa taxa o olho já faz sozinho. */
  fluido: { scale: 1, fine: true, tiny: false, dense: true, body: 2, glow: 0.8, reflections: 1, focus: 0.2, motion: 0, shafts: 1, mix: 0, keen: true, shadows: true, shake: 1, lean: false, pace: 144 },
};

/** Do maior para o menor. O último põe 4 x 6 pixels na letra do personagem: menos que isso ela deixa de se ler e vira textura. */
const CELLS = [DEFAULT_CELL, { width: 10, height: 16 }, { width: 8, height: 12 }] as const;
/** O menor deles, que é o do mapa. */
export const FINEST = CELLS[2];
/** Com a câmera a menos disto da distância normal, a letra desce um tamanho; e outro, no segundo. `hold` é a folga para voltar: sem ela, ficaria trocando na divisa. */
const FARTHER = { at: [0.88, 0.66], hold: 0.04 } as const;
/** A imagem se amplia sem borrar? Só quando um ponto dela vira um quadrado inteiro de pontos da tela. */
export const crisp = (g: Pick<Graphics, 'tiny' | 'scale'>): boolean => g.tiny && Number.isInteger(1 / g.scale);
/** Que célula usar com a câmera a `zoom` (1 é a distância normal; menos, mais longe). `now` é a largura da que está em uso. */
export function cellFor(g: Pick<Graphics, 'fine' | 'keen'> & { readonly tiny?: boolean }, zoom: number, now = 0): (typeof CELLS)[number] {
  if (g.tiny) return FINEST;
  const base = g.fine ? 1 : 0, pick = (z: number) => CELLS[Math.min(CELLS.length - 1, base + (g.keen ? FARTHER.at.filter((a) => z < a).length : 0))]!;
  const down = pick(zoom), up = pick(zoom - FARTHER.hold);
  // Entre as duas contas, fica a que já está.
  return up !== down && up.width === now ? up : down;
}

/** As duas letras do corpo. A menor não se lê: vira ponto de bordado, que é o que se quer dele de longe. */
const BODY = [{ width: 4, height: 6 }, { width: 3, height: 5 }] as const;
export function bodyCell(g: Pick<Graphics, 'body'>, pixelsPerUnit: number, now = 0): CellSize | null {
  if (g.body < 1) return null;
  // A folga é a mesma ideia de `cellFor`: na divisa, fica a que já está.
  const at = EMBROIDERY[0] * (now === BODY[1].width ? 1.05 : 0.97);
  return BODY[g.body > 1 && pixelsPerUnit < at ? 1 : 0];
}
/** As letras do mundo e do corpo, e o bordado do casaco, conforme a distância da câmera. Chame a cada quadro: só faz alguma coisa quando muda. */
export function fitLetters(engine: AsciiEngine, g: Graphics, zoom: number): void {
  const { scenery, character } = engine.layers, ppu = engine.camera.pixelsPerUnit, cell = cellFor(g, zoom, scenery.options.cellWidth), body = bodyCell(g, ppu, character.options.cellWidth);
  if (scenery.options.cellWidth !== cell.width || character.options.cellWidth !== (body?.width ?? cell.width / 2)) engine.setCell(cell, body);
  const level = EMBROIDERY.filter((p) => ppu >= p).length as 0 | 1 | 2;
  if (stitched.get(engine) !== level) { stitched.set(engine, level); engine.materials.retune('nb-bordado', embroidery(level)); engine.materials.retune('nb-galao', braid(level)); }
}
/** Monta já as letras de todos os tamanhos a que a câmera e o mapa levam: sem isso, a primeira troca de cada um trava a tela. */
export function prepareLetters(engine: AsciiEngine, g: Graphics): void {
  const cells = g.tiny ? [FINEST] : g.keen ? CELLS.slice(g.fine ? 1 : 0) : [CELLS[g.fine ? 1 : 0]!, FINEST], bodies = g.body < 1 ? [null] : g.body > 1 ? BODY : [BODY[0]];
  for (const cell of cells) for (const body of bodies) engine.prepareCell(cell, body);
}
const stitched = new WeakMap<AsciiEngine, number>();

/** `lens` abre mais o foco raso: é o do menu. */
export function applyGraphics(engine: AsciiEngine, g: Graphics, air: Pick<Air, 'shafts' | 'halos'>, lens = 0, zoom = 1): void {
  engine.effort = g.lean ? 'lean' : 'full';
  fitLetters(engine, g, zoom);
  engine.relay = g.pace > 100;
  Object.assign(engine.optics, {
    glow: g.glow, reflections: g.reflections, blur: Math.min(1, g.focus * (g.keen ? Math.min(1, zoom) ** 2 : 1) + lens * (g.focus > 0 ? 0.3 : 0)), sharp: 0.35 - 0.15 * lens, motion: g.motion,
    shafts: g.shafts * air.shafts, halos: Math.min(1, g.glow) * air.halos, mix: g.mix,
  });
}
