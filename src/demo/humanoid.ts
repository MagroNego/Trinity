import type { LegBones } from '../engine';

const leg = (side: 'L' | 'R'): LegBones => ({ thigh: `DEF-thigh${side}`, shin: `DEF-shin${side}`, foot: `DEF-foot${side}`, toe: `DEF-toe${side}` });
/** Nomes dos ossos do humanoide de teste, já sem os pontos que o GLTFLoader remove. */
export const HUMANOID_LEGS = [leg('L'), leg('R')] as const;
