/** Opções gráficas do jogador: três perfis prontos e cada efeito em separado. Quem multiplica pelo clima é o jogo. */
import { type AsciiEngine, DEFAULT_CELL } from '../engine';
import type { Air } from './realms/common';

export interface Graphics {
  /** Resolução em relação à tela. Abaixo de 1 as letras ficam maiores, e o quadro, mais barato. */
  scale: number;
  /** Células menores no quadro inteiro: 10 x 16 no cenário e 5 x 8 nos personagens. São 44% de células a mais. */
  fine: boolean;
  /** Mata e pedra na grade fina. Só vale quando o jogo é montado. */
  dense: boolean;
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
}
export type Quality = 'leve' | 'equilibrado' | 'cinema';
export const PROFILES: Readonly<Record<Quality, Graphics>> = {
  leve: { scale: 0.75, fine: false, dense: false, glow: 0.7, reflections: 0, focus: 0, motion: 0, shafts: 0, mix: 0, keen: false, shadows: true, shake: 1 },
  equilibrado: { scale: 1, fine: false, dense: false, glow: 0.8, reflections: 1, focus: 0.15, motion: 0.7, shafts: 0, mix: 0, keen: true, shadows: true, shake: 1 },
  cinema: { scale: 1, fine: true, dense: true, glow: 0.8, reflections: 1, focus: 0.2, motion: 1, shafts: 1, mix: 0, keen: true, shadows: true, shake: 1 },
};

/** Do maior para o menor. O último põe 4 x 6 pixels na letra do personagem: menos que isso ela deixa de se ler e vira textura. */
const CELLS = [DEFAULT_CELL, { width: 10, height: 16 }, { width: 8, height: 12 }] as const;
/** O menor deles, que é o do mapa. */
export const FINEST = CELLS[2];
/** Com a câmera a menos disto da distância normal, a letra desce um tamanho; e outro, no segundo. `hold` é a folga para voltar: sem ela, ficaria trocando na divisa. */
const FARTHER = { at: [0.88, 0.66], hold: 0.04 } as const;
/** Que célula usar com a câmera a `zoom` (1 é a distância normal; menos, mais longe). `now` é a largura da que está em uso. */
export function cellFor(g: Pick<Graphics, 'fine' | 'keen'>, zoom: number, now = 0): (typeof CELLS)[number] {
  const base = g.fine ? 1 : 0, pick = (z: number) => CELLS[Math.min(CELLS.length - 1, base + (g.keen ? FARTHER.at.filter((a) => z < a).length : 0))]!;
  const down = pick(zoom), up = pick(zoom - FARTHER.hold);
  // Entre as duas contas, fica a que já está.
  return up !== down && up.width === now ? up : down;
}

/** `lens` abre mais o foco raso: é o do menu. */
export function applyGraphics(engine: AsciiEngine, g: Graphics, air: Pick<Air, 'shafts' | 'halos'>, lens = 0, zoom = 1): void {
  const cell = cellFor(g, zoom, engine.layers.scenery.options.cellWidth);
  if (engine.layers.scenery.options.cellWidth !== cell.width) engine.setCell(cell);
  Object.assign(engine.optics, {
    glow: g.glow, reflections: g.reflections, blur: Math.min(1, g.focus * (g.keen ? Math.min(1, zoom) ** 2 : 1) + lens * (g.focus > 0 ? 0.3 : 0)), sharp: 0.35 - 0.15 * lens, motion: g.motion,
    shafts: g.shafts * air.shafts, halos: Math.min(1, g.glow) * air.halos, mix: g.mix,
  });
}
