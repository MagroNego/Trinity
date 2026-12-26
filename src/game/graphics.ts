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
  shadows: boolean;
  shake: number;
}
export type Quality = 'leve' | 'equilibrado' | 'cinema';
export const PROFILES: Readonly<Record<Quality, Graphics>> = {
  leve: { scale: 0.75, fine: false, dense: false, glow: 0.7, reflections: 0, focus: 0, motion: 0, shafts: 0, mix: 0, shadows: true, shake: 1 },
  equilibrado: { scale: 1, fine: false, dense: false, glow: 0.8, reflections: 1, focus: 0.15, motion: 0.7, shafts: 0, mix: 0, shadows: true, shake: 1 },
  cinema: { scale: 1, fine: true, dense: true, glow: 0.8, reflections: 1, focus: 0.2, motion: 1, shafts: 1, mix: 0, shadows: true, shake: 1 },
};

/** Menor que isto, a letra do personagem deixa de se ler e vira textura. */
const FINE = { width: 10, height: 16 } as const;

/** `lens` abre mais o foco raso: é o do menu. */
export function applyGraphics(engine: AsciiEngine, g: Graphics, air: Pick<Air, 'shafts' | 'halos'>, lens = 0): void {
  const cell = g.fine ? FINE : DEFAULT_CELL;
  if (engine.layers.scenery.options.cellWidth !== cell.width) engine.setCell(cell);
  Object.assign(engine.optics, {
    glow: g.glow, reflections: g.reflections, blur: Math.min(1, g.focus + lens * (g.focus > 0 ? 0.3 : 0)), sharp: 0.35 - 0.15 * lens, motion: g.motion,
    shafts: g.shafts * air.shafts, halos: Math.min(1, g.glow) * air.halos, mix: g.mix,
  });
}
