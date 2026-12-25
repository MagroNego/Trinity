/** Opções gráficas do jogador: três perfis prontos e cada efeito em separado. Quem multiplica pelo clima é o jogo. */
import type { AsciiEngine } from '../engine';
import type { Air } from './realms/common';

export interface Graphics {
  /** Resolução em relação à tela. Abaixo de 1 as letras ficam maiores, e o quadro, mais barato. */
  scale: number;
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
  leve: { scale: 0.75, glow: 0.7, reflections: 0, focus: 0, motion: 0, shafts: 0, mix: 0, shadows: true, shake: 1 },
  equilibrado: { scale: 1, glow: 0.8, reflections: 1, focus: 0.45, motion: 0.7, shafts: 0, mix: 0.6, shadows: true, shake: 1 },
  cinema: { scale: 1, glow: 0.8, reflections: 1, focus: 0.7, motion: 1, shafts: 1, mix: 0.7, shadows: true, shake: 1 },
};

/** `lens` abre mais o foco raso: é o do menu. */
export function applyGraphics(engine: AsciiEngine, g: Graphics, air: Pick<Air, 'shafts' | 'halos'>, lens = 0): void {
  Object.assign(engine.optics, {
    glow: g.glow, reflections: g.reflections, blur: Math.min(1, g.focus + lens * (g.focus > 0 ? 0.3 : 0)), sharp: 0.35 - 0.15 * lens, motion: g.motion,
    shafts: g.shafts * air.shafts, halos: Math.min(1, g.glow) * air.halos, mix: g.mix,
  });
}
