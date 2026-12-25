import { Color, type DirectionalLight, type HemisphereLight, Matrix4, type PointLight, type Scene, Vector2, Vector3 } from 'three';

export const MAX_DIRECTIONAL = 4;
export const MAX_POINT = 8;

const slots = <T>(n: number, make: () => T) => Array.from({ length: n }, make);

export type LightUniforms = LightRig['uniforms'];

/** Lê as luzes do grafo do Three.js para os uniforms compartilhados por todos os materiais. */
export class LightRig {
  readonly uniforms = {
    uDirCount: { value: 0 },
    uDirDirection: { value: slots(MAX_DIRECTIONAL, () => new Vector3()) },
    uDirColor: { value: slots(MAX_DIRECTIONAL, () => new Color()) },
    uPointCount: { value: 0 },
    uPointPosition: { value: slots(MAX_POINT, () => new Vector3()) },
    uPointColor: { value: slots(MAX_POINT, () => new Color()) },
    /** x: alcance, 0 sem limite; y: decaimento. Os mesmos `distance` e `decay` do Three.js. */
    uPointRange: { value: slots(MAX_POINT, () => new Vector2()) },
    uSky: { value: new Color(0) },
    uGround: { value: new Color(0) },
    /** Índice da luz direcional que projeta sombra; -1, nenhuma. */
    uShadowLight: { value: -1 },
    uShadowMatrix: { value: new Matrix4() },
    uShadowOffset: { value: 0 },
    tShadow: { value: null as unknown },
  };
  private readonly tmp = new Vector3();
  private warned = false;

  collect(scene: Scene): void {
    const u = this.uniforms;
    let dirs = 0, points = 0, extra = 0;
    u.uSky.value.setRGB(0, 0, 0);
    u.uGround.value.setRGB(0, 0, 0);
    u.uShadowLight.value = -1;
    scene.traverseVisible((o) => {
      if ((o as DirectionalLight).isDirectionalLight) {
        if (dirs === MAX_DIRECTIONAL) { extra++; return; }
        const l = o as DirectionalLight;
        l.target.updateMatrixWorld();
        u.uDirDirection.value[dirs]!.setFromMatrixPosition(l.matrixWorld)
          .sub(this.tmp.setFromMatrixPosition(l.target.matrixWorld)).normalize();
        u.uDirColor.value[dirs]!.copy(l.color).multiplyScalar(l.intensity);
        if (l.castShadow && u.uShadowLight.value < 0) u.uShadowLight.value = dirs;
        dirs++;
      } else if ((o as PointLight).isPointLight) {
        const l = o as PointLight;
        if (l.intensity <= 0) return;
        if (points === MAX_POINT) { extra++; return; }
        u.uPointPosition.value[points]!.setFromMatrixPosition(l.matrixWorld);
        u.uPointColor.value[points]!.copy(l.color).multiplyScalar(l.intensity);
        u.uPointRange.value[points]!.set(l.distance, l.decay);
        points++;
      } else if ((o as HemisphereLight).isHemisphereLight) {
        const l = o as HemisphereLight;
        u.uSky.value.add(l.color.clone().multiplyScalar(l.intensity));
        u.uGround.value.add(l.groundColor.clone().multiplyScalar(l.intensity));
      }
    });
    u.uDirCount.value = dirs;
    u.uPointCount.value = points;
    if (extra && !this.warned) {
      this.warned = true;
      console.warn(`glifo3d: ${extra} luz(es) além do limite (${MAX_DIRECTIONAL} direcionais, ${MAX_POINT} pontuais) não iluminam`);
    }
  }
}

/** Parte de GLSL comum a tudo que recebe luz. */
export const LIGHT_GLSL = /* glsl */ `
uniform int uDirCount;
uniform vec3 uDirDirection[${MAX_DIRECTIONAL}];
uniform vec3 uDirColor[${MAX_DIRECTIONAL}];
uniform int uPointCount;
uniform vec3 uPointPosition[${MAX_POINT}];
uniform vec3 uPointColor[${MAX_POINT}];
uniform vec2 uPointRange[${MAX_POINT}];
uniform vec3 uSky;
uniform vec3 uGround;
uniform int uShadowLight;
uniform mat4 uShadowMatrix;
uniform float uShadowOffset;
uniform highp sampler2DShadow tShadow;

/** Mesma curva de queda da PointLight do Three.js. */
float falloff(int i, float d) {
  float f = 1.0 / max(pow(d, uPointRange[i].y), 0.01);
  if (uPointRange[i].x > 0.0) {
    float r = d / uPointRange[i].x, w = clamp(1.0 - r * r * r * r, 0.0, 1.0);
    f *= w * w;
  }
  return f;
}
/** 1 no sol, 0 na sombra. O desvio pela normal evita que a superfície tape a si mesma. */
float sunlit(int i, vec3 world, vec3 n) {
  if (i != uShadowLight) return 1.0;
  vec3 p = (uShadowMatrix * vec4(world + n * uShadowOffset, 1.0)).xyz;
  if (any(lessThan(p, vec3(0.0))) || any(greaterThan(p, vec3(1.0)))) return 1.0;
  return texture(tShadow, p);
}
vec3 diffuseLight(vec3 world, vec3 n) {
  vec3 light = mix(uGround, uSky, n.y * 0.5 + 0.5);
  for (int i = 0; i < uDirCount; i++) {
    float facing = dot(n, uDirDirection[i]);
    if (facing > 0.0) light += uDirColor[i] * facing * sunlit(i, world, n);
  }
  for (int i = 0; i < uPointCount; i++) {
    vec3 to = uPointPosition[i] - world;
    float d = max(length(to), 1e-3);
    light += uPointColor[i] * max(0.0, dot(n, to / d)) * falloff(i, d);
  }
  return light;
}
/** Luz que chega de todos os lados, sem normal: neblina e gotas. */
vec3 scatteredLight(vec3 world) {
  vec3 light = (uSky + uGround) * 0.7;
  for (int i = 0; i < uDirCount; i++) light += uDirColor[i] * 0.35;
  for (int i = 0; i < uPointCount; i++) light += uPointColor[i] * 0.35 * falloff(i, max(length(uPointPosition[i] - world), 1e-3));
  return light;
}`;
