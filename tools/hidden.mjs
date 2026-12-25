/**
 * Mede quanto do herói fica tapado por outros personagens enquanto o jogador automático luta. A cada 0,2 s desenha a cena duas
 * vezes, com e sem os outros, e compara quantas amostras são dele.
 *   node tools/hidden.mjs [--wave 3] [--seconds 27]        3 é a valquíria; 0 a 2, as ondas
 */
import { open } from './browser.mjs';

const args = process.argv.slice(2), opt = (n, d) => Number(args.includes(n) ? args[args.indexOf(n) + 1] : d);
const wave = opt('--wave', 3), seconds = opt('--seconds', 27), PARTS = 3, STEP = 0.2;
const s = await open({ args: ['--ignore-gpu-blocklist'] });
const parts = await Promise.all(Array.from({ length: PARTS }, async (_, part) => {
  const page = await s.browser.newPage();
  page.on('pageerror', (e) => { console.error(e.message); process.exit(1); });
  await page.goto(`${s.url}play.html?w=640&h=360`);
  await page.waitForFunction(() => window.fightReady, null, { timeout: 60_000 });
  return page.evaluate(({ wave, seconds, part, PARTS, STEP }) => {
    const { game } = window, { engine } = game, hero = engine.characterAnchor, layer = engine.layers.character;
    const others = () => engine.scene.children.filter((o) => { let is = false; if (o !== hero && o.visible) o.traverse((m) => { is ||= !!m.isMesh && m.layers.isEnabled(1); }); return is; });
    let id = 0;
    hero.traverse((o) => { if (o.isMesh && !id) { const u = { uObjectId: { value: 0 }, uFlash: { value: { copy() {} } }, uVanish: { value: 0 } }; o.onBeforeRender(null, null, null, null, { uniforms: u }); id = u.uObjectId.value; } });
    let pixels = new Uint8Array(0), VULTO = -1;
    try { VULTO = engine.materials.get('vulto').id; } catch { /* versão sem vulto */ }
    // Amostras do herói, separadas por como aparecem: o corpo mesmo, ou o vulto dele através de alguém.
    const count = () => {
      engine.render();
      const { width: w, height: h } = layer.gbuffer.target, ghost = VULTO;
      if (pixels.length !== w * h * 4) pixels = new Uint8Array(w * h * 4);
      engine.renderer.readRenderTargetPixels(layer.gbuffer.target, 0, 0, w, h, pixels, undefined, 2);
      let body = 0, through = 0;
      for (let i = 0; i < pixels.length; i += 4) if (pixels[i + 1] + pixels[i + 2] * 256 === id) { if (pixels[i] === ghost) through++; else body++; }
      return { body, through };
    };
    game.skipTo(wave);
    const total = Math.round(seconds / STEP), from = Math.floor((total * part) / PARTS), to = Math.floor((total * (part + 1)) / PARTS), out = [];
    for (let i = 0; i < to; i++) {
      window.advance(STEP);
      if (game.fight.stage === 'vitoria') break;
      if (i < from) continue;
      const seen = count(), hide = others();
      for (const o of hide) o.visible = false;
      const all = count().body;
      for (const o of hide) o.visible = true;
      if (all > 40) out.push({ t: (i + 1) * STEP, body: seen.body / all, through: seen.through / all, state: game.fight.boss?.state ?? '' });
    }
    return out;
  }, { wave, seconds, part, PARTS, STEP });
}));
await s.close();
const all = parts.flat(), share = (f) => `${((all.filter(f).length / all.length) * 100).toFixed(0)}%`, mean = (k) => `${((all.reduce((n, o) => n + o[k], 0) / all.length) * 100).toFixed(0)}%`;
console.log(`${all.length} instantes, onda ${wave}`);
console.log(`corpo à vista, em média: ${mean('body')}   vulto: ${mean('through')}`);
console.log(`instantes com mais da metade do corpo tapada: ${share((o) => o.body < 0.5)}   quase todo tapado (90%): ${share((o) => o.body < 0.1)}`);
console.log(`instantes em que menos da metade dele se lê, contando o vulto: ${share((o) => o.body + o.through < 0.5)}`);
if (args.includes('--list')) console.log([...all].sort((a, b) => a.body - b.body).slice(0, 12).map((o) => `${o.t.toFixed(1)}s ${o.state} corpo ${(o.body * 100).toFixed(0)}% vulto ${(o.through * 100).toFixed(0)}%`).join('\n'));
