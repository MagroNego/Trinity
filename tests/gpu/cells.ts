/** Leitura das grades e da imagem, para os testes que rodam no navegador. */
import type { AsciiEngine } from '../../src/engine';
import type { GlyphAtlas } from '../../src/engine/atlas/glyph-atlas';

export interface Cells { glyph: Uint8Array; ink: Float32Array; cols: number; rows: number; atlas: GlyphAtlas }

export function readCells(engine: AsciiEngine) {
  const { detail, ...always } = engine.layers;
  const drawn = { ...always, ...(detail.active ? { detail } : {}), ...(engine.weather.rain.amount > 0 && engine.rainLayer ? { rain: engine.rainLayer } : {}) };
  return Object.fromEntries(Object.entries(drawn).map(([name, l]) => {
    const glyph = new Uint8Array(l.cols * l.rows * 4), ink = new Float32Array(l.cols * l.rows * 4);
    engine.renderer.readRenderTargetPixels(l.target, 0, 0, l.cols, l.rows, glyph, undefined, 0);
    engine.renderer.readRenderTargetPixels(l.target, 0, 0, l.cols, l.rows, ink, undefined, 1);
    return [name, { glyph, ink, cols: l.cols, rows: l.rows, atlas: l.atlas }];
  })) as { scenery: Cells; character: Cells; detail?: Cells; rain?: Cells };
}
export function readCanvas(engine: AsciiEngine) {
  const gl = engine.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
  const px = new Uint8Array(w * h * 4);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
  return { px, w, h };
}
export const half = (x: number) => { const e = (x >> 10) & 31, f = x & 1023; return (x & 0x8000 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + f / 1024) : 2 ** -14 * (f / 1024)); };
