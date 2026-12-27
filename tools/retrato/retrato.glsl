#version 300 es
// O retrato da tela de início, esculpido por distância: a forma é uma função, e nada aqui veio de imagem.
// Saída: r = luz da chama, g = luz fria de trás, b = o tom que não depende de nenhuma das duas. Tudo em raiz quadrada.
precision highp float;
uniform vec2 uSize;
uniform vec2 uShift;
uniform float uLids; // 0 aberto, 1 fechado
uniform float uMask; // 1: em vez da luz, só onde ele está
out vec4 oColor;

const vec3 FLAME = vec3(-1.62, -0.98, 1.55);
const vec3 LAMP = vec3(-1.75, -0.35, 3.10); // de onde a luz dela bate nele: mais à frente e mais alta, para a sombra do nariz não engolir o olho
const vec3 COLD = vec3(0.70, 0.46, -0.54);

float hash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { return 0.55 * noise(p) + 0.28 * noise(p * 2.1 + 3.1) + 0.17 * noise(p * 4.3 + 7.7); }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
float ell(vec3 p, vec3 r) { float k0 = length(p / r), k1 = length(p / (r * r)); return k0 * (k0 - 1.0) / max(k1, 1e-5); }
float cap(vec3 p, vec3 a, vec3 b, float ra, float rb) { vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h) - mix(ra, rb, h); }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

vec3 toHead(vec3 p) {
  p -= vec3(0.0, -1.22, -0.1); // gira no pescoço
  p.xy = rot(-0.05) * p.xy;
  p.xz = rot(-0.50) * p.xz;
  p.yz = rot(0.17) * p.yz;
  return p + vec3(0.0, -0.95, -0.1);
}

float skinAt(vec3 h) {
  vec3 a = vec3(abs(h.x), h.yz);
  float d = ell(h - vec3(0.0, 0.36, -0.14), vec3(0.75, 0.82, 0.93));
  d = smin(d, ell(h - vec3(0.0, -0.20, 0.20), vec3(0.585, 0.86, 0.62)), 0.22);
  d = smin(d, ell(a - vec3(0.27, -0.66, 0.14), vec3(0.26, 0.26, 0.44)), 0.24);           // mandíbula
  d = smin(d, length(h - vec3(0.0, -0.96, 0.60)) - 0.16, 0.20);                              // queixo
  d = smin(d, cap(a, vec3(0.08, 0.235, 0.80), vec3(0.47, 0.25, 0.60), 0.085, 0.075), 0.16);  // sobrolho
  d = smin(d, ell(a - vec3(0.43, -0.13, 0.55), vec3(0.17, 0.10, 0.17)), 0.17);               // maçã do rosto
  d = smax(d, -(length(a - vec3(0.285, 0.050, 0.93)) - 0.170), 0.19);                        // órbita
  d = smax(d, -ell(a - vec3(0.55, -0.48, 0.63), vec3(0.19, 0.31, 0.26)), 0.22);             // face cavada
  d = smax(d, -ell(a - vec3(0.76, 0.28, 0.54), vec3(0.12, 0.20, 0.20)), 0.24);              // têmpora
  // Nariz: reto em cima, um calo no meio e a ponta pesada.
  float n = cap(h, vec3(0.0, 0.20, 0.80), vec3(0.0, -0.06, 0.965), 0.062, 0.078);
  n = smin(n, cap(h, vec3(0.0, -0.06, 0.965), vec3(0.0, -0.30, 1.045), 0.074, 0.098), 0.06);
  n = smin(n, length(a - vec3(0.098, -0.325, 0.93)) - 0.066, 0.07);
  n = smax(n, -(length(a - vec3(0.055, -0.395, 0.985)) - 0.030), 0.03);
  d = smin(d, n, 0.10);
  // Boca fechada, com os cantos caídos.
  d = smin(d, ell(h - vec3(0.0, -0.56, 0.74), vec3(0.23, 0.17, 0.13)), 0.14);
  d = smin(d, cap(a, vec3(0.0, -0.665, 0.855), vec3(0.15, -0.67, 0.79), 0.040, 0.022), 0.05);
  d = smax(d, -cap(a, vec3(0.0, -0.605, 0.905), vec3(0.215, -0.645, 0.765), 0.016, 0.012), 0.03);
  // Os vincos da idade.
  d = smax(d, -cap(a, vec3(0.150, -0.300, 0.900), vec3(0.300, -0.640, 0.735), 0.034, 0.022), 0.08);
  d = smin(d, cap(a, vec3(0.17, -0.100, 0.775), vec3(0.42, -0.075, 0.640), 0.038, 0.028), 0.05); // bolsa do olho
  d = smax(d, -cap(a, vec3(0.045, 0.200, 0.900), vec3(0.055, 0.340, 0.850), 0.022, 0.012), 0.05); // entre as sobrancelhas
  float brow = smoothstep(0.30, 0.42, h.y) * smoothstep(0.80, 0.62, h.y) * smoothstep(0.62, 0.30, a.x) * smoothstep(0.4, 0.6, h.z);
  d += 0.0115 * brow * sin(h.y * 40.0 + 1.6 * cos(h.x * 5.0) + 2.0 * noise(h * 5.0));
  float crow = smoothstep(0.40, 0.50, a.x) * smoothstep(0.66, 0.54, a.x) * smoothstep(0.20, 0.10, abs(h.y - 0.03));
  d += 0.0034 * crow * sin(atan(h.y - 0.03, a.x - 0.33) * 17.0);
  // Orelha.
  vec3 e = a - vec3(0.735, 0.0, -0.10); e.xz = rot(-0.35) * e.xz;
  float ear = smax(ell(e, vec3(0.075, 0.215, 0.135)), -ell(e - vec3(0.080, 0.02, 0.01), vec3(0.050, 0.135, 0.075)), 0.04);
  ear = smin(ear, ell(e - vec3(0.030, -0.03, 0.02), vec3(0.030, 0.10, 0.030)), 0.03);
  d = smin(d, ear, 0.04);
  // Pescoço, com os tendões.
  float neck = cap(h, vec3(0.0, -0.72, -0.12), vec3(0.0, -2.0, -0.36), 0.40, 0.46);
  neck = smin(neck, cap(a, vec3(0.42, -0.62, -0.06), vec3(0.10, -1.75, 0.10), 0.055, 0.075), 0.10);
  neck = smin(neck, length(h - vec3(0.0, -1.32, 0.26)) - 0.07, 0.10);
  return smin(d, neck, 0.13);
}
float eyeAt(vec3 h) { vec3 a = vec3(abs(h.x), h.yz); return length(a - vec3(0.285, 0.045, 0.610)) - 0.160; }
float lidAt(vec3 h) {
  vec3 a = vec3(abs(h.x), h.yz) - vec3(0.285, 0.045, 0.610);
  float s = abs(length(a) - 0.170) - 0.013, up = a.y - mix(0.032, -0.066, uLids) - 0.03 * cos(a.x * 7.0) + 0.02, low = -a.y - 0.066;
  return smin(smax(s, -up, 0.015), smax(s, -low, 0.015), 0.02);
}
// Cabelo liso, puxado para trás, com entradas; atrás ele desce até os ombros.
float hairAt(vec3 h) {
  float peak = 0.05 * exp(-h.x * h.x * 60.0);
  float d = ell(h - vec3(0.0, 0.46, -0.20 + peak), vec3(0.820, 0.845, 1.000));
  vec3 a = vec3(abs(h.x), h.yz);
  d = smin(d, cap(a, vec3(0.66, 0.24, -0.34), vec3(0.60, -1.05, -0.50), 0.21, 0.26), 0.20);
  d = smin(d, ell(h - vec3(0.0, -0.55, -0.72), vec3(0.72, 1.20, 0.42)), 0.25);
  float line = -0.03 - 0.15 * exp(-pow((a.x - 0.37) / 0.17, 2.0)) - 0.05 * smoothstep(0.45, 0.7, a.x) + 0.02 * noise(h * vec3(20.0, 3.0, 3.0));
  d = smax(d, (0.75 * h.z - 0.55 * max(h.y, 0.0) - line) * 1.05, 0.05);
  float u = atan(h.x, h.y + 0.25), flow = u * 21.0 + 1.6 * noise(vec3(u * 5.0, h.z * 1.3, 2.0)), low = smoothstep(0.1, -0.4, h.y);
  float comb = mix(sin(flow) * 0.6 + 0.4 * sin(flow * 2.7 + 1.0), sin(a.x * 46.0 + h.z * 26.0 + 3.0 * noise(h * vec3(4.0, 1.0, 4.0))), low);
  return (d - 0.014 * comb - 0.02 * (noise(vec3(u * 7.0, h.z * 1.1, 5.0)) - 0.5)) * 0.8;
}
// Cavanhaque e bigode: fios para baixo, a ponta fina.
float beardAt(vec3 h) {
  vec3 a = vec3(abs(h.x), h.yz);
  float d = ell(h - vec3(0.0, -0.99, 0.67), vec3(0.165, 0.22, 0.14));
  d = smin(d, cap(h, vec3(0.0, -1.08, 0.69), vec3(0.02, -1.25, 0.72), 0.120, 0.035), 0.10);
  d = smin(d, cap(a, vec3(0.03, -0.495, 0.930), vec3(0.225, -0.640, 0.765), 0.046, 0.034), 0.05);
  d = smin(d, cap(a, vec3(0.225, -0.640, 0.765), vec3(0.165, -0.95, 0.68), 0.032, 0.060), 0.07);
  float s = sin(h.x * 74.0 + 5.0 * noise(h * vec3(3.0, 5.0, 3.0))) * 0.6 + 0.4 * sin(h.x * 131.0 + h.y * 9.0);
  return (d - 0.012 * s - 0.016 * noise(h * vec3(14.0, 4.0, 14.0))) * 0.75;
}
float browAt(vec3 h) {
  vec3 a = vec3(abs(h.x), h.yz);
  float d = smin(cap(a, vec3(0.085, 0.235, 0.905), vec3(0.30, 0.305, 0.815), 0.036, 0.046), cap(a, vec3(0.30, 0.305, 0.815), vec3(0.50, 0.235, 0.640), 0.044, 0.018), 0.03);
  return (d - 0.004 * sin(a.x * 80.0 + h.y * 90.0) - 0.012 * noise(h * vec3(24.0, 30.0, 10.0))) * 0.75;
}
// Manto pesado: ombros, gola alta aberta na frente e dobras.
float cloakAt(vec3 p) {
  float an = atan(p.x, p.z + 0.6), fold = 0.055 * sin(an * 11.0 + 1.3 * sin(p.y * 1.4)) + 0.03 * sin(an * 23.0 + p.y * 2.0);
  float d = ell(p - vec3(0.05, -3.15, -0.45), vec3(2.25, 1.62, 1.25)) - fold * smoothstep(-1.4, -2.4, p.y);
  d = smin(d, ell(vec3(abs(p.x - 0.05), p.yz) - vec3(1.45, -2.45, -0.45), vec3(0.75, 0.55, 0.70)), 0.35);
  vec3 q = p - vec3(0.0, -1.62, -0.32);
  float lip = 0.10 * sin(an * 5.0) + 0.05 * sin(an * 13.0), collar = abs(ell(q, vec3(1.00, 1.05, 0.86)) - 0.035 * sin(an * 9.0 + p.y * 3.0)) - 0.055;
  collar = smax(collar, q.y - 0.52 + 0.55 * smoothstep(-0.2, 0.9, q.z) - lip, 0.06);
  collar = smax(collar, -(0.34 + 0.25 * smoothstep(-0.6, 0.5, q.y) - length(vec2(q.x + 0.22, min(0.0, q.z - 0.2)))) * -1.0 * step(0.0, 1.0), 0.05);
  float tuft = 0.060 * noise(vec3(p.x * 9.0 + 0.6 * p.y, p.y * 3.4, p.z * 9.0)) + 0.030 * noise(p * vec3(26.0, 9.0, 26.0));
  float fur = ell(vec3(abs(p.x - 0.02) - 0.78, p.y + 1.74, p.z + 0.10), vec3(0.74, 0.42, 0.74)) - 1.6 * tuft;
  fur = smin(fur, ell(p - vec3(0.0, -1.46, -0.80), vec3(1.25, 0.60, 0.50)) - 1.6 * tuft, 0.25);
  return min(smin(d, collar, 0.10), fur) * 0.62;
}
float shaftAt(vec3 p) { return cap(p, vec3(2.10, -4.6, 0.95), vec3(1.62, 2.55, 0.05), 0.062, 0.055) + 0.006 * sin(p.y * 40.0) * step(p.y, 1.2); }
// A lâmina sai do alto do cabo e passa por trás da cabeça dele.
float bladeAt(vec3 p) {
  vec2 q = p.xy - vec2(0.22, -0.62), way = vec2(0.60, 0.80);
  float outer = length(q) - 2.12, inner = length(q + way * 0.30) - 1.985, an = atan(q.x, q.y);
  float d = max(max(outer, -inner), an - 1.0);
  d = max(d, -an - 2.2);
  float body = clamp(min(-outer, inner), 0.0, 1.0), z = p.z + 0.62 + 0.10 * an;
  // Chanfro no fio de dentro e um sulco correndo pela folha.
  return max(d, abs(z) - 0.008 - 0.16 * clamp(inner, 0.0, 0.22) + 0.012 * smoothstep(0.02, 0.0, abs(-outer - 0.10))) * 0.75;
}
float socketAt(vec3 p) { float d = cap(p, vec3(1.79, 0.42, 0.24), vec3(1.72, 1.36, 0.14), 0.095, 0.115); d = smin(d, cap(p, vec3(1.80, 0.60, 0.20), vec3(1.80, 0.50, -0.66), 0.12, 0.10), 0.08); return min(d, cap(p, vec3(1.74, 1.05, 0.16), vec3(2.42, 1.62, 0.02), 0.10, 0.008)); }
// A mão que segura o cabo, e a que guarda a chama.
float gripAt(vec3 p) {
  vec3 q = p - vec3(1.90, -1.62, 0.55);
  float d = ell(q - vec3(0.02, 0.0, -0.10), vec3(0.21, 0.36, 0.17));
  for (int i = 0; i < 4; i++) { float y = 0.25 - 0.165 * float(i); vec3 k = vec3(-0.16, y, 0.13), t = vec3(0.10, y - 0.02, 0.20); d = smin(d, min(cap(q, vec3(-0.20, y + 0.02, -0.05), k, 0.082, 0.082), cap(q, k, t, 0.082, 0.068)), 0.03); }
  d = smin(d, cap(q, vec3(0.05, 0.28, 0.02), vec3(-0.04, 0.48, 0.16), 0.085, 0.068), 0.05);
  return smin(d, cap(q, vec3(0.06, -0.20, -0.18), vec3(-0.30, -1.35, -0.45), 0.20, 0.30), 0.12);
}
float palmAt(vec3 p) {
  vec3 q = p - vec3(-1.56, -1.72, 1.45); q.xy = rot(0.16) * q.xy;
  float d = ell(q, vec3(0.34, 0.12, 0.29));
  for (int i = 0; i < 4; i++) { float s = float(i) - 1.5; vec3 b = vec3(-0.26, 0.02, 0.15 * s), k = b + vec3(-0.22, 0.10, 0.03 * s), t = k + vec3(-0.07, 0.20 - 0.02 * abs(s), 0.0); d = smin(d, min(cap(q, b, k, 0.075, 0.066), cap(q, k, t, 0.066, 0.048)), 0.03); }
  d = smin(d, min(cap(q, vec3(0.05, 0.02, 0.24), vec3(-0.12, 0.13, 0.42), 0.08, 0.068), cap(q, vec3(-0.12, 0.13, 0.42), vec3(-0.22, 0.30, 0.42), 0.068, 0.05)), 0.04);
  return smin(d, cap(q, vec3(0.24, -0.02, -0.02), vec3(1.30, -0.62, -0.70), 0.15, 0.30), 0.10);
}
float cuffAt(vec3 p) { float f = 0.03 * sin(atan(p.y + 2.6, p.z - 1.2) * 9.0); return (cap(p, vec3(-0.72, -2.16, 0.92), vec3(0.30, -3.0, 0.0), 0.30, 0.62) - f) * 0.8; }

// As rugas riscadas no tom, como faria um gravador: a luz de frente apagaria as do relevo.
float crease(vec2 p, vec2 a, vec2 b, float w) { vec2 pa = p - a, ba = b - a; float t = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return smoothstep(w, w * 0.3, length(pa - ba * t)) * (1.0 - 0.45 * abs(2.0 * t - 1.0)); }
float age(vec3 h) {
  vec2 a = vec2(abs(h.x), h.y); float s = 0.0;
  for (int i = 0; i < 3; i++) { float y = 0.49 + 0.115 * float(i), x = 0.44 - 0.07 * float(i); s = max(s, smoothstep(0.022, 0.006, abs(h.y - y - 0.035 * cos(h.x * 7.0) - 0.018 * noise(vec3(h.x * 6.0, float(i), 1.0)))) * smoothstep(x, x - 0.16, a.x)); }
  s = max(s, crease(a, vec2(0.165, -0.300), vec2(0.330, -0.660), 0.034));
  s = max(s, 0.8 * crease(a, vec2(0.150, -0.075), vec2(0.400, -0.110), 0.028));
  s = max(s, 0.8 * max(crease(a, vec2(0.470, 0.060), vec2(0.620, 0.130), 0.020), max(crease(a, vec2(0.475, 0.030), vec2(0.640, 0.030), 0.020), crease(a, vec2(0.465, 0.0), vec2(0.610, -0.080), 0.020))));
  s = max(s, 0.9 * crease(a, vec2(0.050, 0.200), vec2(0.060, 0.350), 0.022));
  return max(s, 0.7 * crease(a, vec2(0.420, -0.220), vec2(0.470, -0.560), 0.034)) * smoothstep(0.1, 0.35, h.z);
}

vec2 pick(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
vec2 map(vec3 p) {
  vec3 h = toHead(p);
  vec2 r = vec2(1e5, 0.0);
  float near = length(h) - 2.3;
  if (near < 0.3) {
    float skin = skinAt(h) + 0.0035 * (fbm(h * 22.0) - 0.5);
    r = vec2(skin, 1.0);
    r = pick(r, vec2(eyeAt(h), 4.0));
    r = pick(r, vec2(lidAt(h), 1.0));
    r = pick(r, vec2(hairAt(h), 2.0));
    r = pick(r, vec2(beardAt(h), 3.0));
    r = pick(r, vec2(browAt(h), 3.0));
  } else r.x = near;
  r = pick(r, vec2(cloakAt(p) - 0.01 * noise(p * 14.0), 5.0));
  r = pick(r, vec2(bladeAt(p), 6.0));
  r = pick(r, vec2(shaftAt(p), 7.0));
  r = pick(r, vec2(socketAt(p), 7.0));
  r = pick(r, vec2(gripAt(p), 8.0));
  r = pick(r, vec2(palmAt(p), 8.0));
  r = pick(r, vec2(cuffAt(p), 5.0));
  return r;
}
vec3 normalAt(vec3 p) { vec2 e = vec2(0.0035, -0.0035); return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x); }
float shadow(vec3 p, vec3 l, float far, float k) { float r = 1.0, t = 0.03; for (int i = 0; i < 44; i++) { float d = map(p + l * t).x; r = min(r, k * d / t); t += clamp(d, 0.02, 0.22); if (r < 0.004 || t > far) break; } r = clamp(r, 0.0, 1.0); return r * r * (3.0 - 2.0 * r); }
float occlusion(vec3 p, vec3 n) { float s = 0.0, w = 1.0; for (int i = 1; i <= 5; i++) { float d = 0.055 * float(i) * float(i) * 0.6 + 0.02; s += (d - map(p + n * d).x) * w; w *= 0.72; } return clamp(1.0 - 1.25 * s, 0.0, 1.0); }

void main() {
  vec2 px = gl_FragCoord.xy + uShift, uv = (px - 0.5 * uSize) / uSize.y;
  // Ele fica à direita do meio: a esquerda é do título e das escolhas.
  vec3 ro = vec3(-0.35, -0.35, 11.0), at = vec3(uv.x - 0.275, uv.y, 0.0) * 3.75 + vec3(0.0, -0.42, 0.0), rd = normalize(at + vec3(0.0, 0.0, 0.2) - ro);
  float t = 7.0; vec2 hit = vec2(0.0); bool found = false;
  for (int i = 0; i < 170; i++) { hit = map(ro + rd * t); if (hit.x < 0.0016 * t * 0.12) { found = true; break; } t += hit.x * 0.85; if (t > 16.0) break; }
  float warm = 0.0, cold = 0.0, base = 0.0;
  vec3 fl = LAMP;
  if (found) {
    vec3 p = ro + rd * t, n = normalAt(p), v = -rd, l = fl - p; float dl = length(l); l /= dl;
    float id = hit.y, ao = occlusion(p, n);
    vec3 h = toHead(p);
    // Quanto cada matéria devolve, e o quanto brilha.
    float albedo = id == 1.0 ? 0.80 : id == 2.0 ? 0.50 : id == 3.0 ? 0.40 : id == 4.0 ? 0.86 : id == 5.0 ? 0.24 : id == 6.0 ? 0.42 : id == 7.0 ? 0.34 : 0.40;
    float gloss = id == 2.0 ? 0.30 : id == 3.0 ? 0.16 : id == 4.0 ? 0.9 : id == 6.0 ? 1.1 : id == 1.0 ? 0.16 : 0.10, sharp = id == 4.0 ? 90.0 : id == 6.0 ? 26.0 : id == 2.0 ? 16.0 : 20.0;
    // Cabelo escuro com mechas grisalhas, penteado para trás; cavanhaque igual; a sobrancelha é a mais escura.
    if (id == 2.0) { float u = atan(h.x, h.y + 0.25), low = smoothstep(0.1, -0.4, h.y), m = mix(noise(vec3(u * 30.0, h.z * 0.7, 1.0)), noise(vec3(abs(h.x) * 24.0, h.y * 0.8, h.z * 14.0)), low); albedo = mix(0.13, 0.62, smoothstep(0.40, 0.78, m)); }
    if (id == 3.0) albedo = h.y > 0.1 ? 0.07 : mix(0.12, 0.62, smoothstep(0.40, 0.78, noise(vec3(h.x * 26.0, h.y * 2.4, 3.0))));
    if (id == 1.0) albedo *= 1.0 - 0.62 * age(h);
    if (id == 1.0) albedo *= 0.90 + 0.16 * fbm(h * 9.0) - 0.10 * smoothstep(0.10, 0.02, abs(h.y - 0.06)) * smoothstep(0.5, 0.2, abs(abs(h.x) - 0.28));
    if (id == 4.0) { vec3 a = vec3(abs(h.x) - 0.285, h.y - 0.045, h.z - 0.61); vec2 g = a.xy - vec2(sign(h.x) * -0.045, -0.040); float r = length(g); albedo = mix(0.10, albedo, smoothstep(0.072, 0.086, r)); albedo = mix(0.02, albedo, smoothstep(0.022, 0.032, r)); }
    float wrap = id == 1.0 ? 0.22 : 0.04, lam = max(0.0, (dot(n, l) + wrap) / (1.0 + wrap)), sh = mix(0.16, 1.0, shadow(p + n * 0.012, l, min(dl - 0.25, 3.2), 5.0));
    float fall = 16.5 / (2.2 + dl * dl);
    vec3 hv = normalize(l + v);
    warm = fall * sh * (albedo * lam + gloss * pow(max(0.0, dot(n, hv)), sharp) * 0.6) * mix(0.55, 1.0, ao);
    vec3 cl = normalize(COLD); float cs = shadow(p + n * 0.012, cl, 6.0, 12.0), edge = pow(1.0 - max(0.0, dot(n, v)), 2.4);
    cold = cs * (albedo * max(0.0, dot(n, cl)) * 1.05 + 0.9 * edge * max(0.0, dot(n, cl) + 0.35) * (0.4 + gloss)) + 0.06 * albedo * max(0.0, dot(n, normalize(vec3(0.5, 0.9, 0.5)))) * ao;
    base = albedo * (ao * (0.030 + 0.020 * n.y) + 0.36 * ao * ao * pow(max(0.0, (dot(n, normalize(vec3(0.42, 0.62, 0.70))) + 0.18) / 1.18), 1.35)) + 0.10 * gloss * pow(max(0.0, dot(reflect(-v, n), normalize(vec3(0.42, 0.62, 0.70)))), 10.0);
  } else {
    // Atrás, a noite do bosque: troncos que mal se veem e um clarão frio onde a silhueta dele precisa dele.
    vec2 q = at.xy; float trunks = smoothstep(0.50, 0.80, noise(vec3(q.x * 1.25 + 0.10 * sin(q.y * 0.9), q.y * 0.10, 4.0))), glow = exp(-dot(q - vec2(0.7, 0.5), q - vec2(0.7, 0.5)) * 0.13);
    base = (0.012 + 0.036 * glow * (1.0 - 0.85 * trunks) * (0.7 + 0.6 * fbm(vec3(q * 1.5, 1.0)))) * smoothstep(-3.0, -0.6, q.x);
    cold = 0.022 * glow * (1.0 - trunks);
    warm = 0.030 * exp(-length(q - FLAME.xy) * 0.85) * (0.4 + trunks);
  }
  // A chama não está aqui: ela é viva, e quem a desenha é a tela. Daqui sai só a luz que ela joga.
  if (uMask > 0.5) { oColor = vec4(vec3(found ? 1.0 : 0.0), 1.0); return; }
  vec3 c = vec3(warm, cold, base);
  c = c / (1.0 + 0.32 * c); // ombro: o claro não estoura
  oColor = vec4(sqrt(clamp(c, 0.0, 1.0)), 1.0);
}
