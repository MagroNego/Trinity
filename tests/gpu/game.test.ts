/** O jogo de verdade no navegador: teclas, enquadramento, luzes e efeitos da luta. */
import type { Page } from 'playwright-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error módulo .mjs de ferramenta, sem tipos
import { open } from '../../tools/browser.mjs';

let session: { browser: { newPage(o: object): Promise<Page> }; url: string; close(): Promise<void> };
beforeAll(async () => { session = await open(); }, 60_000);
afterAll(() => session?.close());

const visit = async (path: string, frozen: boolean, saved?: object) => {
  const page = await session.browser.newPage({ viewport: { width: 320, height: 180 } }), errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) errors.push(m.text()); });
  if (saved) await page.addInitScript((t) => localStorage.setItem('trinity.jornada.1', t), JSON.stringify(saved));
  if (frozen) await page.clock.install({ time: 0 });
  await page.goto(session.url + path);
  // O jogo se monta no tempo de verdade: o relógio só para depois da tela de carregamento.
  if (frozen) { await page.waitForFunction(() => document.querySelector('#boot')!.classList.contains('on'), null, { timeout: 45_000 }); await page.clock.pauseAt(60_000); }
  return { page, errors };
};
const play = async (page: Page, seconds: number) => { for (let i = Math.round(seconds * 20); i > 0; i--) await page.clock.fastForward(50); };

describe('index.html', () => {
  let page: Page, errors: string[];
  const state = () => page.evaluate(`(async () => {
    const { game: { fight, engine } } = await import('/src/game/main.ts'), h = fight.hero;
    return { x: h.x, z: h.z, act: h.act && h.act.kind, moon: h.moon, stage: fight.stage, zoom: engine.camera.pixelsPerUnit, height: document.querySelector('canvas').height };
  })()`) as Promise<{ x: number; z: number; act: string | null; moon: number; stage: string; zoom: number; height: number }>;
  beforeAll(async () => { ({ page, errors } = await visit('index.html?capitulo=lua', true)); await state(); await play(page, 0.1); }, 60_000);

  it('anda para o lado da tecla: esquerda na tela é -x +z', async () => {
    const a = await state();
    await page.keyboard.down('KeyA');
    await play(page, 1);
    await page.keyboard.up('KeyA');
    const b = await state();
    expect(b.x).toBeLessThan(a.x - 1);
    expect(b.z).toBeGreaterThan(a.z + 1);
  }, 60_000);
  it('com a tecla da câmera apertada a roda do mouse afasta; solta, não faz nada', async () => {
    const a = await state();
    await page.mouse.wheel(0, 300);
    await play(page, 0.8);
    expect((await state()).zoom).toBe(a.zoom);
    await page.keyboard.down('KeyZ');
    for (let i = 0; i < 4; i++) await page.mouse.wheel(0, 100);
    await page.keyboard.up('KeyZ');
    await play(page, 1);
    const b = await state();
    expect(b.zoom).toBeLessThan(a.zoom * 0.82);
    // De longe a letra encolhe, e na volta é a de antes.
    const cell = () => page.evaluate("import('/src/game/main.ts').then(({ game }) => game.engine.layers.scenery.options.cellWidth)");
    expect(await cell()).toBe(8);
    await page.keyboard.down('KeyZ');
    for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -100);
    await page.keyboard.up('KeyZ');
    await play(page, 1);
    expect((await state()).zoom).toBe(a.zoom);
    expect(await cell()).toBe(10);
  }, 60_000);
  it('espaço investe, J ataca, e o painel mostra a recarga', async () => {
    await play(page, 0.5);
    await page.keyboard.press('Space');
    await play(page, 0.1);
    expect((await state()).act).toBe('investida');
    // Gastou uma de três: continua acesa, com dois pontos. Gastas as três, apaga até voltarem.
    const lit = () => page.locator('.poder[data-poder=investida].pronto').count(), left = () => page.locator('.poder[data-poder=investida] b').textContent();
    expect([await lit(), await left()]).toEqual([1, '··']);
    for (let i = 0; i < 2; i++) { await play(page, 0.25); await page.keyboard.press('Space'); }
    await play(page, 0.15);
    expect([await lit(), await left()]).toEqual([0, '']);
    await play(page, 2.2);
    await page.keyboard.press('KeyJ');
    await play(page, 0.1);
    expect((await state()).act).toBe('golpe');
    expect(await page.locator('.poder[data-poder=investida].pronto').count()).toBe(1);
  }, 60_000);
  it('o mouse mira, o botão esquerdo é a ceifa, e o direito apara e, segurado, guarda', async () => {
    const hero = () => page.evaluate("import('/src/game/main.ts').then(({ game }) => ({ kind: game.fight.hero.act?.kind, index: game.fight.hero.act?.index, charge: game.fight.hero.act?.charge ?? 0, look: game.fight.hero.look, heading: game.fight.hero.heading, at: game.spot() }))") as Promise<{ kind?: string; index?: number; charge: number; look: number | null; heading: number; at: [number, number] }>;
    await play(page, 1);
    // Quem estiver por perto não pode interromper: aqui só interessa a mira.
    await page.evaluate("import('/src/game/main.ts').then(({ game }) => { game.fight.foes = []; game.fight.ambushed = true; game.fight.hero.act = null; })");
    const { at } = await hero(), { width, height } = page.viewportSize()!, [x, y] = [at[0] * width, at[1] * height];
    // Para a direita da tela é +x -z no chão; para baixo, +x +z.
    await page.mouse.move(x + 90, y);
    await play(page, 0.1);
    expect((await hero()).look).toBeCloseTo((Math.PI * 3) / 4, 0);
    await page.mouse.down();
    await page.mouse.up();
    await play(page, 0.1);
    expect(await hero()).toMatchObject({ kind: 'golpe', index: 0 });
    expect(Math.abs((await hero()).heading - (Math.PI * 3) / 4)).toBeLessThan(0.35);
    await play(page, 1.2);
    await page.mouse.move(x, y + 60);
    await page.mouse.down({ button: 'right' });
    await play(page, 0.1);
    expect((await hero()).kind).toBe('aparo');
    await play(page, 0.5);
    const held = await hero();
    expect(held.kind).toBe('guarda');
    expect(Math.abs(held.heading - Math.PI / 4)).toBeLessThan(0.35);
    await page.mouse.up({ button: 'right' });
    await play(page, 0.2);
    expect((await hero()).kind).toBeUndefined();
    // As sete teclas de skill: com Shift, elas e os botões do mouse são outras.
    const cast = async (keys: () => Promise<void>, shift = false) => {
      await page.evaluate("import('/src/game/main.ts').then(({ game }) => { const h = game.fight.hero; h.act = null; h.moon = 100; for (const m in h.moves) h.moves[m] = 0; })");
      if (shift) await page.keyboard.down('ShiftLeft');
      await keys();
      if (shift) await page.keyboard.up('ShiftLeft');
      await play(page, 0.1);
      const move = await page.evaluate("import('/src/game/main.ts').then(({ game }) => game.fight.hero.act?.move)");
      await play(page, 0.1);
      return move;
    };
    const key = (k: string) => () => page.keyboard.press(k), click = async () => { await page.mouse.down(); await page.mouse.up(); }, right = async () => { await page.mouse.down({ button: 'right' }); await page.mouse.up({ button: 'right' }); };
    expect([await cast(key('KeyQ')), await cast(key('KeyE')), await cast(key('KeyF')), await cast(key('KeyR'))]).toEqual(['colheita', 'condensacao', 'chute', 'marca']);
    expect([await cast(key('KeyQ'), true), await cast(key('KeyF'), true), await cast(click, true), await cast(right, true)]).toEqual(['caca', 'preamar', 'encalco', 'vazante']);
    await page.evaluate("import('/src/game/main.ts').then(({ game }) => { game.fight.hero.act = null; })");
    // Só o Espaço investe. Shift sozinho não faz nada num toque; com outra tecla, é a skill.
    const ready = "import('/src/game/main.ts').then(({ game }) => { Object.assign(game.fight.hero, { act: null, dash: 0, moon: 20, flask: 0 }); game.fight.flasks = 30; })", act = "import('/src/game/main.ts').then(({ game }) => game.fight.hero.act?.kind)";
    await play(page, 0.4);
    await page.evaluate(ready);
    await page.keyboard.press('ShiftLeft');
    await play(page, 0.08);
    expect(await page.evaluate(act)).toBeUndefined();
    await page.keyboard.press('Space');
    await play(page, 0.08);
    expect(await page.evaluate(act)).toBe('investida');
    await play(page, 0.6);
    // Segurado andando, corre, sem investir antes.
    await page.evaluate(ready);
    await page.keyboard.down('KeyD');
    await page.keyboard.down('ShiftLeft');
    await play(page, 0.2);
    expect(await page.evaluate(act)).toBeUndefined();
    await page.keyboard.up('ShiftLeft');
    await page.keyboard.up('KeyD');
    await play(page, 0.6);
    // O frasco: devolve lua, e o painel conta quantos restam.
    await page.evaluate(ready);
    await page.keyboard.press('Digit1');
    await play(page, 0.1);
    expect(await page.evaluate("import('/src/game/main.ts').then(({ game }) => [game.fight.hero.moon > 59, game.fight.flasks])")).toEqual([true, 29]);
    expect(await page.locator('.poder[data-poder=frasco] b').textContent()).toBe('x29');
    // L abre o painel da lanterna por cima do jogo parado, com o painel da luta ainda à vista; o risco muda nas regras na hora.
    const lantern = "import('/src/game/main.ts').then(({ game }) => [game.fight.lantern.on, game.fight.lantern.at])", panel = () => page.evaluate("[document.querySelector('.tela.lanterna:not(.sai)') !== null, document.querySelector('#hud').classList.contains('fora')]");
    const closeup = () => page.evaluate<number>("import('/src/game/main.ts').then(({ game }) => game.engine.camera.pixelsPerUnit)"), far = await closeup();
    await page.keyboard.press('KeyL');
    await play(page, 0.4);
    expect(await panel()).toEqual([true, false]);
    // Ele a ergue até o rosto, e a câmera chega perto.
    await play(page, 1.2);
    expect(await closeup()).toBeGreaterThan(far * 1.8);
    await page.keyboard.press('ArrowDown');
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowLeft');
    expect(await page.evaluate(lantern)).toEqual([true, 0.35]);
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Enter');
    expect(await page.evaluate(lantern)).toEqual([false, 0.35]);
    expect(await page.evaluate("JSON.parse(localStorage.getItem('trinity.opcoes.3')).lantern")).toEqual({ on: false, at: 0.35 });
    await page.keyboard.press('KeyL');
    await play(page, 0.4);
    expect(await panel()).toEqual([false, false]);
    await play(page, 1.2);
    expect(await closeup()).toBeLessThan(far * 1.1);
    await page.evaluate("import('/src/game/main.ts').then(({ game }) => { game.fight.hero.act = null; })");
    // Quem ataca pelo teclado volta a mirar para onde anda.
    await page.keyboard.press('KeyJ');
    await play(page, 0.1);
    expect((await hero()).look).toBeNull();
    await play(page, 1);
  }, 60_000);
  it('Shift segurado andando corre, e a corrida segue depois de soltar', async () => {
    const run = () => page.evaluate("import('/src/game/main.ts').then(({ game: { fight } }) => [fight.running, fight.hero.speed])") as Promise<[boolean, number]>;
    await page.keyboard.down('KeyD');
    await page.keyboard.down('ShiftLeft');
    await play(page, 0.7);
    await page.keyboard.up('ShiftLeft');
    await play(page, 0.2);
    const [on, speed] = await run();
    await page.keyboard.up('KeyD');
    await play(page, 0.8);
    expect(on).toBe(true);
    expect(speed).toBeGreaterThan(6);
    expect((await run())[0]).toBe(false);
    // De volta para onde estava: os testes seguintes contam com isso.
    await page.keyboard.down('KeyA');
    await play(page, 0.8);
    await page.keyboard.up('KeyA');
    await play(page, 1.4);
  }, 60_000);
  it('o quadro mostra o mesmo tanto de mundo em qualquer altura de tela', async () => {
    const a = await state();
    await page.setViewportSize({ width: 480, height: 270 });
    await play(page, 0.2);
    const b = await state();
    expect(b.height).toBe(270);
    expect(b.zoom / 270).toBeCloseTo(a.zoom / 180, 1);
    // Entre a casa e a arena há um trecho com nove luzes: a mais distante, já na borda da tela, fica de fora.
    expect(errors.filter((e) => !/: 1 luz\(es\) além do limite/.test(e))).toEqual([]);
  }, 60_000);
});

describe('menus', () => {
  let page: Page, errors: string[];
  const screen = () => page.evaluate("document.querySelector('.tela:not(#hud):not(.sai)')?.classList[1] ?? null");
  const place = () => page.evaluate("import('/src/game/main.ts').then(({ game }) => ({ id: game.worlds.id, stage: game.fight.stage, scale: game.graphics.scale, width: document.querySelector('canvas').width }))") as Promise<{ id: string; stage: string; scale: number; width: number }>;
  const press = async (...keys: string[]) => { for (const k of keys) { await page.keyboard.press(k); await play(page, 0.4); } };
  beforeAll(async () => { ({ page, errors } = await visit('index.html', true)); await place(); await play(page, 0.1); }, 60_000);

  it('o título não oferece lugares: o mundo é um só, e se anda até eles', async () => {
    expect(await screen()).toBe('titulo');
    expect(await page.locator('.tela.titulo .item').allTextContents()).toEqual(['Novo jogo', 'Opções', 'Controles']);
    expect((await place()).id).toBe('bosque');
  });
  it('todas as telas abrem com alguma coisa dentro', async () => {
    const empty = await page.evaluate(`(async () => {
      const { screens } = await import('/src/game/main.ts'), { menu } = screens, bad = [];
      for (const n of ['opcoes', 'controles', 'pausa', 'combos', 'derrota', 'loja', 'vender', 'equipamento', 'lanterna', 'igreja', 'torre', 'diario', 'skills', 'novo', 'titulo']) { menu.close(); menu.open(n); if (!document.querySelector('.tela.' + n + ':not(.sai) button')) bad.push(n); }
      return bad;
    })()`);
    expect(empty).toEqual([]);
    await play(page, 0.4);
    expect(await screen()).toBe('titulo');
  }, 30_000);
  it('as opções valem na hora e ficam guardadas', async () => {
    const before = await place();
    await press('ArrowDown', 'Enter');
    expect(await screen()).toBe('opcoes');
    const cell = () => page.evaluate("import('/src/game/main.ts').then(({ game }) => game.engine.layers.scenery.options.cellWidth)");
    expect(await cell()).toBe(10);
    await press(...Array<string>(5).fill('ArrowDown'), 'ArrowRight'); // quatro de som, a qualidade e, enfim, as letras
    expect([await cell(), (await place()).scale]).toEqual([12, 1]); // finas para pequenas: só a célula muda
    await press('ArrowRight');
    const after = await place();
    expect([after.scale, after.width]).toEqual([0.75, before.width * 0.75]);
    expect(JSON.parse(await page.evaluate("localStorage.getItem('trinity.opcoes.3')"))).toMatchObject({ quality: 'sua', graphics: { scale: 0.75 } });
    await press('ArrowLeft', 'ArrowLeft', 'Escape');
    expect(await cell()).toBe(10);
  }, 60_000);
  it('uma tecla trocada funciona no jogo, e Esc pausa e volta', async () => {
    await press('ArrowDown', 'Enter');
    expect(await screen()).toBe('controles');
    await press(...Array<string>(6).fill('ArrowDown'), 'Enter', 'KeyL', 'Escape');
    // Do título, novo jogo abre os três espaços; no segundo, vazio, a jornada começa sem tocar no primeiro.
    await press('ArrowDown', 'Enter');
    expect(await screen()).toBe('novo');
    expect(await page.locator('.tela.novo .linha').allTextContents()).toEqual(['I · Vazio', 'II · Vazio', 'III · Vazio']);
    await page.evaluate("localStorage.setItem('trinity.jornada.1', JSON.stringify({ level: 9 }))");
    await page.keyboard.press('ArrowDown'); await play(page, 0.4);
    // Recarregar monta o jogo outra vez, e isso corre no tempo de verdade.
    await page.clock.resume();
    await Promise.all([page.waitForNavigation(), page.keyboard.press('Enter')]);
    await page.waitForFunction(() => document.querySelector('#boot')?.classList.contains('on'), null, { timeout: 45_000 });
    await page.clock.pauseAt(3_600_000);
    // Daqui em diante só se conferem telas e regras: não é preciso desenhar a cena.
    await page.evaluate("import('/src/game/main.ts').then(({ game }) => { game.engine.render = () => {}; })");
    expect(await page.evaluate("[localStorage.getItem('trinity.espaco'), JSON.parse(localStorage.getItem('trinity.jornada.1')).level]")).toEqual(['1', 9]);
    await play(page, 2);
    expect([(await place()).id, await screen()]).toEqual(['bosque', null]);
    // Jornada nova começa pela abertura e pela primeira conversa: Esc passa por cima das duas.
    await press('Escape');
    await play(page, 4);
    expect(await page.evaluate("document.querySelector('.conversa').classList.contains('on')")).toBe(true);
    await press('Escape');
    await play(page, 1);
    await page.keyboard.press('KeyL');
    await play(page, 0.1);
    expect(await page.evaluate("import('/src/game/main.ts').then(({ game }) => game.fight.hero.act?.kind)")).toBe('investida');
    await press('Escape');
    expect(await screen()).toBe('pausa');
    await press('ArrowDown', 'Enter');
    expect(await screen()).toBe('skills');
    await press('Enter');
    expect(await screen()).toBe('combos');
    expect(await page.locator('.combos .linha').first().locator('.golpe .rato').count()).toBe(5);
    await press('Escape', 'Escape');
    expect(await screen()).toBe('pausa');
    const x = await page.evaluate("import('/src/game/main.ts').then(({ game }) => game.fight.since)");
    await play(page, 0.5);
    expect(await page.evaluate("import('/src/game/main.ts').then(({ game }) => game.fight.since)")).toBe(x);
    await press('Escape');
    expect(await screen()).toBe(null);
    expect(errors.filter((e) => !/: 1 luz\(es\) além do limite/.test(e))).toEqual([]);
  }, 60_000);
});

describe('o que se lê', () => {
  it('nenhum texto dos menus fica em cima de outro, em nenhum tamanho de janela, e a linha escolhida está sempre à vista', async () => {
    const { page, errors } = await visit('index.html', true), bad: string[] = [];
    for (const [width, height] of [[1920, 1080], [1652, 1079], [1280, 720], [1024, 768]] as const) {
      await page.setViewportSize({ width, height });
      for (const name of ['opcoes', 'controles', 'combos', 'skills', 'vender']) {
        const found = await page.evaluate(`(async () => {
          const { screens: { menu } } = await import('/src/game/main.ts'), out = [];
          menu.open('${name}');
          const root = [...document.querySelectorAll('.tela.${name}:not(.sai)')].at(-1), rows = root.querySelectorAll('.tabela .linha, .altar button');
          root.querySelectorAll('*').forEach((e) => { e.style.animation = 'none'; e.style.transition = 'none'; });
          for (const at of [0, rows.length >> 1, rows.length - 1]) {
            menu.select(at);
            if (getComputedStyle(rows[at]).visibility === 'hidden') out.push('${name}: linha ' + at + ' fora de vista');
            const list = [...rows].filter((r) => getComputedStyle(r).visibility !== 'hidden').at(-1).getBoundingClientRect(), about = root.querySelector('.sobre').getBoundingClientRect(), tips = root.querySelector('.dica').getBoundingClientRect(), head = root.querySelector('h1').getBoundingClientRect(), first = root.querySelector('.tabela, .altar').getBoundingClientRect();
            if (list.bottom > about.top && root.querySelector('.sobre').textContent) out.push('${name}: lista sobre a explicação em ${width}x${height}');
            if (about.bottom > tips.top) out.push('${name}: explicação sobre as dicas em ${width}x${height}');
            if (head.bottom > first.top) out.push('${name}: título sobre a lista em ${width}x${height}');
          }
          return out;
        })()`) as string[];
        bad.push(...found);
      }
    }
    expect(bad).toEqual([]);
    expect(errors).toEqual([]);
    await page.close();
  }, 60_000);

  it('no diário, tudo o que está escrito cabe no papel, em nenhuma página um texto fica em cima de outro, e a folha vira', async () => {
    const done = ['sino', 'outono', 'chuva', 'calor', 'clareira', 'galhada', 'brasa', 'galope', 'couro'], { page, errors } = await visit('index.html', true, { level: 9, diary: { open: ['babel', 'geada', 'gota', 'sono'], done, tally: { sono: 3 }, follow: 'gota' } }), bad: string[] = [];
    for (const [width, height] of [[1920, 1080], [1652, 1079], [1280, 720], [1024, 768]] as const) {
      await page.setViewportSize({ width, height });
      bad.push(...(await page.evaluate(`(async () => {
        const { screens: { menu } } = await import('/src/game/main.ts'), { BOOK } = await import('/src/game/ui/paint.ts'), out = new Set(), rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
        await document.fonts.load('1rem Fondamento');
        menu.open('diario');
        const root = [...document.querySelectorAll('.tela.diario:not(.sai)')].at(-1), notes = root.querySelectorAll('.nota'), mid = innerWidth / 2, foot = BOOK.page.foot * rem, half = BOOK.page.half * rem;
        const over = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 2 && b.top < a.bottom - 2;
        for (let at = 0; at < notes.length; at++) {
          menu.select(at);
          const shown = [...notes].filter((n) => !n.classList.contains('fora')), right = [...root.querySelectorAll('.direita h2, .direita p, .direita .conta')], name = notes[at].dataset.pagina + ' em ${width}x${height}';
          if (!shown.includes(notes[at])) out.add(name + ': fora da página aberta');
          for (const e of [...shown, ...right, root.querySelector('.folio')]) { const b = e.getBoundingClientRect(); if (b.bottom > foot || b.left < mid - half || b.right > mid + half) out.add(name + ': passa do papel: ' + e.textContent.slice(0, 20)); }
          for (const e of right) { const r = document.createRange(); r.selectNodeContents(e); const b = [...r.getClientRects()], pic = root.querySelector('.rabisco').getBoundingClientRect(); if (e.tagName === 'H2' && b.some((q) => over(q, pic))) out.add(name + ': título sobre o desenho'); }
          right.forEach((a, i) => { for (const b of right.slice(i + 1)) if (over(a.getBoundingClientRect(), b.getBoundingClientRect())) out.add(name + ': ' + a.textContent.slice(0, 12) + ' sobre ' + b.textContent.slice(0, 12)); });
          if (over(shown.at(-1).getBoundingClientRect(), root.querySelector('.folio').getBoundingClientRect())) out.add(name + ': lista sobre o número');
        }
        return [...out].slice(0, 8);
      })()`) as string[]));
    }
    // As duas metades: o que falta, com a história até aqui no fim, e o que já foi, em páginas separadas. As setas dos lados viram a folha.
    const head = () => page.locator('.tela.diario:not(.sai) .esquerda h2').textContent(), lines = () => page.locator('.tela.diario:not(.sai) .nota:not(.fora)').count();
    await page.evaluate("import('/src/game/main.ts').then(({ screens: { menu } }) => menu.open('diario'))");
    expect([await head(), await lines()]).toEqual(['O que falta', 5]);
    await page.keyboard.press('ArrowRight');
    expect([await head(), await lines()]).toEqual(['O que já foi', 8]);
    await page.keyboard.press('ArrowRight');
    expect(await lines()).toBe(1);
    expect(bad).toEqual([]);
    expect(errors).toEqual([]);
    await page.close();
  }, 60_000);

  it('na igreja, nenhum texto fica em cima de outro, com dois pedidos abertos e a fala mais comprida, e as velas acendem e se apagam', async () => {
    const { page, errors } = await visit('index.html', true, { level: 13, sparks: 6620, skills: { chute: 4, caca: 3 }, diary: { open: ['sono', 'coro'], done: ['sino'], tally: { sono: 6 }, follow: null } }), bad: string[] = [];
    for (const [width, height] of [[1920, 1080], [1652, 1079], [1280, 720], [1024, 768]] as const) {
      await page.setViewportSize({ width, height });
      bad.push(...(await page.evaluate(`(async () => {
        const { screens: { menu } } = await import('/src/game/main.ts'), { PAGES } = await import('/src/game/diary.ts'), out = new Set();
        menu.talk('celeste');
        const root = [...document.querySelectorAll('.tela.igreja:not(.sai)')].at(-1), all = root.querySelectorAll('button:not(.volta)'), says = PAGES.filter((p) => p.by === 'celeste').flatMap((p) => [p.ask, p.thanks]).sort((a, b) => b.length - a.length)[0];
        root.querySelectorAll('*').forEach((e) => { e.style.animation = 'none'; e.style.transition = 'none'; });
        root.querySelector('.onde q').textContent = says;
        const ink = (e) => { const r = document.createRange(); r.selectNodeContents(e); return [...r.getClientRects()].filter((b) => b.width > 1); }, over = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 3 && b.top < a.bottom - 3;
        for (let at = 0; at < all.length; at++) {
          menu.select(at);
          const texts = [...root.querySelectorAll('h1, .onde, .bolsa, .pontos, .altar .linha > span, .numero, .degrau > b, .degrau > .valor, .dote > b, .sobre, .soma, .dica')].map((e) => [e.className + ':' + e.textContent.slice(0, 14), ink(e)]);
          for (const [name, rects] of texts) if (rects.some((b) => b.left < 0 || b.right > innerWidth || b.bottom > innerHeight)) out.add(name + ' sai da tela em ${width}x${height}');
          texts.forEach(([a, x], i) => { for (const [b, y] of texts.slice(i + 1)) if (x.some((p) => y.some((q) => over(p, q)))) out.add(a + ' sobre ' + b + ' em ${width}x${height}'); });
        }
        return [...out].slice(0, 8);
      })()`) as string[]));
    }
    expect(bad).toEqual([]);
    // Pelo teclado e pelo mouse: acende, apaga, e sobe de nível.
    await page.setViewportSize({ width: 1280, height: 720 });
    const state = () => page.evaluate("import('/src/game/main.ts').then(({ screens: { menu } }) => { const j = menu.host.journey; return [j.level, j.skills.aparo, j.skills.chute, document.querySelectorAll('.tela.igreja:not(.sai) .vela.acesa').length]; })") as Promise<number[]>;
    await page.evaluate("import('/src/game/main.ts').then(({ screens: { menu } }) => { menu.open('titulo'); menu.talk('celeste'); menu.select([...document.querySelectorAll('.tela.igreja:not(.sai) button:not(.volta)')].findIndex((b) => b.textContent.startsWith('Aparar'))); })");
    expect(await state()).toEqual([13, 1, 4, 15]);
    await page.keyboard.press('Enter');
    expect(await state()).toEqual([13, 2, 4, 16]);
    await page.keyboard.press('KeyQ');
    expect(await state()).toEqual([13, 1, 4, 15]);
    const kick = page.locator('.tela.igreja:not(.sai) .dote', { hasText: 'Chute' }).locator('.vela');
    await kick.nth(3).click();
    expect(await state()).toEqual([13, 1, 3, 14]);
    await kick.nth(3).click();
    expect(await state()).toEqual([13, 1, 4, 15]);
    await page.locator('.tela.igreja:not(.sai) .degrau').click();
    expect((await state())[0]).toBe(14);
    expect(errors).toEqual([]);
    await page.close();
  }, 60_000);

  it('na pausa do programa, com todas as linhas, nada fica em cima de nada nem na beira da tela', async () => {
    const { page, errors } = await visit('index.html?capitulo=bosque&programa', true, { coins: 640, level: 3 }), bad: string[] = [];
    for (const [width, height] of [[1920, 1080], [1652, 1079], [1280, 720], [1024, 768]] as const) {
      await page.setViewportSize({ width, height });
      bad.push(...(await page.evaluate(`(async () => {
        const { screens: { menu } } = await import('/src/game/main.ts'), out = new Set();
        menu.open('pausa');
        const root = [...document.querySelectorAll('.tela.pausa:not(.sai)')].at(-1), items = [...root.querySelectorAll('.item b')], edge = parseFloat(getComputedStyle(document.documentElement).fontSize) * 1.5;
        root.querySelectorAll('*').forEach((e) => { e.style.animation = 'none'; e.style.transition = 'none'; });
        if (items.length < 10) out.add('só ' + items.length + ' linhas');
        for (let at = 0; at < items.length; at++) {
          menu.select(at);
          const parts = [['título', 'h1'], ['lugar', '.onde'], ['explicação', '.sobre'], ['dicas', '.dica'], ...items.map((e) => [e.textContent, e])].map(([name, e]) => { const n = typeof e === 'string' ? root.querySelector(e) : e, r = document.createRange(); r.selectNodeContents(n); return [name, r.getBoundingClientRect()]; }).filter(([, b]) => b.width > 1);
          for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) { const [a, p] = parts[i], [b, q] = parts[j], slack = i > 3 && j > 3 ? p.height * 0.35 : 1; if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - slack && q.top < p.bottom - slack) out.add(a + ' sobre ' + b + ' em ${width}x${height}, linha ' + at); }
          for (const [name, p] of parts) if (p.right > innerWidth - edge || p.bottom > innerHeight - edge || p.top < edge || p.left < edge) out.add(name + ' na beira em ${width}x${height}');
        }
        return [...out].slice(0, 6);
      })()`) as string[]));
    }
    expect(bad).toEqual([]);
    expect(errors).toEqual([]);
    await page.close();
  }, 60_000);
  it('na bolsa, nada fica em cima de nada, em nenhum tamanho de janela, com o item de texto mais comprido', async () => {
    const { page, errors } = await visit('index.html', true, { coins: 640, level: 3, owned: ['dente', 'ambar', 'cobre', 'sal', 'vigilia', 'viagem', 'noturna', 'eco', 'vendaval'], worn: ['dente', 'viagem', 'cobre', 'sal'], pantry: { seiva: 5 }, bag: { retalho: 120 } }), bad: string[] = [];
    for (const [width, height] of [[1920, 1080], [1652, 1079], [1280, 720], [1024, 768]] as const) {
      await page.setViewportSize({ width, height });
      bad.push(...(await page.evaluate(`(async () => {
        const { screens: { menu } } = await import('/src/game/main.ts'), out = new Set();
        menu.open('equipamento');
        const root = [...document.querySelectorAll('.tela.equipamento:not(.sai)')].at(-1), cells = [...root.querySelectorAll('.vao')];
        root.querySelectorAll('*').forEach((e) => { e.style.animation = 'none'; e.style.transition = 'none'; });
        for (let at = 0; at < cells.length; at++) {
          menu.select(at);
          const parts = [['título', 'h1'], ['grades', '.guarda'], ['ficha', '.ficha'], ['contas', '.soma'], ['dicas', '.dica'], ['moedas', '.bolsa'], ...[...root.querySelectorAll('.lugar')].map((e, i) => ['lugar ' + i, e])].map(([name, e]) => [name, (typeof e === 'string' ? root.querySelector(e) : e).getBoundingClientRect()]);
          for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) { const [a, p] = parts[i], [b, q] = parts[j]; if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1) out.add(a + ' sobre ' + b + ' em ${width}x${height}, espaço ' + at); }
          for (const [name, p] of parts) if (p.right > innerWidth + 1 || p.bottom > innerHeight + 1) out.add(name + ' fora da tela em ${width}x${height}, espaço ' + at);
        }
        return [...out].slice(0, 6);
      })()`) as string[]));
    }
    expect(bad).toEqual([]);
    expect(errors).toEqual([]);
    await page.close();
  }, 60_000);
  it('no painel da luta, com tudo ligado, nenhum texto fica em cima de outro nem sai da janela, no teclado e no controle', async () => {
    const { page, errors } = await visit('index.html?capitulo=lua', true, { coins: 640, sparks: 120, level: 3, flasks: 60, pantry: { seiva: 5, caldo: 2, torta: 1 }, quick: ['seiva', 'caldo'], taken: { comida: { id: 'torta', left: 492 }, pocao: { id: 'seiva', left: 92 } } }), bad: string[] = [];
    await page.evaluate("import('/src/game/main.ts').then(({ game }) => { game.skipTo(9); for (let i = 0; i < 3000 && !(game.fight.boss && game.fight.boss.state !== 'desce'); i++) game.step(1 / 60, { x: 0, z: 0 }); })");
    for (const [width, height] of [[1920, 1080], [1652, 1079], [1280, 720], [1024, 768]] as const) for (const pad of [false, true]) {
      await page.setViewportSize({ width, height });
      // O pior caso: tudo em recarga de dois algarismos, três algarismos de sequência e de luar, vida baixa, recado na tela.
      await page.evaluate(`import('/src/game/main.ts').then(({ game: { fight: f }, screens: { hud } }) => { for (const k in f.hero.moves) f.hero.moves[k] = 12; Object.assign(f.hero, { life: f.might.life * 0.22, moon: 100, dash: 1, flask: 3 }); Object.assign(f.streak, { n: 128, left: 2 }); hud.pad = ${pad}; hud.tell('acabaram os frascos: Firmina vende no Refúgio', 9); })`);
      await play(page, 0.1);
      const { alive, key, texts, blade, over } = await page.evaluate(`import('/src/game/main.ts').then(({ game: { fight }, screens: { menu, hud: { cold, sheet, size } } }) => {
        const hud = document.querySelector('#hud'), over = [], texts = [...hud.querySelectorAll('.poder em, .poder b:not(.vezes), .tecla-de, .vida, .luar, .efeitos b, .dona, .golpes, .aviso, .bolsa'), ...document.querySelectorAll('.voz .fala.on')].map((e) => {
          const r = document.createRange(); r.selectNodeContents(e);
          const boxes = [...r.getClientRects()].filter((b) => b.width > 1), of = (k, f) => f(...boxes.map((b) => b[k]));
          return boxes.length ? { name: [e.closest('.poder')?.dataset.poder, e.className || e.tagName, e.textContent.slice(0, 20)].filter(Boolean).join(' '), l: of('left', Math.min), r: of('right', Math.max), t: of('top', Math.min), b: of('bottom', Math.max) } : null;
        }).filter(Boolean);
        texts.forEach((a, i) => { if (a.l < 0 || a.t < 0 || a.r > innerWidth || a.b > innerHeight) over.push(a.name + ' fora da janela'); for (const b of texts.slice(i + 1)) if (a.l < b.r + 3 && b.l < a.r + 3 && a.t < b.b - 2 && b.t < a.b - 2) over.push(a.name + ' sobre ' + b.name); });
        return { alive: !menu.now && fight.hero.life > 0, key: document.querySelector('.poder[data-poder=chute] .tecla-de').textContent, texts: texts.length, blade: (cold.cols * sheet.w) / size.u, over };
      })`) as { alive: boolean; key: string; texts: number; blade: number; over: string[] };
      expect([alive, key === 'F', texts > 27], `${width}x${height}`).toEqual([true, !pad, true]);
      // A lâmina da vida tem o mesmo tamanho aparente em toda tela: ela não pode crescer por cima das poções.
      expect(Math.abs(blade - 57), `lâmina em ${width}x${height}`).toBeLessThan(0.5);
      bad.push(...over.map((o) => `${width}x${height} ${pad ? 'controle' : 'teclado'}: ${o}`));
    }
    expect(bad).toEqual([]);
    expect(errors).toEqual([]);
    await page.close();
  }, 60_000);
});

describe('o refúgio', () => {
  it('Firmina vende poções, e a bolsa as mostra e diz que cabem dois anéis', async () => {
    const { page, errors } = await visit('index.html?capitulo=refugio', true, { coins: 70, level: 3, heard: ['cena:firmina'], diary: { open: ['outono', 'galhada', 'espantalho'], done: ['sino'], tally: {}, follow: null } });
    const screen = () => page.evaluate("document.querySelector('.tela:not(#hud):not(.sai)')?.classList[1] ?? null"), game = (what: string) => page.evaluate(`import('/src/game/main.ts').then(({ game }) => { const f = game.fight; return ${what}; })`);
    await play(page, 6);
    expect(await game('[f.place.id, f.stage]')).toEqual(['bosque', 'refugio']);
    // Entre a barraca e a fonte.
    await game("(() => { const n = f.place.folk.find((k) => k.id === 'firmina'), a = f.place.arena, d = Math.hypot(a.x - n.x, a.z - n.z); Object.assign(f.hero, { x: n.x + ((a.x - n.x) / d) * 1.4, z: n.z + ((a.z - n.z) / d) * 1.4, act: null }); })()");
    await play(page, 0.3);
    expect(await game('f.near')).toBe('firmina');
    await page.keyboard.press('KeyT');
    // Sem novidade, é direto ao balcão: a primeira resposta é a loja.
    await play(page, 1.8);
    expect(await page.locator('.conversa .respostas button span').allTextContents()).toEqual(['Ver poções, comidas e frascos', 'Conversar', 'Até logo']);
    await page.keyboard.press('Enter');
    await play(page, 1);
    expect(await screen()).toBe('loja');
    // Os dois pedidos dela vêm no alto; o que se vende, embaixo.
    expect(await page.locator('.linha .gotica').allTextContents()).toEqual(expect.arrayContaining(['O caldo da Firmina', 'O espantalho', 'Frascos de luar']));
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await play(page, 0.2);
    expect(await page.locator('.linha.on .gotica').textContent()).toBe('Seiva de bétula');
    // Setenta moedas dão para duas seivas, de trinta e duas. A terceira não sai.
    const purse = () => page.evaluate("JSON.parse(localStorage.getItem('trinity.jornada.1')).coins");
    const seats = () => page.evaluate("[...document.querySelectorAll('.linha')].map((e) => Math.round(e.getBoundingClientRect().top))"), still = await seats();
    for (const left of [38, 6, 6]) { await page.keyboard.press('Enter'); await play(page, 0.3); expect(await purse()).toBe(left); }
    // Comprar acende a linha, e não a tira do lugar.
    expect(await seats()).toEqual(still);
    await page.keyboard.press('Escape');
    await play(page, 0.5);
    await page.keyboard.press('KeyI');
    await play(page, 1);
    expect(await screen()).toBe('equipamento');
    expect((await page.locator('.lugar span:last-child').allTextContents()).filter((t) => t.startsWith('Anel'))).toEqual(['Anel da lanterna', 'Anel da foice']);
    // Q passa das poções para o corpo, a última parte; as setas descem do pescoço ao anel.
    for (const key of ['KeyQ', 'ArrowDown', 'ArrowDown']) { await page.keyboard.press(key); await play(page, 0.2); }
    expect(await page.locator('.equipamento').textContent()).toContain('Cabem dois anéis ao mesmo tempo');
    // E passa às poções: três com que se começa e as duas compradas, na primeira tecla. No refúgio a vida está inteira, e ela não se gasta.
    await page.keyboard.press('KeyE');
    await play(page, 1);
    const chosen = async () => [await page.locator('.vao.on').getAttribute('aria-label'), await page.locator('.vao.on .marca').textContent(), await page.locator('.vao.on .conta').textContent()];
    expect(await chosen()).toEqual(['Seiva de bétula', '2', '5']);
    await page.keyboard.press('Enter');
    await play(page, 0.3);
    expect(await chosen()).toEqual(['Seiva de bétula', '2', '5']);
    // As próprias teclas escolhem, e nada sai do lugar; ela não some do painel quando acaba.
    const slots = () => page.evaluate("[...document.querySelectorAll('.vao')].map((e) => { const b = e.getBoundingClientRect(); return Math.round(b.left) + ',' + Math.round(b.top); })"), before = await slots();
    await page.keyboard.press('Digit3');
    await play(page, 0.3);
    expect(await chosen()).toEqual(['Seiva de bétula', '3', '5']);
    expect(await slots()).toEqual(before);
    expect(errors).toEqual([]);
    await page.close();
  }, 90_000);
  it('a conversa: ele se põe ao lado, a frase se completa antes de passar, a pergunta espera resposta, e cortar leva ao balcão', async () => {
    const { page, errors } = await visit('index.html?capitulo=refugio', true, { coins: 70, level: 3, diary: { open: ['outono'], done: ['sino'], tally: {}, follow: null } });
    const game = (what: string) => page.evaluate(`import('/src/game/main.ts').then(({ game }) => { const f = game.fight; return ${what}; })`), saved = (what: string) => page.evaluate(`JSON.parse(localStorage.getItem('trinity.jornada.1')).${what}`);
    const said = () => page.evaluate("[...document.querySelectorAll('.conversa .quem, .conversa .dito')].map((e) => e.textContent)"), shown = () => page.evaluate("document.querySelector('.conversa .dito').firstChild.textContent.length"), answers = () => page.locator('.conversa .respostas button span').allTextContents(), key = async (k: string, t = 0.12) => { await page.keyboard.press(k); await play(page, t); };
    await play(page, 1);
    await game("(() => { const n = f.place.folk.find((k) => k.id === 'firmina'), a = f.place.arena, d = Math.hypot(a.x - n.x, a.z - n.z); Object.assign(f.hero, { x: n.x + ((a.x - n.x) / d) * 1.4, z: n.z + ((a.z - n.z) / d) * 1.4, act: null }); })()");
    await key('KeyT');
    // Espera a cena abrir: os passos até lá levam até uns dois segundos.
    for (let n = 0; n < 24 && !(await page.evaluate("document.querySelector('.conversa').classList.contains('on')")); n++) await play(page, 0.15);
    const apart = (await game("(() => { const n = f.place.folk.find((k) => k.id === 'firmina'); return Math.hypot(n.x - f.hero.x, n.z - f.hero.z); })()")) as number;
    expect(apart).toBeGreaterThan(0.9);
    expect(apart).toBeLessThan(1.9);
    for (const [who, line] of [['Firmina', 'Ah, não. Essa lanterna de novo?'], ['', 'A senhora conhece ela?'], ['Firmina', 'Carreguei por onze meses. Eu sou a Firmina. Faço a comida e as poções daqui.'], ['Lua', 'Foram dez.'], ['Firmina', 'Onze. Quem carregou fui eu.']]) {
      expect(await said()).toEqual([who, line]);
      if ((await shown() as number) < line!.length) { await key('Enter'); expect(await said()).toEqual([who, line]); }
      if (who !== 'Firmina' || !line!.endsWith('fui eu.')) await key('Enter');
    }
    expect(await answers()).toEqual(['Por que a senhora desistiu?', 'O que eu preciso comprar?', 'Estou com fome.']);
    await play(page, 0.4);
    await key('ArrowDown'); await key('Enter');
    expect(await said()).toEqual(['', 'O que eu preciso comprar?']);
    // Ela tem dois pedidos, e faz um por conversa. O do espantalho é briga de nível quatro.
    await page.evaluate("import('/src/game/main.ts').then(({ screens: { menu } }) => { menu.host.journey.level = Math.max(4, menu.host.journey.level); })");
    await key('Escape', 0.5);
    for (const [before, asks] of [[1, 'galhada'], [2, 'espantalho']] as const) {
      expect(await answers()).toEqual(['Ver poções, comidas e frascos', 'Conversar', 'Até logo']);
      await key('ArrowDown'); await key('Enter');
      // Só vale quando a cena acaba.
      expect(await saved('diary.open')).toHaveLength(before);
      await key('Escape', 0.5);
      expect(await saved('diary.open')).toContain(asks);
    }
    // "Até logo", com o mouse: o clique que fecha a conversa não pode puxar outra.
    const bye = (await page.evaluate("(() => { const r = [...document.querySelectorAll('.conversa .respostas button')].at(-1).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()")) as [number, number];
    await page.mouse.move(...bye); await page.mouse.down(); await page.mouse.up();
    for (let n = 0; n < 8; n++) { await play(page, 0.3); expect(await page.evaluate("document.querySelector('.conversa').classList.contains('on')")).toBe(false); }
    expect(errors).toEqual([]);
    await page.close();
  }, 90_000);
  it('um pedido vai da conversa à entrega: entra no diário, conta na caçada, e ensina a peça nova', async () => {
    const { page, errors } = await visit('index.html?capitulo=bosque', true, { level: 5, coins: 9000, bag: { brasa: 2, galhada: 30 }, heard: ['bosque', 'mapa'], diary: { open: ['outono', 'clareira', 'brasa'], done: ['sino', 'galhada'], tally: { clareira: 10 }, follow: null } });
    const game = (what: string) => page.evaluate(`import('/src/game/main.ts').then(({ game, screens }) => { const f = game.fight, j = () => JSON.parse(localStorage.getItem('trinity.jornada.1')); return ${what}; })`), note = () => page.locator('#hud .aviso').textContent();
    await play(page, 0.5);
    // Dois caídos da Clareira fecham a conta; quem cai em outro lugar não conta.
    const fell = (round: string | null) => game(`(() => { const o = f.spawn('guerreiro', { x: f.hero.x + 9, z: f.hero.z }); o.state = 'anda'; if (${JSON.stringify(round)}) o.post = { x: o.x, z: o.z, pack: 'x', look: 0, round: { id: ${JSON.stringify(round)}, gain: 1 } }; const was = f.update.bind(f); f.update = (...a) => { was(...a); f.wound(o, 1e5, 0, false, false); f.update = was; }; })()`);
    await fell(null); await play(page, 0.2);
    await fell('clareira'); await play(page, 0.2);
    expect(await note()).toBe('Os soldados da clareira: 11 de 12');
    await fell('clareira'); await play(page, 0.2);
    expect(await note()).toBe('Os soldados da clareira: pronto, leve a Tobias');
    // O diário abre e fecha na mesma tecla, e confirmar marca o caminho de volta.
    await page.keyboard.press('KeyN'); await play(page, 0.3);
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
    expect([await game("screens.menu.now"), await game("screens.map.host.journey.goal")]).toEqual(['diario', 'refugio']);
    await page.keyboard.press('KeyN'); await play(page, 0.3);
    expect(await game('screens.menu.now')).toBeNull();
    // Mirela pede três brasas; com duas não aceita, com três aprende a peça.
    await page.keyboard.press('KeyN'); await play(page, 0.3);
    await game("screens.menu.talk('mirela')");
    const row = (name: string) => page.locator('.tela.loja:not(.sai) .linha', { hasText: name }).locator('.valor').textContent();
    expect([await row('Fogo que não apaga'), await row('Galho em brasa')]).toEqual(['2 de 3', 'por aprender']);
    await page.keyboard.press('Enter');
    expect(await row('Fogo que não apaga')).toBe('2 de 3');
    await game('(screens.map.host.journey.bag.brasa = 9, 0)');
    await page.keyboard.press('Enter');
    expect([await row('Fogo que não apaga'), await row('Galho em brasa')]).toEqual(['feito', '2100']);
    expect(await game('[j().diary.done.includes("brasa"), j().bag.brasa, j().coins]')).toEqual([true, 6, 9200]);
    expect(errors).toEqual([]);
    await page.close();
  }, 60_000);
  it('o herdeiro do outono: a conversa abre a prova, a prova abre a luta, ele se rende, e só então a força vai para a lanterna', async () => {
    const heard = ['cena:lua:comeco', 'cena:lua:chama', 'cena:lua:outono', 'cena:treino', 'licao:andar', 'marco:arvore', 'bosque', 'vila', 'passo'];
    const { page, errors } = await visit('index.html?capitulo=bosque', true, { level: 14, gifts: [], found: ['arvore'], heard, diary: { open: ['outono'], done: ['treino', 'sino'], tally: {}, follow: null } });
    const now = () => page.evaluate(`Promise.all([import('/src/game/main.ts'), import('/src/game/tasks.ts')]).then(([{ game: { fight: f }, screens: { box, menu } }, { TASKS }]) => ({ box: box.open, replies: document.querySelectorAll('.conversa .respostas button').length, heir: f.heir?.mode ?? null, task: TASKS.state.now?.id ?? null, panel: document.querySelector('#hud .prova').textContent, gifts: [...menu.host.journey.gifts], found: menu.host.journey.found.includes('prova-simao'), done: menu.host.journey.diary.done.includes('outono') }))`) as Promise<{ box: boolean; replies: number; heir: string | null; task: string | null; panel: string; gifts: string[]; found: boolean; done: boolean }>;
    const until = async (what: (o: Awaited<ReturnType<typeof now>>) => boolean, turn: () => Promise<void> = async () => {}) => { let o = await now(); for (let i = 0; i < 90 && !what(o); i++) { await turn(); await play(page, 0.4); o = await now(); } expect(what(o), JSON.stringify(o)).toBe(true); return o; };
    // A última resposta é sempre a que segue em frente.
    const talkOut = () => until((o) => !o.box, async () => { const { replies } = await now(); if (replies) await play(page, 0.7); for (let i = 1; i < replies; i++) { await page.keyboard.press('ArrowDown'); await play(page, 0.1); } await page.keyboard.press('Enter'); await play(page, 0.1); });
    const talk = async () => { await page.evaluate(`import('/src/game/main.ts').then(({ game: { fight: f } }) => { const e = f.heir.foe; Object.assign(f.hero, { x: e.x + 1.7, z: e.z + 1.1, act: null }); })`); await play(page, 0.4); await page.keyboard.press('KeyT'); await until((o) => o.box); await talkOut(); };
    // Quem joga: na prova ceifa o feixe mais perto; na luta o robô de sempre, com a vida segura, porque aqui importa o caminho e não quem luta melhor.
    await page.evaluate(`Promise.all([import('/src/game/main.ts'), import('/src/game/tasks.ts'), import('/src/game/bot.ts'), import('/src/world/heirs.ts'), import('/src/world/bosque.ts')]).then(([{ game }, { TASKS }, { createBot }, { STANDS }, { bosqueLand }]) => {
      const f = game.fight, up = f.update.bind(f), bot = createBot(), at = bosqueLand.at(...STANDS.find((s) => s.id === 'simao').at); game.engine.render = () => {};
      Object.assign(f.hero, { x: at.x + 3, z: at.z + 2 });
      const reap = () => { const s = TASKS.state, h = f.hero, n = s.wheat.map((q, i) => ({ i, x: q.x - h.x, z: q.z - h.z, d: Math.hypot(q.x - h.x, q.z - h.z) })).filter((o) => !s.now.cut[o.i]).sort((a, b) => a.d - b.d)[0]; return n.d < 1.9 ? { x: 0, z: 0, look: n, attack: true } : { x: n.x / n.d, z: n.z / n.d, look: n }; };
      f.update = (dt, o) => { const dueling = f.heir?.mode === 'luta'; if (dueling) { f.hero.life = Math.max(f.hero.life, 60); f.heir.foe.life = Math.min(f.heir.foe.life, f.heir.foe.most * 0.06); } return up(dt, dueling ? { ...o, ...bot(f) } : TASKS.state.now ? { ...o, ...reap() } : o); };
    })`);
    await until((o) => o.heir === 'espera');
    await talk();
    const task = await until((o) => o.task === 'simao');
    expect(task.panel).toContain('A última colheita');
    expect(task.found).toBe(false);
    // Ganha a colheita, nada foi colhido ainda: falta a luta.
    expect((await until((o) => o.found && !o.task)).gifts).toEqual([]);
    await talk();
    await until((o) => o.heir === 'luta');
    await until((o) => o.heir === 'rendido');
    expect((await now()).gifts).toEqual([]);
    // A despedida se abre sozinha; dita a última frase, ele vai embora e a força é da lanterna.
    await until((o) => o.box);
    await talkOut();
    const end = await until((o) => o.gifts.length > 0);
    expect(end).toMatchObject({ gifts: ['bosque'], heir: null, done: true });
    expect(errors).toEqual([]);
    await page.close();
  }, 110_000);
});

describe('crowford', () => {
  it('a reitora pede, o Heitor está na Casa Treze e tira uma carta antes do golpe, e depois dele a cidade muda e o Ciro vende a peça nova', async () => {
    const { page, errors } = await visit('index.html?capitulo=bosque', true, { level: 30, coins: 90000, gifts: ['bosque', 'chuva', 'neve'], found: ['arvore', 'prova-simao', 'prova-lidia', 'prova-abel'], heard: ['cena:lua:comeco', 'cena:lua:chama', 'cena:lua:calor', 'cena:lua:outono', 'cena:treino', 'licao:andar', 'marco:arvore', 'bosque', 'vila', 'passo', 'cena:augusta', 'cena:augusta:farol', 'cena:ciro'], diary: { open: [], done: ['treino', 'sino', 'outono', 'chuva', 'calor', 'lente', 'teo'], tally: {}, follow: null } });
    await page.evaluate(`Promise.all([import('/src/game/main.ts'), import('/src/game/bot.ts'), import('/src/world/bosque.ts'), import('/src/game/realms/crowford.ts')]).then(([{ game }, { createBot }, { bosqueLand }, { CROWFOLK }]) => {
      const f = game.fight, up = f.update.bind(f), bot = createBot(); game.engine.render = () => {};
      window.beside = (who) => { const [, u, v] = CROWFOLK.find(([id]) => id === who), at = bosqueLand.at(u + 0.9, v + 1.2); Object.assign(f.hero, { x: at.x, z: at.z, act: null }); };
      window.arena = () => { const p = bosqueLand.rounds.find((r) => r.id === 'heitor').packs[0]; Object.assign(f.hero, bosqueLand.stand({ x: p.x + 4, z: p.z + 4 }, 0.36), { act: null }); };
      window.saw = { cards: new Set(), foe: false };
      f.update = (dt, o) => { const h = f.foes.find((q) => q.kind === 'serpentario'); if (h) { saw.foe = true; f.foes = f.foes.filter((q) => q === h); f.hero.life = Math.max(f.hero.life, 60); if (saw.cards.size > 1) h.life = Math.min(h.life, h.most * 0.03); } const back = up(dt, h && h.state !== 'morto' ? { ...o, ...bot(f) } : o); game.engine.scene.traverse((q) => { if (q.name && /^[2-9]$/.test(q.name) && q.visible && q.parent.visible) saw.cards.add(q.name); }); return back; };
    })`);
    const now = () => page.evaluate(`import('/src/game/main.ts').then(({ game: { fight: f, engine }, screens: { box, menu, map } }) => { const j = map.host.journey; return { box: box.open, replies: document.querySelectorAll('.conversa .respostas button').length, near: f.near, open: j.diary.open, done: j.diary.done, saw: { foe: saw.foe, cards: saw.cards.size }, foes: f.foes.filter((q) => q.state !== 'morto').map((q) => q.kind), menu: menu.now }; })`) as Promise<{ box: boolean; replies: number; near: string | null; open: string[]; done: string[]; saw: { foe: boolean; cards: number }; foes: string[]; menu: string | null }>;
    const until = async (what: (o: Awaited<ReturnType<typeof now>>) => boolean, turn: () => Promise<void> = async () => {}) => { let o = await now(); for (let i = 0; i < 90 && !what(o); i++) { await turn(); await play(page, 0.4); o = await now(); } expect(what(o), JSON.stringify(o)).toBe(true); return o; };
    const talkOut = () => until((o) => !o.box, async () => { const { replies } = await now(); if (replies) await play(page, 0.7); for (let i = 1; i < replies; i++) { await page.keyboard.press('ArrowDown'); await play(page, 0.1); } await page.keyboard.press('Enter'); await play(page, 0.1); });
    const talk = async (who: string) => { await page.evaluate(`beside('${who}')`); await play(page, 1.2); expect((await now()).near).toBe(who); await page.keyboard.press('KeyT'); await until((o) => o.box); await talkOut(); };
    // Sem o pedido, a Casa Treze não tem ninguém no meio.
    await page.evaluate('arena()'); await play(page, 1.5);
    expect((await now()).saw.foe).toBe(false);
    await talk('augusta');
    expect((await now()).open).toContain('treze');
    await page.evaluate('arena()');
    await until((o) => o.saw.foe);
    const fought = await until((o) => o.saw.cards > 1 && !o.foes.includes('serpentario'));
    expect(fought.saw.cards).toBeGreaterThan(1);
    await play(page, 2);
    await talk('augusta');
    expect((await now()).done).toContain('treze');
    // A cidade contou até treze, e o Casaco de professor está na banca do Ciro.
    await page.evaluate("import('/src/game/main.ts').then(({ screens }) => screens.menu.talk('ciro'))"); await play(page, 0.4);
    const stall = await page.locator('.tela.loja:not(.sai)').textContent();
    for (const name of ['A carta do Louco', 'Anel do minuto', 'Lente da Iolanda', 'Casaco de professor']) expect(stall).toContain(name);
    expect(stall).not.toContain('Ponteiro parado');
    expect(errors).toEqual([]);
    await page.close();
  }, 110_000);
  it('a Brita entrega o Ashband; as teclas de sempre fazem o estalo inteiro; X volta para a foice, e a página de skills acompanha', async () => {
    const { page, errors } = await visit('index.html?capitulo=bosque', true, { level: 27, flasks: 99, bag: { carvao: 12 }, gifts: ['bosque', 'chuva', 'neve'], found: ['arvore', 'prova-simao', 'prova-lidia', 'prova-abel'], heard: ['cena:lua:comeco', 'cena:lua:chama', 'cena:lua:calor', 'cena:treino', 'licao:andar', 'bosque', 'vila', 'passo', 'cena:simao:fim', 'cena:lidia:fim', 'cena:abel:fim', 'cena:brita'], diary: { open: ['anel'], done: ['treino', 'sino', 'outono', 'chuva', 'calor', 'verdade', 'fornos'], tally: {}, follow: null } });
    await page.evaluate(`Promise.all([import('/src/game/main.ts'), import('/src/world/bosque.ts'), import('/src/game/realms/crowford.ts')]).then(([{ game }, { bosqueLand }, { CROWFOLK }]) => {
      const f = game.fight, up = f.update.bind(f); game.engine.render = () => {}; window.seen = [];
      window.beside = (who) => { const [, u, v] = CROWFOLK.find(([id]) => id === who), at = bosqueLand.at(u + 0.9, v + 1.2); Object.assign(f.hero, { x: at.x, z: at.z, act: null }); };
      window.wild = () => { const at = bosqueLand.at(204, 470); Object.assign(f.hero, { x: at.x, z: at.z, act: null, moon: 100 }); };
      f.update = (dt, o) => { const back = up(dt, o); f.foes = []; f.hero.moon = 100; for (const e of f.events) if (['punhado', 'brasas', 'estala', 'explode', 'flecha', 'skill', 'cinza'].includes(e.type)) seen.push(e.type); return back; };
    })`);
    const now = () => page.evaluate(`import('/src/game/main.ts').then(({ game: { fight: f }, screens: { box, map } }) => ({ box: box.open, replies: document.querySelectorAll('.conversa .respostas button').length, near: f.near, weapon: f.weapon, act: f.hero.act?.ash ?? null, shot: f.hero.act?.shot ?? null, ring: map.host.journey.ring, coal: map.host.journey.bag.carvao, seen: [...seen] }))`) as Promise<{ box: boolean; replies: number; near: string | null; weapon: string; act: string | null; shot: number | null; ring: boolean; coal: number; seen: string[] }>;
    const until = async (what: (o: Awaited<ReturnType<typeof now>>) => boolean, turn: () => Promise<void> = async () => {}) => { let o = await now(); for (let i = 0; i < 60 && !what(o); i++) { await turn(); await play(page, 0.3); o = await now(); } expect(what(o), JSON.stringify(o)).toBe(true); return o; };
    // Sem o anel, a tecla de trocar não faz nada.
    await page.keyboard.press('KeyX'); await play(page, 0.3);
    expect((await now()).weapon).toBe('foice');
    await page.evaluate("beside('brita')"); await play(page, 1.2);
    expect((await now()).near).toBe('brita');
    await page.keyboard.press('KeyT'); await until((o) => o.box);
    await until((o) => !o.box, async () => { const { replies } = await now(); if (replies) await play(page, 0.7); for (let i = 1; i < replies; i++) { await page.keyboard.press('ArrowDown'); await play(page, 0.1); } await page.keyboard.press('Enter'); });
    expect(await until((o) => o.weapon === 'anel')).toMatchObject({ ring: true, coal: 0 });
    // Longe da cidade: punhado, brasas e estalo, nas teclas da foice.
    await page.evaluate('wild(); seen.length = 0'); await page.mouse.move(200, 60); await play(page, 0.6);
    await page.keyboard.down('ShiftLeft'); await page.mouse.down(); await play(page, 0.1); await page.mouse.up(); await page.keyboard.up('ShiftLeft');
    await until((o) => o.seen.includes('punhado')); await play(page, 0.6);
    await page.keyboard.press('KeyF'); await until((o) => o.seen.includes('brasas')); await play(page, 0.5);
    await page.keyboard.down('ShiftLeft'); await page.keyboard.press('KeyF'); await play(page, 0.1); await page.keyboard.up('ShiftLeft');
    const { seen } = await until((o) => o.seen.includes('explode'));
    expect(seen.indexOf('estala')).toBeLessThan(seen.indexOf('explode'));
    expect(seen).not.toContain('skill');
    // Segurada, a flecha espera; solta, sai.
    await play(page, 1); await page.keyboard.down('KeyQ'); await play(page, 0.8);
    expect(await now()).toMatchObject({ act: 'flecha', shot: -1 });
    await page.keyboard.up('KeyQ'); await until((o) => o.seen.includes('flecha')); await play(page, 1);
    await page.keyboard.press('KeyK'); await play(page, 0.5);
    expect(await page.locator('.tela.igreja:not(.sai)').textContent()).toContain('Punhado de Cinzas');
    await page.keyboard.press('Escape'); await play(page, 0.5);
    await page.keyboard.press('KeyX'); await play(page, 0.4);
    expect((await now()).weapon).toBe('foice');
    await page.keyboard.press('KeyK'); await play(page, 0.5);
    expect(await page.locator('.tela.igreja:not(.sai)').textContent()).toContain('Caça às Bruxas');
    expect(errors).toEqual([]);
    await page.close();
  }, 90_000);
});

describe('os modos de imagem', () => {
  it('os cinco desenham o mundo inteiro, na letra de cada um, e trocar de um para outro no meio do jogo não quebra nada', async () => {
    const { page, errors } = await visit('index.html?capitulo=bosque', true);
    const seen = await page.evaluate(`(async () => {
      const { game } = await import('/src/game/main.ts'), { PROFILES } = await import('/src/game/graphics.ts'), { engine } = game, gl = engine.renderer.getContext(), out = {};
      for (const name of ['cinema', 'fraco', 'leve', 'equilibrado', 'fluido', 'cinema']) {
        const g = PROFILES[name], w = Math.round(960 * g.scale), h = Math.round(540 * g.scale);
        game.setGraphics(g); game.resize(w, h);
        for (let i = 0; i < 5; i++) { game.step(1 / 60, { x: 0.5, z: 0 }); engine.render(); }
        const px = new Uint8Array(w * h * 4), tones = new Set(); let lit = 0;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
        for (let i = 0; i < px.length; i += 28) { const l = (px[i] + px[i + 1] + px[i + 2]) / 3; tones.add(l >> 3); if (l > 24) lit++; }
        out[name] = { letter: engine.layers.detail.options.cellWidth, effort: engine.effort, samples: engine.layers.detail.options.samplesX * engine.layers.detail.options.samplesY, tones: tones.size, lit: lit / (px.length / 28), error: gl.getError() };
      }
      return out;
    })()`) as Record<string, { letter: number; effort: string; samples: number; tones: number; lit: number; error: number }>;
    expect(Object.fromEntries(Object.entries(seen).map(([k, v]) => [k, [v.letter, v.effort, v.samples]]))).toEqual({ cinema: [5, 'full', 15], fluido: [5, 'full', 15], equilibrado: [5, 'lean', 6], leve: [5, 'lean', 6], fraco: [4, 'lean', 6] });
    for (const [name, { tones, lit, error }] of Object.entries(seen)) {
      expect(error, name).toBe(0);
      expect(tones, name).toBeGreaterThan(14);
      // Nem mais claro nem mais escuro que o Cinema: a direção de arte é a mesma.
      expect(Math.abs(lit / seen['cinema']!.lit - 1), name).toBeLessThan(0.3);
    }
    expect(errors).toEqual([]);
    await page.close();
  }, 60_000);
});

describe('o mapa', () => {
  it('a fogueira fica em cima do chão, na altura em que ele está ali, com a chama à vista', async () => {
    const { page, errors } = await visit('index.html?capitulo=bosque', true, { coins: 0, sparks: 0, level: 5, seen: [], found: [], gifts: [] });
    // As cinco dos lugares mais altos: na 0.14.0 estavam debaixo da terra.
    const off = await page.evaluate(`(async () => {
      const { game: g } = await import('/src/game/main.ts'), { bosqueLand: land } = await import('/src/world/bosque.ts'), out = [];
      g.engine.render = () => {};
      const fires = land.marks.filter((m) => m.kind === 'pouso').sort((a, b) => land.rise(b.x, b.z) - land.rise(a.x, a.z)).slice(0, 5);
      for (const m of fires) {
        g.travel('bosque', { x: m.x, z: m.z + 1.6, heading: 0 });
        for (let i = 0; i < 20; i++) g.step(1 / 60, { x: 0, z: 0 });
        let best = 99;
        g.engine.scene.updateMatrixWorld(true);
        g.engine.scene.traverse((o) => { if (!o.isPointLight || !o.visible || o.color.getHexString() !== '86acff') return; const [x, y, z] = o.matrixWorld.elements.slice(12, 15); if (Math.hypot(x - m.x, z - m.z) < 1.5) best = y - land.rise(m.x, m.z); });
        out.push([m.name, land.rise(m.x, m.z), best]);
      }
      return out;
    })()`) as [string, number, number][];
    expect(off).toHaveLength(5);
    for (const [name, rise, y] of off) { expect(rise, name).toBeGreaterThan(1); expect(y, name).toBeCloseTo(0.55, 1); }
    expect(errors).toEqual([]);
    await page.close();
  }, 90_000);
  it('um clique põe um ponto, F leva ele até lá correndo, e Enter numa fogueira acesa o teleporta', async () => {
    const { page, errors } = await visit('index.html?capitulo=bosque', true, { coins: 0, sparks: 0, level: 5, seen: [], found: ['fogo:pouso-campo'], gifts: [] });
    await page.setViewportSize({ width: 960, height: 540 });
    const run = <T>(code: string) => page.evaluate(`(async () => { const { game, screens: { map } } = await import('/src/game/main.ts'), { bosqueLand: land } = await import('/src/world/bosque.ts'), { fight } = game, h = fight.hero, saved = () => JSON.parse(localStorage.getItem('trinity.jornada.1') ?? '{}'); ${code} })()`) as Promise<T>;
    // Sem placa de vídeo, desenhar tudo levaria minutos: um quadro do jogo e um do mapa bastam para achar erro de shader.
    const draw = (n: number) => run(`const e = game.engine; e.draw ??= e.render.bind(e); let left = ${n}; e.render = () => { if (left-- > 0) e.draw(); }`);
    await draw(1);
    await play(page, 2);
    // Shader montado no meio do jogo trava a tela, no Windows por perto de um segundo: abrir e fechar o mapa não pode montar nenhum.
    await run("const P = WebGL2RenderingContext.prototype, link = P.linkProgram; window.links = 0; P.linkProgram = function (p) { window.links++; return link.call(this, p); }");
    await page.keyboard.press('KeyM');
    await draw(1);
    await play(page, 1);
    expect(await run('return map.open')).toBe(true);
    // Um ponto na estrada ao sul, num lugar que o quadro de abertura mostra; o segundo sai com o botão direito.
    const spot = (u: number, v: number) => run<[number, number]>(`const p = land.stand(land.at(${u}, ${v}), 0.5), s = map.stage.screen(map.stage.place(p.x, p.z)); return s`), click = async (at: readonly number[], button: 'left' | 'right' = 'left') => { await page.mouse.click(at[0]! * 960, at[1]! * 540, { button }); await play(page, 0.1); };
    await click(await spot(5, 18));
    await click(await spot(-3, 33));
    expect(await page.locator('.pino').count()).toBe(2);
    await click([0.6, 0.3], 'right');
    expect(await page.locator('.pino').count()).toBe(1);
    const pin = await run<{ x: number; z: number }>('return saved().pins[0]'), want = await run<{ x: number; z: number }>('return land.at(5, 18)');
    expect(Math.hypot(pin.x - want.x, pin.z - want.z)).toBeLessThan(2.5);
    await page.keyboard.press('KeyF');
    await draw(1);
    await play(page, 1.2);
    expect(await run('return [map.open, fight.running]')).toEqual([false, true]);
    expect(await run('return window.links')).toBe(0);
    await play(page, 4);
    expect(await run(`return Math.hypot(h.x - ${pin.x}, h.z - ${pin.z}) < 3.5`)).toBe(true);
    expect(await run('return saved().pins')).toEqual([]);
    // Mexer nele devolve o controle.
    await run('fight.foes.length = 0');
    await page.keyboard.press('KeyM');
    await play(page, 0.6);
    await page.locator('.mapa .ponto', { hasText: 'Fogueira do Trigal' }).click();
    await play(page, 0.4);
    expect(await page.locator('.cartao .forte').textContent()).toContain('Teleportar');
    await page.keyboard.press('Enter');
    await play(page, 3);
    expect(await run("const m = land.mark('pouso-campo'); return [map.open, Math.hypot(h.x - m.x, h.z - m.z) < 4]")).toEqual([false, true]);
    expect(errors).toEqual([]);
    await page.close();
  }, 60_000);
  it('fechar o mapa não desmonta o chão em volta dele, nem por um quadro', async () => {
    const { page, errors } = await visit('index.html?capitulo=bosque', true, { coins: 0, sparks: 0, level: 5, seen: [], found: [], gifts: [] });
    const run = <T>(code: string) => page.evaluate(`(async () => { const { game: { engine: E }, screens: { map } } = await import('/src/game/main.ts'); ${code} })()`) as Promise<T>, count = () => run<[boolean, number]>('return [map.open, E.scene.children.filter((o) => o.visible).length]');
    await run('E.render = () => {}');
    await play(page, 1.5);
    const [, before] = await count(), seen: [boolean, boolean, number][] = [];
    for (let round = 0; round < 2; round++) {
      await page.keyboard.press('KeyM');
      await play(page, 0.4);
      const [open] = await count();
      await page.keyboard.press('KeyM');
      // Um quadro só: é nele que o chão sumia.
      await play(page, 0.05);
      const [after, left] = await count();
      seen.push([open, after, before - left]);
    }
    // Na 0.18.0 sumiam mais de cem peças ao fechar, e voltavam uma por vez. Um efeito ou outro que acaba sozinho não conta.
    for (const [open, after, lost] of seen) { expect([open, after]).toEqual([true, false]); expect(lost).toBeLessThan(20); }
    expect(errors).toEqual([]);
    await page.close();
  }, 90_000);
  it('uma tela por vez: com o mapa aberto, a tecla do diário troca de tela, e nada fica preso por baixo', async () => {
    const { page, errors } = await visit('index.html?capitulo=bosque', true, { coins: 0, sparks: 0, level: 5, seen: [], found: ['fogo:pouso-campo'], gifts: [] });
    const now = () => page.evaluate(`import('/src/game/main.ts').then(({ game, screens: { map, menu } }) => { game.engine.render = () => {}; return [map.open, menu.now ?? '']; })`) as Promise<[boolean, string]>, key = async (code: string) => { await page.keyboard.press(code); await play(page, 0.4); return now(); };
    await now();
    await play(page, 1);
    expect(await key('KeyM')).toEqual([true, '']);
    expect(await key('KeyN')).toEqual([false, 'diario']);
    expect(await key('KeyK')).toEqual([false, 'skills']);
    // As skills se veem de qualquer lugar; subir de nível e acender vela, só com a irmã Celeste.
    const lit = () => page.evaluate("import('/src/game/main.ts').then(({ screens: { menu } }) => JSON.stringify([menu.host.journey.level, menu.host.journey.skills]))"), before = await lit();
    for (const code of ['ArrowDown', 'Enter', 'ArrowDown', 'ArrowDown', 'Enter', 'KeyE', 'KeyQ']) await key(code);
    expect([await lit(), await key('ArrowUp')]).toEqual([before, [false, 'skills']]);
    expect(await key('KeyI')).toEqual([false, 'equipamento']);
    expect(await key('KeyM')).toEqual([true, '']);
    expect(await key('KeyL')).toEqual([false, 'lanterna']);
    expect(await key('KeyL')).toEqual([false, '']);
    // Livre outra vez: ele anda.
    const at = () => page.evaluate(`import('/src/game/main.ts').then(({ game: { fight: { hero } } }) => hero.x)`) as Promise<number>, x = await at();
    await page.keyboard.down('KeyD');
    await play(page, 0.8);
    await page.keyboard.up('KeyD');
    expect(Math.abs(await at() - x)).toBeGreaterThan(0.8);
    expect(errors).toEqual([]);
    await page.close();
  }, 60_000);
  it('jornada nova: a abertura toca, pula, e ela se apresenta; perguntar não tira dali, responder solta o jogo com a seta para o espantalho, e o treino a leva ao Refúgio', async () => {
    const { page, errors } = await visit('index.html', true);
    await page.evaluate(`sessionStorage.setItem('trinity.entra', 'nova')`);
    await page.clock.resume();
    await page.reload();
    await page.waitForFunction(() => document.querySelector('#boot')!.classList.contains('on'), null, { timeout: 45_000 });
    await page.clock.pauseAt(120_000);
    const now = () => page.evaluate(`import('/src/game/main.ts').then(({ game, screens: { film, box } }) => { game.engine.render = () => {}; return { film: film.on, box: box.open, said: document.querySelector('.conversa .dito').textContent, replies: [...document.querySelectorAll('.conversa .respostas button')].map((b) => b.textContent) }; })`) as Promise<{ film: boolean; box: boolean; said: string; replies: string[] }>;
    const until = async (what: (o: Awaited<ReturnType<typeof now>>) => boolean, turn: () => Promise<void> = async () => {}) => { let o = await now(); for (let i = 0; i < 90 && !what(o); i++) { await turn(); await play(page, 0.4); o = await now(); } expect(what(o)).toBe(true); return o; };
    const next = async () => { await page.keyboard.press('Enter'); await play(page, 0.1); await page.keyboard.press('Enter'); };
    await until((o) => o.film);
    await play(page, 2);
    await page.keyboard.press('Escape');
    expect((await until((o) => o.box)).said).toBe('Bom dia! Dormiu bem?');
    const asked = (await until((o) => o.replies.length > 0, next)).replies;
    expect(asked).toHaveLength(4);
    await play(page, 4);
    await page.keyboard.press('Enter');
    expect((await until((o) => o.replies.length > 0 && o.replies.length < 4, next)).replies).toEqual(asked.slice(1));
    // Cortar vale como a resposta que segue em frente.
    await play(page, 4);
    await page.keyboard.press('Escape');
    await until((o) => !o.box && !o.film);
    const kept = (scene: string) => page.evaluate(`JSON.parse(localStorage.getItem('trinity.jornada.1')).goal + ' ' + JSON.parse(localStorage.getItem('trinity.jornada.1')).heard.includes('cena:${scene}')`);
    // Primeiro o espantalho; feito o combo nele, uma vez devagar e outra de enfiada, a seta passa para o Refúgio.
    expect(await kept('lua:comeco')).toBe('treino true');
    await play(page, 0.2);
    await page.evaluate(`import('/src/game/main.ts').then(({ game: { fight: f } }) => {
      const up = f.update.bind(f), d = f.dummy, list = ['encalco', 'chute', 'preamar', 'condensacao', 'colheita', 'reversa', 'vazante', 'caca'], order = [...list, ...list];
      Object.assign(f.hero, { x: d.x + 2.5, z: d.z });
      f.update = (dt, o) => { const m = order[0], r = up(dt, m ? { ...o, look: { x: d.x - f.hero.x, z: d.z - f.hero.z }, ...(m === 'reversa' ? { parry: true } : { skill: m }) } : o); if (f.events.some((e) => e.type === 'skill' && e.move === m)) order.shift(); return r; };
    })`);
    await play(page, 14);
    expect(await kept('treino')).toBe('refugio true');
    expect(errors).toEqual([]);
    await page.close();
  }, 90_000);
});

describe('a luta desenhada', () => {
  it('zoom sem salto na passagem para a arena, luzes dentro do limite e cenário inteiro até a vitória', async () => {
    const { page, errors } = await visit('play.html?w=320&h=180', false);
    await page.waitForFunction('window.fightReady', null, { timeout: 50_000 });
    // Em texto porque o Vitest reescreveria a função.
    const seen = await page.evaluate(`(() => {
      const { game } = window, zooms = [], stages = new Set();
      for (const wave of [2, 3]) {
        game.skipTo(wave);
        for (let i = 0; i < 170 && game.fight.stage !== 'vitoria' && (wave === 3 || !game.fight.boss); i++) { const { boss, hero } = game.fight; hero.life = Math.max(hero.life, 60); if (boss && boss.state !== 'desce') boss.life = Math.min(boss.life, 900); /* aqui importa a imagem até a vitória, e não quem luta melhor */ window.advance(0.5); game.engine.render(); zooms.push(game.engine.camera.pixelsPerUnit); stages.add(game.fight.stage); }
      }
      return { low: Math.min(...zooms), high: Math.max(...zooms), stages: [...stages] };
    })()`) as { low: number; high: number; stages: string[] };
    expect(seen.stages).toEqual(expect.arrayContaining(['onda', 'descida', 'chefe', 'vitoria']));
    // Com o chefe longe, o quadro abre até 0,64 para caberem os dois.
    expect(seen.low).toBeGreaterThanOrEqual(Math.round((112 * 0.52) / 6) - 1);
    expect(seen.high).toBeLessThanOrEqual(Math.round(165 / 6) + 1);
    expect(errors).toEqual([]);
  }, 100_000);

  it('atrás da valquíria o herói aparece como vulto, e nada mais muda na imagem', async () => {
    const { page, errors } = await visit('play.html?w=640&h=360', false);
    await page.waitForFunction('window.fightReady', null, { timeout: 50_000 });
    const seen = await page.evaluate(`(() => {
      const { game } = window, { engine } = game, layer = engine.layers.character, hero = engine.characterAnchor, ghost = engine.materials.get('vulto').id;
      game.skipTo(3);
      for (let i = 0; i < 200 && game.fight.boss?.state !== 'anda'; i++) window.advance(0.1);
      // Atrás dela, do ponto de vista da câmera; parado, para não depender de onde o robô estaria.
      const { boss, hero: h } = game.fight, away = engine.camera.object.getWorldDirection(hero.position.clone()).setY(0).normalize();
      Object.assign(h, { x: boss.x + away.x * 1.7, z: boss.z + away.z * 1.7, act: null, safe: 9 });
      game.step(1 / 60, { x: 0, z: 0 });
      game.follow(Infinity);
      const ids = () => { engine.render(); const { width: w, height: h } = layer.gbuffer.target, p = new Uint8Array(w * h * 4); engine.renderer.readRenderTargetPixels(layer.gbuffer.target, 0, 0, w, h, p, undefined, 2); return new Uint32Array(p.buffer); };
      const on = ids();
      engine.through(hero, [], 'vulto');
      const off = ids();
      let through = 0, elsewhere = 0, own = 0, empty = 0, id = 0;
      for (let i = 0; i < on.length; i++) if ((on[i] & 1023) === ghost) { through++; id = (on[i] >> 10) & 0x3fff; }
      for (let i = 0; i < on.length; i++) {
        const is = (on[i] & 1023) === ghost;
        if (!is && on[i] !== off[i]) elsewhere++;      // mudou fora do vulto
        if (is && off[i] === 0) empty++;               // vulto onde não havia ninguém tapando
        if (is && ((off[i] >> 10) & 0x3fff) === id) own++; // vulto por cima do próprio corpo à vista
      }
      const twins = []; hero.traverse((o) => { if (o.renderOrder) twins.push(o); });
      return { through, elsewhere, empty, own, left: twins.length };
    })()`) as Record<string, number>;
    expect(seen.through).toBeGreaterThan(300);
    expect(seen).toMatchObject({ elsewhere: 0, empty: 0, own: 0, left: 0 });
    expect(errors).toEqual([]);
  }, 60_000);
});
