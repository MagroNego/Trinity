/** Roda no navegador, chamado por gpu.test.ts. Cada função devolve números; quem julga é o teste. */
import { BoxGeometry, DataTexture, FloatType, Mesh, MeshBasicMaterial, NearestFilter, RGBAFormat, UnsignedByteType, WebGLRenderer, WebGLRenderTarget } from 'three';
import { CELL_OPTIONS, createStage1 } from '../../src/demo/stage1';
import { AsciiEngine } from '../../src/engine';
import { CHARSET, CONTOUR_GLYPHS, GlyphAtlas } from '../../src/engine/atlas/glyph-atlas';
import { MODE } from '../../src/engine/ascii/params';
import { createSelectPass } from '../../src/engine/ascii/select-pass';
import { MaterialLibrary } from '../../src/engine/materials/library';
import { type CellResult, EMPTY_CELL, type Sample, selectGlyph } from '../select-reference';

function random(seed: number) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}

/** Sorteia células de vários tipos, roda no shader e na CPU e conta divergências. */
function parity(samplesX: number, samplesY: number, cellWidth: number, cellHeight: number, seed: number) {
  const r = random(seed), W = 64, H = 48, OX = -37, OY = 1201;
  const atlas = new GlyphAtlas({ cellWidth, cellHeight, samplesX, samplesY });
  const lib = new MaterialLibrary();
  lib.define('a', { glyphs: '8@%&#0S$B9653ZXox=+:;', color: '#fff', variety: 0.9 });
  lib.define('b', { glyphs: ' .`:~"+*=x', color: '#fff', gamma: 2.6, variety: 1, contour: 0 });
  lib.define('c', { glyphs: '@8%&WRX5Zaeoxs=+:', color: '#fff', variety: 0.35, crease: 0.3 });
  const w = W * samplesX, h = H * samplesY;
  const color = new Float32Array(w * h * 4), nd = new Float32Array(w * h * 4), id = new Uint8Array(w * h * 4), edge = new Uint8Array(w * h * 4);
  const history = new Uint8Array(W * H * 4);
  const cells: { samples: (Sample | null)[]; prev: CellResult }[] = [];
  for (let cy = 0; cy < H; cy++) for (let cx = 0; cx < W; cx++) {
    const samples: (Sample | null)[] = [];
    const base = r() ** 2, gx = (r() - 0.5) * base, gy = (r() - 0.5) * base, noise = r() * 0.1;
    const split = r() < 0.4 ? r() * samplesX : 99, tilt = (r() - 0.5) * 1.5, hole = r() < 0.45;
    const ma = Math.floor(r() * 3), mb = Math.floor(r() * 3), oa = 1 + Math.floor(r() * 200), ob = 1 + Math.floor(r() * 200);
    const lineKind = r();
    for (let i = 0; i < samplesX * samplesY; i++) {
      const x = i % samplesX, y = Math.floor(i / samplesX), right = x + tilt * y > split;
      const g = Math.max(0, base + gx * (x / samplesX - 0.5) + gy * (y / samplesY - 0.5) + noise * r());
      const at = (cy * samplesY + y) * w + cx * samplesX + x;
      if (right && hole) { samples.push(null); continue; }
      const s: Sample = {
        // fround: o shader lê a mesma cor em 32 bits.
        color: [Math.fround(g), Math.fround(g * 0.8), Math.fround(g * 0.5)],
        material: right ? mb : ma, object: right ? ob : oa, depth: Math.fround(right ? 20 + r() : 10 + r()),
        silhouette: lineKind < 0.45 && Math.abs(x + tilt * y - split) < 0.7,
        crease: lineKind > 0.7 && Math.abs(y - samplesY / 2 + tilt * x) < 0.6,
      };
      samples.push(s);
      color.set([...s.color, 1], at * 4);
      nd.set([0, 0, 1, s.depth], at * 4);
      id.set([s.material, s.object & 255, s.object >> 8, 255], at * 4);
      edge.set([s.silhouette ? 255 : 0, s.crease ? 255 : 0, 0, 0], at * 4);
    }
    let prev = EMPTY_CELL;
    if (r() < 0.6) {
      const object = r() < 0.8 ? oa : 77;
      prev = { glyph: Math.floor(r() * CHARSET.length), mode: 1 + Math.floor(r() * 2), key: ma + object * 256 };
      history.set([prev.glyph, prev.mode, prev.key & 255, prev.key >> 8], (cy * W + cx) * 4);
    }
    cells.push({ samples, prev });
  }
  const tex = (data: Float32Array | Uint8Array, tw: number, th: number) => {
    const t = new DataTexture(data, tw, th, RGBAFormat, data instanceof Float32Array ? FloatType : UnsignedByteType);
    t.minFilter = t.magFilter = NearestFilter;
    t.needsUpdate = true;
    return t;
  };
  const renderer = new WebGLRenderer();
  renderer.autoClear = false;
  const pass = createSelectPass(atlas), u = pass.uniforms;
  u.tColor.value = tex(color, w, h);
  u.tNormalDepth.value = tex(nd, w, h);
  u.tId.value = tex(id, w, h);
  u.tEdge.value = tex(edge, w, h);
  u.tHistory.value = tex(history, W, H);
  u.tMaterials.value = lib.toTexture(atlas);
  u.uHistoryValid.value = true;
  u.uWorldCell.value.set(OX, OY);
  const target = new WebGLRenderTarget(W, H, { count: 2, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false });
  target.textures[1]!.type = FloatType;
  pass.render(renderer, target);
  const out = new Uint8Array(W * H * 4);
  renderer.readRenderTargetPixels(target, 0, 0, W, H, out, undefined, 0);
  const modes = [0, 0, 0], different: unknown[] = [];
  let kept = 0;
  cells.forEach((c, i) => {
    const e = selectGlyph(c.samples, { x: (i % W) + OX, y: Math.floor(i / W) + OY }, c.prev, atlas, lib.all);
    modes[e.mode]!++;
    if (e.mode && e.glyph === c.prev.glyph && e.key === c.prev.key) kept++;
    const g = [out[i * 4], out[i * 4 + 1]];
    if (g[0] !== e.glyph || g[1] !== e.mode) different.push({ i, cpu: [CHARSET[e.glyph], e.mode], gpu: [CHARSET[g[0]!], g[1]], prev: c.prev });
  });
  renderer.dispose();
  return { cells: cells.length, modes, kept, different: different.length, examples: different.slice(0, 5) };
}

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const stage = await createStage1(canvas, 1920, 1080, CELL_OPTIONS[1]!.cell);

function readCells(engine: AsciiEngine) {
  return Object.fromEntries(Object.entries(engine.layers).map(([name, l]) => {
    const glyph = new Uint8Array(l.cols * l.rows * 4), ink = new Uint16Array(l.cols * l.rows * 4);
    engine.renderer.readRenderTargetPixels(l.target, 0, 0, l.cols, l.rows, glyph, undefined, 0);
    engine.renderer.readRenderTargetPixels(l.target, 0, 0, l.cols, l.rows, ink, undefined, 1);
    return [name, { glyph, ink, cols: l.cols, rows: l.rows, atlas: l.atlas }];
  })) as Record<'scenery' | 'character', { glyph: Uint8Array; ink: Uint16Array; cols: number; rows: number; atlas: GlyphAtlas }>;
}
function readCanvas(engine: AsciiEngine) {
  const gl = engine.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
  const px = new Uint8Array(w * h * 4);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
  return { px, w, h };
}
const half = (x: number) => { const e = (x >> 10) & 31, f = x & 1023; return (x & 0x8000 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + f / 1024) : 2 ** -14 * (f / 1024)); };

/**
 * Refaz a imagem só com índice do glifo, cor e atlas e compara com o canvas. Se algum pixel
 * da cena 3D vazasse, ou um glifo saísse cortado, a diferença apareceria aqui.
 */
function reconstruct(size: string, t: number, hidden: boolean) {
  const { engine } = stage;
  engine.setCell(CELL_OPTIONS.find((o) => o.key === size)!.cell);
  stage.hideBehindTree(hidden);
  stage.walkCamera(t);
  engine.render();
  const image = readCanvas(engine), cells = readCells(engine);
  const { cellWidth: cw, cellHeight: ch } = engine.layers.scenery.options;
  const frame = engine.camera.align(image.w, image.h, cw, ch);
  const bg = [0x07, 0x08, 0x0b].map((v) => v / 255);
  let maxDiff = 0, actorPixels = 0;
  const wrong = { contourInVolume: 0, volumeInContour: 0 };
  for (const c of Object.values(cells)) for (let i = 0; i < c.cols * c.rows; i++) {
    const contour = CONTOUR_GLYPHS.includes(CHARSET[c.glyph[i * 4]!]!), mode = c.glyph[i * 4 + 1];
    if (mode === MODE.volume && contour) wrong.contourInVolume++;
    if (mode === MODE.contour && !contour) wrong.volumeInContour++;
  }
  for (let y = 0; y < image.h; y++) for (let x = 0; x < image.w; x++) {
    const px = x + frame.x.offset, py = y + frame.y.offset;
    const cx = Math.floor(px / cw), cy = Math.floor(py / ch);
    const a = cells.character;
    let actor = false;
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) actor ||= a.glyph[((cy * 2 + j) * a.cols + cx * 2 + i) * 4 + 1]! > 0;
    const layer = actor ? a : cells.scenery, w = actor ? cw / 2 : cw, h = actor ? ch / 2 : ch;
    const at = (Math.floor(py / h) * layer.cols + Math.floor(px / w)) * 4;
    const ink = layer.atlas.bitmapOf(layer.glyph[at]!)[(py % h) * w + (px % w)]! / 255;
    if (actor) actorPixels++;
    for (let k = 0; k < 3; k++) {
      const expected = 255 * (bg[k]! * (1 - ink) + half(layer.ink[at + k]!) * ink);
      maxDiff = Math.max(maxDiff, Math.abs(expected - image.px[(y * image.w + x) * 4 + k]!));
    }
  }
  return { maxDiff, actorPixels, ...wrong };
}

/** Move a câmera N pixels exatos e confere se a imagem nova é a antiga deslocada. */
function pan(size: string, moves: [number, number][]) {
  const { engine } = stage, { camera } = engine;
  engine.setCell(CELL_OPTIONS.find((o) => o.key === size)!.cell);
  stage.hideBehindTree(false);
  stage.walkCamera(0);
  engine.render();
  let before = readCanvas(engine), worst = 1;
  const yaw = camera.yaw, pitch = camera.pitch;
  const start = camera.target.clone();
  for (const [dx, dy] of moves) {
    const s = 1 / camera.pixelsPerUnit;
    camera.target.x += (Math.cos(yaw) * dx - Math.sin(yaw) * Math.sin(pitch) * dy) * s;
    camera.target.y += Math.cos(pitch) * dy * s;
    camera.target.z += (-Math.sin(yaw) * dx - Math.cos(yaw) * Math.sin(pitch) * dy) * s;
    engine.render();
    const now = readCanvas(engine);
    let same = 0, total = 0;
    for (let y = Math.max(0, -dy); y < Math.min(now.h, now.h - dy); y++) for (let x = Math.max(0, -dx); x < Math.min(now.w, now.w - dx); x++) {
      const a = (y * now.w + x) * 4, b = ((y + dy) * now.w + x + dx) * 4;
      total++;
      if (Math.abs(now.px[a]! - before.px[b]!) + Math.abs(now.px[a + 1]! - before.px[b + 1]!) + Math.abs(now.px[a + 2]! - before.px[b + 2]!) <= 3) same++;
    }
    worst = Math.min(worst, same / total);
    before = now;
  }
  camera.target.copy(start);
  return worst;
}

/**
 * As duas defesas da oclusão, separadas: amostras do personagem atrás do cenário (passe de
 * cena) e células dele por cima de uma célula de cenário que está na frente (passe ASCII).
 */
function occlusionLeaks(engine: AsciiEngine) {
  const { scenery, character } = engine.layers;
  const read = (l: typeof scenery) => {
    const t = l.gbuffer.target, data = new Float32Array(t.width * t.height * 4);
    engine.renderer.readRenderTargetPixels(t, 0, 0, t.width, t.height, data, undefined, 1);
    return { data, w: t.width, h: t.height };
  };
  const back = read(scenery), front = read(character), scale = character.samplesToParent(scenery);
  let samples = 0;
  for (let y = 0; y < front.h; y++) for (let x = 0; x < front.w; x++) {
    const mine = front.data[(y * front.w + x) * 4 + 3]!;
    const wall = back.data[(Math.floor((y + 0.5) * scale.y) * back.w + Math.floor((x + 0.5) * scale.x)) * 4 + 3]!;
    if (mine > 0 && wall > 0 && wall < mine - 0.1) samples++;
  }
  const c = readCells(engine);
  let cells = 0;
  for (let y = 0; y < c.character.rows; y++) for (let x = 0; x < c.character.cols; x++) {
    const i = (y * c.character.cols + x) * 4, j = (Math.floor(y / 2) * c.scenery.cols + Math.floor(x / 2)) * 4;
    if (c.character.glyph[i + 1] && c.scenery.glyph[j + 1] && half(c.scenery.ink[j + 3]!) < half(c.character.ink[i + 3]!) - 0.6) cells++;
  }
  return { leakedSamples: samples, leakedCells: cells };
}

/** Caixa grande na frente e depois atrás de um personagem: conta células visíveis dele. */
function occlusion() {
  const engine = new AsciiEngine({ canvas: document.createElement('canvas'), width: 480, height: 320, cell: { width: 12, height: 20 } });
  engine.materials.define('a', { glyphs: '@#+.', color: '#fff' });
  const actor = engine.add(new Mesh(new BoxGeometry(0.5, 1, 0.5), new MeshBasicMaterial()), { layer: 'character', material: 'a' });
  const wall = engine.add(new Mesh(new BoxGeometry(1, 3, 3), new MeshBasicMaterial()), { material: 'a' });
  wall.rotation.y = -Math.PI / 4;
  const count = () => {
    engine.render();
    const c = readCells(engine).character;
    let n = 0;
    for (let i = 0; i < c.cols * c.rows; i++) if (c.glyph[i * 4 + 1]) n++;
    return n;
  };
  // Na isometria, a linha de visão é a diagonal (1, 1, 1); a parede anda por ela.
  const move = (d: number) => wall.position.set(d, d, d);
  wall.visible = false;
  const alone = count();
  wall.visible = true;
  move(2);
  const behindWall = count();
  move(-2);
  const inFrontOfWall = count();
  // Metade tapada: a parede cobre só a parte direita da tela.
  wall.position.set(2 + 1.06, 2, 2 - 1.06);
  const half_ = count();
  // Várias posições: a quina da parede precisa cair também no meio de uma célula.
  const leaks = { leakedSamples: 0, leakedCells: 0 };
  for (let k = 0; k < 10; k++) {
    wall.position.x += 0.009;
    wall.position.z -= 0.009;
    engine.render();
    const l = occlusionLeaks(engine);
    leaks.leakedSamples += l.leakedSamples;
    leaks.leakedCells += l.leakedCells;
  }
  actor.visible = false;
  const hidden = count();
  engine.dispose();
  return { alone, behindWall, inFrontOfWall, half: half_, hidden, ...leaks };
}

declare global { interface Window { gpuTests: Record<string, (...a: never[]) => unknown>; gpuReady: boolean } }
window.gpuTests = { parity, reconstruct, pan, occlusion };
window.gpuReady = true;
