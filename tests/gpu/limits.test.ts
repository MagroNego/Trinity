/**
 * Todo shader do jogo cabe no que o DirectX 11 aceita, que é por onde os navegadores desenham no Windows. O desenho por
 * software dos testes aceita o dobro: um shader grande demais passa aqui e deixa a tela vazia lá.
 */
import type { Page } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
// @ts-expect-error módulo .mjs de ferramenta, sem tipos
import { open } from '../../tools/browser.mjs';
import { MAX_MATERIALS } from '../../src/engine/ascii/ids';

/** Os limites que o ANGLE informa em DirectX 11. */
const DIRECT3D = { textures: 16, fragmentVectors: 1024 };
let session: { browser: { newPage(o: object): Promise<Page> }; url: string; close(): Promise<void> };
beforeAll(async () => { session = await open(); }, 60_000);
afterAll(() => session?.close());

it.each(['vila', 'lua&onda=9', 'andar4&onda=1'])('nenhum shader passa dos limites em ?capitulo=%s', async (place) => {
  const page = await session.browser.newPage({ viewport: { width: 320, height: 180 } });
  await page.addInitScript(() => {
    const own = WebGL2RenderingContext.prototype, link = own.linkProgram, seen = new Map<WebGLProgram, WebGL2RenderingContext>();
    own.linkProgram = function (p) { seen.set(p, this); link.call(this, p); };
    Object.assign(window, { seen });
  });
  await page.goto(`${session.url}index.html?capitulo=${place}`);
  await page.waitForFunction(() => document.querySelector('#boot')!.classList.contains('on'), null, { timeout: 60_000 });
  await page.waitForTimeout(1500);
  const all = await page.evaluate(() => [...(window as unknown as { seen: Map<WebGLProgram, WebGL2RenderingContext> }).seen].map(([p, gl]) => {
    const samplers = new Set<number>([gl.SAMPLER_2D, gl.SAMPLER_2D_SHADOW, gl.SAMPLER_CUBE, gl.SAMPLER_CUBE_SHADOW, gl.SAMPLER_2D_ARRAY, gl.SAMPLER_3D, gl.INT_SAMPLER_2D, gl.UNSIGNED_INT_SAMPLER_2D]);
    const source = gl.getShaderSource((gl.getAttachedShaders(p) ?? []).find((s) => gl.getShaderParameter(s, gl.SHADER_TYPE) === gl.FRAGMENT_SHADER)!) ?? '';
    let textures = 0, vectors = 0;
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const u = gl.getActiveUniform(p, i)!;
      if (samplers.has(u.type)) textures += u.size; else vectors += u.size * (u.type === gl.FLOAT_MAT4 ? 4 : u.type === gl.FLOAT_MAT3 ? 3 : 1);
    }
    return { name: /#define SHADER_NAME (.*)/.exec(source)?.[1] ?? '?', linked: gl.getProgramParameter(p, gl.LINK_STATUS) as boolean, textures, vectors };
  }));
  expect(all.length).toBeGreaterThan(15);
  expect(all.some((p) => p.name === 'ascii:compose')).toBe(true);
  expect(all.filter((p) => !p.linked || p.textures > DIRECT3D.textures || p.vectors > DIRECT3D.fragmentVectors)).toEqual([]);
  await page.close();
}, 90_000);

/** O número do material cabe em 10 bits na imagem que o segundo passe lê (`src/engine/ascii/ids.ts`). Quem passa do limite só aparece quando a última terra é montada. */
it('todas as terras, com chuva, cabem no limite de materiais', async () => {
  const page = await session.browser.newPage({ viewport: { width: 320, height: 180 } }), errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${session.url}index.html?capitulo=bosque`);
  await page.waitForFunction(() => document.querySelector('#boot')!.classList.contains('on'), null, { timeout: 60_000 });
  const count = await page.evaluate(`(async () => {
    const { game } = await import('/src/game/main.ts'), { REALMS } = await import('/src/game/realms/index.ts'), { FLOORS } = await import('/src/game/tower.ts'), { materials } = game.engine;
    for (const { id } of [...REALMS, ...FLOORS]) game.travel(id);
    // A maquete do mapa e o fio de luz também: eles só usam materiais que a terra já tem.
    const { MapStage } = await import('/src/game/mapstage.ts'), before = materials.records.length;
    new MapStage(game.engine, game.worlds, (kind, heading) => game.figure(kind, heading)).prepare();
    if (materials.records.length !== before) throw new Error('a maquete trouxe material novo: ' + materials.records.slice(before).map((r) => r.name));
    return materials.records.length + ['chuva', 'respingo'].filter((n) => !materials.records.some((r) => r.name === n)).length;
  })()`);
  expect(count).toBeLessThanOrEqual(MAX_MATERIALS);
  expect(errors).toEqual([]);
  await page.close();
}, 90_000);
