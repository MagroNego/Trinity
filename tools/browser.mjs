/** Sobe o Vite e abre um Chromium. Usado pela captura, pelo teste de GPU e pela medição. */
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const CANDIDATES = ['chromium', 'google-chrome-stable', 'google-chrome', 'brave', 'vivaldi-stable', 'microsoft-edge-stable'];

export function findBrowser() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  if (existsSync('/opt/pw-browsers/chromium')) return '/opt/pw-browsers/chromium';
  for (const name of CANDIDATES) {
    try { return execFileSync('sh', ['-c', `command -v ${name}`], { encoding: 'utf8' }).trim(); } catch { /* tenta o próximo */ }
  }
  throw new Error('Nenhum navegador Chromium encontrado. Instale um (ex.: sudo pacman -S chromium) ou defina CHROME_PATH=/caminho/do/navegador');
}

export async function open({ headless = true, args = [], ignoreDefaultArgs } = {}) {
  const root = new URL('..', import.meta.url).pathname;
  const server = await createServer({ root, logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
  await server.listen();
  const url = server.resolvedUrls.local[0];
  const browser = await chromium.launch({ headless, executablePath: findBrowser(), args, ignoreDefaultArgs });
  return { server, browser, url, async close() { await browser.close(); await server.close(); } };
}
