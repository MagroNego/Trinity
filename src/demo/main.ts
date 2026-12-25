import { CELL_OPTIONS, createStage1 } from './stage1';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const buttons = document.querySelector('#buttons')!;
const stats = document.querySelector('#stats')!;
const size = () => {
  const r = devicePixelRatio || 1;
  canvas.style.width = `${innerWidth}px`;
  canvas.style.height = `${innerHeight}px`;
  return [Math.round(innerWidth * r), Math.round(innerHeight * r)] as const;
};

try {
  const stage = await createStage1(canvas, ...size(), CELL_OPTIONS[1]!.cell);
  const { engine } = stage;
  addEventListener('resize', () => engine.resize(...size()));

  let walking = true, hidden = false, clock = 0;
  const button = (label: string, onClick: () => void) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = onClick;
    buttons.append(b);
    return b;
  };
  const sizeButtons = CELL_OPTIONS.map((o) => button(`${o.label} ${o.cell.width}×${o.cell.height}`, () => { engine.setCell(o.cell); engine.stats.reset(); press(o.key); }));
  const press = (key: string) => sizeButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(CELL_OPTIONS[i]!.key === key)));
  press('m');
  const walk = button('câmera andando', () => walk.setAttribute('aria-pressed', String((walking = !walking))));
  walk.setAttribute('aria-pressed', 'true');
  const hide = button('atrás da árvore', () => { stage.hideBehindTree((hidden = !hidden)); hide.setAttribute('aria-pressed', String(hidden)); });
  addEventListener('keydown', (e) => {
    const i = ['1', '2', '3'].indexOf(e.key);
    if (i >= 0) sizeButtons[i]!.click();
    if (e.key === ' ') walk.click();
  });

  let last = performance.now(), shown = 0;
  const loop = (now: number) => {
    requestAnimationFrame(loop);
    if (walking) clock += Math.min(0.1, (now - last) / 1000);
    last = now;
    stage.walkCamera(clock);
    engine.render();
    if (now - shown > 500) {
      shown = now;
      const f = engine.stats.interval.summary(), g = engine.stats.gpu.samples.summary();
      stats.textContent = `quadro p50 ${f.p50.toFixed(1)}  p95 ${f.p95.toFixed(1)}  p99 ${f.p99.toFixed(1)} ms`
        + (g.count ? `\nGPU    p50 ${g.p50.toFixed(2)}  p95 ${g.p95.toFixed(2)}  p99 ${g.p99.toFixed(2)} ms` : '\nGPU: medição indisponível neste navegador')
        + '\nteclas: 1 2 3 trocam a célula, espaço pausa';
    }
  };
  requestAnimationFrame(loop);
} catch (e) {
  stats.textContent = `Falhou ao iniciar: ${e instanceof Error ? e.message : e}`;
  throw e;
}
