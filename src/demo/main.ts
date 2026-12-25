import { createDemoScene, FULL, type Mood } from './scene';
import { ROUTE_SECONDS, routeAt, type RouteStep } from './walker';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const buttons = document.querySelector('#buttons')!;
const stats = document.querySelector('#stats')!;
const size = () => {
  const r = devicePixelRatio || 1;
  canvas.style.width = `${innerWidth}px`;
  canvas.style.height = `${innerHeight}px`;
  return [Math.round(innerWidth * r), Math.round(innerHeight * r)] as const;
};

// Direções da tela no mundo: a câmera olha em diagonal, então "para cima" é -x e -z.
const KEYS: Record<string, readonly [number, number]> = {
  KeyW: [-1, -1], ArrowUp: [-1, -1], KeyS: [1, 1], ArrowDown: [1, 1],
  KeyA: [-1, 1], ArrowLeft: [-1, 1], KeyD: [1, -1], ArrowRight: [1, -1],
};

try {
  const demo = await createDemoScene(canvas, ...size());
  const { engine } = demo, held = new Set<string>();
  let route = true, routeTime = 0;

  const button = document.createElement('button');
  button.textContent = 'percurso automático';
  const setRoute = (on: boolean) => {
    if (on && !route) { demo.restart(); routeTime = 0; }
    route = on;
    button.setAttribute('aria-pressed', String(on));
  };
  button.onclick = () => { setRoute(!route); button.blur(); };
  buttons.append(button);
  setRoute(true);

  const PARTS: [keyof Mood, string][] = [['night', 'noite'], ['lamps', 'luzes'], ['torch', 'tocha na mão'], ['staff', 'cajado mágico'], ['sword', 'montante no ombro'], ['shadows', 'sombra'], ['fog', 'neblina'], ['rain', 'chuva']];
  const switches = PARTS.map(([part, label], i) => {
    const b = document.createElement('button');
    b.textContent = `${i + 1} ${label}`;
    const flip = (on: boolean) => { demo.setMood({ [part]: on }); b.setAttribute('aria-pressed', String(on)); };
    b.onclick = () => { flip(!demo.mood[part]); b.blur(); };
    buttons.append(b);
    flip(FULL[part]);
    return b;
  });

  const whole = document.createElement('button');
  whole.textContent = '9 cachoeira inteira';
  whole.setAttribute('aria-pressed', 'false');
  whole.onclick = () => { const on = whole.getAttribute('aria-pressed') !== 'true'; demo.wholeFall = on; whole.setAttribute('aria-pressed', String(on)); whole.blur(); };
  buttons.append(whole);
  switches.push(whole);

  addEventListener('resize', () => engine.resize(...size()));
  addEventListener('blur', () => held.clear());
  addEventListener('keyup', (e) => held.delete(e.code));
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyR') setRoute(true);
    if (!e.repeat) switches[Number(/^Digit(\d)$/.exec(e.code)?.[1]) - 1]?.click();
    if (!KEYS[e.code]) return;
    e.preventDefault();
    held.add(e.code);
    setRoute(false);
  });
  let shift = false;
  for (const type of ['keydown', 'keyup'] as const) addEventListener(type, (e) => { shift = e.shiftKey; });

  const order = (): RouteStep => {
    if (route) return routeAt(routeTime % ROUTE_SECONDS);
    let x = 0, z = 0;
    for (const code of held) { x += KEYS[code]![0]; z += KEYS[code]![1]; }
    return { seconds: 0, want: x || z ? { x, z } : null, walk: !shift };
  };

  let last = performance.now(), shown = 0;
  demo.follow(Infinity);
  const loop = (now: number) => {
    requestAnimationFrame(loop);
    // Aba parada ou engasgo: o personagem não pode dar um salto.
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    demo.step(dt, order());
    demo.follow(dt);
    if (route) routeTime += dt;
    engine.render();
    if (now - shown > 500) {
      shown = now;
      const f = engine.stats.interval.summary(), g = engine.stats.gpu.samples.summary();
      stats.textContent = `quadro p50 ${f.p50.toFixed(1)}  p95 ${f.p95.toFixed(1)}  p99 ${f.p99.toFixed(1)} ms`
        + (g.count ? `\nGPU    p50 ${g.p50.toFixed(2)}  p95 ${g.p95.toFixed(2)}  p99 ${g.p99.toFixed(2)} ms` : '\nGPU: medição indisponível neste navegador')
        + '\nWASD ou setas andam, Shift só gira, R volta ao percurso, 1 a 8 ligam e desligam os efeitos, 9 mostra a cachoeira inteira';
    }
  };
  requestAnimationFrame(loop);
} catch (e) {
  stats.textContent = `Falhou ao iniciar: ${e instanceof Error ? e.message : e}`;
  throw e;
}
