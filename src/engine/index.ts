/** API pública. O jogo só deve importar daqui. */
export { AsciiEngine, CHARACTER_RATIO, DEFAULT_CELL, type AddOptions, type AsciiEngineOptions, type CellSize, type Effort, type LayerName } from './engine';
export type { Grade, Optics } from './ascii/optics';
export type { Tear } from './ascii/tear-pass';
export { GridCamera, ISOMETRIC_PITCH } from './camera/grid-camera';
export type { AsciiMaterialDef, AsciiMaterialRecord, MaterialLibrary, SurfaceDetail, SurfacePattern, WaterDef } from './materials/library';
export type { PatternKind } from './materials/patterns';
export { MAX_CONTACT, MAX_DIRECTIONAL, MAX_POINT } from './scene/lights';
export { LooseGlyphs, type LooseGlyphsOptions } from './scene/loose-glyphs';
export type { Fog, Rain, Weather } from './scene/weather';
export { summarize, type FrameStats, type Summary } from './metrics/frame-stats';
export { WalkAnimator, type BodyAction, type LegBones, type PoseOverlay, type WalkAnimatorOptions } from './animation/walk-animator';
