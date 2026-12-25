/** Sobe o Vite e abre um Chromium. Usado pela captura, pelo teste de GPU e pela medição. */
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { posix, win32 } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const CANDIDATES = ['chromium', 'google-chrome-stable', 'google-chrome', 'brave', 'vivaldi-stable', 'microsoft-edge-stable'];

/** No Windows não há `command -v`: o navegador é procurado onde os instaladores o põem. O Edge já vem com o sistema. */
const WINDOWS = ['Google\\Chrome\\Application\\chrome.exe', 'BraveSoftware\\Brave-Browser\\Application\\brave.exe', 'Chromium\\Application\\chrome.exe',
  'Vivaldi\\Application\\vivaldi.exe', 'Microsoft\\Edge\\Application\\msedge.exe'];

/** A pasta do projeto, terminada em barra. `pathname` não serve: no Windows ele vem como `/C:/...`, e com os espaços trocados por %20. */
export const rootOf = (url, windows = process.platform === 'win32') => fileURLToPath(new URL('..', url), { windows }).replace(/[\\/]?$/, windows ? win32.sep : posix.sep);

export function findBrowser({ platform = process.platform, env = process.env, exists = existsSync } = {}) {
  if (env.CHROME_PATH) return env.CHROME_PATH;
  if (platform === 'win32') {
    const homes = [env.ProgramFiles, env['ProgramFiles(x86)'], env.LOCALAPPDATA].filter(Boolean);
    for (const name of WINDOWS) for (const home of homes) if (exists(win32.join(home, name))) return win32.join(home, name);
    throw new Error('Nenhum navegador Chromium encontrado. Instale o Chrome ou defina CHROME_PATH com o caminho do navegador (no Prompt de Comando: set CHROME_PATH=C:\\pasta\\chrome.exe)');
  }
  if (exists('/opt/pw-browsers/chromium')) return '/opt/pw-browsers/chromium';
  for (const name of CANDIDATES) {
    try { return execFileSync('sh', ['-c', `command -v ${name}`], { encoding: 'utf8' }).trim(); } catch { /* tenta o próximo */ }
  }
  throw new Error('Nenhum navegador Chromium encontrado. Instale um (ex.: sudo pacman -S chromium) ou defina CHROME_PATH=/caminho/do/navegador');
}

export async function open({ headless = true, args = [], ignoreDefaultArgs } = {}) {
  const root = rootOf(import.meta.url);
  const server = await createServer({ root, logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
  await server.listen();
  const url = server.resolvedUrls.local[0];
  const browser = await chromium.launch({ headless, executablePath: findBrowser(), args, ignoreDefaultArgs });
  return { server, browser, url, async close() { await browser.close(); await server.close(); } };
}
