import type { Page } from 'playwright-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error módulo .mjs de ferramenta, sem tipos
import { open } from '../../tools/browser.mjs';
import type * as harness from './depth-harness';

let session: { browser: { newPage(): Promise<Page> }; url: string; close(): Promise<void> };
let page: Page;
const errors: string[] = [];
type Harness = typeof harness;
const call = <K extends keyof Harness>(name: K, ...args: Parameters<Harness[K]>) =>
  page.evaluate(([n, a]) => window.gpuTests[n as string]!(...(a as never[])), [name, args] as const) as Promise<Awaited<ReturnType<Harness[K]>>>;

beforeAll(async () => {
  session = await open();
  page = await session.browser.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) errors.push(m.text()); });
  await page.goto(`${session.url}tests/gpu/harness.html`);
  await page.waitForFunction(() => window.gpuReady, null, { timeout: 60_000 });
}, 90_000);
afterAll(() => session?.close());

describe('sombra das luzes pontuais', () => {
  // Uma lâmpada de cada lado do bloco, e uma quase em cima dele: usam faces diferentes do cubo.
  it.each([[-1, 1.1, 0.8], [0.9, 1.3, 0.7], [0.12, 1.5, -0.9]])('bate com a reta até a lâmpada em (%f, %f, %f)', async (x, y, z) => {
    const r = await call('lampShadow', x, y, z);
    expect(r.inShadow).toBeGreaterThan(1000);
    expect(r.inLight).toBeGreaterThan(50_000);
    expect(r.wrong).toBe(0);
    expect(r.faceSamples).toBeGreaterThan(400);
    expect(r.faceWrong / r.faceSamples).toBeLessThan(0.005);
  }, 60_000);

  it('só refaz o mapa quando algo ao alcance da luz muda', async () => {
    const r = await call('lampCache');
    expect(r).toMatchObject({ first: 2, still: 0, cameraMoved: 0, farMoved: 0, flicker: 0, moved: 2, hidden: 2, lampMoved: 1 });
    expect(r.before).toBeLessThan(0.02); // na sombra do bloco
    expect(r.after).toBeGreaterThan(0.5); // o bloco saiu, a sombra saiu junto
  });

  it('passando do limite, valem as luzes que alcançam a tela e as mais perto do centro', async () => {
    const r = await call('lampChoice');
    expect(r.offscreen.light).toBeGreaterThan(3);
    expect(r.offscreen.warnings).toBe(0); // fora da tela não conta para o limite
    expect(r.crowded.light).toBeGreaterThan(3);
    expect(r.crowded.warnings).toBe(1);
  });
});

it('sombra de contato: bate com a conta exata, segue o objeto e some com ele', async () => {
  const r = await call('contactShadow');
  for (const spot of [r.standing, r.moved, r.lifted]) expect(spot.worst).toBeLessThan(0.01);
  expect(r.standing.darkest).toBeLessThan(0.25);
  expect(r.lifted.darkest).toBeGreaterThan(0.8); // longe do chão, quase não escurece
  expect(r.hidden).toBeLessThan(0.01);
});

it.each(['stones', 'cells', 'planks', 'tiles', 'tufts'] as const)('padrão %s: não desliza quando a câmera anda', async (kind) => {
  const r = await call('patternStays', kind);
  expect(r.same).toBeGreaterThan(5000);
  expect(r.different / r.same).toBeLessThan(0.002);
  expect(r.contrast).toBeGreaterThan(1.5);
});

it('a sombra de canto escurece só cantos, e o apagamento muda a tinta sem mudar o glifo', async () => {
  const r = await call('depthCues');
  expect(r.same).toBe(true);
  expect(Math.min(r.corner.n, r.open.n, r.top.n)).toBeGreaterThan(20);
  expect(r.corner.shade).toBeGreaterThan(0.2);
  expect(r.open.shade).toBe(0);
  expect(r.top.shade).toBe(0);
  expect(r.glyphs).toBe(0);
  expect(r.brighter).toBe(0);
  expect(r.dimmed).toBe(1); // o alto da tela inteiro
  expect(r.near).toBeGreaterThan(100);
  expect(r.nearChanged).toBe(0); // e nada do que está perto
});

it('grade de detalhes: presa ao mundo, tapa e é tapada sem glifo cortado', async () => {
  const r = await call('detailGrid');
  expect([r.idle, r.off]).toEqual([false, false]); // vazia, não roda
  expect(r.shifts).toBeGreaterThan(8); // as grades se desencontraram
  expect(r.front.actor).toBeLessThan(r.alone * 0.8);
  expect(r.front.actor).toBeGreaterThan(r.alone * 0.2);
  expect(r.leaks).toBe(0);
  expect(r.back.actor).toBe(r.alone);
  expect(r.behindWall).toBe(0);
  expect(r.seen).toBeGreaterThan(1000);
  expect(r.changed).toBe(0);
});

it('o fogo sobe com o relógio, para com ele, e tem miolo de outra cor', async () => {
  const r = await call('fire');
  expect(r.still).toBe(0);
  expect(r.later).toBeGreaterThan(0.08);
  expect(r.middle).toBeGreaterThan(0.95);
  expect(r.rim).toBeLessThan(0.3);
});

it('objetos entram, saem e voltam; erros comuns são avisados', async () => {
  const r = await call('lifecycle');
  expect(r.one).toBeGreaterThan(500);
  expect(r.two).toBeGreaterThan(500);
  expect(r.two).not.toBe(r.one); // o segundo add trocou o material
  expect(r.none).toBe(0);
  expect(r.again).toBe(r.one);
  expect(r.returned).toBe(true);
  expect(r.children).toBe(2);
  expect(r.picked).toEqual(['original', 'original', 'original']); // a função nunca vê um material ASCII
  expect(r.warnings).toHaveLength(1);
  expect(r.warnings[0]).toMatch(/"perdida".*engine\.add\(\)/);
  expect(r.resized).toBe(r.one);
  expect(r.refused).toBe(6);
  expect(r.kept).toBe(r.one);
});

it('`layer` como função põe cada malha do mesmo objeto numa grade', async () => {
  const { whole, split } = await call('layerByMesh');
  expect(whole.scenery).toBeGreaterThan(50);
  expect(whole.detail).toBe(0);
  // As duas caixas são iguais: metade sai da grade normal e ocupa umas quatro vezes mais células na fina.
  expect(split.scenery / whole.scenery).toBeCloseTo(0.5, 1);
  expect(split.detail / split.scenery).toBeGreaterThan(3);
  expect(split.detail / split.scenery).toBeLessThan(5);
});

it('a GPU cai e volta: a imagem volta igual', async () => {
  const r = await call('contextLoss');
  expect(r.drawn).toBeGreaterThan(10_000);
  expect(r.different).toBe(0);
}, 30_000);

it('nenhum erro de shader ou de página', () => expect(errors).toEqual([]));

it('mapa de lâmpada guardado por face: refaz só as faces tocadas, e a imagem é a mesma do mapa refeito inteiro', async () => {
  const r = await call('lampFaces');
  expect(r.seen).toBeGreaterThan(100_000);
  expect(r.different).toBe(0);
  expect(r.most).toBeLessThan(6);
  expect(r.fewest).toBeGreaterThan(0);
});
