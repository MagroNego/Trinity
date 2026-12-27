/**
 * Revela o retrato da tela de início: roda `retrato.glsl` em faixas e guarda uma imagem só, sem perda, com três partes: em cima, ele de olhos
 * abertos; embaixo, onde ele está (um quarto do tamanho) e o pedaço dos olhos fechados. Quem a lê é `src/game/ui/portrait.ts`.
 * Uso: node tools/retrato/revela.mjs assets/retrato.webp
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const W = 1728, H = 720, EYES = { x: 904, y: 280, w: 208, h: 52, at: 440 }, [out = 'assets/retrato.webp'] = process.argv.slice(2), source = readFileSync(new URL('./retrato.glsl', import.meta.url), 'utf8');
const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist'], ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}) }), page = await browser.newPage();
const file = await page.evaluate(async ({ source, W, H, EYES }) => {
  const c = document.createElement('canvas'), gl = c.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, premultipliedAlpha: false }), p = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, '#version 300 es\nin vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }'], [gl.FRAGMENT_SHADER, source]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const at = (name) => gl.getUniformLocation(p, name), one = new Uint8Array(4), sheet = document.createElement('canvas'), g = sheet.getContext('2d');
  sheet.width = W; sheet.height = H + H / 4;
  // Em faixas: num desenho só, um computador sem placa de vídeo passaria do tempo que o navegador aceita.
  const draw = async (w, h, lids, mask, y0 = 0, y1 = h) => {
    c.width = w; c.height = h; gl.viewport(0, 0, w, h); gl.enable(gl.SCISSOR_TEST);
    gl.uniform2f(at('uSize'), w, h); gl.uniform1f(at('uLids'), lids); gl.uniform1f(at('uMask'), mask);
    for (let y = y0; y < y1; y += 12) { gl.scissor(0, y, w, 12); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); await new Promise((done) => setTimeout(done)); }
  };
  await draw(W, H, 0, 0); g.drawImage(c, 0, 0);
  await draw(W, H, 1, 0, H - EYES.y - EYES.h, H - EYES.y); g.drawImage(c, EYES.x, EYES.y, EYES.w, EYES.h, EYES.at, H, EYES.w, EYES.h);
  await draw(W / 4, H / 4, 0, 1); g.drawImage(c, 0, H);
  return sheet.toDataURL('image/webp', 1);
}, { source, W, H, EYES });
writeFileSync(out, Buffer.from(file.split(',')[1], 'base64'));
await browser.close();
