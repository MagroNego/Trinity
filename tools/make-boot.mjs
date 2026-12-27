/**
 * Desenha a chama da tela de carregamento e a escreve em `index.html`, entre as marcas `<!-- chama -->`.
 *   node tools/make-boot.mjs
 *
 * É a mesma chama do painel do jogo (`flame`, em `src/game/ui/paint.ts`), em três tamanhos: a brasa, o meio e a inteira. Ela vai pronta na página
 * porque aparece antes de qualquer código carregar, e anda só por opacidade: o navegador a move à parte, sem parar enquanto o jogo é montado.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'vite';
import { rootOf } from './browser.mjs';

const root = rootOf(import.meta.url), COLS = 63, ROWS = 47, FRAMES = 12, STEP = 0.095, CELL = { w: 6, h: 10 };
const vite = await createServer({ root, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' });
const { flame } = await vite.ssrLoadModule('/src/game/ui/paint.ts');
/** Os tons, do azul fundo ao branco: a cor de cada letra vai para o mais perto. */
const TONES = [[0.12, 0.25, 0.77], [0.2, 0.39, 0.92], [0.33, 0.56, 1], [0.6, 0.75, 1], [0.93, 0.96, 1]];
const nearest = (c) => TONES.reduce((best, t, i) => { const d = t.reduce((n, v, k) => n + (v - c[k]) ** 2, 0); return d < best[1] ? [i, d] : best; }, [0, Infinity])[0];
const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
function frame(share, t) {
  const cells = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  const page = { ...CELL, cols: COLS, rows: ROWS, tone() {}, ink(x, y, ch, color, a = 1) { if (a > 0.3 && cells[y]?.[x] !== undefined) cells[y][x] = [ch, nearest(color)]; } };
  flame(page, (COLS / 2) * CELL.w, (ROWS - 3) * CELL.h, 31 * CELL.h, 11.4 * CELL.w, share, t);
  return cells.map((row) => {
    let html = '', run = '', tone = -1;
    const close = () => { if (run) html += tone < 0 ? run : `<b class="t${tone}">${escape(run)}</b>`; run = ''; };
    for (const c of row) { const k = c ? c[1] : -1; if (k !== tone) { close(); tone = k; } run += c ? c[0] : ' '; }
    if (tone >= 0) close();
    return html;
  }).join('\n');
}
const sets = [0.08, 0.5, 0.99].map((share, i) => `<div class="fogo f${i + 1}">${Array.from({ length: FRAMES }, (_, k) => `<pre style="--k:${k}">${frame(share, 3 + i * 7 + k * STEP)}</pre>`).join('')}</div>`).join('\n');
const file = join(root, 'index.html'), page = readFileSync(file, 'utf8'), [head, tail] = ['<!-- chama -->', '<!-- /chama -->'].map((m) => { const i = page.indexOf(m); if (i < 0) throw new Error(`index.html não tem ${m}`); return i; });
writeFileSync(file, `${page.slice(0, head)}<!-- chama -->\n${sets}\n${page.slice(tail)}`);
console.log(`index.html: ${(sets.length / 1000).toFixed(1)} kB de chama, ${FRAMES} quadros em 3 tamanhos`);
await vite.close();
process.exit(0);
