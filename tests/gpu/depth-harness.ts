/** Sombra das luzes pontuais, sombra de canto, apagamento ao fundo, grade de detalhes e ciclo de vida. */
import {
  BoxGeometry, DirectionalLight, HemisphereLight, IcosahedronGeometry, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry, PointLight, Vector3,
} from 'three';
import { AsciiEngine, MAX_POINT } from '../../src/engine';
import { half, readCanvas, readCells } from './cells';
import { samples, world } from './weather-harness';

const plainBox = (x: number, y: number, z: number) => new Mesh(new BoxGeometry(x, y, z), new MeshBasicMaterial());
const quiet = (engine: AsciiEngine) => Object.assign(engine.depth, { occlusion: 0, fade: 0, haze: 0, halo: 0, rim: 0 });

/** Sombra de um bloco pela lâmpada, contra a conta exata: a reta do ponto até a luz cruza o bloco? */
export function lampShadow(lampX: number, lampY: number, lampZ: number) {
  const { engine, plane, box } = world();
  quiet(engine);
  plane('chao');
  const size = new Vector3(0.5, 0.7, 0.4), block = box(size.x, size.y, size.z);
  block.position.set(0.1, size.y / 2, -0.2);
  const lamp = new PointLight('#fff', 2, 5, 1.4), at = lamp.position.set(lampX, lampY, lampZ);
  lamp.castShadow = true;
  engine.scene.add(lamp);
  const low = block.position.clone().addScaledVector(size, -0.5), high = low.clone().add(size);
  const covered = (p: Vector3, grow: number) => {
    let near = 0, far = 1;
    for (const k of ['x', 'y', 'z'] as const) {
      const d = at[k] - p[k] || 1e-9, a = (low[k] - grow - p[k]) / d, b = (high[k] + grow - p[k]) / d;
      near = Math.max(near, Math.min(a, b));
      far = Math.min(far, Math.max(a, b));
    }
    return near < far;
  };
  const free = (p: Vector3) => {
    const d = p.distanceTo(at), edge = Math.max(0, 1 - (d / lamp.distance) ** 4) ** 2;
    return ((lamp.intensity * at.y) / d / Math.max(d ** lamp.decay, 0.01)) * edge;
  };
  const r = { inShadow: 0, inLight: 0, wrong: 0, faceSamples: 0, faceWrong: 0 };
  for (let k = 0; k < 4; k++) {
    engine.camera.target.set(k * 0.137, 0, k * -0.091);
    engine.render();
    for (const { p, light } of samples(engine)) {
      if (p.y < 0.01 && (p.x < low.x - 0.01 || p.x > high.x + 0.01 || p.z < low.z - 0.01 || p.z > high.z + 0.01)) {
        // Perto da borda a sombra é suave e o mapa tem resolução finita: uma faixa de 4 cm não conta.
        const inside = covered(p, -0.04), outside = !covered(p, 0.04);
        if (inside) r.inShadow++; else if (outside) r.inLight++; else continue;
        if (Math.abs(light - (inside ? 0 : free(p))) > 0.02) r.wrong++;
      } else if (p.y > 0.05) {
        // Faces viradas para a lâmpada: nenhuma mancha de sombra nelas mesmas.
        const n = (['x', 'y', 'z'] as const).map((a) => ({ a, d: Math.abs(p[a] - high[a]) })).sort((x, y) => x.d - y.d)[0]!;
        const facing = at[n.a] - p[n.a];
        if (n.d > 0.005 || facing < 0.15) continue;
        r.faceSamples++;
        const d = p.distanceTo(at), expected = ((lamp.intensity * facing) / d / Math.max(d ** lamp.decay, 0.01)) * Math.max(0, 1 - (d / lamp.distance) ** 4) ** 2;
        if (Math.abs(light - expected) > 0.02 + expected * 0.01) r.faceWrong++;
      }
    }
  }
  engine.dispose();
  return r;
}

/** O mapa só é refeito quando algo ao alcance muda, e então a imagem muda junto. */
export function lampCache() {
  const { engine, plane, box } = world();
  quiet(engine);
  plane('chao');
  const block = box(0.4, 0.6, 0.4), far = box(0.4, 0.6, 0.4);
  block.position.set(0.6, 0.3, 0);
  far.position.set(-9, 0.3, 0);
  const lamps = [new PointLight('#fff', 2, 3, 1.4), new PointLight('#fff', 2, 3, 1.4)];
  lamps[0]!.position.set(0, 1, 0);
  lamps[1]!.position.set(-1.2, 1, 1.2);
  for (const l of lamps) l.castShadow = true;
  engine.scene.add(...lamps);
  const frame = () => { engine.render(); return engine.pointShadows!.redrawn; };
  const dark = (x: number) => { const s = samples(engine).filter(({ p }) => p.y < 0.01 && Math.hypot(p.x - x, p.z) < 0.08); return s.reduce((a, b) => a + b.light, 0) / s.length; };
  const first = frame(), still = frame();
  engine.camera.target.x += 0.05;
  const cameraMoved = frame();
  far.position.x -= 0.1;
  const farMoved = frame(), before = dark(1.05);
  lamps[0]!.intensity = 1.9;
  const flicker = frame();
  block.position.x = -0.6;
  const moved = frame(), after = dark(1.05);
  block.visible = false;
  const hidden = frame();
  lamps[0]!.position.y = 1.1;
  const lampMoved = frame();
  engine.dispose();
  return { first, still, cameraMoved, farMoved, flicker, moved, hidden, lampMoved, before, after };
}

/** Guardar por face não pode mudar a imagem: depois de cada movimento, o mapa guardado e o refeito do zero dão o mesmo quadro. */
export function lampFaces() {
  const { engine, plane, box } = world();
  quiet(engine);
  plane('chao');
  const blocks = [box(0.4, 0.6, 0.4), box(0.3, 0.9, 0.3), box(0.5, 0.3, 0.5)], lamp = new PointLight('#fff', 2, 3, 1.4);
  blocks[1]!.position.set(-0.9, 0.45, 0.5);
  blocks[2]!.position.set(0.3, 0.15, 1.1);
  lamp.position.set(0, 0.8, 0);
  lamp.castShadow = true;
  engine.scene.add(lamp);
  let different = 0, seen = 0, fewest = 6, most = 0;
  const light = () => samples(engine).map((s) => s.light);
  for (let k = 0; k < 14; k++) {
    // O bloco dá a volta na lâmpada: passa de uma face para a outra e pelas quinas do cubo.
    const a = (k / 14) * Math.PI * 2 + 0.1;
    blocks[0]!.position.set(Math.cos(a) * 0.8, 0.3, Math.sin(a) * 0.8);
    engine.render();
    const faces = engine.pointShadows!.redrawnFaces, kept = light();
    if (k) { fewest = Math.min(fewest, faces); most = Math.max(most, faces); }
    engine.pointShadows!.invalidate();
    engine.render();
    const fresh = light();
    fresh.forEach((v, i) => { seen++; if (v !== kept[i]) different++; });
  }
  engine.dispose();
  return { different, seen, fewest, most };
}

/** Mais lâmpadas que o limite: valem as que alcançam a tela e, entre elas, as mais perto do centro. */
export function lampChoice() {
  const { engine, plane } = world();
  quiet(engine);
  plane('chao');
  const warnings: string[] = [], warn = console.warn;
  console.warn = (m: string) => void warnings.push(String(m));
  // Primeiro as de longe: se a engine pegasse as primeiras da lista, o centro ficaria escuro.
  for (let i = 0; i < MAX_POINT * 2; i++) { const l = new PointLight('#fff', 2, 1, 1); l.position.set(40 + i, 0.5, 0); engine.scene.add(l); }
  const lamp = new PointLight('#fff', 2, 1, 1);
  lamp.position.set(0, 0.5, 0);
  engine.scene.add(lamp);
  engine.render();
  const center = () => Math.max(...samples(engine).filter(({ p }) => Math.hypot(p.x, p.z) < 0.2).map((s) => s.light));
  const offscreen = { light: center(), warnings: warnings.length };
  for (let i = 0; i < MAX_POINT; i++) { const l = new PointLight('#fff', 0.01, 1, 1); l.position.set(1.4, 0.5, -1.4 - i * 0.01); engine.scene.children.unshift(l); l.parent = engine.scene; }
  engine.render();
  engine.render();
  console.warn = warn;
  const crowded = { light: center(), warnings: warnings.length };
  engine.dispose();
  return { offscreen, crowded };
}

/** Escurece só onde há canto, e o apagamento muda a tinta sem mudar o glifo. */
export function depthCues() {
  const { engine, plane, box } = world();
  plane('chao');
  const block = box(0.8, 0.8, 0.8);
  block.position.set(0, 0.4, 0);
  engine.scene.add(new HemisphereLight('#fff', '#fff', 0.35));
  const draw = (occlusion: number, fade: number) => {
    Object.assign(engine.depth, { occlusion, fade });
    engine.layers.scenery.invalidateHistory();
    engine.render();
    return readCells(engine).scenery;
  };
  const shadeAt = () => {
    const { edgeTexture: _e, gbuffer } = engine.layers.scenery, target = (engine.layers.scenery as unknown as { edges: Parameters<typeof engine.renderer.readRenderTargetPixels>[0] }).edges;
    const { width: w, height: h } = gbuffer.target, px = new Uint8Array(w * h * 4);
    engine.renderer.readRenderTargetPixels(target, 0, 0, w, h, px);
    const nd = new Float32Array(w * h * 4);
    engine.renderer.readRenderTargetPixels(gbuffer.target, 0, 0, w, h, nd, undefined, 1);
    return { px, nd };
  };
  draw(1, 0);
  const { px } = shadeAt(), points = samples(engine);
  // samples() pula o que é vazio; aqui o chão cobre a tela toda, então os índices batem.
  const mean = (test: (p: Vector3) => boolean) => { let sum = 0, n = 0; points.forEach(({ p }, i) => { if (test(p)) { sum += px[i * 4 + 2]! / 255; n++; } }); return { shade: sum / n, n }; };
  const same = points.length * 4 === px.length;
  // Encostado na frente do bloco (o lado que a câmera vê), e chão aberto longe dele.
  const corner = mean((p) => p.y < 0.01 && p.x > 0.41 && p.x < 0.48 && Math.abs(p.z) < 0.3);
  const open = mean((p) => p.y < 0.01 && p.x > 1.2 && p.z > 0.2);
  const top = mean((p) => p.y > 0.79 && p.x > -0.2 && p.z > -0.2);
  const plain = draw(0, 0), faded = draw(0, 0.8);
  let glyphs = 0, dimmed = 0, brighter = 0, near = 0, nearChanged = 0;
  for (let y = 0; y < plain.rows; y++) for (let x = 0; x < plain.cols; x++) {
    const i = (y * plain.cols + x) * 4, a = half(plain.ink[i]!), b = half(faded.ink[i]!);
    if (plain.glyph[i] !== faded.glyph[i]) glyphs++;
    if (b > a + 1e-3) brighter++;
    if (y > plain.rows * 0.8 && b < a * 0.6) dimmed++;
    if (y < plain.rows * 0.4 && plain.glyph[i + 1]) { near++; if (Math.abs(a - b) > 1e-3) nearChanged++; }
  }
  const topCells = plain.cols * Math.floor(plain.rows * 0.2);
  engine.dispose();
  return { same, corner, open, top, glyphs, brighter, dimmed: dimmed / topCells, near, nearChanged };
}

/** Poste na grade de detalhes e um corpo na de personagem: quem está na frente ganha a célula inteira. */
export function detailGrid() {
  const engine = new AsciiEngine({ canvas: document.createElement('canvas'), width: 480, height: 320, cell: { width: 12, height: 20 } });
  engine.materials.define('a', { glyphs: '@#+.', color: '#fff' });
  engine.scene.add(new HemisphereLight('#fff', '#fff', 1));
  const actor = engine.add(plainBox(0.5, 1, 0.5), { layer: 'character', material: 'a' });
  engine.render();
  const idle = engine.layers.detail.active;
  const post = engine.add(plainBox(0.2, 3, 0.2), { layer: 'detail', material: 'a' }), wall = engine.add(plainBox(1, 4, 4), { material: 'a' });
  wall.rotation.y = -Math.PI / 4;
  wall.visible = false;
  const count = () => { engine.render(); const c = readCells(engine), n = (g?: Uint8Array) => { let k = 0; for (let i = 1; i < (g?.length ?? 0); i += 4) if (g![i]) k++; return k; }; return { actor: n(c.character.glyph), detail: n(c.detail?.glyph), cells: c }; };
  post.visible = false;
  const alone = count().actor;
  post.visible = true;
  // Na isometria, a linha de visão é a diagonal (1, 1, 1).
  const move = (o: Mesh, d: number, side = 0) => o.position.set(d + side, d, d - side);
  let leaks = 0, cut = 0, shifts = new Set<string>();
  const front = { actor: 0, detail: 0 }, back = { actor: 0, detail: 0 };
  for (let k = 0; k < 16; k++) {
    actor.position.set(((k * 7) % 16) * 0.011, 0, ((k * 5) % 16) * -0.009);
    engine.camera.target.set(((k * 11) % 16) * 0.013, 0, ((k * 3) % 16) * 0.009);
    move(post, 1.5);
    const f = count();
    front.actor += f.actor;
    front.detail += f.detail;
    // Nenhuma célula do corpo pode dividir pixel com uma célula do poste que está na frente dela.
    const { detail: D, character: A } = engine.frames, sx = D.x.offset - A.x.offset, sy = D.y.offset - A.y.offset;
    shifts.add(`${sx},${sy}`);
    const a = f.cells.character, d = f.cells.detail!;
    for (let y = 0; y < a.rows; y++) for (let x = 0; x < a.cols; x++) {
      const i = (y * a.cols + x) * 4;
      if (!a.glyph[i + 1]) continue;
      for (const [dx, dy] of [[0, 0], [5, 0], [0, 9], [5, 9]] as const) {
        const cx = Math.floor((x * 6 + dx + sx) / 6), cy = Math.floor((y * 10 + dy + sy) / 10), j = (cy * d.cols + cx) * 4;
        if (cx < 0 || cy < 0 || cx >= d.cols || cy >= d.rows || !d.glyph[j + 1]) continue;
        if (half(d.ink[j + 3]!) < half(a.ink[i + 3]!) - 0.3) leaks++;
      }
    }
    move(post, -1.5);
    const b = count();
    back.actor += b.actor;
    back.detail += b.detail;
  }
  // Parede do cenário na frente do poste: ele some.
  wall.visible = true;
  move(wall, 3);
  move(post, 0);
  const behindWall = count().detail;
  // O poste não troca de glifo quando só a câmera e o personagem andam.
  wall.visible = false;
  move(post, 0, 1);
  let changed = 0, seen = 0, before: { g: Uint8Array; x: number; y: number } | null = null;
  for (let k = 0; k < 20; k++) {
    actor.position.x += 0.017;
    engine.camera.target.x += 0.017;
    const c = count().cells.detail!, f = engine.frames.detail, now = { g: c.glyph, x: f.x.cell, y: f.y.cell };
    if (before) for (let y = 0; y < c.rows; y++) for (let x = 0; x < c.cols; x++) {
      const px = x + now.x - before.x, py = y + now.y - before.y;
      if (px < 0 || py < 0 || px >= c.cols || py >= c.rows) continue;
      const i = (y * c.cols + x) * 4, j = (py * c.cols + px) * 4;
      if (!now.g[i + 1] && !before.g[j + 1]) continue;
      seen++;
      if (now.g[i] !== before.g[j]) changed++;
    }
    before = now;
  }
  post.visible = false;
  engine.render();
  const off = engine.layers.detail.active;
  engine.dispose();
  return { idle, off, alone: alone * 16, front, back, leaks, cut, shifts: shifts.size, behindWall, changed, seen };
}

/** Fogo: sobe com o relógio, para com ele, e o miolo tem outra cor. */
export function fire() {
  const engine = new AsciiEngine({ canvas: document.createElement('canvas'), width: 240, height: 200, cell: { width: 12, height: 20 } });
  engine.camera.pixelsPerUnit = 80;
  engine.materials.define('fogo', { glyphs: '@8&S*+^', color: '#f00', core: '#0f0', glow: 0.5, contour: 0, hold: 0.3, detail: { size: [0.2, 0.3, 0.2], strength: 0.7, flow: [0, 1, 0] } });
  engine.add(new Mesh(new IcosahedronGeometry(1, 5), new MeshBasicMaterial()), { layer: 'detail', material: 'fogo', castShadow: false });
  quiet(engine);
  const at = (t: number) => { engine.weather.time = t; engine.layers.detail.invalidateHistory(); engine.render(); return readCells(engine).detail!; };
  const a = at(1), b = at(1), c = at(1.4), differ = (x: Uint8Array, y: Uint8Array) => { let n = 0, all = 0; for (let i = 0; i < x.length; i += 4) if (x[i + 1]) { all++; if (x[i] !== y[i]) n++; } return n / all; };
  // Meio do disco contra a borda dele: quanto do vermelho e do verde.
  const greenShare = (from: number, to: number) => {
    let g = 0, all = 0;
    for (let y = 0; y < a.rows; y++) for (let x = 0; x < a.cols; x++) {
      const i = (y * a.cols + x) * 4;
      if (!a.glyph[i + 1]) continue;
      const r = Math.hypot((x + 0.5) * 6 - 120 - engine.frames.detail.x.offset, (y + 0.5) * 10 - 100 - engine.frames.detail.y.offset) / 80;
      if (r < from || r > to) continue;
      const red = half(a.ink[i]!), green = half(a.ink[i + 1]!);
      g += green; all += red + green;
    }
    return g / all;
  };
  const r = { still: differ(a.glyph, b.glyph), later: differ(a.glyph, c.glyph), middle: greenShare(0, 0.4), rim: greenShare(0.93, 1.1) };
  engine.dispose();
  return r;
}

/** Entrar, sair e voltar; malha sem material; tamanhos ruins. */
export function lifecycle() {
  const engine = new AsciiEngine({ canvas: document.createElement('canvas'), width: 240, height: 200 });
  engine.camera.pixelsPerUnit = 80;
  engine.materials.define('um', { glyphs: '@#', color: '#fff' });
  engine.materials.define('dois', { glyphs: 'xo', color: '#fff' });
  engine.scene.add(new HemisphereLight('#fff', '#fff', 1));
  const own = new MeshBasicMaterial({ name: 'original' }), mesh = new Mesh(new BoxGeometry(1, 1, 1), own), picked: string[] = [];
  const lit = () => { engine.render(); const { px } = readCanvas(engine); let n = 0; for (let i = 0; i < px.length; i += 4) if (px[i]! > 60) n++; return n; };
  const choose = (name: string) => (_m: Mesh, src: { name: string }) => { picked.push(src.name); return name; };
  engine.add(mesh, { material: choose('um') });
  const one = lit();
  engine.add(mesh, { material: choose('dois') });
  const two = lit();
  engine.remove(mesh);
  const none = lit(), returned = mesh.material === own;
  engine.add(mesh, { material: choose('um') });
  const again = lit(), children = engine.scene.children.length;

  const warnings: string[] = [], warn = console.warn;
  console.warn = (m: string) => void warnings.push(String(m));
  const stranger = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial());
  stranger.name = 'perdida';
  engine.scene.add(stranger);
  engine.render();
  engine.render();
  console.warn = warn;
  engine.scene.remove(stranger);

  engine.resize(0, 0);
  engine.render();
  engine.resize(240, 200);
  const resized = lit();
  const refused = [[0, 0], [11, 20], [12, 21], [2, 2], [NaN, 20], [-12, 20]].filter(([width, height]) => { try { engine.setCell({ width: width!, height: height! }); return false; } catch (e) { return e instanceof RangeError; } }).length;
  const kept = lit();
  engine.dispose();
  return { one, two, none, again, returned, children, picked, warnings, resized, refused, kept };
}

/** O navegador tira a GPU e devolve: a imagem volta igual, com sombras e tudo. */
export async function contextLoss() {
  const { engine, plane, box } = world();
  plane('chao');
  box(0.5, 0.8, 0.5).position.set(0.2, 0.4, 0);
  engine.add(plainBox(0.1, 1.2, 0.1), { layer: 'detail', material: 'bloco' }).position.set(-0.8, 0.6, 0.3);
  engine.add(plainBox(0.3, 1, 0.3), { layer: 'character', material: 'bloco' }).position.set(0.9, 0.5, 0.9);
  const sun = new DirectionalLight('#fff', 0.5), lamp = new PointLight('#fff', 2, 4, 1.4);
  sun.position.set(-1, 3, 1);
  lamp.position.set(0.9, 1.1, -0.4);
  sun.castShadow = lamp.castShadow = true;
  engine.scene.add(sun, lamp);
  engine.render();
  engine.render();
  const before = readCanvas(engine).px, gl = engine.renderer.getContext(), ext = gl.getExtension('WEBGL_lose_context')!, canvas = engine.renderer.domElement;
  const event = (name: string) => new Promise((r) => canvas.addEventListener(name, r, { once: true }));
  const lost = event('webglcontextlost');
  ext.loseContext();
  await lost;
  await new Promise((r) => setTimeout(r, 300)); // o navegador recusa a volta dentro do evento de perda
  const back = event('webglcontextrestored');
  ext.restoreContext();
  await back;
  engine.render();
  engine.render();
  const after = readCanvas(engine).px;
  let different = 0, drawn = 0;
  for (let i = 0; i < before.length; i += 4) { if (before[i]! > 40) drawn++; if (Math.abs(before[i]! - after[i]!) + Math.abs(before[i + 1]! - after[i + 1]!) + Math.abs(before[i + 2]! - after[i + 2]!) > 3) different++; }
  engine.dispose();
  return { drawn, different };
}

/** Sombra de contato no chão contra a conta exata da bola que tapa o céu; segue o objeto e some com ele. */
export function contactShadow() {
  const { engine, plane } = world();
  quiet(engine);
  plane('chao');
  engine.scene.add(new HemisphereLight('#fff', '#fff', 0.5));
  const foot = new Object3D(), radius = 0.3, height = 0.2;
  engine.scene.add(foot);
  const read = () => { engine.render(); return samples(engine).filter(({ p }) => Math.abs(p.x) < 2 && Math.abs(p.z) < 2); };
  const free = read()[0]!.light;
  engine.contact(foot, radius, height);
  const error = (x: number, lift: number) => {
    foot.position.set(x, lift, 0);
    let worst = 0, darkest = 1;
    for (const { p, light } of read()) {
      const h = height + lift, d2 = (p.x - x) ** 2 + p.z ** 2 + h * h;
      const open = d2 > radius ** 2 * 36 ? 1 : 1 - 0.82 * Math.min(1, (h * radius ** 2) / d2 ** 1.5);
      worst = Math.max(worst, Math.abs(light / free - open));
      darkest = Math.min(darkest, light / free);
    }
    return { worst, darkest };
  };
  const standing = error(0, 0), moved = error(0.7, 0), lifted = error(0, 0.6);
  foot.visible = false;
  const hidden = Math.max(...read().map(({ light }) => Math.abs(light / free - 1)));
  engine.dispose();
  return { standing, moved, lifted, hidden };
}

/** Os padrões são desenho do mundo: com a câmera andando, o mesmo ponto do chão tem sempre o mesmo tom. */
export function patternStays(kind: 'stones' | 'cells' | 'planks' | 'tiles' | 'tufts') {
  const { engine, plane } = world();
  quiet(engine);
  engine.materials.define('piso', { glyphs: ' .:+*#', color: '#fff', contour: 0, pattern: { kind, size: [0.6, 0.45], strength: 1 } });
  plane('piso');
  engine.scene.add(new HemisphereLight('#fff', '#fff', 0.5));
  const key = (p: Vector3) => `${Math.round(p.x * 500)},${Math.round(p.z * 500)}`;
  const tones = new Map<string, number>();
  let same = 0, different = 0, low = 9, high = 0;
  for (let k = 0; k < 4; k++) {
    engine.camera.target.set(k * 0.237, 0, k * -0.171);
    engine.render();
    for (const { p, light } of samples(engine)) {
      low = Math.min(low, light); high = Math.max(high, light);
      const old = tones.get(key(p));
      if (old === undefined) tones.set(key(p), light);
      else if (Math.abs(old - light) < 0.01) same++;
      else different++;
    }
  }
  engine.dispose();
  return { same, different, contrast: high / Math.max(low, 1e-3) };
}

/** `layer` como função: num objeto só, cada malha vai para a grade que a função escolher. */
export function layerByMesh() {
  const { engine } = world();
  quiet(engine);
  const house = new Object3D(), named = (name: string, x: number) => {
    const m = plainBox(0.8, 0.8, 0.8);
    (m.material as MeshBasicMaterial).name = name;
    m.position.set(x, 0, -x);
    return m;
  };
  house.add(named('parede', -0.9), named('porta', 0.9));
  const count = (split: boolean) => {
    engine.add(house, { material: 'bloco', layer: split ? (_mesh, source) => (source.name === 'porta' ? 'detail' : 'scenery') : 'scenery' });
    engine.render();
    const cells = readCells(engine), filled = (c?: { glyph: Uint8Array }) => (c ? c.glyph.filter((_g, i) => i % 4 === 1 && c.glyph[i]! > 0).length : 0);
    return { scenery: filled(cells.scenery), detail: filled(cells.detail) };
  };
  const whole = count(false), split = count(true);
  engine.dispose();
  return { whole, split };
}
