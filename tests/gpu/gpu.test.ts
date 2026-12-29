import type { Page } from 'playwright-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error módulo .mjs de ferramenta, sem tipos
import { open } from '../../tools/browser.mjs';

let session: { browser: { newPage(): Promise<Page> }; url: string; close(): Promise<void> };
let page: Page;
const errors: string[] = [];
const call = <T>(name: string, ...args: unknown[]) =>
  page.evaluate(([n, a]) => window.gpuTests[n as string]!(...(a as never[])), [name, args] as const) as Promise<T>;

beforeAll(async () => {
  session = await open();
  page = await session.browser.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) errors.push(m.text()); });
  await page.goto(`${session.url}tests/gpu/harness.html`);
  await page.waitForFunction(() => window.gpuReady, null, { timeout: 60_000 });
}, 90_000);
afterAll(() => session?.close());

describe('shader de escolha contra a referência em CPU', () => {
  it.each([['cenário', 5, 8, 12, 20, 11], ['personagem', 4, 6, 6, 10, 22]] as const)('%s: 3072 células sorteadas', async (_n, sx, sy, w, h, seed) => {
    const r = await call<{ cells: number; modes: number[]; kept: number; different: number; examples: unknown[] }>('parity', sx, sy, w, h, seed);
    // O sorteio só vale como teste se exercitar todos os caminhos.
    expect(Math.min(...r.modes), JSON.stringify(r.modes)).toBeGreaterThan(50);
    expect(r.kept).toBeGreaterThan(20);
    expect(r.different, JSON.stringify(r.examples)).toBe(0);
  });
});

describe('imagem final', () => {
  it.each([['p', 1.3, false], ['m', 0.7, true], ['g', 2.1, false]] as const)('célula %s: é feita só de glifos inteiros, cor e fundo', async (size, t, hidden) => {
    const r = await call<{ maxDiff: number; actorPixels: number; contourInVolume: number; volumeInContour: number }>('reconstruct', size, t, hidden);
    expect(r.actorPixels).toBeGreaterThan(1000);
    expect(r.maxDiff).toBeLessThanOrEqual(1.01); // arredondamento de 8 bits
    expect(r.contourInVolume).toBe(0);
    expect(r.volumeInContour).toBe(0);
  }, 60_000);

  it('água: a cor dela enche a célula inteira, e só a célula dela', async () => {
    // A mesma conta da imagem, refeita pixel a pixel, numa câmera com o lago à vista.
    const r = await call<{ maxDiff: number; filled: number }>('reconstruct', 'm', 0.7, false);
    expect(r.filled).toBeGreaterThan(20_000);
    expect(r.maxDiff).toBeLessThanOrEqual(1.01);
  }, 60_000);

  it('personagem com corpo: o tom da roupa vai por baixo das letras dele, e nada fora dele muda', async () => {
    const r = await call<{ maxDiff: number; bodied: number; actorPixels: number }>('reconstruct', 'm', 2.35, false, true, 'limpo', 0.6);
    expect(r.bodied).toBeGreaterThan(1000);
    expect(r.bodied).toBeLessThanOrEqual(r.actorPixels);
    expect(r.maxDiff).toBeLessThanOrEqual(1.01);
  }, 60_000);

  it.each([2.35, 11.6])('personagem andando (%f s): grades desencontradas, e ainda só glifos inteiros', async (t) => {
    const r = await call<{ maxDiff: number; actorPixels: number; contourInVolume: number; volumeInContour: number }>('reconstruct', 'm', t, false, true);
    expect(r.actorPixels).toBeGreaterThan(1000);
    expect(r.maxDiff).toBeLessThanOrEqual(1.01);
    expect(r.contourInVolume + r.volumeInContour).toBe(0);
  }, 60_000);

  it.each(['p', 'm', 'g'])('célula %s: mover a câmera desloca a imagem sem trocar glifos', async (size) => {
    const same = await call<{ inside: number; border: number }>('pan', size, [[1, 0], [7, -3], [-23, 11], [40, 40], [-5, -61]]);
    expect(same.inside).toBeGreaterThan(0.9999);
    expect(same.border).toBeGreaterThan(0.99);
  }, 60_000);
});

it('revezando, o mundo é desenhado em metade dos quadros, e a imagem é a mesma', async () => {
  const moves = [[3, 0], [7, -3], [-9, 5], [0, 0], [11, 11], [-14, 2], [6, -12], [400, 0], [2, 1], [5, 0]];
  const r = await call<{ world: number; inside: number; border: number }[]>('relay', moves);
  // O salto de 400 pixels passa da folga: ali os dois trabalhos caem no mesmo quadro, e a conta recomeça.
  expect(r.map((f) => f.world)).toEqual([0, 1, 0, 1, 0, 1, 0, 1, 0, 1]);
  expect(Math.max(...r.map((f) => f.inside)), JSON.stringify(r)).toBeLessThan(0.002);
  expect(Math.max(...r.map((f) => f.border)), JSON.stringify(r)).toBeLessThan(0.02);
}, 60_000);

it.each([['correndo, com a câmera atrás', [0.11, 0.05], true], ['numa investida', [0.4, 0.12], true], ['com a câmera parada', [0.09, 0], false]] as const)('um quadro gerado é o que o jogo desenharia naquele instante: %s', async (_name, step, followed) => {
  const r = await call<{ done: boolean; drawn: number; back: number; refused: boolean; idle: boolean; off: number; stale: number }>('between', step, followed);
  expect(r).toMatchObject({ done: true, drawn: 0, refused: true, idle: true }); // o mundo não foi redesenhado
  expect(r.back).toBeLessThan(1e-9); // e tudo voltou ao lugar
  expect(r.off, JSON.stringify(r)).toBeLessThan(r.stale * 0.25);
}, 60_000);

it('as luzes vão à placa uma vez, e não de novo a cada malha', async () => {
  const r = await call<{ lists: number; draws: number }>('orders');
  expect(r.draws).toBeGreaterThan(60);
  // Sobram as listas das folhas soltas: glifos e cores de cada bando.
  expect(r.lists, JSON.stringify(r)).toBeLessThan(r.draws * 0.35);
}, 60_000);

it('personagem respeita a oclusão do cenário', async () => {
  const r = await call<Record<'alone' | 'behindWall' | 'inFrontOfWall' | 'half' | 'hidden' | 'leakedSamples' | 'leakedCells' | 'shifts' | 'partly', number>>('occlusion');
  expect(r.alone).toBeGreaterThan(50);
  expect(r.behindWall).toBe(0);
  expect(r.inFrontOfWall).toBe(r.alone);
  expect(r.half).toBeGreaterThan(r.alone * 0.2);
  expect(r.half).toBeLessThan(r.alone * 0.8);
  expect(r.hidden).toBe(0);
  // As posições sorteadas só valem se as grades se desencontrarem e a parede tapar uma parte.
  expect(r.shifts).toBeGreaterThan(12);
  expect(r.partly).toBeGreaterThan(12);
  expect(r.leakedSamples).toBe(0);
  expect(r.leakedCells).toBe(0);
});

it('quem falha sai do lugar sozinho: quem está na frente não muda, e sem falha a imagem é a mesma', async () => {
  const r = await call<Record<'idle' | 'moved' | 'holes' | 'strangers' | 'flame' | 'covered' | 'least' | 'after', number>>('tear');
  expect([r.idle, r.after]).toEqual([0, 0]);
  expect(r.covered).toBeGreaterThan(100);
  expect(r.strangers).toBe(0);
  // Em todo sorteio há letra dele fora do corpo, e buraco onde ela estava.
  expect(r.least).toBeGreaterThan(5);
  expect(r.holes).toBeGreaterThan(20);
}, 60_000);

describe('personagem em movimento', () => {
  it.each(['segue', 'fica parada'])('deslizando sem mudar de pose, nenhum glifo troca (a câmera %s)', async (camera) => {
    const r = await call<{ changed: number; seen: number }>('glide', true, camera === 'segue');
    expect(r.seen).toBeGreaterThan(5000);
    // Sobra só erro de ponto flutuante em amostras bem na borda do modelo.
    expect(r.changed / r.seen).toBeLessThan(0.002);
  }, 60_000);
  it('com a grade presa no mundo, trocariam (o teste acima mede o que diz medir)', async () => {
    const r = await call<{ changed: number; seen: number }>('glide', false, true);
    expect(r.changed / r.seen).toBeGreaterThan(0.002 * 100); // cem vezes o limite de cima
  }, 60_000);
});

it('nenhum erro de shader ou de página', () => expect(errors).toEqual([]));
