/**
 * O desenho miúdo de cada coisa da bolsa, tirado do modelo dela: o mesmo que gira grande na vitrine, visto de frente uma vez e passado para
 * células. Assim um item novo já nasce com o seu, e os dois nunca se desencontram.
 */
import { Box3, type BufferAttribute, type Mesh, type Object3D, Quaternion, Vector3 } from 'three';
import { GlyphAtlas } from '../../engine/atlas/glyph-atlas';
import { gear, GEAR_MATERIALS } from '../../models/gear';
import { HARVEST_MATERIALS } from '../../models/harvest';
import { Cells, clamp, glyph, mix, type Rgb, rgb } from './cells';
import type { Art } from './trade';

/** Célula em `rem`: 4 x 6 pixels em 1080p. */
const CELL = { w: 0.25, h: 0.375 };
/** De onde se olha: um pouco de lado e um pouco de cima. */
const VIEW = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.3).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 0.42)), LIGHT = new Vector3(-0.45, 0.62, 0.64).normalize();
const RAMP = '.:=+xo8', LINES = "/\\|-_()<>LJTYV'`".split('').map(glyph);

export interface Drawing { cols: number; rows: number; glyphs: Uint8Array; ink: Rgb[]; tone: Rgb[] }

/** Um modelo em células. `atlas` diz o tamanho delas e as formas das letras. */
export function sketch(o: Object3D, atlas: Pick<GlyphAtlas, 'samplesX' | 'samplesY' | 'sampleCount' | 'shapes' | 'cellWidth' | 'cellHeight'>, cols: number, rows: number): Drawing {
  const { samplesX: sx, samplesY: sy, sampleCount, shapes, cellWidth, cellHeight } = atlas, W = cols * sx, H = rows * sy, deep = new Float32Array(W * H).fill(-Infinity), owner = new Int16Array(W * H).fill(-1), light = new Float32Array(W * H);
  o.updateMatrixWorld(true);
  const meshes: Mesh[] = [], box = new Box3(), p = [new Vector3(), new Vector3(), new Vector3()], n = [new Vector3(), new Vector3(), new Vector3()];
  o.traverse((m) => { if ((m as Mesh).isMesh) meshes.push(m as Mesh); });
  const seen = meshes.map((m) => {
    const at = m.geometry.getAttribute('position') as BufferAttribute, to = m.geometry.getAttribute('normal') as BufferAttribute, points: Vector3[] = [], sides: Vector3[] = [];
    for (let i = 0; i < at.count; i++) { points.push(new Vector3().fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld).applyQuaternion(VIEW)); sides.push(new Vector3().fromBufferAttribute(to, i).transformDirection(m.matrixWorld).applyQuaternion(VIEW)); box.expandByPoint(points[i]!); }
    return { points, sides, index: m.geometry.index };
  });
  // Cabe inteiro, com um respiro, sem esticar: a conta é em pixels.
  const mid = box.getCenter(new Vector3()), size = box.getSize(new Vector3()), scale = 0.9 * Math.min((cols * cellWidth) / size.x, (rows * cellHeight) / size.y), px = (v: Vector3) => ((v.x - mid.x) * scale / cellWidth + cols / 2) * sx, py = (v: Vector3) => ((v.y - mid.y) * scale / cellHeight + rows / 2) * sy;
  seen.forEach(({ points, sides, index }, id) => {
    for (let t = 0, count = index?.count ?? points.length; t + 2 < count; t += 3) {
      for (let k = 0; k < 3; k++) { const i = index ? index.getX(t + k) : t + k; p[k]!.copy(points[i]!); n[k]!.copy(sides[i]!); }
      const [ax, ay, bx, by, cx, cy] = [px(p[0]!), py(p[0]!), px(p[1]!), py(p[1]!), px(p[2]!), py(p[2]!)], area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (Math.abs(area) < 1e-6) continue;
      for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy))); y <= Math.min(H - 1, Math.ceil(Math.max(ay, by, cy))); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx))); x <= Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx))); x++) {
        const u = x + 0.5, v = y + 0.5, b = ((u - ax) * (cy - ay) - (cx - ax) * (v - ay)) / area, c = ((bx - ax) * (v - ay) - (u - ax) * (by - ay)) / area, a = 1 - b - c;
        if (a < 0 || b < 0 || c < 0) continue;
        const z = a * p[0]!.z + b * p[1]!.z + c * p[2]!.z, at = y * W + x;
        if (z <= deep[at]!) continue;
        const nx = a * n[0]!.x + b * n[1]!.x + c * n[2]!.x, ny = a * n[0]!.y + b * n[1]!.y + c * n[2]!.y, nz = a * n[0]!.z + b * n[1]!.z + c * n[2]!.z, l = Math.hypot(nx, ny, nz) || 1, turn = nz < 0 ? -1 : 1;
        deep[at] = z; owner[at] = id;
        light[at] = clamp(0.3 + 0.75 * Math.max(0, (turn * (nx * LIGHT.x + ny * LIGHT.y + nz * LIGHT.z)) / l));
      }
    }
  });
  const looks = meshes.map((m) => { const { name } = m.material as { name: string }, def = GEAR_MATERIALS[name] ?? HARVEST_MATERIALS[name]; return { color: rgb(String(def?.color ?? '#b8c6e4')), core: rgb(String(def?.core ?? def?.color ?? '#ffffff')), glow: def?.glow ?? 0 }; });
  const out: Drawing = { cols, rows, glyphs: new Uint8Array(cols * rows), ink: [], tone: [] }, edge = new Float32Array(sampleCount), none: Rgb = [0, 0, 0];
  const other = (x: number, y: number, at: number) => x < 0 || y < 0 || x >= W || y >= H || owner[y * W + x]! < 0 || owner[y * W + x] !== owner[at] || deep[at]! - deep[y * W + x]! > 0.09;
  // A linha 0 da folha é a de cima, e a das amostras, a de baixo.
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
    const at = row * cols + col;
    let inside = 0, bright = 0, line = 0, color: Rgb = none;
    for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) {
      const x = col * sx + i, y = (rows - 1 - row) * sy + j, k = y * W + x, id = owner[k]!;
      edge[j * sx + i] = 0;
      if (id < 0) continue;
      const { color: own, core, glow } = looks[id]!, l = clamp(light[k]! + 0.3 * glow), c = mix(mix(none, own, 0.35 + 0.65 * l), core, clamp((l - 0.72) * 1.9));
      inside++; bright += l; color = [color[0] + c[0], color[1] + c[1], color[2] + c[2]];
      if (other(x - 1, y, k) || other(x + 1, y, k) || other(x, y - 1, k) || other(x, y + 1, k)) line += edge[j * sx + i] = 1;
    }
    out.ink[at] = out.tone[at] = none;
    if (inside < sampleCount * 0.16) continue;
    color = [color[0] / inside, color[1] / inside, color[2] / inside]; bright /= inside;
    out.tone[at] = inside > sampleCount * 0.4 ? mix(none, color, 0.42) : none;
    if (line > sampleCount * 0.12 && line < sampleCount * 0.75) {
      const mean = line / sampleCount;
      let best = -Infinity;
      for (const g of LINES) { let dot = 0; for (let k = 0; k < sampleCount; k++) dot += (edge[k]! - mean) * shapes[g * sampleCount + k]!; if (dot > best) { best = dot; out.glyphs[at] = g; } }
      out.ink[at] = mix(color, [1, 1, 1], 0.28);
    } else { out.glyphs[at] = glyph(RAMP[Math.round(clamp(bright) * (RAMP.length - 1))]!); out.ink[at] = mix(color, [1, 1, 1], 0.08); }
  }
  return out;
}

/** Os desenhos prontos, um por coisa. Mudou o tamanho da tela, são refeitos. */
export class Icons {
  private readonly made = new Map<Art, HTMLCanvasElement>();
  private atlas: GlyphAtlas | null = null;
  private u = 0;
  /** `side`: o lado do espaço, em `rem`. */
  of(id: Art, side: number, rem: number, ratio: number): HTMLCanvasElement {
    const u = rem * ratio;
    if (u !== this.u || !this.atlas) { this.u = u; this.made.clear(); this.atlas = new GlyphAtlas({ cellWidth: Math.max(3, Math.round(CELL.w * u)), cellHeight: Math.max(5, Math.round(CELL.h * u)), samplesX: 4, samplesY: 6, weight: 'heavy' }); }
    let canvas = this.made.get(id);
    if (canvas) return canvas;
    const { cellWidth, cellHeight } = this.atlas, cols = Math.floor((side * u) / cellWidth), rows = Math.floor((side * u) / cellHeight), d = sketch(gear(id), this.atlas, cols, rows), cells = new Cells(this.atlas, 'desenho');
    cells.resize(cols * cellWidth, rows * cellHeight, ratio);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const at = y * cols + x; if (!d.glyphs[at]) continue; if (d.tone[at]!.some((v) => v > 0)) cells.tone(x, y, d.tone[at]!, 0.94); cells.ink(x, y, d.glyphs[at]!, d.ink[at]!); }
    cells.flush();
    this.made.set(id, (canvas = cells.canvas));
    return canvas;
  }
}
