import type { Page } from 'playwright-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error módulo .mjs de ferramenta, sem tipos
import { open } from '../../tools/browser.mjs';

// Arquivo próprio para rodar em paralelo com gpu.test.ts.
let session: { browser: { newPage(): Promise<Page> }; url: string; close(): Promise<void> };
let page: Page;
const errors: string[] = [];
const call = <T = Record<string, number>>(name: string, ...args: unknown[]) =>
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

describe('sombra', () => {
  it.each([0.4, 2.2])('sol a %f rad: cai onde a reta até a luz cruza o bloco, e em mais lugar nenhum', async (angle) => {
    const r = await call('shadow', angle);
    expect(r.inShadow).toBeGreaterThan(300);
    expect(r.inSun).toBeGreaterThan(50_000);
    expect(r.wrong).toBe(0);
    expect(r.faceSamples).toBeGreaterThan(1000);
    expect(r.faceWrong).toBe(0); // nenhuma mancha nas faces ao sol
    expect(r.darkWithoutShadow).toBe(0); // sem castShadow, chão todo ao sol
  }, 60_000);
});

it('luz pontual: queda da fórmula do Three.js, nada além do alcance, e a que passa do limite avisa em vez de sumir calada', async () => {
  const r = await call('pointLight');
  expect(r.lit).toBeGreaterThan(1000);
  expect(r.beyond).toBeGreaterThan(1000);
  expect(r.worst).toBeLessThan(0.005);
  expect(r.leaked).toBe(0);
  expect(r.warnings).toBe(1);
  expect(r.tooBright).toBe(0);
}, 60_000);

it('neblina: bate com a conta exata, fica no chão, e os bancos andam só com o relógio', async () => {
  const r = await call('fog');
  expect(r.worst).toBeLessThan(0.002);
  expect(r.low).toBeGreaterThan(0.5);
  expect(r.high).toBeLessThan(0.05);
  expect(r.same).toBe(0);
  expect(r.later).toBeGreaterThan(0.3);
  expect(r.own).toBeGreaterThan(50);
  expect(r.bad).toBe(0);
}, 60_000);

it('chuva: não existe sem pedir, some atrás do cenário e usa só os glifos dela', async () => {
  const r = await call<Record<'without' | 'share' | 'light' | 'sameTime' | 'otherTime' | 'strange' | 'behind' | 'half' | 'front' | 'leakedSamples' | 'leakedCells' | 'some' | 'dry', number> & { kinds: number[] }>('rain');
  expect(r.without).toBe(0);
  expect(r.share).toBeGreaterThan(0.05);
  expect(r.share).toBeLessThan(0.35); // no máximo, ainda dá para ver a cena
  expect(r.light).toBeLessThan(0.5);
  expect(r.sameTime).toBe(0);
  expect(r.otherTime).toBeGreaterThan(0.5);
  expect(r.strange).toBe(0);
  expect(Math.min(...r.kinds)).toBeGreaterThan(50); // riscos e respingos
  expect(r.dry).toBe(0); // todo abrigado, nenhuma gota
  expect(r.some).toBeGreaterThan(0.4);
  expect(r.some).toBeLessThan(0.97);
  expect(r.behind).toBe(0);
  expect(r.half).toBeGreaterThan(0.2);
  expect(r.half).toBeLessThan(0.8);
  expect(r.front).toBeGreaterThan(100);
  expect(r.leakedSamples).toBe(0);
  expect(r.leakedCells).toBe(0);
}, 60_000);

it('água: anda com o relógio, para com ele, e a chuva faz anéis', async () => {
  const r = await call('water');
  expect(r.sameTime).toBe(0);
  expect(r.later).toBeGreaterThan(0.2);
  expect(r.soon).toBeGreaterThan(0.02); // sem as cristas andando, 0,007
  expect(r.rings).toBeGreaterThan(0.03);
  expect(r.strange).toBe(0);
  expect(r.used).toBeGreaterThan(2);
}, 60_000);

it('rio: os riscos descem inteiros, no sentido e na velocidade da corrente', async () => {
  const r = await call('current', false);
  expect(r.sameTime).toBe(0);
  expect(r.moved).toBeGreaterThan(0.1);
  expect(r.carried).toBeLessThan(0.01); // quatro células depois, é o mesmo desenho, quatro células abaixo
  expect(r.green).toBeGreaterThan(0.05); // a cor da corrente é só dos riscos; o resto é a água
  expect(r.green).toBeLessThan(0.4);
  expect(r.strange).toBe(0);
}, 60_000);
it('com `shade`, a letra afina na sombra, sem sumir; ao sol nada muda', async () => {
  const r = await call('shade');
  expect(r['chao-liso:shadow']).toBeGreaterThan(20);
  const ink = (name: string) => r[`${name}:shadowInk`]! / r[`${name}:shadow`]!;
  expect(ink('chao-liso')).toBeLessThan(0.8 * ink('chao-cheio'));
  expect(ink('chao-liso')).toBeGreaterThan(0.02);
  expect(r['chao-liso:shadowTone']).toBe(r['chao-liso:shadow']);
  expect(r['chao-liso:litBlank']).toBeLessThan(0.02 * r['chao-liso:lit']!);
}, 60_000);
it('cachoeira: quase toda branca, com vãos na cor da corrente, e sempre mudando', async () => {
  const r = await call('current', true);
  expect(r.sameTime).toBe(0);
  expect(r.moved).toBeGreaterThan(0.2);
  expect(r.white).toBeGreaterThan(0.55);
  expect(r.green).toBeGreaterThan(0.02);
  expect(r.green).toBeLessThan(0.3);
  expect(r.strange).toBe(0);
}, 60_000);

it('água que não espelha guarda a própria cor perto do fogo', async () => {
  const r = await call('waterHue');
  expect(Math.min(r.lisaLit!, r.espelhoLit!)).toBeGreaterThan(1000);
  expect(r.lisa).toBeLessThan(0.01);
  expect(r.espelho).toBeGreaterThan(0.5); // a mesma água, espelhando, fica laranja
}, 60_000);

it('glifos soltos: só pintam com a cor declarada, somem atrás dos objetos e dependem só da hora', async () => {
  const r = await call('loose');
  expect(r.changed).toBeGreaterThan(2000);
  expect(r.full).toBeGreaterThan(96); // ao menos um pixel de cor cheia por glifo
  expect(r.foreign).toBe(0); // nenhuma cor da cena 3D passa por aqui
  expect(r.same).toBe(0);
  expect(r.moved).toBeGreaterThan(1000);
  expect(r.alone).toBeGreaterThan(2000);
  expect(r.behind).toBeLessThan(r.alone! * 0.8); // o bloco tapa parte deles
  expect(r.behind).toBeGreaterThan(r.alone! * 0.2);
  expect(r.brightest).toBeGreaterThan(110); // metade de 255, do `glow` de 0,5
  expect(r.brightest).toBeLessThan(145);
  expect(r.gone).toBe(0);
  expect([r.onScreen, r.atEdge, r.offScreen]).toEqual([1, 1, 0]);
  expect(r.veil).toBeGreaterThan(2000);
  expect(r.veilForeign).toBe(0);
  expect(r.veilOdd).toBe(0); // a mesma tinta na célula inteira: é o fundo dela, e não um borrão por cima
  expect(r.veilBehind).toBeLessThan(r.veil! * 0.8);
}, 60_000);

it('piso miúdo que espelha não reflete o chão grosso debaixo dele', async () => {
  const r = await call('bareMirror');
  expect(r.bare).toBe(0);
  expect(r.block).toBeGreaterThan(200);
}, 60_000);

describe('tudo ligado ao mesmo tempo', () => {
  it.each([['tudo', 3.2], ['shadows,rain', 8.3]])('%s em %f s: imagem só de glifos inteiros, contorno só em contorno', async (mood, t) => {
    const r = await call('reconstruct', 'm', t, false, true, mood);
    expect(r.actorPixels).toBeGreaterThan(1000);
    expect(r.raindrops).toBeGreaterThan(200);
    // E também sobre a letra fina: com o mundo inteiro nela, a chuva sumiria.
    expect(r.overFine).toBeGreaterThan(200);
    expect(r.maxDiff).toBeLessThanOrEqual(1.01);
    // Empate de arredondamento entre a gota e a letra fina é coisa de poucos pixels, e não desculpa para o resto.
    expect(r.ties).toBeLessThan(20);
    expect(r.contourInVolume! + r.volumeInContour!).toBe(0);
  }, 60_000);
  it('com o relógio parado, mover a câmera desloca a imagem sem trocar glifos', async () => {
    const same = await call<{ inside: number; border: number }>('pan', 'm', [[1, 0], [7, -3], [-23, 11], [40, 40], [-5, -61]], 'tudo');
    expect(same.inside).toBeGreaterThan(0.9999);
    expect(same.border).toBeGreaterThan(0.99);
  }, 60_000);
});

it('nenhum erro de shader ou de página', () => expect(errors).toEqual([]));
