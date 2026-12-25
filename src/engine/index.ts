/** API pública. O jogo só deve importar daqui. */
export { AsciiEngine, CHARACTER_RATIO, DEFAULT_CELL, type AddOptions, type AsciiEngineOptions, type CellSize, type LayerName } from './engine';
export { GridCamera, ISOMETRIC_PITCH } from './camera/grid-camera';
export type { AsciiMaterialDef, SurfaceDetail } from './materials/library';
export { summarize, type FrameStats, type Summary } from './metrics/frame-stats';
export { WalkAnimator, type LegBones, type WalkAnimatorOptions } from './animation/walk-animator';
