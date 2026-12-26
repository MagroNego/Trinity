/** Cenas pequenas e conhecidas para conferir luz, sombra e clima contra a conta feita à mão. */
import { BoxGeometry, BufferAttribute, Color, DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial, PlaneGeometry, PointLight, Vector3 } from 'three';
import { AsciiEngine, MAX_POINT } from '../../src/engine';
import { CHARSET } from '../../src/engine/atlas/glyph-atlas';
import { LooseGlyphs } from '../../src/engine/scene/loose-glyphs';
import { half, readCanvas, readCells } from './cells';

const CELL = { width: 12, height: 20 };

export function world(width = 480, height = 320, cell = CELL, ppu = 80) {
  const engine = new AsciiEngine({ canvas: document.createElement('canvas'), width, height, cell });
  engine.camera.pixelsPerUnit = ppu;
  engine.materials.define('chao', { glyphs: ' .:+*#', color: '#fff', contour: 0 });
  engine.materials.define('bloco', { glyphs: ' .:+*#', color: '#fff' });
  engine.materials.define('agua', { glyphs: ' .:~=*', color: '#fff', water: {} });
  const plane = (material: string) => engine.add(new Mesh(new PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new MeshBasicMaterial()), { material, castShadow: false });
  const box = (x: number, y: number, z: number) => engine.add(new Mesh(new BoxGeometry(x, y, z), new MeshBasicMaterial()), { material: 'bloco' });
  return { engine, plane, box };
}

/** Todas as amostras do passe de cena do cenário: ponto no mundo e cor iluminada. */
export function samples(engine: AsciiEngine) {
  const { target } = engine.layers.scenery.gbuffer, { width: w, height: h } = target, { renderer, camera } = engine;
  const color = new Uint16Array(w * h * 4), nd = new Float32Array(w * h * 4);
  renderer.readRenderTargetPixels(target, 0, 0, w, h, color, undefined, 0);
  renderer.readRenderTargetPixels(target, 0, 0, w, h, nd, undefined, 1);
  // O último quadro deixou a câmera na grade do personagem; aqui ela volta para a do cenário.
  const gl = renderer.getContext();
  camera.align(gl.drawingBufferWidth, gl.drawingBufferHeight, CELL.width, CELL.height);
  const cam = camera.object, forward = new Vector3(0, 0, -1).applyQuaternion(cam.quaternion), out = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, depth = nd[i + 3]!;
    if (!depth) continue;
    const p = new Vector3(((x + 0.5) / w) * 2 - 1, ((y + 0.5) / h) * 2 - 1, 0).unproject(cam);
    p.addScaledVector(forward, depth - p.clone().sub(cam.position).dot(forward));
    out.push({ p, light: half(color[i]!), rgb: [0, 1, 2].map((k) => half(color[i + k]!)) });
  }
  return out;
}

/** Sombra de um bloco no chão contra a conta exata: a reta do ponto até a luz cruza o bloco? */
export function shadow(angle: number) {
  const { engine, plane, box } = world();
  plane('chao');
  const size = new Vector3(0.8, 1.1, 0.6), block = box(size.x, size.y, size.z);
  block.position.set(0.1, size.y / 2, -0.2);
  const sun = new DirectionalLight('#fff', 1);
  sun.position.set(Math.cos(angle) * 3, 4, Math.sin(angle) * 3);
  sun.castShadow = true;
  engine.scene.add(sun);
  const dir = sun.position.clone().normalize(), low = block.position.clone().addScaledVector(size, -0.5), high = low.clone().add(size);
  const covered = (p: Vector3, grow: number) => {
    let near = 0, far = Infinity;
    for (const k of ['x', 'y', 'z'] as const) {
      const a = (low[k] - grow - p[k]) / dir[k], b = (high[k] + grow - p[k]) / dir[k];
      near = Math.max(near, Math.min(a, b));
      far = Math.min(far, Math.max(a, b));
    }
    return near < far;
  };
  // Chão de verdade, sem o pé das faces do bloco.
  const ground = (p: Vector3) => p.y < 0.01 && (p.x < low.x - 0.01 || p.x > high.x + 0.01 || p.z < low.z - 0.01 || p.z > high.z + 0.01);
  const r = { inShadow: 0, inSun: 0, wrong: 0, faceSamples: 0, faceWrong: 0 };
  for (let k = 0; k < 6; k++) {
    engine.camera.target.set(k * 0.137, 0, k * -0.091);
    engine.render();
    for (const { p, light } of samples(engine)) {
      if (ground(p)) {
        // Perto da borda a sombra é suave e o mapa tem resolução finita: uma faixa de 3 cm não conta.
        const inside = covered(p, -0.03), outside = !covered(p, 0.03);
        if (inside) r.inShadow++; else if (outside) r.inSun++; else continue;
        if (Math.abs(light - (inside ? 0 : dir.y)) > 0.02) r.wrong++;
      } else if (p.y > 0.05) {
        // Faces do bloco viradas para a luz: nenhuma mancha de sombra nelas mesmas.
        const n = (['x', 'y', 'z'] as const).map((a) => ({ a, d: Math.abs(p[a] - high[a]) })).sort((x, y) => x.d - y.d)[0]!;
        if (n.d > 0.005) continue;
        r.faceSamples++;
        if (Math.abs(light - Math.max(0, dir[n.a])) > 0.02) r.faceWrong++;
      }
    }
  }
  sun.castShadow = false;
  engine.camera.target.set(0, 0, 0);
  engine.render();
  const off = samples(engine).filter((s) => ground(s.p) && Math.abs(s.light - dir.y) > 0.02).length;
  engine.dispose();
  return { ...r, darkWithoutShadow: off };
}

/** Uma luz pontual sobre o chão: cor contra a fórmula do Three.js, e nada além do alcance. */
export function pointLight() {
  const { engine, plane } = world();
  plane('chao');
  const lamp = new PointLight('#fff', 2, 1.6, 1.4);
  lamp.position.set(0.2, 0.5, -0.1);
  engine.scene.add(lamp);
  engine.render();
  let worst = 0, lit = 0, beyond = 0, leaked = 0;
  for (const { p, light } of samples(engine)) {
    const d = p.distanceTo(lamp.position);
    if (d >= lamp.distance) { beyond++; if (light > 0) leaked++; continue; }
    const window_ = Math.max(0, 1 - (d / lamp.distance) ** 4) ** 2;
    const expected = lamp.intensity * (lamp.position.y / d) * Math.max(0, 1 / Math.max(d ** lamp.decay, 0.01)) * window_;
    lit++;
    worst = Math.max(worst, Math.abs(light - expected) / 2);
  }
  // A luz pontual que passa do limite não ilumina e avisa uma vez.
  const warnings: string[] = [], warn = console.warn;
  console.warn = (m: string) => void warnings.push(String(m));
  lamp.intensity = 0.0001;
  for (let i = 0; i < MAX_POINT; i++) { const l = new PointLight('#fff', i === MAX_POINT - 1 ? 50 : 0.0001, 0, 1); l.position.set(0, 1, 0); engine.scene.add(l); }
  engine.render();
  engine.render();
  console.warn = warn;
  const tooBright = samples(engine).filter((s) => s.light > 0.1).length;
  engine.dispose();
  return { worst, lit, beyond, leaked, warnings: warnings.length, tooBright };
}

/** Neblina uniforme sobre um bloco alto: cor contra a conta, mais fraca no alto; e bancos ao vento. */
export function fog() {
  const { engine, plane, box } = world();
  plane('chao');
  box(0.6, 3, 0.6).position.y = 1.5;
  const sun = new DirectionalLight('#fff', 1);
  sun.position.set(0, 1, 0);
  engine.scene.add(sun);
  engine.weather.fog.color.set(new Color(0.5, 0.5, 0.5));
  engine.render();
  const clear = samples(engine);
  Object.assign(engine.weather.fog, { density: 1.2, height: 0.5, patches: 0 });
  engine.render();
  const foggy = samples(engine), climb = Math.sin(engine.camera.pitch);
  let worst = 0;
  const cover = { low: [0, 0], high: [0, 0] };
  foggy.forEach((s, i) => {
    const expected = Math.exp((-1.2 * 0.5 * Math.exp(-Math.max(0, s.p.y) / 0.5)) / climb), haze = 0.5 * 0.35;
    worst = Math.max(worst, Math.abs(s.light - (haze + (clear[i]!.light - haze) * expected)));
    const zone = s.p.y < 0.2 ? cover.low : s.p.y > 2 ? cover.high : null;
    if (zone) { zone[0]! += 1 - expected; zone[1]!++; }
  });
  // Bancos: mesmo instante, mesma imagem; mais tarde, outra.
  engine.weather.fog.patches = 1;
  const at = (t: number) => { engine.weather.time = t; engine.render(); return samples(engine).map((s) => s.light); };
  const a = at(3), again = at(3), later = at(6), materials = readCells(engine).scenery, id = engine.materials.get('neblina').id;
  const differ = (x: number[], y: number[]) => x.filter((v, i) => Math.abs(v - y[i]!) > 0.01).length / x.length;
  let own = 0, bad = 0;
  for (let i = 0; i < materials.glyph.length; i += 4) if (materials.glyph[i + 1] === 1 && materials.glyph[i + 2] === id) {
    own++;
    if (!engine.materials.get('neblina').glyphs.includes(materials.glyph[i]!)) bad++;
  }
  engine.dispose();
  return { worst, low: cover.low[0]! / cover.low[1]!, high: cover.high[0]! / cover.high[1]!, same: differ(a, again), later: differ(a, later), own, bad };
}

/** Chuva: some sem ela, some atrás do que está na frente e só usa os glifos dela. */
export function rain() {
  const { engine, plane, box } = world(960, 540);
  plane('chao');
  const sun = new DirectionalLight('#fff', 1);
  sun.position.set(0, 1, 0);
  engine.scene.add(sun);
  engine.render();
  const without = readCells(engine).rain ? 1 : 0;
  const at = (t: number, amount = 1) => { engine.weather.time = t; engine.weather.rain.amount = amount; engine.render(); return readCells(engine); };
  const wet = (c: ReturnType<typeof readCells>) => { let n = 0; for (let i = 1; i < c.rain!.glyph.length; i += 4) if (c.rain!.glyph[i]) n++; return n; };
  const a = at(5), total = a.rain!.cols * a.rain!.rows, b = at(5), c = at(5.05), light = wet(at(5, 0.3));
  const differ = (x: Uint8Array, y: Uint8Array) => { let n = 0; for (let i = 0; i < x.length; i += 4) if (x[i] !== y[i]) n++; return n; };
  const allowed = ['chuva', 'respingo'].map((m) => engine.materials.get(m).glyphs);
  const ids = ['chuva', 'respingo'].map((m) => engine.materials.get(m).id), kinds = [0, 0];
  let strange = 0, seconds = 0;
  for (; seconds < 12; seconds++) {
    const { glyph } = at(5 + seconds * 0.37).rain!;
    for (let i = 0; i < glyph.length; i += 4) if (glyph[i + 1]) {
      const k = ids.indexOf(glyph[i + 2]!);
      if (k < 0 || !allowed[k]!.includes(glyph[i]!)) strange++; else kinds[k]!++;
    }
  }
  const sameTime = differ(a.rain!.glyph, b.rain!.glyph), otherTime = differ(a.rain!.glyph, c.rain!.glyph);
  // Abrigo: pequeno, tira um pedaço da chuva; maior que a tela, tira toda.
  const open = wet(at(5)), { shelter } = engine.weather.rain;
  shelter.set(0, 0, 5);
  const some = wet(at(5)) / open;
  shelter.set(0, 0, 500);
  const dry = wet(at(5));
  shelter.set(0, 0, 0);
  // Um paredão entre a câmera e toda a chuva: nenhuma gota sobra.
  const wall = box(30, 30, 0.5);
  wall.rotation.y = Math.PI / 4;
  wall.position.set(15, 15, 15);
  const behind = wet(at(5));
  // De lado, tapa metade: as gotas da outra metade continuam.
  wall.position.set(15 + 10.7, 15, 15 - 10.7);
  const halfHidden = wet(at(5));
  // Pilar no meio da chuva: há gotas na frente e atrás, e nenhuma de trás aparece, nem em amostra
  // nem em célula. As bordas dele precisam estar na tela: é nelas que uma gota de trás sobra.
  wall.visible = false;
  const pillar = box(1.3, 3, 1.3), { scenery } = engine.layers, layer = engine.rainLayer!, mixed = { front: 0, leakedSamples: 0, leakedCells: 0 };
  for (let k = 0; k < 10; k++) {
    pillar.position.set(k * 0.093, 1.5, k * -0.057);
    const c = at(5 + k * 0.21), { width: w, height: h } = layer.gbuffer.target;
    const read = (l: typeof scenery) => { const d = new Float32Array(w * h * 4); engine.renderer.readRenderTargetPixels(l.gbuffer.target, 0, 0, w, h, d, undefined, 1); return d; };
    const drops = read(layer), front = read(scenery);
    for (let i = 3; i < drops.length; i += 4) if (drops[i]! > 0) {
      if (front[i]! > 0 && drops[i]! > front[i]! + 0.06) mixed.leakedSamples++; else mixed.front++;
    }
    for (let i = 0; i < c.rain!.glyph.length; i += 4) {
      if (c.rain!.glyph[i + 1] && c.scenery.glyph[i + 1] && half(c.rain!.ink[i + 3]!) > half(c.scenery.ink[i + 3]!) + 0.3) mixed.leakedCells++;
    }
  }
  engine.dispose();
  return { some, dry, without, share: wet(a) / total, light: light / wet(a), sameTime, otherTime: otherTime / wet(a), strange, kinds, behind, half: halfHidden / wet(a), ...mixed };
}

/** Água: anda com o tempo, para com ele, e a chuva mexe nela. */
export function water() {
  const { engine, plane } = world();
  plane('agua');
  const sun = new DirectionalLight('#fff', 1);
  sun.position.set(1, 3, 1);
  engine.scene.add(sun);
  const at = (t: number, rainAmount = 0) => {
    engine.weather.time = t;
    engine.weather.rain.amount = rainAmount;
    engine.layers.scenery.invalidateHistory();
    engine.render();
    return { light: samples(engine).map((s) => s.light), cells: readCells(engine).scenery };
  };
  // As cristas andam: em tempo curto, a imagem muda muito mais que a deformação lenta sozinha mudaria.
  const a = at(2), b = at(2), c = at(2.5), soon = at(2.1), wet = at(2, 1), set = engine.materials.get('agua').glyphs;
  const differ = (x: number[], y: number[]) => x.filter((v, i) => Math.abs(v - y[i]!) > 0.02).length / x.length;
  let strange = 0;
  const used = new Set<string>();
  for (let i = 0; i < c.cells.glyph.length; i += 4) if (c.cells.glyph[i + 1]) {
    used.add(CHARSET[c.cells.glyph[i]!]!);
    if (!set.includes(c.cells.glyph[i]!)) strange++;
  }
  engine.dispose();
  return { sameTime: differ(a.light, b.light), later: differ(a.light, c.light), soon: a.light.reduce((sum, v, i) => sum + Math.abs(v - soon.light[i]!), 0) / a.light.length, rings: differ(a.light, wet.light), strange, used: used.size };
}

/** Rio (ou queda) descendo na vertical da tela, a uma unidade por segundo. */
export function current(fall: boolean) {
  const { engine } = world(), g = new PlaneGeometry(60, 60).rotateX(-Math.PI / 2), p = g.getAttribute('position'), down = engine.camera.groundDirection(0, -1);
  const flow = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) flow.set([p.getX(i) * down.z - p.getZ(i) * down.x, p.getX(i) * down.x + p.getZ(i) * down.z, 1, 0], i * 4);
  g.setAttribute('flow', new BufferAttribute(flow, 4));
  engine.materials.define('rio', { glyphs: ' .:~=*#', color: fall ? '#ffffff' : '#204060', water: { waves: 0, current: '#40ffc0', fall } });
  engine.add(new Mesh(g, new MeshBasicMaterial()), { material: 'rio', castShadow: false });
  engine.scene.add(new HemisphereLight('#fff', '#fff', 1));
  const at = (t: number) => {
    engine.weather.time = t;
    engine.layers.scenery.invalidateHistory();
    engine.render();
    return { rgb: samples(engine).map((s) => s.rgb), cells: readCells(engine).scenery };
  };
  const { width: w } = engine.layers.scenery.gbuffer.target, set = engine.materials.get('rio').glyphs;
  const a = at(3), again = at(3), rows = a.cells.rows, tall = a.rgb.length / w / rows;
  // Quanto tempo a água leva para descer exatas 4 células: o ponto do chão que fica essa distância abaixo na tela.
  const cell = CELL.height / engine.camera.pixelsPerUnit, seconds = (4 * cell) / Math.sin(Math.asin(1 / Math.sqrt(3)));
  const b = at(3 + seconds), half = at(3 + seconds / 2);
  const differ = (x: number[][], y: number[][], shift = 0) => {
    let bad = 0, n = 0;
    for (let i = 0; i + shift * w < x.length; i++, n++) if (x[i + shift * w]!.some((v, k) => Math.abs(v - y[i]![k]!) > 0.03)) bad++;
    return bad / n;
  };
  let strange = 0;
  const used = new Set<number>();
  for (let i = 0; i < b.cells.glyph.length; i += 4) if (b.cells.glyph[i + 1] === 1) { used.add(b.cells.glyph[i]!); if (!set.includes(b.cells.glyph[i]!)) strange++; }
  const green = a.rgb.filter(([r, g2]) => g2! > r! * 1.5 && g2! > 0.3).length / a.rgb.length, white = a.rgb.filter(([r, g2, b2]) => Math.min(r!, g2!, b2!) > 0.75 * Math.max(r!, g2!, b2!)).length / a.rgb.length;
  engine.dispose();
  return { sameTime: differ(a.rgb, again.rgb), moved: differ(a.rgb, b.rgb), carried: differ(a.rgb, b.rgb, Math.round(4 * tall)), half: differ(a.rgb, half.rgb), strange, used: used.size, green, white };
}

/** Água azul perto de uma lâmpada laranja: de que cor ela fica, sem espelhar nada e espelhando tudo. */
export function waterHue() {
  const { engine, plane } = world(), lamp = new PointLight('#ff8020', 30);
  engine.materials.define('lisa', { glyphs: ' .:~=*', color: '#4060c0', water: { mirror: 0 } });
  engine.materials.define('espelho', { glyphs: ' .:~=*', color: '#4060c0', water: {} });
  lamp.position.set(0, 1.2, 0);
  engine.scene.add(lamp);
  const own = new Color('#4060c0'), out: Record<string, number> = {};
  for (const name of ['lisa', 'espelho']) {
    const water = plane(name);
    engine.layers.scenery.invalidateHistory();
    engine.render();
    // Quanto a proporção entre vermelho e azul se afasta da cor do material, no pior ponto iluminado.
    const lit = samples(engine).filter(({ rgb }) => Math.max(...rgb) > 0.01);
    out[name] = Math.max(...lit.map(({ rgb }) => Math.abs(rgb[0]! / Math.max(1e-4, rgb[2]!) - own.r / own.b)));
    out[`${name}Lit`] = lit.length;
    engine.remove(water);
  }
  engine.dispose();
  return out;
}

/** Um bloco no chão ao sol, com `shade`: quanta tinta têm as letras da sombra, e se o tom continua lá. */
export function shade() {
  const { engine } = world(), look = { glyphs: ' .:+*#', color: '#fff', contour: 0, fill: 0.3 };
  engine.materials.define('chao-liso', { ...look, shade: 1 });
  engine.materials.define('chao-cheio', look);
  const sun = new DirectionalLight('#fff', 1), sky = new HemisphereLight('#8090ff', '#8090ff', 0.4);
  sun.position.set(-3, 4, 1);
  sun.castShadow = true;
  engine.scene.add(sun, sky);
  const out: Record<string, number> = {};
  for (const name of ['chao-liso', 'chao-cheio']) {
    const ground = engine.add(new Mesh(new PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new MeshBasicMaterial()), { material: name, castShadow: false });
    const block = engine.add(new Mesh(new BoxGeometry(1, 1.4, 1), new MeshBasicMaterial()), { material: name });
    block.position.set(0, 0.7, 0);
    engine.layers.scenery.invalidateHistory();
    engine.render();
    const { glyph, ink, cols, rows } = readCells(engine).scenery, count = { shadow: 0, lit: 0, shadowInk: 0, litBlank: 0, shadowTone: 0 };
    for (let i = 0; i < cols * rows; i++) {
      const red = half(ink[i * 4]!), blue = half(ink[i * 4 + 2]!), ratio = blue / Math.max(1e-4, red);
      // A tinta é sRGB. Só com o céu (#8090ff) há 255/128 = 2 vezes mais azul que vermelho; com o sol junto, menos de 1,6.
      const where = ratio > 1.9 ? 'shadow' : ratio < 1.6 ? 'lit' : null;
      if (!where) continue;
      count[where]++;
      if (where === 'lit') { if (glyph[i * 4] === 0) count.litBlank++; continue; }
      count.shadowInk += engine.layers.scenery.atlas.density[glyph[i * 4]!]!;
      if (blue > 0.1) count.shadowTone++;
    }
    for (const [k, v] of Object.entries(count)) out[`${name}:${k}`] = v;
    engine.remove(ground);
    engine.remove(block);
  }
  engine.dispose();
  return out;
}

/** Glifos soltos por cima da imagem das grades: que pixels mudam, para que cor, e atrás do quê eles somem. */
export function loose() {
  const { engine, plane, box } = world(), { camera, scene, weather } = engine;
  plane('chao');
  const block = box(1, 2, 1), sky = new HemisphereLight('#fff', '#fff', 1), tint = [255, 0, 200];
  block.position.set(0, 1, 0);
  scene.add(sky);
  // Cada caminho sobe 30 cm; o conjunto cobre um retângulo de 3 x 1,6 m, de pé, virado para a câmera.
  const STEPS = 11, PATHS = 96, paths = new Float32Array(PATHS * STEPS * 4), right = camera.groundDirection(1, 0);
  for (let i = 0; i < PATHS; i++) for (let k = 0; k < STEPS; k++) {
    const u = ((i % 12) / 11 - 0.5) * 3, y = 0.1 + Math.floor(i / 12) * 0.18 + 0.03 * k;
    paths.set([right.x * u, y, right.z * u, 1], (i * STEPS + k) * 4);
  }
  const swarm = new LooseGlyphs({ count: PATHS, paths, steps: STEPS, period: 2, own: new Float32Array(Array.from({ length: PATHS }, (_, i) => [i, 0, 1]).flat()), glyphs: '8@#', colors: ['rgb(255, 0, 200)'], plate: 0, glow: 0.5, full: 1 });
  const shot = (t = 0.4) => { weather.time = t; engine.render(); return readCanvas(engine).px; };
  const without = shot();
  scene.add(swarm);
  const toward = camera.groundDirection(0, -1);
  /** Quanto da cor do enxame há no pixel, lido no canal em que ela está mais longe do que havia: nos outros o arredondamento pesa. */
  const share = (now: Uint8Array, before: Uint8Array, i: number) => {
    const c = [0, 1, 2].reduce((a, b) => (Math.abs(tint[b]! - before[i + b]!) > Math.abs(tint[a]! - before[i + a]!) ? b : a));
    return (now[i + c]! - before[i + c]!) / (tint[c]! - before[i + c]!);
  };
  /** Pixels que mudaram; e, deles, quantos não são uma mistura do que havia com a cor do enxame. */
  const compare = (now: Uint8Array, before = without) => {
    let changed = 0, foreign = 0, full = 0;
    for (let i = 0; i < now.length; i += 4) {
      if (now[i] === before[i] && now[i + 1] === before[i + 1] && now[i + 2] === before[i + 2]) continue;
      changed++;
      const k = share(now, before, i);
      if (k > 0.95) full++;
      if (k < -0.01 || k > 1.01 || [0, 1, 2].some((c) => Math.abs(before[i + c]! + k * (tint[c]! - before[i + c]!) - now[i + c]!) > 4)) foreign++;
    }
    return { changed, foreign, full };
  };
  swarm.position.copy(toward).multiplyScalar(1.6);
  const ahead = shot(), front = compare(ahead), same = compare(shot(), ahead).changed, moved = compare(shot(0.9), ahead).changed;
  // Atrás do bloco: some quem está tapado, e nenhum pixel do bloco muda além da meia letra que passa da quina.
  swarm.position.copy(toward).multiplyScalar(-1.6);
  const behind = compare(shot()).changed;
  block.visible = false;
  const bare = shot();
  swarm.visible = false;
  const alone = compare(bare, shot()).changed;
  block.visible = swarm.visible = true;
  // Sem luz nenhuma ele ainda se vê, com o brilho mínimo.
  scene.remove(sky);
  swarm.position.copy(toward).multiplyScalar(1.6);
  const dark = shot();
  let brightest = 0;
  for (let i = 0; i < dark.length; i += 4) brightest = Math.max(brightest, dark[i]!);
  scene.add(sky);
  // Fora da tela o enxame nem é desenhado; na beira dela, metade dele ainda é.
  const pass = (engine as unknown as { loosePass: { drawn: number } }).loosePass, across = camera.groundDirection(1, 0), drawnAt = (metres: number) => { swarm.position.copy(across).multiplyScalar(metres); shot(); return pass.drawn; };
  const culled = [drawnAt(0), drawnAt(3), drawnAt(9)];
  // Quem sai da cena não deixa nada.
  scene.remove(swarm);
  swarm.dispose();
  const gone = compare(shot()).changed;
  // Um véu: tinge o fundo com uma mistura só por célula de 6 x 10, e o bloco na frente dele fica como estava.
  const veil = new LooseGlyphs({ count: 1, paths: new Float32Array([0, 0.5, 0, 1, 0, 0.5, 0, 1]), steps: 2, period: 1, own: new Float32Array([0, 0, 1]), glyphs: '.', colors: ['rgb(255, 0, 200)'], glow: 1, veil: [2.4, 1.8], full: 1 });
  scene.add(veil);
  const count = () => {
    const now = shot(), cells = new Map<string, number[]>(), { x: gx, y: gy } = engine.frames.character;
    let tinted = 0, odd = 0;
    for (let i = 0; i < now.length; i += 4) {
      const at = i / 4, x = at % 480, y = Math.floor(at / 480), k = share(now, without, i), key = `${Math.floor((x + gx.offset) / 6)},${Math.floor((y + gy.offset) / 10)}`;
      if (k > 0.02) tinted++;
      cells.set(key, [...(cells.get(key) ?? []), k]);
    }
    for (const ks of cells.values()) if (Math.max(...ks) - Math.min(...ks) > 0.03) odd++;
    return { tinted, odd, foreign: compare(now).foreign };
  };
  veil.position.copy(toward).multiplyScalar(2);
  const veiled = count();
  veil.position.copy(toward).multiplyScalar(-2);
  const hidden = count().tinted;
  engine.dispose();
  return { onScreen: culled[0]!, atEdge: culled[1]!, offScreen: culled[2]!, veil: veiled.tinted, veilOdd: veiled.odd, veilForeign: veiled.foreign, veilBehind: hidden, ...front, same, moved, behind, alone, brightest, gone };
}

/** Um piso miúdo que espelha, deitado sobre um chão grosso claro: quantos pixels o reflexo muda sem nada em cima dele, e com um bloco. */
export function bareMirror() {
  // As medidas são as do jogo: o defeito depende do tamanho da célula e da escala.
  const { engine, plane, box } = world(200, 480, { width: 10, height: 16 }), out: number[] = [], block: number[] = [];
  engine.materials.define('gelo', { glyphs: ' .:+*#', color: '#6f9cc6', contour: 0, mirror: 0.72 });
  engine.fine = (name) => name === 'gelo';
  engine.scene.add(new HemisphereLight('#fff', '#fff', 0.8));
  plane('chao');
  plane('gelo').position.y = 0.012;
  const shot = (reflections: number) => { engine.optics.reflections = reflections; for (const l of ['scenery', 'detail', 'character'] as const) engine.layers[l].invalidateHistory(); engine.render(); return readCanvas(engine).px; };
  const changed = () => { const a = shot(0), b = shot(1); let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i]! - b[i]!) + Math.abs(a[i + 1]! - b[i + 1]!) + Math.abs(a[i + 2]! - b[i + 2]!) > 3) n++; return n; };
  // A câmera sobe de pouco em pouco: o defeito só aparecia em certas linhas da tela, conforme a sobra entre as duas grades.
  const scales = [88, 118, 205, 290];
  for (const ppu of scales) { engine.camera.pixelsPerUnit = ppu; for (let i = 0; i < 6; i++) { engine.camera.target.set(0, i * 0.0113, 0); out.push(changed()); } }
  engine.camera.target.set(0, 0, 0);
  box(0.4, 0.5, 0.4).position.y = 0.25;
  for (const ppu of scales) { engine.camera.pixelsPerUnit = ppu; block.push(changed()); }
  engine.dispose();
  return { bare: Math.max(...out), block: Math.min(...block) };
}
