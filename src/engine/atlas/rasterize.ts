/**
 * Rasterizador de glifos por cobertura de área. Puro: sem DOM, sem GPU.
 *
 * Cada pixel recebe a fração da sua área coberta pelo contorno (0..1). Na horizontal a
 * cobertura é exata; na vertical usa SUBROWS linhas por pixel.
 */
export type Contours = readonly (readonly number[])[];

const SUBROWS = 16;

export interface GlyphPlacement {
  scaleX: number;
  scaleY: number;
  /** Translação em pixels, com y para cima e origem no canto inferior esquerdo da célula. */
  x: number;
  y: number;
}

export function boundsOf(contours: Contours) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const c of contours) for (let i = 0; i < c.length; i += 2) {
    minX = Math.min(minX, c[i]!); maxX = Math.max(maxX, c[i]!);
    minY = Math.min(minY, c[i + 1]!); maxY = Math.max(maxY, c[i + 1]!);
  }
  return { minX, minY, maxX, maxY };
}

/** Devolve width*height coberturas. A linha 0 é a de BAIXO, igual às texturas do WebGL. */
export function rasterize(contours: Contours, p: GlyphPlacement, width: number, height: number): Float32Array {
  const out = new Float32Array(width * height);
  const crossings: { x: number; dir: number }[] = [];
  for (let sub = 0; sub < height * SUBROWS; sub++) {
    const y = (sub + 0.5) / SUBROWS;
    crossings.length = 0;
    for (const c of contours) {
      const n = c.length / 2;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const y0 = c[i * 2 + 1]! * p.scaleY + p.y, y1 = c[j * 2 + 1]! * p.scaleY + p.y;
        if ((y0 <= y) === (y1 <= y)) continue;
        const x0 = c[i * 2]! * p.scaleX + p.x, x1 = c[j * 2]! * p.scaleX + p.x;
        crossings.push({ x: x0 + ((y - y0) / (y1 - y0)) * (x1 - x0), dir: y1 > y0 ? 1 : -1 });
      }
    }
    crossings.sort((a, b) => a.x - b.x);
    // Regra "nonzero": a mesma usada por fontes TrueType/OpenType.
    let winding = 0;
    const row = Math.floor(sub / SUBROWS) * width;
    for (let k = 0; k + 1 < crossings.length; k++) {
      winding += crossings[k]!.dir;
      if (winding === 0) continue;
      const a = Math.max(0, crossings[k]!.x), b = Math.min(width, crossings[k + 1]!.x);
      for (let px = Math.floor(a); px < b; px++) {
        out[row + px]! += (Math.min(b, px + 1) - Math.max(a, px)) / SUBROWS;
      }
    }
  }
  for (let i = 0; i < out.length; i++) out[i] = Math.min(1, Math.max(0, out[i]!));
  return out;
}
