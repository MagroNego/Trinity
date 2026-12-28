import { MAX_BODIES, MAX_RIPPLES, RIPPLE_LIFE } from '../scene/ripples';

/**
 * Cor da água, por amostra. Depois a célula escolhe o glifo pela forma do que saiu daqui, como em
 * qualquer superfície. Precisa de NOISE_GLSL, LIGHT_GLSL e WEATHER_GLSL antes.
 */
export const WATER_GLSL = /* glsl */ `
uniform float uWaves;
uniform float uShine;
uniform float uMirror;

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
/** Quanto menos a água espelha, menos ela pega a cor da luz: fica o brilho, e a cor continua a dela. */
vec3 ownHue(vec3 light) { return mix(vec3(max(light.r, max(light.g, light.b))), light, uMirror); }
/** \`swell\`: quanto as ondas aparecem, de 0 a 1. Onde há corrente elas somem, para não brigar com ela. */
vec3 waterColor(vec3 world, vec3 toCamera, float swell) {
  vec3 w = waves(world.xz) * swell, drops = uRain > 0.0 ? raindrops(world.xz) : vec3(0.0);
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
  vec3 color = uAlbedo * ownHue(open) * (0.3 + 1.2 * crest * crest + 2.2 * drops.z) + uSky * grazing * grazing * grazing * 1.6 * uMirror;
  mirror = ownHue(mirror) * uMirror * (0.12 + 1.1 * crest * crest); // a crista brilha, o vale fica escuro: são os riscos
  // Onde o reflexo é forte ele toma o lugar da cor da água, em vez de clarear as duas até o branco.
  float strong = max(mirror.r, max(mirror.g, mirror.b));
  color = color / (1.0 + 2.5 * strong) + mirror;
  return color;
}`;

/** Água que corre: rio e queda. Precisa de WATER_GLSL antes, e do atributo `flow` na malha. */
export const CURRENT_GLSL = /* glsl */ `
in vec4 vFlow;
uniform vec3 uCurrent;
uniform float uCurrentSpeed;

/**
 * Riscos compridos no sentido da corrente. O desenho desce inteiro, sem se deformar: é o que deixa o movimento
 * limpo, porque cada risco pode ser seguido com o olho.
 */
float lane(vec2 p) { return valueNoise(vec3(p.x * 2.9 + 0.35 * valueNoise(vec3(p.x * 0.6, p.y * 0.2, 4.0)), p.y * 0.17, 1.0)); }
/** x: o fio de água, com a mesma grossura em toda parte; y: a faixa larga e fraca em que ele corre. */
vec2 streaks(vec2 p) {
  // Dividir pela inclinação do ruído dá a distância até o fio. Sem isso, onde o ruído é plano o fio vira uma mancha gorda.
  float n = lane(p), slope = abs(lane(p + vec2(0.05, 0.0)) - n) / 0.05, away = abs(n - 0.5) / max(slope, 0.2);
  // Cada fio nasce fino, engrossa e some.
  float life = smoothstep(0.5, 0.82, valueNoise(vec3(p.x * 1.5 + 7.0, p.y * 0.42, 9.0))) * smoothstep(0.55, 1.3, slope);
  return vec2(1.0 - smoothstep(0.012 + 0.022 * life, 0.03 + 0.035 * life, away), smoothstep(0.35, 0.75, valueNoise(vec3(p.x * 0.8, p.y * 0.22, 14.0)))) * vec2(smoothstep(0.0, 0.25, life), 1.0);
}
/**
 * Fios da queda, de 0 (vão) a 1 (cheio). Cada faixa cai na sua velocidade, em pedaços soltos: são os pedaços que o
 * olho segue. Entre eles não há água, e aparece o que estiver atrás.
 */
float strands(vec2 p, float t) {
  float lane = p.x * 8.0 + 0.7 * valueNoise(vec3(p.x * 3.0, p.y * 2.0, 31.0)), id = floor(lane), across = abs(fract(lane) - 0.5) * 2.0;
  float speed = 0.85 + 0.4 * hash3(ivec3(int(id), 5, 9)), y = p.y - t * speed;
  float chunk = valueNoise(vec3(id * 7.3, y * 4.2, 2.0)) * 0.65 + valueNoise(vec3(p.x * 26.0, y * 9.0, 6.0)) * 0.35;
  return smoothstep(0.36, 0.66, chunk - 0.16 * across * across);
}
/** Espuma é branca mesmo perto do fogo: guarda só um pouco da cor da luz. */
vec3 pale(vec3 light) { return mix(vec3(max(light.r, max(light.g, light.b))), light, 0.3); }
vec3 riverColor(vec3 world, vec3 toCamera) {
  vec3 base = waterColor(world, toCamera, 1.0 - vFlow.z), light = scatteredLight(world);
  float t = uTime * uCurrentSpeed;
  vec2 run = streaks(vec2(vFlow.x, vFlow.y - t)) * vFlow.z;
  // Espuma: branca, em flocos que também descem.
  float flake = valueNoise(vec3(vFlow.x * 6.0, (vFlow.y - t) * 3.2, 17.0)), foam = smoothstep(1.0 - vFlow.w, 1.25 - vFlow.w, flake);
  base = mix(base, uCurrent * light, run.y * 0.16);
  base = mix(base, mix(uCurrent, vec3(0.95, 0.99, 0.98), 0.45) * light, run.x * 0.9);
  return mix(base, vec3(0.95, 0.99, 0.98) * pale(light), foam);
}
vec3 fallColor(vec3 world) {
  // Sem força (atrás de uma pedra, por exemplo) o fio se desfaz; com espuma, enche.
  float strand = strands(vFlow.xy, uTime * uCurrentSpeed) + (vFlow.z - 1.0) * 1.2;
  strand = max(strand, vFlow.w * smoothstep(0.3, 0.7, valueNoise(vec3(vFlow.x * 13.0, (vFlow.y - uTime * uCurrentSpeed) * 6.0, 23.0))));
  if (strand < 0.06) discard;
  vec3 color = mix(uCurrent * 0.45, uAlbedo * 1.05, smoothstep(0.1, 0.55, strand));
  return color * mix(0.35, 1.0, strand) * pale(scatteredLight(world));
}`;

/**
 * Água clara, que corre e sente quem passa. Precisa de CURRENT_GLSL antes e do atributo `shoal`. O reflexo de quem está na margem não é
 * daqui: vem depois, da grade, pelo `mirror` do material.
 */
export const CLEAR_GLSL = /* glsl */ `
in float vShoal;
uniform vec3 uStone;
uniform vec3 uSand;
uniform float uOpen; // quanto do céu ela devolve
uniform vec4 uRipples[${MAX_RIPPLES}]; // onde, idade e força
uniform int uRippleCount;
uniform vec4 uBodies[${MAX_BODIES}]; // onde, e a velocidade da água em relação ao corpo
uniform int uBodyCount;

/** xy: inclinação; z: crista (acima de zero) e vale; w: espuma. */
vec4 stirred(vec2 p) {
  vec4 sum = vec4(0.0);
  // Onde dois anéis se cruzam vale o mais forte. Somados, o rastro de quem anda viraria uma mancha branca.
  float high = 0.0, low = 0.0;
  for (int i = 0; i < uRippleCount; i++) {
    vec4 r = uRipples[i];
    vec2 d = p - r.xy;
    // Abre depressa e vai parando; quanto mais larga, mais fraca.
    float l = max(length(d), 1e-4), e = (l - 0.14 - 1.25 * r.z / (1.0 + 0.35 * r.z)) / (0.034 + 0.03 * r.z);
    if (abs(e) > 4.0) continue;
    float left = 1.0 - r.z / ${RIPPLE_LIFE.toFixed(2)}, wave = (exp(-e * e) - 0.7 * exp(-(e + 1.8) * (e + 1.8))) * r.w * left * left;
    sum.xy += d / l * wave * 0.6;
    high = max(high, wave);
    low = min(low, wave);
  }
  sum.z = high + low;
  for (int i = 0; i < uBodyCount; i++) {
    vec2 d = p - uBodies[i].xy, way = uBodies[i].zw;
    float pace = max(length(way), 1e-3), l = max(length(d), 1e-4);
    way /= pace;
    float along = dot(d, way), across = abs(dot(d, vec2(-way.y, way.x))), push = min(1.4, 0.35 + 0.5 * pace);
    // A água sobe onde bate, e contorna.
    float rim = (l - 0.27) / 0.075, chop = valueNoise(vec3(d * 11.0 - way * uTime * pace * 5.0, uTime * 2.5));
    float front = 0.3 + 0.7 * smoothstep(0.35, -0.8, along / l), collar = exp(-rim * rim) * front * push;
    // Os dois braços do V, em pedaços que descem.
    float arm = (across - 0.24 - 0.36 * max(along, 0.0)) / (0.05 + 0.03 * max(along, 0.0)), tail = smoothstep(-0.05, 0.25, along) * exp(-max(along, 0.0) * 1.15 / push);
    float bits = smoothstep(0.3, 0.62, valueNoise(vec3(along * 3.4 - uTime * pace * 3.4, float(i) * 9.0, 2.0)));
    float wave = exp(-arm * arm) * tail * push;
    sum += vec4(d / l * (collar + 0.6 * wave), 0.7 * collar + wave * (0.45 + 0.55 * bits), collar * smoothstep(0.25, 0.6, chop) + 0.55 * wave * bits * exp(-along));
  }
  return sum;
}
/** Uma camada de pedras de lado \`size\`: x é o tom de cada uma; y, quanto dela aparece, que cai a zero no vão. */
vec2 pebbles(vec2 p, float size, int layer) {
  vec2 q = p / size, i = floor(q), f = fract(q);
  float first = 9.0, second = 9.0, tone = 0.0;
  for (int b = -1; b <= 1; b++) for (int a = -1; a <= 1; a++) {
    ivec3 c = ivec3(ivec2(i) + ivec2(a, b), layer);
    vec2 to = vec2(a, b) + 0.15 + 0.7 * vec2(hash3(c), hash3(c + ivec3(0, 0, 40))) - f;
    float d = dot(to, to);
    if (d < first) { second = first; first = d; tone = hash3(c + ivec3(0, 0, 80)); } else second = min(second, d);
  }
  return vec2(tone, smoothstep(0.06, 0.3, sqrt(second) - sqrt(first)));
}
/** O fundo: pedras grandes, umas claras e outras quase pretas, e areia ondulada entre os montes delas. */
vec3 riverbed(vec2 p) {
  vec2 rock = pebbles(p, 0.7, 3), grit = pebbles(p + 7.0, 0.27, 5);
  float ripple = 0.5 + 0.5 * sin((p.x + p.y) * 7.0 + 5.0 * valueNoise(vec3(p * 1.1, 2.0))), heap = smoothstep(0.34, 0.5, valueNoise(vec3(p * 0.5, 6.0)) * 0.6 + 0.4 * rock.x);
  // O olho lê o fundo pelo contraste: umas pedras claras, outras quase pretas, e o vão entre elas mais preto ainda.
  vec3 low = mix(uSand * (0.3 + 0.5 * ripple), uStone * 0.75 * grit.x * grit.y, 0.55);
  return mix(low, uStone * (0.1 + 1.5 * rock.x * rock.x * rock.x) * rock.y, heap * smoothstep(0.0, 0.25, rock.y));
}
/** O céu que a água devolve: escuro no alto, claro e da cor do sol na beira, com nuvens que passam devagar. */
vec3 heaven(vec3 world, vec3 ray) {
  vec2 at = world.xz * 0.13 + ray.xz / max(ray.y, 0.3) * 0.55 + uTime * vec2(0.016, 0.009);
  float cloud = smoothstep(0.4, 0.74, valueNoise(vec3(at * 1.4, 3.0)) * 0.66 + valueNoise(vec3(at * 3.3, 8.0)) * 0.34);
  vec3 low = uSky * 1.4 + (uDirCount > 0 ? uDirColor[0] * 0.12 : vec3(0.0));
  return mix(low, uSky, smoothstep(0.35, 0.95, ray.y)) * (0.45 + 1.1 * cloud);
}
vec3 clearColor(vec3 world, vec3 toCamera) {
  float t = uTime * uCurrentSpeed, depth = 0.04 + 0.6 * smoothstep(0.0, 1.7, vShoal) + 1.1 * smoothstep(1.3, 3.6, vShoal);
  vec2 q = vec2(vFlow.x, vFlow.y - t);
  vec4 stir = stirred(world.xz);
  // A superfície ondula com a corrente e entorta o que está embaixo.
  vec2 bend = (vec2(valueNoise(vec3(q.x * 1.7, q.y * 0.8, uTime * 0.12)), valueNoise(vec3(q.x * 1.7, q.y * 0.8, 40.0 + uTime * 0.12))) - 0.5) * 0.5 + stir.xy * 0.55;
  vec2 chop = waves(world.xz).xy;
  vec3 light = scatteredLight(world);
  vec2 floorAt = world.xz - toCamera.xz / toCamera.y * depth * 0.75 + bend * depth;
  // Água limpa come primeiro o vermelho: o raso tem a cor das pedras, e o fundo vai ficando verde-azulado sem deixar de ser visto.
  vec3 through = exp(-depth * vec3(1.25, 0.62, 0.56));
  vec3 bed = riverbed(floorAt);
  // Luz juntada pela ondulação, no raso.
  float web = abs(valueNoise(vec3(floorAt * 2.3 + bend, uTime * 0.22)) - valueNoise(vec3(floorAt.yx * 2.3 - bend, 20.0 + uTime * 0.22)));
  bed *= 0.75 + 2.6 * (1.0 - smoothstep(0.0, 0.055, web)) * through.g;
  // A cor é a da água e das pedras: a da luz entra pela metade, ou o entardecer deixaria tudo lilás.
  vec3 color = (bed * through + uAlbedo * (0.3 + 2.0 * (1.0 - through.g))) * mix(vec3(max(light.r, max(light.g, light.b))), light, 0.45) * 0.42;
  // Vista de cima a água é vidro; na face da onda que se deita, é espelho.
  vec3 facing = normalize(vec3(-chop.x * 0.3 - bend.x * 0.4, 1.0, -chop.y * 0.3 - bend.y * 0.4));
  float lean = max(toCamera.y - dot(facing, toCamera), 0.0), glass = min(0.06 + 3.6 * lean, 0.7) * uOpen;
  color = mix(color, heaven(world, reflect(-toCamera, facing)) * 0.55, glass);
  // Lanternas e lampiões riscam a água.
  vec3 mirror = vec3(0.0);
  vec2 calm = bend * 0.5 + chop * 0.16;
  for (int i = 0; i < uDirCount; i++) mirror += uDirColor[i] * glint(calm, uDirDirection[i], toCamera) * 0.35 * sunlit(i, world, vec3(0.0, 1.0, 0.0));
  for (int i = 0; i < uPointCount; i++) {
    vec3 to = uPointPosition[i] - world;
    float d = max(length(to), 1e-3), reach = falloff(i, d);
    if (reach > 0.0) mirror += uPointColor[i] * glint(calm, to / d, toCamera) * sqrt(reach) * 0.9;
  }
  color += ownHue(mirror) * uMirror;
  // Poucos fios finos descendo, a crista dos anéis, e a espuma onde a água bate.
  vec3 pearl = mix(uCurrent, vec3(0.95, 0.99, 0.98), 0.4) * light;
  color = mix(color, pearl, streaks(q).x * vFlow.z * 0.14);
  color *= 1.0 - 0.45 * clamp(-stir.z, 0.0, 1.0);
  color = mix(color, pearl, clamp(stir.z, 0.0, 1.0) * 0.62);
  float lap = (1.0 - smoothstep(0.02, 0.1, vShoal)) * smoothstep(0.4, 0.7, valueNoise(vec3(q.x * 2.0, q.y * 2.6, uTime * 0.5)));
  float flake = valueNoise(vec3(vFlow.x * 6.0, (vFlow.y - t) * 3.2, 17.0)), foam = max(smoothstep(1.0 - vFlow.w, 1.25 - vFlow.w, flake), max(lap * 0.5, clamp(stir.w, 0.0, 1.0)));
  return mix(color, vec3(0.95, 0.99, 0.98) * pale(light), foam);
}`;
