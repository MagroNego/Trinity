/**
 * O retrato da tela de início. A imagem (`assets/retrato.webp`, revelada por `tools/retrato`) guarda, em cada cor, uma luz: a da chama, a fria de
 * trás e o tom que não depende de nenhuma. É desenho por tom: letra miúda, poucos caracteres, um para cada degrau de claro, sem mistura. Cada célula
 * escolhe o seu uma vez só, e dali em diante só a luz muda: a chama treme no rosto inteiro sem que uma letra pisque. A chama, as faíscas e as folhas
 * são vivas.
 */
import picture from '../../../assets/retrato.webp?url';
import { GlyphAtlas, glyphIndex } from '../../engine/atlas/glyph-atlas';
import { wild } from './cells';

/** Como `tools/retrato/revela.mjs` arruma a folha: o retrato em cima; embaixo, onde ele está e os olhos fechados. */
const SHEET = { w: 1728, h: 720, mask: 4, eyes: { x: 904, y: 280, w: 208, h: 52, at: 440 } } as const;
/** Célula em pixels, numa tela de 1080 linhas. */
const CELL = { w: 4, h: 7, of: 1080 };
/** Onde a chama arde, em alturas de tela a partir do meio, e quanto do mundo do retrato cabe numa altura. */
const FLAME = { x: -0.157, y: -0.149, scale: 3.75 } as const;
/** A escada de tons, do vazio ao cheio. */
const TONES = ' .:;+xX$&@', RAMP = " .':;+*xs%#8@", LEAF = 'vyx*%&s~';
/** A luz da chama no ar, somada antes da escolha para a letra já contar com ela. */
const halo = (x: number, y: number) => 0.24 * Math.exp(-Math.hypot(x - FLAME.x, y - FLAME.y) * FLAME.scale * 1.9);

/** O degrau de um claro (0 a 1): os escuros ganham mais degraus, que é onde moram os meios-tons do rosto. */
export const step = (light: number): number => Math.min(TONES.length - 1, Math.floor(TONES.length * Math.min(1, Math.max(0, light)) ** 0.9));
const LADDER = [...TONES].map(glyphIndex);

const VERTEX = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAGMENT = `#version 300 es
precision highp float; precision highp int;
uniform highp sampler2D uCells, uShut, uGlyphs;
uniform ivec2 uCell; uniform vec2 uSize; uniform float uTime, uBlink, uRise; uniform vec3 uFlame;
uniform int uRamp[${RAMP.length}]; uniform int uLeaf[${LEAF.length}];
out vec4 oColor;
float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float wave(float x) { float i = floor(x), f = fract(x); return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f)); }
void main() {
  ivec2 px = ivec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y), cell = px / uCell, sub = px - cell * uCell;
  vec4 d = texelFetch(uCells, cell, 0);
  if (uBlink > 0.5) { vec4 s = texelFetch(uShut, cell, 0); if (s.a > 0.0) d = s; }
  int code = int(d.a * 255.0 + 0.5), glyph = code & 127; bool him = code > 127;
  vec3 light = d.rgb * d.rgb;
  vec2 mid = (vec2(cell) + 0.5) * vec2(uCell), uv = vec2(mid.x - 0.5 * uSize.x, 0.5 * uSize.y - mid.y) / uSize.y, q = (uv - uFlame.xy) * uFlame.z;
  float seed = hash(float(cell.x) * 1.37 + float(cell.y) * 91.7), far = length(q);
  // A luz treme devagar e com um salto de vez em quando, e chega um pouco depois a quem está mais longe.
  float t = uTime - far * 0.05, beat = 0.86 + 0.20 * wave(t * 3.1) + 0.12 * wave(t * 8.3 + 5.0) - 0.16 * smoothstep(0.86, 1.0, wave(t * 1.3 + 9.0)), tilt = 1.0 + 0.10 * (wave(t * 1.7 + 3.0) - 0.5) * clamp(q.y, -2.0, 2.0);
  vec3 tone = light.r * beat * tilt * vec3(1.16, 0.88, 0.62) + light.g * vec3(0.58, 0.70, 0.98) + light.b * vec3(0.80, 0.84, 0.98);
  tone = 1.0 - exp(-1.55 * tone);
  vec3 ink = pow(tone, vec3(0.40)), ground = tone * (0.10 + 0.26 * tone);
  // A chama: gota que balança, com a língua solta em cima e o coração azul.
  float sway = (0.16 * (wave(uTime * 1.6 - q.y * 0.9) - 0.5) + 0.10 * (wave(uTime * 4.1 - q.y * 2.6 + 20.0) - 0.5)) * smoothstep(-0.25, 0.75, q.y) * 1.6, tall = (q.y + 0.34) / (1.02 + 0.22 * (wave(uTime * 3.4) - 0.5));
  float wide = tall > 0.0 && tall < 1.0 ? 0.41 * sqrt(tall) * pow(1.0 - tall, 0.92) * (0.88 + 0.24 * wave(q.y * 5.0 - uTime * 5.0)) : -1.0, body = wide > 0.0 ? clamp((wide - abs(q.x - sway)) / 0.13, 0.0, 1.0) : 0.0;
  if (body > 0.02) {
    float heat = clamp(body * (1.12 - 0.55 * tall) + 0.10 * (seed - 0.5), 0.0, 1.0), heart = smoothstep(0.24, 0.02, tall) * 0.9;
    glyph = uRamp[int(heat * float(${RAMP.length - 1}) + 0.5)];
    ink = mix(mix(vec3(0.88, 0.36, 0.13), vec3(1.0, 0.72, 0.34), smoothstep(0.1, 0.55, heat)), vec3(1.0, 0.95, 0.82), smoothstep(0.5, 0.9, heat));
    ink = mix(ink, vec3(0.42, 0.60, 1.0), heart * (1.0 - 0.5 * heat)); ground = ink * 0.42 * body;
  }
  // Faíscas: sobem, balançam e somem.
  vec2 one = vec2(uCell) / uSize.y;
  for (int i = 0; i < 9; i++) {
    float n = float(i) + 1.0, k = fract(uTime * (0.13 + 0.09 * hash(n)) + hash(n + 40.0)), life = floor(uTime * (0.13 + 0.09 * hash(n)) + hash(n + 40.0));
    vec2 at = vec2((hash(n + life * 7.0) - 0.5) * 0.05 + 0.030 * sin(uTime * 1.9 + n * 2.0) * k + (0.05 + 0.10 * hash(n * 3.0 + life)) * k * k, 0.10 + 0.46 * k), gap = abs(uv - uFlame.xy - at) / one;
    if (gap.x < 0.5 && gap.y < 0.5 && k < 0.95) { glyph = uRamp[k < 0.35 ? 6 : k < 0.7 ? 5 : 1]; ink = mix(vec3(1.0, 0.80, 0.45), vec3(0.75, 0.25, 0.10), k); ground *= 0.6; }
  }
  // Folhas do bosque dele, que o vento traz. A maioria passa por trás.
  for (int i = 0; i < 13; i++) {
    float n = float(i) * 3.7 + 1.0, pace = 0.028 + 0.026 * hash(n), k = uTime * pace + hash(n + 5.0), life = floor(k); k = fract(k); bool near = i < 3;
    float size = near ? 0.0125 : 0.0085, spin = uTime * (0.6 + 0.8 * hash(n + 2.0)) + n, start = hash(n + life * 3.1);
    vec2 at = vec2(-1.05 + 1.25 * k + (near ? 0.5 * start - 0.35 : 1.35 * start - 0.15) + 0.035 * sin(uTime * 0.9 + n), 0.60 - 1.25 * k + 0.030 * sin(uTime * 1.5 + n * 2.0)), g = uv - at;
    g = mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * g; g.y /= 0.34 + 0.3 * abs(sin(spin * 0.7));
    if (length(g) < size && (near || !him) && body <= 0.02) {
      float lit = 0.55 + 0.8 * beat / (0.6 + dot(q, q)); glyph = uLeaf[int(hash(n + floor(g.x * 180.0) + floor(g.y * 90.0)) * ${LEAF.length}.0) % ${LEAF.length}];
      ink = mix(vec3(0.74, 0.32, 0.15), vec3(0.80, 0.52, 0.22), hash(n + 8.0)) * lit * (near ? 1.0 : 0.72); ground = ink * 0.22;
    }
  }
  float mask = texelFetch(uGlyphs, ivec2(sub.x, glyph * uCell.y + uCell.y - 1 - sub.y), 0).r;
  // No começo a luz nasce na chama e se espalha.
  float born = smoothstep(0.0, 1.0, uRise * 7.0 - far);
  oColor = vec4((vec3(0.020, 0.030, 0.070) * 0.55 + ground * (1.0 - mask) + ink * mask) * born, 1.0);
}`;

export class Portrait {
  readonly canvas = document.createElement('canvas');
  private readonly gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
  private program: WebGLProgram | null = null;
  private sheet: ImageData | null = null;
  private atlas!: GlyphAtlas;
  private readonly textures: WebGLTexture[] = [];
  private shape = '';
  private time = 0;
  private rise = 0;
  private on = false;
  private shown = 0;
  /** Quando ele pisca outra vez. */
  private blink = 3;

  constructor() {
    this.canvas.className = 'retrato';
    this.canvas.addEventListener('webglcontextlost', () => { this.program = null; this.show(false); });
  }

  /** Lê a imagem e prepara o desenho. Se algo falhar, o título continua com a cena de sempre atrás. */
  async load(): Promise<void> {
    const { gl } = this;
    if (!gl) return;
    try {
      const image = new Image();
      image.src = picture;
      await image.decode();
      const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!;
      c.width = image.width; c.height = image.height;
      g.drawImage(image, 0, 0);
      this.sheet = g.getImageData(0, 0, c.width, c.height);
      const program = gl.createProgram();
      for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'retrato');
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const at = gl.getAttribLocation(program, 'p');
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
      for (const [i, name] of ['uCells', 'uShut', 'uGlyphs'].entries()) { this.textures.push(gl.createTexture()); gl.uniform1i(gl.getUniformLocation(program, name), i); }
      gl.uniform3f(gl.getUniformLocation(program, 'uFlame'), FLAME.x, FLAME.y, FLAME.scale);
      gl.uniform1iv(gl.getUniformLocation(program, 'uRamp'), [...RAMP].map(glyphIndex));
      gl.uniform1iv(gl.getUniformLocation(program, 'uLeaf'), [...LEAF].map(glyphIndex));
      this.program = program;
    } catch (e) { console.warn('retrato:', e); }
  }

  /** Já dá para mostrar? */
  get ready(): boolean { return !!this.program; }
  /** Cobre a tela inteira: quem está atrás não precisa ser desenhado. */
  get covers(): boolean { return this.on && this.shown > 0.7; }

  show(on: boolean): void {
    on &&= this.ready;
    if (on === this.on) return;
    this.on = on;
    this.shown = 0;
    this.canvas.classList.toggle('on', on);
  }

  /** Escolhe os caracteres para este tamanho de tela, em pixels de verdade. */
  private fit(width: number, height: number, ratio: number): void {
    const gl = this.gl!, k = height / CELL.of, w = Math.max(4, Math.round(CELL.w * k)), h = Math.max(7, Math.round(CELL.h * k)), cols = Math.ceil(width / w), rows = Math.ceil(height / h);
    if (this.atlas?.cellWidth !== w || this.atlas.cellHeight !== h) this.atlas = new GlyphAtlas({ cellWidth: w, cellHeight: h, samplesX: 3, samplesY: 5, weight: 'heavy' });
    const { atlas, canvas } = this, { samplesX: sx, samplesY: sy } = atlas, { data, width: wide } = this.sheet!, { eyes } = SHEET;
    canvas.width = width; canvas.height = height;
    canvas.style.width = `${width / ratio}px`; canvas.style.height = `${height / ratio}px`;
    const open = new Uint8Array(cols * rows * 4), shut = new Uint8Array(cols * rows * 4), sum = [0, 0, 0];
    const cell = (into: Uint8Array, x: number, y: number, asleep: boolean) => {
      sum.fill(0);
      const cx = ((x + 0.5) * w - width / 2) / height, cy = (height / 2 - (y + 0.5) * h) / height, glow = halo(cx, cy);
      for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) {
        // Do pixel da tela ao ponto do retrato: a altura inteira cabe sempre, e o que sobra dos lados é cortado.
        const px = Math.min(SHEET.w - 1, Math.max(0, Math.round(SHEET.w / 2 + (((x + (i + 0.5) / sx) * w - width / 2) / height) * SHEET.h))), py = Math.min(SHEET.h - 1, Math.max(0, Math.round(((y + (sy - 0.5 - j) / sy) * h / height) * SHEET.h)));
        const inside = asleep && px >= eyes.x && px < eyes.x + eyes.w && py >= eyes.y && py < eyes.y + eyes.h, at = (inside ? (SHEET.h + py - eyes.y) * wide + eyes.at + px - eyes.x : py * wide + px) * 4;
        const r = (data[at]! / 255) ** 2 + glow, g = (data[at + 1]! / 255) ** 2, b = (data[at + 2]! / 255) ** 2;
        sum[0]! += r; sum[1]! += g; sum[2]! += b;
      }
      const to = (y * cols + x) * 4, n = sx * sy, mx = Math.min(SHEET.w / SHEET.mask - 1, Math.max(0, Math.round((SHEET.w / 2 + cx * SHEET.h) / SHEET.mask))), my = Math.min(SHEET.h / SHEET.mask - 1, Math.max(0, Math.round((0.5 - cy) * SHEET.h / SHEET.mask)));
      for (let i = 0; i < 3; i++) into[to + i] = Math.round(255 * Math.sqrt(Math.min(1, sum[i]! / n)));
      // No ar os degraus se misturam um pouco, para o halo da chama não virar um disco; nele, cada degrau é limpo.
      const him = data[((SHEET.h + my) * wide + mx) * 4]! > 127, light = Math.sqrt(1 - Math.exp(-1.7 * (0.95 * sum[0]! + 0.85 * sum[1]! + sum[2]!) / n));
      into[to + 3] = LADDER[step(light + (him ? 0 : 0.07 * (wild(x, y) - 0.5)))]! + (him ? 128 : 0);
    };
    const col = (px: number) => Math.floor(((px - SHEET.w / 2) / SHEET.h * height + width / 2) / w), row = (py: number) => Math.floor((py / SHEET.h) * height / h);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) cell(open, x, y, false);
    for (let y = row(eyes.y); y <= row(eyes.y + eyes.h); y++) for (let x = Math.max(0, col(eyes.x)); x <= Math.min(cols - 1, col(eyes.x + eyes.w)); x++) { cell(shut, x, y, true); shut[(y * cols + x) * 4 + 3] ||= 128; }
    const put = (i: number, inner: number, format: number, tw: number, th: number, bits: Uint8Array) => {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, this.textures[i]!); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, inner, tw, th, 0, format, gl.UNSIGNED_BYTE, bits);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };
    put(0, gl.RGBA8, gl.RGBA, cols, rows, open);
    put(1, gl.RGBA8, gl.RGBA, cols, rows, shut);
    put(2, gl.R8, gl.RED, w, h * atlas.count, atlas.bitmaps);
    gl.viewport(0, 0, width, height);
    gl.uniform2i(gl.getUniformLocation(this.program!, 'uCell'), w, h);
    gl.uniform2f(gl.getUniformLocation(this.program!, 'uSize'), width, height);
  }

  paint(dt: number): void {
    const { gl, program } = this;
    this.shown += dt;
    if (!gl || !program || (!this.on && this.shown > 0.7)) return;
    const ratio = devicePixelRatio || 1, width = Math.max(2, Math.round(innerWidth * ratio)), height = Math.max(2, Math.round(innerHeight * ratio)), shape = `${width}x${height}`;
    if (shape !== this.shape) { this.shape = shape; this.fit(width, height, ratio); }
    this.time += dt;
    this.rise += dt;
    if (this.time > this.blink + 0.13) this.blink = this.time + (wild(this.time, 3) < 0.2 ? 0.16 : 2.6 + 4.5 * wild(this.time, 7));
    const set = (name: string, v: number) => gl.uniform1f(gl.getUniformLocation(program, name), v);
    set('uTime', this.time % 3600);
    set('uRise', this.rise);
    set('uBlink', this.time > this.blink ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
