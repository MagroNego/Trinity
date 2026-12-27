/** Revela o retrato da tela de início: roda `retrato.glsl` uma vez, em faixas, e guarda a imagem. Uso: node tools/retrato/revela.mjs saida.png [largura] [altura] [palpebras] */
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const [out = 'retrato.png', w = '1152', h = '540', lids = '0'] = process.argv.slice(2), source = readFileSync(new URL('./retrato.glsl', import.meta.url), 'utf8');
const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist'], ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}) }), page = await browser.newPage();
const png = await page.evaluate(async ({ source, w, h, lids }) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const gl = c.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, premultipliedAlpha: false }), p = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, '#version 300 es\nin vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }'], [gl.FRAGMENT_SHADER, source]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.uniform2f(gl.getUniformLocation(p, 'uSize'), w, h); gl.uniform1f(gl.getUniformLocation(p, 'uLids'), lids); gl.enable(gl.SCISSOR_TEST); gl.viewport(0, 0, w, h);
  // Em faixas: num desenho só, um computador sem placa de vídeo passaria do tempo que o navegador aceita.
  const one = new Uint8Array(4); for (let y = 0; y < h; y += 12) { gl.scissor(0, y, w, 12); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); await new Promise((done) => setTimeout(done)); }
  return c.toDataURL('image/png');
}, { source, w: +w, h: +h, lids: +lids });
writeFileSync(out, Buffer.from(png.split(',')[1], 'base64'));
await browser.close();
