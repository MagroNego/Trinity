/**
 * Mede quanto o desenho do personagem ferve enquanto ele anda. A cada quadro, recorta a tinta
 * dele em volta do próprio corpo e conta que fração dos pixels de tinta mudou desde o quadro
 * anterior. Mudança de pose conta e é esperada; o que se quer eliminar é o resto.
 * O recorte acompanha a raiz ou o quadril, o que der a menor mudança em cada configuração.
 *
 * Uso: node tools/stability-walk.mjs [--from 0] [--to 14.5] [--anchor raiz] [--mood tudo] [--engine]
 *      --engine mede só a configuração que a engine usa
 */
import { open } from './browser.mjs';
const args = process.argv.slice(2);
const opt = (n, d) => Number(args.includes(n) ? args[args.indexOf(n) + 1] : d);
const mood = args.includes('--mood') ? args[args.indexOf('--mood') + 1] : 'limpo';
const only = args.includes('--anchor') ? args[args.indexOf('--anchor') + 1] : null;
const RUNS = [
  ['deslizando sem animar, grade no mundo', 'mundo', true, true],
  ['deslizando sem animar, grade na raiz', 'raiz', true, true],
  ['grade no mundo, sem histórico', 'mundo', false],
  ['grade no mundo, com histórico', 'mundo', true],
  ['grade na raiz, sem histórico', 'raiz', false],
  ['grade na raiz, com histórico', 'raiz', true],
  ['grade no quadril, sem histórico', 'quadril', false],
  ['grade no quadril, com histórico', 'quadril', true],
];

const s = await open();
const page = await s.browser.newPage();
// Tela pequena, só com o corpo: a medida é a mesma e roda bem mais rápido sem GPU.
await page.goto(`${s.url}capture.html?w=420&h=520&mood=${mood}`);
await page.waitForFunction(() => window.ready);
const rows = await page.evaluate(({ from, to, runs }) => {
  const { demo } = window, { engine, humanoid, animator, walker } = demo, W = 260, H = 420;
  const hips = humanoid.getObjectByName('DEF-hips'), anchors = { mundo: null, raiz: humanoid, quadril: hips };
  const at = humanoid.position.clone(), root = at.clone(), restHips = 0.87;
  const layer = engine.layers.character, { cellWidth: cw, cellHeight: ch } = layer.options;
  const inkCrop = (cells, bone, height) => {
    const { cols } = layer, out = new Uint8Array(W * H), { x, y } = engine.frames.character;
    at.setFromMatrixPosition(bone.matrixWorld);
    at.y -= height;
    at.project(engine.camera.object);
    // Do espaço da câmera do personagem para o pixel da grade dele.
    const x0 = Math.round((at.x * 0.5 + 0.5) * cols * cw) - W / 2, y0 = Math.round((at.y * 0.5 + 0.5) * layer.rows * ch) - 60;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const px = x0 + i, py = y0 + j;
      if (px < x.offset || py < y.offset || px >= cols * cw || py >= layer.rows * ch) continue;
      const c = (Math.floor(py / ch) * cols + Math.floor(px / cw)) * 4;
      if (cells[c + 1]) out[j * W + i] = layer.atlas.bitmapOf(cells[c])[(py % ch) * cw + (px % cw)] > 127 ? 1 : 0;
    }
    return out;
  };
  const run = (anchor, history, still) => {
    engine.characterAnchor = anchors[anchor];
    layer.useHistory = history;
    demo.restart();
    demo.playRoute(from);
    layer.invalidateHistory();
    const phases = {};
    let before = null, heading = walker.heading;
    for (let f = Math.round(from * 60); f < to * 60; f++) {
      if (still) { walker.x += 1.09 / 60 * 0.6; walker.z += 1.09 / 60 * 0.8; humanoid.position.set(walker.x, 0, walker.z); }
      else demo.playRoute(f / 60);
      demo.follow(Infinity);
      engine.render();
      const cells = new Uint8Array(layer.cols * layer.rows * 4);
      // O último passe do quadro (glifos soltos) deixa a câmera em outra grade; aqui ela volta para a do personagem.
      const gl = engine.renderer.getContext();
      engine.camera.align(gl.drawingBufferWidth, gl.drawingBufferHeight, cw, ch, engine.characterAnchor && root.setFromMatrixPosition(engine.characterAnchor.matrixWorld));
      engine.renderer.readRenderTargetPixels(layer.target, 0, 0, layer.cols, layer.rows, cells, undefined, 0);
      const now = [inkCrop(cells, humanoid, 0), inkCrop(cells, hips, restHips)];
      if (before) {
        const kind = still || animator.weight > 0.3 ? 'andando' : Math.abs(walker.heading - heading) > 0.002 ? 'girando' : animator.weight > 0 || animator.feet.some((x) => !x.planted) ? 'parando' : 'parado';
        const sum = (phases[kind] ??= [[0, 0], [0, 0]]);
        now.forEach((crop, k) => { for (let i = 0; i < crop.length; i++) { sum[k][0] += crop[i] ^ before[k][i]; sum[k][1] += crop[i] | before[k][i]; } });
      }
      heading = walker.heading;
      before = now;
    }
    layer.useHistory = true;
    engine.characterAnchor = humanoid;
    return Object.fromEntries(Object.entries(phases).map(([k, v]) => [k, `${(100 * Math.min(...v.map(([c, n]) => c / n))).toFixed(1)}%`]));
  };
  const out = {};
  for (const [name, anchor, history, still] of runs) out[name] = run(anchor, history, still);
  return out;
}, { from: opt('--from', 0), to: opt('--to', 14.5), runs: (args.includes('--engine') ? RUNS.filter((r) => r[0] === 'grade na raiz, com histórico') : RUNS).filter((r) => !only || only.split(',').includes(r[1])) });
for (const [k, v] of Object.entries(rows)) console.log(k.padEnd(42), JSON.stringify(v));
await s.close();
