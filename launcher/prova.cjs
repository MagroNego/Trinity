/**
 * O teste do programa num computador de verdade: abre alguns lugares do jogo, vê se todos os shaders ligam e se a imagem tem cenário, e
 * grava fotos e um relatório. Sai com 0 se está tudo certo.
 */
const { app, BrowserWindow } = require('electron');
const { mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

module.exports = (dir, page, fence) => prove(dir, page, fence).catch((e) => { console.error(e); app.exit(2); });
async function prove(dir, page, fence) {
  mkdirSync(dir, { recursive: true });
  const report = { version: app.getVersion(), electron: process.versions.electron, system: `${process.platform} ${process.getSystemVersion()}`, places: [] };
  let bad = 0;
  for (const place of ['', 'vila', 'lua&onda=9', 'andar4&onda=1']) {
    const w = new BrowserWindow({ ...page, width: 1280, height: 720, show: true }), said = [];
    fence(w);
    w.webContents.on('console-message', (e) => { if (['error', 'warning'].includes(e.level)) said.push(String(e.message).slice(0, 400)); });
    const [id, wave] = place.split('&onda=');
    await w.loadFile(join(__dirname, 'jogo.html'), { query: { programa: '1', perfil: 'cinema', ...(id && { capitulo: id }), ...(wave && { onda: wave }) } });
    const ready = await w.webContents.executeJavaScript(`new Promise((done) => { const t = Date.now(), look = () => { const b = document.querySelector('#boot'); if (b.classList.contains('on')) done(true); else if (Date.now() - t > 150000 || /recusou|Falhou/.test(b.textContent)) done(b.textContent); else setTimeout(look, 250); }; look(); })`);
    await new Promise((r) => setTimeout(r, 9000));
    const boot = await w.webContents.executeJavaScript(`document.querySelector('#boot').classList.contains('on') ? '' : document.querySelector('#boot').textContent`);
    const gpu = await w.webContents.executeJavaScript(`(() => { const g = document.createElement('canvas').getContext('webgl2'), x = g.getExtension('WEBGL_debug_renderer_info'); return { name: g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER), textures: g.getParameter(g.MAX_TEXTURE_IMAGE_UNITS) }; })()`);
    const shot = await w.webContents.capturePage(), { width, height } = shot.getSize(), px = shot.toBitmap();
    // Tela sem cenário é quase toda da mesma cor: conta quantas faixas de brilho aparecem na metade direita.
    const seen = new Set(); let lit = 0, n = 0;
    for (let y = 0; y < height; y += 3) for (let x = width >> 1; x < width; x += 3) { const i = (y * width + x) * 4, l = (px[i] + px[i + 1] + px[i + 2]) / 3; seen.add(l >> 3); if (l > 40) lit++; n++; }
    writeFileSync(join(dir, `${id || 'titulo'}.png`), shot.toPNG());
    const ok = ready === true && !boot && seen.size > 12 && lit / n > 0.1;
    if (!ok) bad++;
    report.places.push({ place: id || 'titulo', ok, ready, boot, gpu, tones: seen.size, lit: +(lit / n).toFixed(3), said: said.slice(0, 6) });
    w.destroy();
  }
  writeFileSync(join(dir, 'relatorio.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  app.exit(bad ? 1 : 0);
}
