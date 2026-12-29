/** Roda no navegador, chamado por gpu.test.ts. Cada função devolve números; quem julga é o teste. */
import { LooseGlyphs } from '../../src/engine/scene/loose-glyphs';
import { BoxGeometry, Color, DataTexture, FloatType, Vector2, Mesh, MeshBasicMaterial, NearestFilter, RGBAFormat, UnsignedByteType, WebGLRenderer, WebGLRenderTarget } from 'three';
import { CELL_OPTIONS, createDemoScene, parseMood } from '../../src/demo/scene';
import { REAPER } from '../../src/models/reaper';
import { AsciiEngine } from '../../src/engine';
import { CHARSET, CONTOUR_GLYPHS, GlyphAtlas } from '../../src/engine/atlas/glyph-atlas';
import { keyOf, packId } from '../../src/engine/ascii/ids';
import { MODE } from '../../src/engine/ascii/params';
import { createSelectPass } from '../../src/engine/ascii/select-pass';
import { MaterialLibrary } from '../../src/engine/materials/library';
import { readCanvas, readCells } from './cells';
import { bareMirror, shade, current, loose, waterHue, fog, pointLight, rain, shadow, water } from './weather-harness';
import * as depth from './depth-harness';
import { type CellResult, EMPTY_CELL, type Sample, selectGlyph } from '../select-reference';

function random(seed: number) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}

/** Sorteia células de vários tipos, roda no shader e na CPU e conta divergências. */
function parity(samplesX: number, samplesY: number, cellWidth: number, cellHeight: number, seed: number) {
  const r = random(seed), W = 64, H = 48, OX = -37, OY = 1201;
  const atlas = new GlyphAtlas({ cellWidth, cellHeight, samplesX, samplesY });
  const lib = new MaterialLibrary();
  lib.define('a', { glyphs: '8@%&#0S$B9653ZXox=+:;', color: '#fff', variety: 0.9, pattern: { kind: 'cells', size: [1, 1], grain: 0.6 } });
  lib.define('b', { glyphs: ' .`:~"+*=x', color: '#fff', gamma: 2.6, variety: 1, contour: 0, hold: 0.2 });
  // O terceiro passa do que caberia em 8 bits: o número dele vai repartido em dois canais.
  for (let i = 0; i < 299; i++) lib.define(`resto ${i}`, { glyphs: '#+', color: '#fff' });
  const own3 = [0, 1, 301];
  lib.define('c', { glyphs: '@8%&WRX5Zaeoxs=+:', color: '#fff', variety: 0.35, crease: 0.3, inner: 0.4, shade: 0.8 });
  const w = W * samplesX, h = H * samplesY;
  const color = new Float32Array(w * h * 4), nd = new Float32Array(w * h * 4), id = new Uint8Array(w * h * 4), edge = new Uint8Array(w * h * 4);
  const history = new Uint8Array(W * H * 4);
  const cells: { samples: (Sample | null)[]; prev: CellResult }[] = [];
  for (let cy = 0; cy < H; cy++) for (let cx = 0; cx < W; cx++) {
    const samples: (Sample | null)[] = [];
    const base = r() ** 2, gx = (r() - 0.5) * base, gy = (r() - 0.5) * base, noise = r() * 0.1;
    const split = r() < 0.4 ? r() * samplesX : 99, tilt = (r() - 0.5) * 1.5, hole = r() < 0.45;
    const ma = own3[Math.floor(r() * 3)]!, mb = own3[Math.floor(r() * 3)]!, oa = 1 + Math.floor(r() * 200), ob = 1 + Math.floor(r() * 200);
    const lineKind = r(), own = r() < 0.5, piece = r() < 0.4 ? 1 + Math.floor(r() * 255) : 0, gloom = Math.floor(r() * 5) / 4;
    for (let i = 0; i < samplesX * samplesY; i++) {
      const x = i % samplesX, y = Math.floor(i / samplesX), right = x + tilt * y > split;
      const g = Math.max(0, base + gx * (x / samplesX - 0.5) + gy * (y / samplesY - 0.5) + noise * r());
      const at = (cy * samplesY + y) * w + cx * samplesX + x;
      if (right && hole) { samples.push(null); continue; }
      const s: Sample = {
        // fround: o shader lê a mesma cor em 32 bits.
        color: [Math.fround(g), Math.fround(g * 0.8), Math.fround(g * 0.5)],
        material: right ? mb : ma, object: right ? ob : oa, depth: Math.fround(right ? 20 + r() : 10 + r()),
        silhouette: lineKind < 0.45 && Math.abs(x + tilt * y - split) < 0.7, own,
        crease: lineKind > 0.7 && Math.abs(y - samplesY / 2 + tilt * x) < 0.6,
        piece: right ? 0 : piece,
        unlit: gloom,
      };
      samples.push(s);
      color.set([...s.color, 1 + s.unlit!], at * 4);
      nd.set([0, 0, 1, s.depth], at * 4);
      id.set([...packId(s.material, s.object), s.piece!], at * 4);
      edge.set([s.silhouette ? 255 : 0, s.crease ? 255 : 0, 0, s.own ? 0 : 255], at * 4);
    }
    let prev = EMPTY_CELL;
    if (r() < 0.6) {
      const object = r() < 0.8 ? oa : 77;
      prev = { glyph: Math.floor(r() * CHARSET.length), mode: 1 + Math.floor(r() * 2), key: keyOf(ma, object) };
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
    if (g[0] !== e.glyph || g[1] !== e.mode || (e.mode && out[i * 4 + 2]! + out[i * 4 + 3]! * 256 !== e.key)) different.push({ i, cpu: [CHARSET[e.glyph], e.mode], gpu: [CHARSET[g[0]!], g[1]], prev: c.prev });
  });
  renderer.dispose();
  return { cells: cells.length, modes, kept, different: different.length, examples: different.slice(0, 5) };
}

/** O material da célula: os dois canais em que ele vai repartido. */
const rowAt = (glyph: ArrayLike<number>, at: number) => glyph[at + 2]! + (glyph[at + 3]! & 3) * 256;

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const stage = await createDemoScene(canvas, 1920, 1080);

/**
 * Refaz a imagem só com índice do glifo, cor e atlas e compara com o canvas. Se algum pixel
 * da cena 3D vazasse, ou um glifo saísse cortado, a diferença apareceria aqui.
 */
function reconstruct(size: string, t: number, hidden: boolean, walking = false, mood = 'limpo', body = 0) {
  const { engine } = stage;
  // O tom por baixo das letras de quem é personagem (`body`), só para esta conta.
  for (const [name, def] of Object.entries(REAPER.materials)) engine.materials.retune(name, body ? { ...def, body } : def);
  // Glifo solto não tem célula, e o teste dele é outro: aqui se confere a imagem das grades.
  engine.scene.traverse((o) => { if (o instanceof LooseGlyphs) o.visible = false; });
  stage.setMood(parseMood(mood));
  engine.setCell(CELL_OPTIONS.find((o) => o.key === size)!.cell);
  if (walking) {
    stage.playRoute(t);
    stage.follow(Infinity);
  } else {
    stage.hideBehindRock(hidden);
    stage.walkCamera(t);
  }
  engine.render();
  const image = readCanvas(engine), cells = readCells(engine);
  const { cellWidth: cw, cellHeight: ch } = engine.layers.scenery.options;
  const frame = engine.frames.scenery, own = engine.frames.character, small = engine.frames.detail;
  type Grid = { cells: (typeof cells)['scenery']; at: typeof frame; w: number; h: number };
  const S: Grid = { cells: cells.scenery, at: frame, w: cw, h: ch }, A: Grid = { cells: cells.character, at: own, w: cw / 2, h: ch / 2 };
  const D: Grid | null = cells.detail ? { cells: cells.detail, at: small, w: cw / 2, h: ch / 2 } : null;
  // Células de uma grade tocadas por qualquer pixel de uma célula ocupada da outra.
  const touchedBy = (over: Grid, under: Grid) => {
    const out = new Uint8Array(under.cells.cols * under.cells.rows);
    for (let y = 0; y < over.cells.rows * over.h; y++) for (let x = 0; x < over.cells.cols * over.w; x++) {
      if (!over.cells.glyph[(Math.floor(y / over.h) * over.cells.cols + Math.floor(x / over.w)) * 4 + 1]) continue;
      const sx = Math.floor((x - over.at.x.offset + under.at.x.offset) / under.w), sy = Math.floor((y - over.at.y.offset + under.at.y.offset) / under.h);
      if (sx >= 0 && sy >= 0 && sx < under.cells.cols && sy < under.cells.rows) out[sy * under.cells.cols + sx] = 1;
    }
    return out;
  };
  const byActor = touchedBy(A, S), byDetail = D && touchedBy(D, S), detailByActor = D && touchedBy(A, D);
  // O halo do personagem, uma vez por célula do cenário: escurece a tinta, nunca muda o glifo.
  const mask = new Uint8Array(cells.scenery.cols * cells.scenery.rows * 4);
  engine.renderer.readRenderTargetPixels(engine.mask!, 0, 0, cells.scenery.cols, cells.scenery.rows, mask);
  const bg = [0x07, 0x08, 0x0b].map((v) => v / 255);
  // A chuva troca a célula do cenário quando é mais clara que ela, menos nos contornos.
  let raindrops = 0, overFine = 0;
  const { rain: wet, scenery: dry } = cells, seen = { ...dry, glyph: dry.glyph.slice(), ink: dry.ink.slice() };
  if (wet) for (let i = 0; i < wet.glyph.length; i += 4) {
    const peak = (c: Float32Array) => Math.max(c[i]!, c[i + 1]!, c[i + 2]!);
    if (!wet.glyph[i + 1] || dry.glyph[i + 1] === MODE.contour || peak(wet.ink) <= (dry.glyph[i] ? peak(dry.ink) : 0)) continue;
    raindrops++;
    seen.glyph.set(wet.glyph.subarray(i, i + 4), i);
    seen.ink.set(wet.ink.subarray(i, i + 4), i);
  }
  let ties = 0, filled = 0, bodied = 0, maxDiff = 0, actorPixels = 0, detailPixels = 0, haloPixels = 0;
  const wrong = { contourInVolume: 0, volumeInContour: 0 };
  for (const c of Object.values(cells)) for (let i = 0; i < c.cols * c.rows; i++) {
    const contour = CONTOUR_GLYPHS.includes(CHARSET[c.glyph[i * 4]!]!), mode = c.glyph[i * 4 + 1];
    if (mode === MODE.volume && contour) wrong.contourInVolume++;
    if (mode === MODE.contour && !contour) wrong.volumeInContour++;
  }
  for (let y = 0; y < image.h; y++) for (let x = 0; x < image.w; x++) {
    const cellAt = (g: Grid) => Math.floor((y + g.at.y.offset) / g.h) * g.cells.cols + Math.floor((x + g.at.x.offset) / g.w);
    const place = cellAt(S), actor = byActor[place]!, detail = byDetail?.[place];
    // Personagem primeiro; depois o detalhe que ele não toca; o resto de uma célula tocada é fundo.
    let grid: Grid | null = { ...S, cells: seen };
    if (actor || detail) grid = A.cells.glyph[cellAt(A) * 4 + 1] ? A : D && D.cells.glyph[cellAt(D) * 4 + 1] && !detailByActor![cellAt(D)] ? D : null;
    const layer = (grid ?? S).cells, at = cellAt(grid ?? S) * 4;
    let ink = 0;
    if (grid) ink = layer.atlas.bitmapOf(layer.glyph[at]!)[((y + grid.at.y.offset) % grid.h) * grid.w + ((x + grid.at.x.offset) % grid.w)]! / 255;
    const halo = grid === A ? 1 : 1 - (engine.depth.halo * mask[place * 4 + (grid === D ? 3 : 2)]!) / 255;
    if (halo < 1) haloPixels++;
    if (grid === A) actorPixels++;
    if (grid === D && D) detailPixels++;
    // Por cima da letra fina a chuva passa pixel a pixel: vence onde é mais clara, longe do personagem e fora dos contornos.
    let drop: number[] | null = null;
    if (wet && D && !actor && wet.glyph[place * 4 + 1] && D.cells.glyph[cellAt(D) * 4 + 1] && D.cells.glyph[cellAt(D) * 4 + 1] !== MODE.contour) {
      const color = [0, 1, 2].map((k) => wet.ink[place * 4 + k]!), dot = wet.atlas.bitmapOf(wet.glyph[place * 4]!)[((y + S.at.y.offset) % S.h) * S.w + ((x + S.at.x.offset) % S.w)]! / 255;
      const wetter = dot * Math.max(...color), under = ink * (grid ? Math.max(...[0, 1, 2].map((k) => layer.ink[at + k]! * halo)) : 0);
      // Iguais a menos de um décimo de nível de cor, a placa e esta conta podem arredondar cada uma para um lado: as duas respostas valem.
      if (dot && under && Math.abs(wetter - under) < 0.1 / 255) { ties++; continue; }
      if (wetter > under) { drop = color; ink = dot; overFine++; }
    }
    // O fundo da célula inteira leva uma sombra da cor dela; onde o glifo do cenário sumiu, fica o fundo dele.
    const own = drop ?? (grid && [0, 1, 2].some((k) => layer.ink[at + k]!) ? [0, 1, 2].map((k) => layer.ink[at + k]! * halo) : [0, 1, 2].map((k) => cells.scenery.ink[place * 4 + k]! * (1 - (engine.depth.halo * mask[place * 4 + 2]!) / 255)));
    // Material de fundo cheio: a cor dele enche a célula, mesmo onde o glifo dela sumiu, menos sob o personagem.
    const fine = D && D.cells.glyph[cellAt(D) * 4 + 1] ? D : null, under = (fine ?? S).cells, spot = fine ? cellAt(fine) * 4 : place * 4;
    const fill = grid === A || under.glyph[spot + 1] !== MODE.volume ? 0 : engine.materials.all[rowAt(under.glyph, spot)]!.fill;
    // O tom é a média das quatro células em volta que têm o mesmo material.
    const blend = (g: Grid, material: number) => {
      const at = [(x + g.at.x.offset + 0.5) / g.w - 0.5, (y + g.at.y.offset + 0.5) / g.h - 0.5] as const, low = at.map(Math.floor) as [number, number], sum = [0, 0, 0];
      for (let k = 0; k < 4; k++) {
        const ox = k & 1, oy = k >> 1, cx = Math.min(g.cells.cols - 1, Math.max(0, low[0] + ox)), cy = Math.min(g.cells.rows - 1, Math.max(0, low[1] + oy)), i = (cy * g.cells.cols + cx) * 4;
        if (rowAt(g.cells.glyph, i) !== material || g.cells.glyph[i + 1] !== MODE.volume) continue;
        const w = (ox ? at[0] - low[0] : 1 - at[0] + low[0]) * (oy ? at[1] - low[1] : 1 - at[1] + low[1]);
        const ink = [0, 1, 2].map((c) => g.cells.ink[i + c]!), peak = Math.max(...ink);
        for (let c = 0; c < 3; c++) sum[c]! += ink[c]! * peak * w;
      }
      return sum;
    };
    const solid = grid === A ? engine.materials.all[rowAt(layer.glyph, at)]!.body : 0;
    if (solid) bodied++;
    const ground = solid ? blend(A, rowAt(layer.glyph, at)).map((v, k) => Math.max(own[k]! * engine.wash, v * solid)) : fill ? blend(fine ?? S, rowAt(under.glyph, spot)).map((v) => v * (1 - (engine.depth.halo * mask[place * 4 + (fine ? 3 : 2)]!) / 255) * fill) : own.map((v) => v * engine.wash);
    if (fill) filled++;
    for (let k = 0; k < 3; k++) {
      const expected = 255 * ((bg[k]! + ground[k]!) * (1 - ink) + (drop ? drop[k]! : layer.ink[at + k]! * halo) * ink);
      maxDiff = Math.max(maxDiff, Math.abs(expected - image.px[(y * image.w + x) * 4 + k]!));
    }
  }
  return { ties, filled, bodied, maxDiff, actorPixels, detailPixels, haloPixels, raindrops, overFine, ...wrong };
}

/**
 * Move a câmera N pixels exatos e confere se a imagem nova é a antiga deslocada. A sombra de canto
 * olha os vizinhos; numa faixa junto à borda da tela, do tamanho do alcance dela, parte deles ainda
 * não foi desenhada, então `border` mede só essa faixa e `inside`, o resto.
 */
function pan(size: string, moves: [number, number][], mood = 'limpo') {
  const { engine } = stage, { camera } = engine;
  stage.setMood(parseMood(mood));
  engine.weather.time = 4.2;
  engine.setCell(CELL_OPTIONS.find((o) => o.key === size)!.cell);
  stage.hideBehindRock(false);
  stage.walkCamera(0);
  camera.pixelsPerUnit = 205; // o percurso de outro teste pode ter terminado no poço, com a câmera aberta
  engine.render();
  let before = readCanvas(engine);
  const worst = { inside: 1, border: 1 }, band = Math.ceil(0.34 * camera.pixelsPerUnit) + 26; // mais uma célula da maior grade
  const yaw = camera.yaw, pitch = camera.pitch;
  const start = camera.target.clone();
  for (const [dx, dy] of moves) {
    const s = 1 / camera.pixelsPerUnit;
    camera.target.x += (Math.cos(yaw) * dx - Math.sin(yaw) * Math.sin(pitch) * dy) * s;
    camera.target.y += Math.cos(pitch) * dy * s;
    camera.target.z += (-Math.sin(yaw) * dx - Math.cos(yaw) * Math.sin(pitch) * dy) * s;
    engine.render();
    const now = readCanvas(engine);
    const same = [0, 0], total = [0, 0];
    for (let y = Math.max(0, -dy); y < Math.min(now.h, now.h - dy); y++) for (let x = Math.max(0, -dx); x < Math.min(now.w, now.w - dx); x++) {
      const a = (y * now.w + x) * 4, b = ((y + dy) * now.w + x + dx) * 4;
      const edge = Math.min(x, y, now.w - 1 - x, now.h - 1 - y, x + dx, y + dy, now.w - 1 - x - dx, now.h - 1 - y - dy) < band ? 1 : 0;
      total[edge]!++;
      if (Math.abs(now.px[a]! - before.px[b]!) + Math.abs(now.px[a + 1]! - before.px[b + 1]!) + Math.abs(now.px[a + 2]! - before.px[b + 2]!) <= 3) same[edge]!++;
    }
    worst.inside = Math.min(worst.inside, same[0]! / total[0]!);
    worst.border = Math.min(worst.border, same[1]! / total[1]!);
    before = now;
  }
  camera.target.copy(start);
  return worst;
}

/** A mesma sequência de câmera com e sem revezamento: a maior fração de pixels diferentes num quadro, no miolo da tela e perto da beira. */
function relay(moves: [number, number][], mood = 'limpo') {
  const { engine } = stage, { camera } = engine, before = { ...engine.optics }, start = camera.target.clone();
  stage.setMood(parseMood(mood));
  engine.weather.time = 4.2;
  engine.setCell(CELL_OPTIONS.find((o) => o.key === 'm')!.cell);
  stage.hideBehindRock(false);
  camera.pixelsPerUnit = 205;
  Object.assign(engine.optics, { glow: 0.8, reflections: 1, shafts: 1, halos: 0.6, blur: 0.2, motion: 0, mix: 0 });
  const yaw = camera.yaw, pitch = camera.pitch, s = 1 / camera.pixelsPerUnit, run = (on: boolean) => {
    engine.relay = on;
    engine.layers.scenery.invalidateHistory(); engine.layers.detail.invalidateHistory(); engine.layers.character.invalidateHistory();
    stage.walkCamera(0);
    engine.render();
    return moves.map(([dx, dy]) => {
      camera.target.x += (Math.cos(yaw) * dx - Math.sin(yaw) * Math.sin(pitch) * dy) * s;
      camera.target.y += Math.cos(pitch) * dy * s;
      camera.target.z += (-Math.sin(yaw) * dx - Math.cos(yaw) * Math.sin(pitch) * dy) * s;
      const calls = { world: 0, light: 0 }, { scenery } = engine.layers, old = scenery.scene;
      scenery.scene = (...a) => { calls.world++; return old.apply(scenery, a); };
      engine.render();
      delete (scenery as { scene?: unknown }).scene;
      return { ...readCanvas(engine), world: calls.world };
    });
  };
  const whole = run(false), half = run(true), band = 90;
  engine.relay = false;
  Object.assign(engine.optics, before);
  camera.target.copy(start);
  return half.map((h, n) => {
    const w = whole[n]!, off = [0, 0], total = [0, 0];
    for (let y = 0; y < h.h; y++) for (let x = 0; x < h.w; x++) {
      const a = (y * h.w + x) * 4, edge = Math.min(x, y, h.w - 1 - x, h.h - 1 - y) < band ? 1 : 0;
      total[edge]!++;
      if (Math.abs(h.px[a]! - w.px[a]!) + Math.abs(h.px[a + 1]! - w.px[a + 1]!) + Math.abs(h.px[a + 2]! - w.px[a + 2]!) > 9) off[edge]!++;
    }
    return { world: h.world, inside: off[0]! / total[0]!, border: off[1]! / total[1]! };
  });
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
  const back = read(scenery), front = read(character), scale = new Vector2(), offset = new Vector2();
  const { frames } = engine, shift = { x: frames.scenery.x.offset - frames.character.x.offset, y: frames.scenery.y.offset - frames.character.y.offset };
  character.samplesTo({ layer: scenery, shift }, scale, offset);
  let samples = 0;
  for (let y = 0; y < front.h; y++) for (let x = 0; x < front.w; x++) {
    const mine = front.data[(y * front.w + x) * 4 + 3]!;
    const bx = Math.floor((x + 0.5) * scale.x + offset.x), by = Math.floor((y + 0.5) * scale.y + offset.y);
    if (bx < 0 || by < 0 || bx >= back.w || by >= back.h) continue;
    const wall = back.data[(by * back.w + bx) * 4 + 3]!;
    if (mine > 0 && wall > 0 && wall < mine - 0.1) samples++;
  }
  const c = readCells(engine);
  let cells = 0;
  for (let y = 0; y < c.character.rows; y++) for (let x = 0; x < c.character.cols; x++) {
    const i = (y * c.character.cols + x) * 4;
    if (!c.character.glyph[i + 1]) continue;
    // Os quatro cantos bastam: a célula do personagem é menor que a do cenário.
    const { cellWidth: w, cellHeight: h } = character.options, { cellWidth: W, cellHeight: H } = scenery.options;
    const hidden = [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]].some(([dx, dy]) => {
      const sx = Math.floor((x * w + dx! + shift.x) / W), sy = Math.floor((y * h + dy! + shift.y) / H);
      if (sx < 0 || sy < 0 || sx >= c.scenery.cols || sy >= c.scenery.rows) return false;
      const j = (sy * c.scenery.cols + sx) * 4;
      return c.scenery.glyph[j + 1]! > 0 && c.scenery.ink[j + 3]! < c.character.ink[i + 3]! - 0.3;
    });
    if (hidden) cells++;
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
  // O personagem anda junto, para a grade dele cair em sobras diferentes da grade do cenário.
  const leaks = { leakedSamples: 0, leakedCells: 0 }, shifts = new Set<string>();
  let partly = 0;
  for (let k = 0; k < 24; k++) {
    wall.position.x += 0.009;
    wall.position.z -= 0.009;
    actor.position.set(((k * 7) % 24) * 0.011, 0, ((k * 5) % 24) * -0.007);
    // E a câmera também: parada, o desencontro cairia sempre para o mesmo lado e esconderia erros.
    engine.camera.target.set(((k * 11) % 24) * 0.013, 0, ((k * 5) % 24) * 0.009);
    const seen = count();
    if (seen > alone * 0.15 && seen < alone * 0.95) partly++;
    const { scenery, character } = engine.frames;
    shifts.add(`${scenery.x.offset - character.x.offset},${scenery.y.offset - character.y.offset}`);
    const l = occlusionLeaks(engine);
    leaks.leakedSamples += l.leakedSamples;
    leaks.leakedCells += l.leakedCells;
  }
  actor.visible = false;
  const hidden = count();
  engine.dispose();
  return { alone, behindWall, inFrontOfWall, half: half_, hidden, ...leaks, shifts: shifts.size, partly };
}

/**
 * Personagem em pose fixa sendo empurrado em frações de pixel: conta glifos trocados, casando
 * cada célula com a mesma célula do corpo no quadro anterior.
 */
function glide(anchored: boolean, followed: boolean) {
  const { engine, humanoid, walker } = stage;
  stage.setMood(parseMood('limpo'));
  engine.setCell(CELL_OPTIONS[1]!.cell);
  stage.restart();
  stage.follow(Infinity);
  engine.characterAnchor = anchored ? humanoid : null;
  let before: { glyph: Uint8Array; x: number; y: number } | null = null, changed = 0, seen = 0;
  for (let i = 0; i < 24; i++) {
    humanoid.position.set(0.2 + i * 0.0171, 0, 1.2 + i * 0.0093);
    walker.x = humanoid.position.x;
    walker.z = humanoid.position.z;
    if (followed || !i) stage.follow(Infinity);
    engine.render();
    const now = { glyph: readCells(engine).character.glyph, x: engine.frames.character.x.cell, y: engine.frames.character.y.cell };
    const { cols, rows } = engine.layers.character;
    if (before) for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const px = x + now.x - before.x, py = y + now.y - before.y;
      if (px < 0 || py < 0 || px >= cols || py >= rows) continue;
      const a = (y * cols + x) * 4, b = (py * cols + px) * 4;
      if (!now.glyph[a + 1] && !before.glyph[b + 1]) continue;
      seen++;
      if (now.glyph[a] !== before.glyph[b] || now.glyph[a + 1] !== before.glyph[b + 1]) changed++;
    }
    before = now;
  }
  engine.characterAnchor = humanoid;
  return { changed, seen };
}

declare global { interface Window { gpuTests: Record<string, (...a: never[]) => unknown>; gpuReady: boolean } }
/**
 * Um quadro gerado contra o de verdade daquele instante: ele anda `step` metros por quadro, com a câmera atrás ou parada. `off` é quanto da imagem
 * difere do certo; `stale`, quanto diferiria repetindo o quadro anterior: é a prova de que havia o que andar.
 */
function between(step: [number, number], followed: boolean, mood = 'limpo') {
  const { engine, humanoid, walker } = stage, optics = { ...engine.optics };
  stage.setMood(parseMood(mood));
  engine.setCell(CELL_OPTIONS[1]!.cell);
  stage.restart();
  Object.assign(engine.optics, { glow: 0.8, reflections: 0, shafts: 0, halos: 0.4, blur: 0, motion: 0, mix: 0 });
  engine.generate = true;
  engine.weather.time = 4.2;
  const put = (n: number) => { humanoid.position.set(0.2 + n * step[0], 0, 1.2 + n * step[1]); walker.x = humanoid.position.x; walker.z = humanoid.position.z; if (followed || !n) stage.follow(Infinity); };
  for (const n of [0, 1, 2]) { put(n); engine.render(); }
  const before = readCanvas(engine), home = humanoid.matrixWorld.clone(), look = engine.camera.target.clone();
  let drawn = 0;
  const { scenery } = engine.layers, old = scenery.scene;
  scenery.scene = (...a) => { drawn++; return old.apply(scenery, a); };
  const done = engine.interpose(0.5, 0), made = readCanvas(engine);
  delete (scenery as { scene?: unknown }).scene;
  const back = Math.max(...humanoid.matrixWorld.elements.map((v, i) => Math.abs(v - home.elements[i]!)), engine.camera.target.distanceTo(look));
  put(2.5);
  engine.render();
  const truth = readCanvas(engine), differ = (a: typeof made) => { let n = 0; for (let i = 0; i < a.px.length; i += 4) if (Math.abs(a.px[i]! - truth.px[i]!) + Math.abs(a.px[i + 1]! - truth.px[i + 1]!) + Math.abs(a.px[i + 2]! - truth.px[i + 2]!) > 24) n++; return n / (a.px.length / 4); };
  // Girou ou chegou perto: não há o que deslizar.
  engine.camera.pixelsPerUnit += 3;
  const refused = !engine.interpose(0.5, 0);
  engine.camera.pixelsPerUnit -= 3;
  engine.generate = false;
  const idle = !engine.interpose(0.5, 0);
  Object.assign(engine.optics, optics);
  return { done, drawn, back, refused, idle, off: differ(made), stale: differ(before) };
}

/** Num quadro: quantas malhas foram desenhadas, e quantas vezes uma lista de números foi mandada à placa por fora do bloco de luzes. */
function orders() {
  const { engine } = stage, gl = engine.renderer.getContext() as WebGL2RenderingContext, old = { a: gl.uniform3fv, b: gl.uniform4fv, c: gl.uniform2fv, d: gl.uniform1fv };
  stage.setMood(parseMood('limpo'));
  stage.restart();
  engine.render();
  let lists = 0, draws = 0;
  const count = <T extends unknown[]>(f: (...a: T) => void) => (...a: T) => { if ((a[1] as ArrayLike<number>).length > 4) lists++; f.apply(gl, a); };
  Object.assign(gl, { uniform3fv: count(old.a), uniform4fv: count(old.b), uniform2fv: count(old.c), uniform1fv: count(old.d) });
  const { renderer } = engine, render = renderer.render.bind(renderer);
  renderer.render = (s, c) => { render(s, c); draws += renderer.info.render.calls; };
  engine.render();
  renderer.render = render;
  for (const k of ['uniform3fv', 'uniform4fv', 'uniform2fv', 'uniform1fv']) delete (gl as unknown as Record<string, unknown>)[k];
  return { lists, draws };
}

/** A falha de imagem: um corpo que falha atrás de outro que não. O que muda, e de quem. */
function tear() {
  const engine = new AsciiEngine({ canvas: document.createElement('canvas'), width: 480, height: 320, cell: { width: 12, height: 20 } });
  for (const name of ['chao', 'mau', 'chama', 'bom']) engine.materials.define(name, { glyphs: '@#+.', color: name === 'bom' ? '#8f8' : '#fff', variety: 0 });
  const box = (w: number, h: number, material: string, layer: 'scenery' | 'character', at: readonly [number, number, number]) => { const m = engine.add(new Mesh(new BoxGeometry(w, h, w), new MeshBasicMaterial()), { layer, material }); m.position.set(...at); return m; };
  box(20, 0.1, 'chao', 'scenery', [0, -0.05, 0]);
  const bad = box(0.6, 1.8, 'mau', 'character', [0, 0.9, 0]);
  box(0.2, 0.2, 'chama', 'character', [0.4, 1.4, 0.4]);
  box(0.4, 0.7, 'bom', 'character', [0.9, 0.35, 0.5]);
  engine.characterAnchor = bad;
  engine.camera.target.set(0, 0.9, 0);
  const ids = Object.fromEntries(['mau', 'chama', 'bom'].map((n) => [n, engine.materials.get(n).id])), { character } = engine.layers;
  const cells = () => { const t = character.shown ?? character.target, n = character.cols * character.rows * 4, glyph = new Uint8Array(n), ink = new Float32Array(n); engine.renderer.readRenderTargetPixels(t, 0, 0, character.cols, character.rows, glyph, undefined, 0); engine.renderer.readRenderTargetPixels(t, 0, 0, character.cols, character.rows, ink, undefined, 1); return { glyph, ink }; };
  type Seen = ReturnType<typeof cells>;
  const owner = ({ glyph }: Seen, i: number): string => { if (!glyph[i + 1]) return ''; const id = glyph[i + 2]! + (glyph[i + 3]! & 3) * 256; return Object.keys(ids).find((n) => ids[n] === id) ?? '?'; };
  const differ = (a: { px: Uint8Array }, b: { px: Uint8Array }) => a.px.reduce((n, v, i) => n + Number(v !== b.px[i]), 0);
  for (let i = 0; i < 3; i++) engine.render();
  const plain = readCanvas(engine), before = cells(), spec = { at: bad, tall: 1.8, first: ['mau'], rest: [], amount: 0, spread: 0, smear: 0, reach: 0.4, beat: 1, warm: new Color('#ff2438'), cold: new Color('#46b4ff') };
  engine.tear = spec;
  engine.render();
  const idle = differ(plain, readCanvas(engine));
  let moved = 0, holes = 0, strangers = 0, flame = 0, covered = 0, least = Infinity;
  for (let beat = 0; beat < 12; beat++) {
    Object.assign(spec, { amount: 0.9, smear: 0.8, beat });
    engine.render();
    const now = cells(), n0 = moved;
    for (let i = 0; i < now.glyph.length; i += 4) {
      const was = owner(before, i), is = owner(now, i), same = [0, 1, 2, 3].every((k) => now.glyph[i + k] === before.glyph[i + k]);
      if (was === 'bom') { covered++; if (!same) strangers++; }
      if (was === 'chama' && !same) flame++;
      if (was === '' && is === 'mau') moved++;
      if (was === 'mau' && is === '') holes++;
    }
    least = Math.min(least, moved - n0);
  }
  engine.tear = null;
  engine.render();
  return { idle, moved, holes, strangers, flame, covered, least, after: differ(plain, readCanvas(engine)) };
}

window.gpuTests = { parity, reconstruct, pan, orders, relay, between, occlusion, tear, glide, rain, fog, pointLight, shadow, water, current, loose, shade, waterHue, bareMirror, ...depth };
window.gpuReady = true;
