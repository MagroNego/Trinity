/**
 * Padrões de superfície: pedras, placas, tábuas, telhas e tufos. São calculados na posição do próprio
 * objeto, então não deslizam. Cada peça do padrão tem um número, e a célula usa esse número para escolher
 * entre glifos parecidos: uma pedra inteira tende a um glifo, a vizinha a outro.
 */
export const PATTERN_KINDS = ['stones', 'cells', 'planks', 'tiles', 'tufts'] as const;
export type PatternKind = (typeof PATTERN_KINDS)[number];

const CALL: Record<PatternKind, string> = {
  stones: 'stones(q, size, joint)',
  cells: 'cells(q, size, joint)',
  planks: 'planks(q, size, joint)',
  tiles: 'tiles(q, size, joint)',
  tufts: 'tufts(q, size)',
};

/** Precisa de NOISE_GLSL antes. */
export const patternGlsl = (kind: PatternKind) => /* glsl */ `
uniform mat4 modelMatrix;
uniform vec2 uPatternSize;
uniform float uPatternStrength;
uniform float uRelief;
uniform vec3 uTint;
uniform float uTintAmount;
/** Célula desta grade, em unidades de mundo. */
uniform vec2 uCellWorld;

struct Pattern { float tone; float tile; vec2 lean; };

float hash2(vec2 c, int k) { return hash3(ivec3(ivec2(c), k)); }

/** Fiadas de pedras com larguras irregulares. \`lean\`: para onde a superfície tomba perto da junta. */
Pattern stones(vec2 p, vec2 size, float joint) {
  float row = floor(p.y / size.y), u = p.x / size.x + hash2(vec2(row, 7.0), 1) * 9.0, c = floor(u);
  #define SPLIT(k) ((k) + (hash2(vec2(k, row), 2) - 0.5) * 0.62)
  if (u < SPLIT(c)) c -= 1.0; else if (u >= SPLIT(c + 1.0)) c += 1.0;
  float left = (u - SPLIT(c)) * size.x, right = (SPLIT(c + 1.0) - u) * size.x, low = (p.y / size.y - row) * size.y, high = size.y - low;
  float dx = min(left, right), dy = min(low, high), tile = hash2(vec2(c, row), 3), soft = min(size.x, size.y) * 0.35;
  float seam = smoothstep(joint * 0.35, joint, min(dx, dy));
  vec2 lean = vec2(left < right ? -1.0 : 1.0, low < high ? -1.0 : 1.0) * (1.0 - smoothstep(vec2(0.0), vec2(soft), vec2(dx, dy)));
  return Pattern(mix(0.3, 0.72 + 0.56 * tile, seam), tile, lean);
}
/** Placas irregulares encaixadas: calçamento, casca, folhagem. */
Pattern cells(vec2 p, vec2 size, float joint) {
  vec2 q = p / size, base = floor(q), id = base, away = vec2(0.0);
  float first = 9.0, second = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 c = base + vec2(x, y), at = c + 0.15 + 0.7 * vec2(hash2(c, 4), hash2(c, 5)) - q;
    float d = dot(at, at);
    if (d < first) { second = first; first = d; id = c; away = at; } else if (d < second) second = d;
  }
  float edge = (sqrt(second) - sqrt(first)) * min(size.x, size.y) * 0.5, tile = hash2(id, 6);
  float seam = smoothstep(joint * 0.3, joint, edge);
  return Pattern(mix(0.32, 0.7 + 0.6 * tile, seam), tile, -away * 1.3 * (1.0 - seam * 0.6));
}
/** Tábuas no sentido do maior lado de \`size\`, com veios. */
Pattern planks(vec2 p, vec2 size, float joint) {
  bool upright = size.y > size.x;
  if (upright) { p = p.yx; size = size.yx; }
  Pattern r = stones(p, size, joint * 0.8);
  vec2 along = p / size;
  float grain = valueNoise(vec3(along.x * 5.0 + r.tile * 40.0, along.y * 2.6, r.tile * 17.0));
  r.tone *= 0.72 + 0.56 * grain;
  if (upright) r.lean = r.lean.yx;
  return r;
}
/** Telhas em fiadas desencontradas: a barra de baixo pega luz, o alto fica na sombra da fiada de cima. */
Pattern tiles(vec2 p, vec2 size, float joint) {
  float v = p.y / size.y, row = floor(v), up = v - row, u = p.x / size.x + 0.5 * mod(row, 2.0) + (hash2(vec2(row, 3.0), 8) - 0.5) * 0.3;
  float c = floor(u), side = u - c, tile = hash2(vec2(c, row), 9);
  up += (tile - 0.5) * 0.22;
  float seam = smoothstep(joint * 0.25, joint * 0.8, min(side, 1.0 - side) * size.x);
  float tone = (0.74 + 0.5 * tile) * mix(1.22, 0.4, smoothstep(0.45, 1.0, up)) * mix(0.62, 1.0, seam);
  return Pattern(tone, tile, vec2((side - 0.5) * 0.7, -0.35 * (1.0 - up)));
}
/** Tufos: moitas pequenas, umas acesas e outras quase apagadas, com clareiras entre elas. */
Pattern tufts(vec2 p, vec2 size) {
  vec2 bent = p + (vec2(valueNoise(vec3(p / size * 0.6, 1.0)), valueNoise(vec3(p / size * 0.6, 5.0))) - 0.5) * size * 1.4;
  Pattern r = cells(bent, size, 0.0);
  float field = valueNoise(vec3(p / size * 0.16, 3.0)), blades = valueNoise(vec3(p.x / size.x * 5.0, p.y / size.y * 1.6, 2.0));
  float lit = smoothstep(0.25, 0.95, r.tile * 0.62 + field * 0.6);
  r.tone = (0.34 + 1.05 * lit) * (0.7 + 0.6 * blades);
  r.lean *= 0.4;
  return r;
}

/** Projeta pelo eixo que a face mais encara. \`v\` cresce para cima; num telhado, em direção à cumeeira. */
void face(vec3 p, vec3 n, out vec2 q, out vec3 across, out vec3 up) {
  vec3 a = abs(n);
  if (a.y >= max(a.x, a.z)) {
    bool side = a.x > a.z;
    float down = (side ? n.x : n.z) < 0.0 ? -1.0 : 1.0;
    across = side ? vec3(0, 0, 1) : vec3(1, 0, 0);
    up = (side ? vec3(1, 0, 0) : vec3(0, 0, 1)) * -down;
  } else {
    across = a.x > a.z ? vec3(0, 0, 1) : vec3(1, 0, 0);
    up = vec3(0, 1, 0);
  }
  q = vec2(dot(p, across), dot(p, up));
}
/** Devolve o tom; dá a cor e o número da peça, e inclina a normal só para a luz. */
float applyPattern(vec3 p, vec3 local, inout vec3 n, inout vec3 albedo, out float tile) {
  vec2 q;
  vec3 across, up;
  face(p, local, q, across, up);
  // De longe, peças maiores: menor que duas células, o padrão viraria ruído. Além disso, some.
  float room = min(uPatternSize.x / uCellWorld.x, uPatternSize.y / uCellWorld.y), grow = room < 1.7 ? 2.0 : 1.0;
  vec2 size = uPatternSize * grow;
  float seen = uPatternStrength * smoothstep(0.7, 1.6, room * grow), joint = max(0.02, 0.55 * min(uCellWorld.x, uCellWorld.y));
  Pattern r = ${CALL[kind]};
  tile = r.tile;
  albedo = mix(albedo, uTint, uTintAmount * smoothstep(0.35, 0.95, fract(r.tile * 7.31)));
  vec3 lean = mat3(modelMatrix) * (across * r.lean.x + up * r.lean.y);
  n = normalize(n + lean * uRelief * seen);
  return mix(1.0, r.tone, seen);
}`;
