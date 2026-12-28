/** O programa: abre a janela de entrada, guarda as escolhas dela e abre o jogo sem navegador nenhum em volta. */
const { app, BrowserWindow, ipcMain, Menu, screen, shell } = require('electron');
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

// Num notebook com duas placas, a forte. E nada de recusar placa por lista: o jogo diz ele mesmo se algo falhar.
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
// O jogo não fala com ninguém: nem atualização de componente, nem dicionário, nem telemetria.
for (const s of ['disable-component-update', 'disable-background-networking', 'disable-domain-reliability', 'no-pings']) app.commandLine.appendSwitch(s);
if (!app.requestSingleInstanceLock()) app.quit();

/** `sua` é a imagem montada opção por opção dentro do jogo: a janela só a mostra, porque quem sabe dela é ele. */
const CHOICES = { quality: ['fraco', 'leve', 'equilibrado', 'cinema', 'fluido', 'sua'], screen: ['cheia', 'janela'] };
const place = () => join(app.getPath('userData'), 'launcher.json');
const fresh = { quality: 'cinema', screen: 'cheia' };
function load() {
  try {
    const old = JSON.parse(readFileSync(place(), 'utf8'));
    return { quality: CHOICES.quality.includes(old.quality) ? old.quality : fresh.quality, screen: CHOICES.screen.includes(old.screen) ? old.screen : fresh.screen };
  } catch { return { ...fresh, first: true }; }
}
const save = (s) => { try { mkdirSync(app.getPath('userData'), { recursive: true }); writeFileSync(place(), JSON.stringify(s)); } catch { /* sem permissão: vale só agora */ } };

/** `turned`: a imagem foi escolhida agora, na janela de entrada. Só assim ela passa por cima da que o jogo guardou. */
let front = null, game = null, chosen = fresh, turned = false;
const page = { backgroundColor: '#060915', autoHideMenuBar: true, show: false, icon: join(__dirname, 'icone.png'), webPreferences: { preload: join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false } };
/** Nenhuma página daqui sai para a rede: um endereço de fora abre no navegador da pessoa. */
const fence = (w) => {
  w.webContents.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) void shell.openExternal(url); return { action: 'deny' }; });
  w.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) e.preventDefault(); });
};

function openFront() {
  front = new BrowserWindow({ ...page, width: 1000, height: 600, resizable: false, maximizable: false, fullscreenable: false, title: 'Trinity' });
  fence(front);
  void front.loadFile(join(__dirname, 'entrada.html'));
  front.once('ready-to-show', () => front.show());
  front.on('closed', () => { front = null; });
}
function openGame() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize, full = chosen.screen === 'cheia';
  game = new BrowserWindow({ ...page, width: Math.min(1600, width), height: Math.min(900, height), minWidth: 960, minHeight: 540, fullscreen: full, title: 'Trinity' });
  fence(game);
  void game.loadFile(join(__dirname, 'jogo.html'), { query: { programa: '1', perfil: chosen.quality, ...(turned && { trocou: '1' }) } });
  game.once('ready-to-show', () => { game.show(); game.focus(); front?.close(); });
  game.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && k.key === 'F11') { game.setFullScreen(!game.isFullScreen()); e.preventDefault(); } });
  game.on('closed', () => { game = null; app.quit(); });
}

ipcMain.handle('estado', () => ({ ...load(), version: app.getVersion() }));
ipcMain.handle('placa', async () => { try { const { auxAttributes, gpuDevice } = await app.getGPUInfo('complete'); return { name: auxAttributes?.glRenderer ?? '', software: /swiftshader|basic render|llvmpipe/i.test(auxAttributes?.glRenderer ?? ''), count: gpuDevice?.length ?? 0 }; } catch { return { name: '', software: false, count: 0 }; } });
ipcMain.handle('imagem', (_e, q) => { if (CHOICES.quality.includes(q) && q !== chosen.quality) { chosen = { ...chosen, quality: q }; save(chosen); } });
ipcMain.handle('jogar', (_e, s) => { turned = !!s?.turned; chosen = { quality: CHOICES.quality.includes(s?.quality) ? s.quality : fresh.quality, screen: CHOICES.screen.includes(s?.screen) ? s.screen : fresh.screen }; save(chosen); if (!game) openGame(); });
ipcMain.handle('sair', () => app.quit());

app.on('second-instance', () => { const w = game ?? front; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
/** No teste uma janela fecha antes de a outra abrir, e o programa não pode sair no meio. */
const proof = process.argv.find((a) => a.startsWith('--prova='))?.slice(8);
app.on('window-all-closed', () => { if (!proof) app.quit(); });
void app.whenReady().then(async () => {
  Menu.setApplicationMenu(null);
  // Para o teste automático: abre o jogo, espera ele dizer que está pronto, fotografa e sai com o resultado no código de saída.
  if (proof) return void require('./prova.cjs')(proof, page, fence);
  openFront();
});
