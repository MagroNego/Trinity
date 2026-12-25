/**
 * Extrai os contornos vetoriais dos glifos ASCII da fonte e grava em JSON.
 *
 * Por que não usar canvas.fillText() em tempo de execução: o resultado muda com o
 * sistema, o hinting e a fonte instalada. Com contornos e rasterizador próprios, o
 * atlas é idêntico em qualquer máquina e pode ser testado em Node, sem navegador.
 *
 * Uso: npm run atlas:outlines
 */
import { readFileSync, writeFileSync } from 'node:fs';
import opentype from 'opentype.js';

const WEIGHTS = { medium: 500, heavy: 800 };
const CURVE_STEPS = 8;
const root = new URL('..', import.meta.url);
const pkg = new URL('node_modules/@fontsource/jetbrains-mono/', root);

/** Converte os comandos de curva em polígonos: lista de [x0, y0, x1, y1, ...]. */
function flatten(commands) {
  const contours = [];
  let current = [];
  let x0 = 0, y0 = 0;
  const push = (x, y) => current.push(Math.round(x), Math.round(y));
  const close = () => { if (current.length >= 6) contours.push(current); current = []; };
  for (const c of commands) {
    if (c.type === 'M') { close(); push(c.x, c.y); }
    else if (c.type === 'L') push(c.x, c.y);
    else if (c.type === 'Q' || c.type === 'C') {
      for (let i = 1; i <= CURVE_STEPS; i++) {
        const t = i / CURVE_STEPS, u = 1 - t;
        if (c.type === 'Q') push(u * u * x0 + 2 * u * t * c.x1 + t * t * c.x, u * u * y0 + 2 * u * t * c.y1 + t * t * c.y);
        else push(
          u ** 3 * x0 + 3 * u * u * t * c.x1 + 3 * u * t * t * c.x2 + t ** 3 * c.x,
          u ** 3 * y0 + 3 * u * u * t * c.y1 + 3 * u * t * t * c.y2 + t ** 3 * c.y,
        );
      }
    } else if (c.type === 'Z') close();
    if (c.x !== undefined) { x0 = c.x; y0 = c.y; }
  }
  close();
  return contours;
}

const out = { font: 'JetBrains Mono', license: 'OFL-1.1', advance: 0, capHeight: 0, weights: {} };
for (const [name, weight] of Object.entries(WEIGHTS)) {
  const bytes = readFileSync(new URL(`files/jetbrains-mono-latin-${weight}-normal.woff`, pkg));
  const font = opentype.parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  const H = font.charToGlyph('H');
  out.advance = H.advanceWidth;
  out.capHeight = H.getMetrics().yMax;
  const glyphs = {};
  for (let cp = 33; cp <= 126; cp++) {
    const ch = String.fromCharCode(cp);
    glyphs[ch] = flatten(font.charToGlyph(ch).path.commands); // unidades da fonte, y para cima
  }
  out.weights[name] = glyphs;
}
writeFileSync(new URL('src/engine/atlas/outlines.json', root), JSON.stringify(out));
console.log(`outlines.json: ${Object.keys(out.weights.medium).length} glifos x ${Object.keys(WEIGHTS).length} pesos`);
