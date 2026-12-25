/**
 * Cor da água, por amostra. Depois a célula escolhe o glifo pela forma do que saiu daqui, como em
 * qualquer superfície. Precisa de NOISE_GLSL, LIGHT_GLSL e WEATHER_GLSL antes.
 */
export const WATER_GLSL = /* glsl */ `
uniform float uWaves;
uniform float uShine;

/** xy: inclinação da superfície; z: altura, por volta de -1..1. */
vec3 waves(vec2 p) {
  p += (vec2(valueNoise(vec3(p * 0.7, uTime * 0.10)), valueNoise(vec3(p * 0.7, 9.0 + uTime * 0.10))) - 0.5) * 0.9;
  // direção (x, z), ondas por unidade, voltas por segundo
  const vec4 W[4] = vec4[4](
    vec4(0.80, 0.60, 8.5, 0.16), vec4(0.45, 0.89, 13.0, -0.21), vec4(0.98, -0.17, 6.0, 0.13), vec4(-0.30, 0.95, 21.0, 0.30));
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    float a = dot(W[i].xy, p) * W[i].z - uTime * W[i].w * 6.2831853, weight = i == 3 ? 0.14 : 0.29;
    sum += vec3(W[i].xy * cos(a), sin(a)) * weight;
  }
  return sum * uWaves;
}
/** Anéis das gotas de chuva: xy inclinação, z brilho. Largos o bastante para caber em várias células. */
vec3 raindrops(vec2 p) {
  vec3 sum = vec3(0.0);
  for (int layer = 0; layer < 2; layer++) {
    vec2 q = p / 1.1 + float(layer) * vec2(0.37, 0.61);
    ivec2 c = ivec2(floor(q));
    float clock = uTime / 1.2 + hash3(ivec3(c, layer)), age = fract(clock);
    int turn = int(floor(clock)) * 4 + layer;
    if (hash3(ivec3(c.yx, turn + 1000)) > uRain * 0.85) continue;
    vec2 away = (fract(q) - 0.35 - 0.3 * vec2(hash3(ivec3(c, turn + 2000)), hash3(ivec3(c, turn + 3000)))) * 1.1;
    float d = max(length(away), 1e-4), edge = (d - 0.03 - age * 0.34) / 0.055;
    float ring = exp(-edge * edge) * (1.0 - age) * (1.0 - age);
    sum += vec3(away / d * ring * 0.5, ring);
  }
  return sum;
}
/**
 * Quanto a onda, neste ponto, espelha a luz de direção \`light\` para a câmera. Na água mexida o reflexo não é
 * uma bola: estica na direção de quem olha, e as ondas o quebram em riscos.
 */
float glint(vec2 slope, vec3 light, vec3 toCamera) {
  vec3 h = normalize(light + toCamera);
  if (h.y < 0.05) return 0.0;
  vec2 miss = slope + h.xz / h.y, ahead = normalize(toCamera.xz);
  float along = dot(miss, ahead), across = dot(miss, vec2(-ahead.y, ahead.x));
  return exp(-uShine * (1.5 * across * across + 0.12 * along * along));
}
vec3 waterColor(vec3 world, vec3 toCamera) {
  vec3 w = waves(world.xz), drops = uRain > 0.0 ? raindrops(world.xz) : vec3(0.0);
  vec2 slope = w.xy * 0.45 + drops.xy, calm = w.xy * 0.24 + drops.xy;
  vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
  float grazing = 1.0 - max(dot(n, toCamera), 0.0);
  float crest = smoothstep(-0.3, 0.6, w.z);
  // O fundo só recebe céu e sol. Lâmpada em água não pinta, espelha: somada aqui, ela acinzentaria o azul.
  vec3 open = uSky, mirror = vec3(0.0);
  for (int i = 0; i < uDirCount; i++) {
    float lit = sunlit(i, world, vec3(0.0, 1.0, 0.0));
    open += uDirColor[i] * max(uDirDirection[i].y, 0.0) * lit;
    mirror += uDirColor[i] * glint(calm, uDirDirection[i], toCamera) * 0.9 * lit;
  }
  for (int i = 0; i < uPointCount; i++) {
    vec3 to = uPointPosition[i] - world;
    float d = max(length(to), 1e-3), reach = falloff(i, d), shine = glint(calm, to / d, toCamera);
    if (reach <= 0.0) continue;
    open += uPointColor[i] * reach * 0.12;
    if (shine > 0.004) mirror += uPointColor[i] * shine * sqrt(reach) * 1.5 * lampReaches(i, world, vec3(0.0, 1.0, 0.0));
  }
  vec3 color = uAlbedo * open * (0.3 + 1.2 * crest * crest + 2.2 * drops.z) + uSky * grazing * grazing * grazing * 1.6;
  mirror *= 0.12 + 1.1 * crest * crest; // a crista brilha, o vale fica escuro: são os riscos
  // Onde o reflexo é forte ele toma o lugar da cor da água, em vez de clarear as duas até o branco.
  float strong = max(mirror.r, max(mirror.g, mirror.b));
  color = color / (1.0 + 2.5 * strong) + mirror;
  return color;
}`;
