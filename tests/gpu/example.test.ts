/** Os jogos de exemplo rodando de verdade: página aberta, tecla apertada, personagem andando. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Page } from 'playwright-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error módulo .mjs de ferramenta, sem tipos
import { open } from '../../tools/browser.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
let session: { browser: { newPage(o: object): Promise<Page> }; url: string; close(): Promise<void> };
beforeAll(async () => { session = await open(); }, 60_000);
afterAll(() => session?.close());

/** Avança o relógio da página em quadros de 50 ms: um segundo de jogo é sempre um segundo, por mais lento que seja o desenho. */
async function play(page: Page, seconds: number) {
  for (let i = Math.round(seconds * 20); i > 0; i--) await page.clock.fastForward(50);
}
async function visit(path: string) {
  const page = await session.browser.newPage({ viewport: { width: 320, height: 180 } }), errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/404|GPU stall|GL Driver/.test(m.text())) errors.push(m.text()); });
  await page.clock.install({ time: 0 });
  await page.goto(session.url + path);
  await page.clock.pauseAt(60_000); // sem isto ele continua andando sozinho entre um passo e outro
  return { page, errors };
}

describe('examples/minimo', () => {
  let page: Page, errors: string[];
  /**
   * Posição na tela, em unidades de mundo: x para a direita, y para cima. Vai como texto porque o
   * Vitest reescreveria o import().
   */
  const where = () => page.evaluate(`(async () => {
    const { engine, hero, steps } = await import('/examples/minimo/main.ts');
    const right = engine.camera.groundDirection(1, 0), up = engine.camera.groundDirection(0, 1), p = hero.position;
    return { x: p.dot(right), y: p.dot(up), far: Math.hypot(p.x, p.z), walking: steps.weight, target: engine.camera.target.distanceTo(p) };
  })()`) as Promise<Record<'x' | 'y' | 'far' | 'walking' | 'target', number>>;
  /** Põe o personagem no chão a `x` unidades do centro, para a direita da tela. */
  const place = (x: number) => page.evaluate(`(async () => {
    const { engine, hero, steps } = await import('/examples/minimo/main.ts');
    engine.camera.groundDirection(1, 0, hero.position).multiplyScalar(${x});
    steps.reset();
  })()`);
  const hold = async (keys: string[], seconds: number) => {
    for (const k of keys) await page.keyboard.down(k);
    await play(page, seconds);
    for (const k of keys) await page.keyboard.up(k);
  };
  beforeAll(async () => { ({ page, errors } = await visit('examples/minimo/index.html')); await where(); await play(page, 0.1); }, 60_000);

  it('sem tecla, fica parado', async () => {
    const a = await where();
    await play(page, 0.5);
    expect(await where()).toMatchObject({ x: a.x, y: a.y, walking: 0 });
  }, 60_000);

  it.each([['KeyD', 1, 0], ['KeyW', 0, 1], ['KeyA', -1, 0], ['KeyS', 0, -1], ['ArrowRight', 1, 0]] as const)('%s anda para o lado certo da tela, e solto ele para', async (key, x, y) => {
    await place(0);
    await hold([key], 0.9); // o tempo de virar um quarto de volta e pegar velocidade
    const a = await where();
    await hold([key], 0.4);
    const b = await where(), dx = b.x - a.x, dy = b.y - a.y;
    expect(dx * x + dy * y).toBeGreaterThan(0.3);
    expect(Math.abs(dx * y - dy * x)).toBeLessThan(0.1);
    expect(b.walking).toBeGreaterThan(0.8);
    await play(page, 0.7);
    const c = await where();
    await play(page, 0.1);
    expect(await where()).toMatchObject({ x: c.x, y: c.y, walking: 0 });
  }, 60_000);

  it('não sai da clareira, e a câmera acompanha', async () => {
    await place(2.4);
    await hold(['KeyD'], 1.4);
    const r = await where();
    expect(r.far).toBeGreaterThan(3.1);
    expect(r.far).toBeLessThanOrEqual(3.2001);
    expect(r.target).toBeLessThan(1.5); // o alvo fica na altura do peito
  }, 60_000);

  it('nenhum erro nem aviso na página', () => expect(errors).toEqual([]));
});

it('o primeiro jogo de docs/api.md roda como está escrito', async () => {
  const code = /<!-- arquivo: jogo\.ts -->\n```ts\n([\s\S]*?)```/.exec(readFileSync(`${root}docs/api.md`, 'utf8'))![1]!;
  mkdirSync(`${root}saida/jogo`, { recursive: true });
  writeFileSync(`${root}saida/jogo/jogo.ts`, code);
  writeFileSync(`${root}saida/jogo/index.html`, '<!doctype html><style>body{margin:0;overflow:hidden}canvas{display:block}</style><canvas></canvas><script type="module" src="./jogo.ts"></script>');
  const { page, errors } = await visit('saida/jogo/index.html');
  const shot = async (seconds: number) => { await play(page, seconds); return (await page.screenshot()).toString('base64'); };
  await shot(0.2);
  const still = await shot(0.2), same = await shot(0.2);
  expect(still.length).toBeGreaterThan(20_000); // há imagem, não uma tela lisa
  expect(same).toBe(still);
  await page.keyboard.down('KeyD');
  expect(await shot(0.5)).not.toBe(still);
  await page.keyboard.up('KeyD');
  expect(errors).toEqual([]);
}, 60_000);
