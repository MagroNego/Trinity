import { Color, type DirectionalLight, DynamicDrawUsage, type HemisphereLight, type Light, Matrix4, type Mesh, type Object3D, type PointLight, type Scene, Uniform, UniformsGroup, Vector2, Vector3, Vector4 } from 'three';
import type { LooseGlyphs } from './loose-glyphs';
import { pointShadowGlsl, shadowReach } from './point-shadow';
import type { ShadowView } from './shadow';

export const MAX_DIRECTIONAL = 4;
export const MAX_POINT = 10;
/** Em metros: a que distância de perder o lugar uma luz começa a sumir. */
const HANDOVER = 1.5;
/** Sombras de contato na tela ao mesmo tempo. */
export const MAX_CONTACT = 16;

/** Bola imaginária que escurece o chão em volta de quem está na grade fina. */
export interface Contact { object: Object3D; radius: number; height: number }

const slots = <T>(n: number, make: () => T) => Array.from({ length: n }, make);

export type LightUniforms = LightRig['uniforms'];

/** Lê as luzes do grafo do Three.js para os uniforms compartilhados por todos os materiais. */
/**
 * As luzes são desta engine: o Three.js não pode vê-las. Ele põe a quantidade delas na identidade de cada shader, e um material que aparecesse com
 * mais um lampião por perto montaria outro shader igual, travando a tela. Fora das camadas de desenho, ele também não refaz a conta delas a cada passada.
 */
export const unseen = (o: Object3D): void => { if ((o as Light).isLight && o.layers.mask !== 0) o.layers.disableAll(); };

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
    /** Alcance do mapa de sombra de cada luz pontual; 0, sem sombra. */
    uPointShadow: { value: slots(MAX_POINT, () => 0) },
    tPointShadow: { value: null as unknown },
    uSky: { value: new Color(0) },
    uGround: { value: new Color(0) },
    uContactCount: { value: 0 },
    /** xyz: centro da bola; w: raio. */
    uContacts: { value: slots(MAX_CONTACT, () => new Vector4()) },
    /** Índice da luz direcional que projeta sombra; -1, nenhuma. */
    uShadowLight: { value: -1 },
    uShadowMatrix: { value: new Matrix4() },
    uShadowOffset: { value: 0 },
    tShadow: { value: null as unknown },
  };
  /**
   * As luzes num bloco só. Eram oito listas, iguais para todos, mandadas de novo a cada objeto: num lugar cheio, 800 ordens à placa por quadro. Todo
   * material que inclui `LIGHT_GLSL` leva este grupo em `uniformsGroups`.
   */
  readonly group = new UniformsGroup();
  private readonly packed = new Float32Array(4 * (2 * MAX_DIRECTIONAL + 4 * MAX_POINT + MAX_CONTACT + 7));
  private readonly whole = new Int32Array(this.packed.buffer);
  constructor() { this.group.setName('Luzes'); this.group.setUsage(DynamicDrawUsage); this.group.add(new Uniform(this.packed)); }
  /** O que cada material ainda recebe à parte: os dois mapas de sombra. As listas não podem ir junto, ou o Three.js as mandaria mesmo assim. */
  readonly maps = { tShadow: this.uniforms.tShadow, tPointShadow: this.uniforms.tPointShadow };
  /** Copia os valores de agora para o bloco. Uma vez por quadro, depois das luzes e das sombras, e antes de desenhar. Cada item de lista ocupa quatro números. */
  pack(): void {
    const { uniforms: u, packed: p, whole } = this;
    let at = 0;
    for (const list of [u.uDirDirection, u.uDirColor, u.uPointPosition, u.uPointColor, u.uPointRange] as readonly { value: readonly { toArray(to: Float32Array, at: number): unknown }[] }[]) for (const v of list.value) { v.toArray(p, at); at += 4; }
    for (const v of u.uPointShadow.value) { p[at] = v; at += 4; }
    for (const v of u.uContacts.value) { v.toArray(p, at); at += 4; }
    u.uShadowMatrix.value.toArray(p, at); at += 16;
    u.uSky.value.toArray(p, at); p[at + 3] = u.uShadowOffset.value; at += 4;
    u.uGround.value.toArray(p, at); whole[at + 3] = u.uShadowLight.value; at += 4;
    whole[at] = u.uDirCount.value; whole[at + 1] = u.uPointCount.value; whole[at + 2] = u.uContactCount.value;
  }
  private readonly tmp = new Vector3();
  private readonly seen: { light: PointLight; at: Vector3; away: number }[] = [];
  private warned = false;

  /** Contatos visíveis; passando do limite, os mais próximos do centro da tela. */
  collectContacts(contacts: readonly Contact[], view: ShadowView): void {
    const shown: { at: Vector4; away: number }[] = [];
    for (const c of contacts) {
      let o: Object3D | null = c.object;
      while (o?.visible && o.parent) o = o.parent;
      if (!o?.visible || !(o as Scene).isScene) continue;
      const d = this.tmp.setFromMatrixPosition(c.object.matrixWorld), at = new Vector4(d.x, d.y + c.height, d.z, c.radius);
      d.sub(view.center);
      const x = Math.abs(d.dot(view.right)), y = Math.abs(d.dot(view.up)), reach = c.radius * 6;
      if (x < view.width / 2 + reach && y < view.height / 2 + reach) shown.push({ at, away: Math.hypot(x, y) });
    }
    if (shown.length > MAX_CONTACT) shown.sort((a, b) => a.away - b.away).length = MAX_CONTACT;
    shown.forEach(({ at }, i) => this.uniforms.uContacts.value[i]!.copy(at));
    this.uniforms.uContactCount.value = shown.length;
  }

  /**
   * Entre as luzes pontuais, conta só as que alcançam a tela; se ainda sobrarem, as mais próximas do
   * centro dela. `onDrawable` recebe o que mais estiver visível e tiver material, para
   * aproveitar a passada.
   */
  collect(scene: Scene, view: ShadowView, onDrawable: (o: Object3D) => void = () => {}): void {
    const u = this.uniforms;
    let dirs = 0, extra = 0;
    this.seen.length = 0;
    u.uSky.value.setRGB(0, 0, 0);
    u.uGround.value.setRGB(0, 0, 0);
    u.uShadowLight.value = -1;
    scene.traverseVisible((o) => {
      unseen(o);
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
        const at = new Vector3().setFromMatrixPosition(l.matrixWorld), d = this.tmp.copy(at).sub(view.center);
        const x = Math.abs(d.dot(view.right)), y = Math.abs(d.dot(view.up));
        // O alcance é um círculo na tela: conta a distância até a borda, também nas quinas.
        if (l.distance > 0 && Math.hypot(Math.max(0, x - view.width / 2), Math.max(0, y - view.height / 2)) >= l.distance) return;
        this.seen.push({ light: l, at, away: Math.hypot(x, y) });
      } else if ((o as HemisphereLight).isHemisphereLight) {
        const l = o as HemisphereLight;
        u.uSky.value.add(l.color.clone().multiplyScalar(l.intensity));
        u.uGround.value.add(l.groundColor.clone().multiplyScalar(l.intensity));
      } else if ((o as Mesh).material || (o as LooseGlyphs).isLooseGlyphs) onDrawable(o);
    });
    u.uDirCount.value = dirs;
    let limit = Infinity;
    if (this.seen.length > MAX_POINT) {
      this.seen.sort((a, b) => a.away - b.away);
      limit = this.seen[MAX_POINT]!.away;
      extra += this.seen.length - MAX_POINT;
      this.seen.length = MAX_POINT;
    }
    this.seen.forEach(({ light: l, at, away }, i) => {
      u.uPointPosition.value[i]!.copy(at);
      // Perto de perder a vez para outra, a luz vai sumindo: quando a troca vem, já não há salto.
      u.uPointColor.value[i]!.copy(l.color).multiplyScalar(l.intensity * Math.min(1, (limit - away) / HANDOVER));
      u.uPointRange.value[i]!.set(l.distance, l.decay);
      u.uPointShadow.value[i] = l.castShadow ? shadowReach(l.distance) : 0;
    });
    u.uPointCount.value = this.seen.length;
    if (extra && !this.warned) {
      this.warned = true;
      console.warn(`glifo3d: ${extra} luz(es) além do limite (${MAX_DIRECTIONAL} direcionais, ${MAX_POINT} pontuais na tela) não iluminam`);
    }
  }
}

/** Parte de GLSL comum a tudo que recebe luz. */
export const LIGHT_GLSL = /* glsl */ `
// Um bloco só, mandado uma vez por passada e lido por todos os materiais; quem o enche é LightRig.pack, nesta mesma ordem.
layout(std140) uniform Luzes {
  highp vec3 uDirDirection[${MAX_DIRECTIONAL}];
  highp vec3 uDirColor[${MAX_DIRECTIONAL}];
  highp vec3 uPointPosition[${MAX_POINT}];
  highp vec3 uPointColor[${MAX_POINT}];
  highp vec2 uPointRange[${MAX_POINT}];
  highp float uPointShadow[${MAX_POINT}]; // alcance do mapa; 0, a luz não projeta sombra
  highp vec4 uContacts[${MAX_CONTACT}];
  highp mat4 uShadowMatrix;
  highp vec3 uSky;
  highp float uShadowOffset;
  highp vec3 uGround;
  highp int uShadowLight;
  highp int uDirCount;
  highp int uPointCount;
  highp int uContactCount;
};
uniform highp sampler2DShadow tShadow;

${pointShadowGlsl(MAX_POINT)}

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
/** Quanto a luz direta falta aqui: 0 iluminado, 1 em plena sombra. Quem preenche é \`diffuseLight\`. */
float unlit = 0.0;
vec3 diffuseLight(vec3 world, vec3 n) {
  int key = max(uShadowLight, 0);
  float direct = 0.0, full = uDirCount > 0 ? max(uDirColor[key].r, max(uDirColor[key].g, uDirColor[key].b)) : 0.0;
  vec3 light = mix(uGround, uSky, n.y * 0.5 + 0.5);
  for (int i = 0; i < uDirCount; i++) {
    float facing = dot(n, uDirDirection[i]);
    if (facing <= 0.0) continue;
    vec3 sent = uDirColor[i] * facing * sunlit(i, world, n);
    light += sent;
    if (i == key) direct += max(sent.r, max(sent.g, sent.b));
  }
  for (int i = 0; i < uPointCount; i++) {
    vec3 to = uPointPosition[i] - world;
    float d2 = dot(to, to), far = uPointRange[i].x;
    if (dot(n, to) <= 0.0 || (far > 0.0 && d2 >= far * far)) continue; // a maioria das luzes não chega aqui
    float d = max(sqrt(d2), 1e-3), facing = dot(n, to / d), reach = falloff(i, d);
    if (reach <= 0.0) continue;
    vec3 sent = uPointColor[i] * facing * reach * lampReaches(i, world, n);
    light += sent;
    direct += max(sent.r, max(sent.g, sent.b));
  }
  // Metade da luz principal já conta como iluminado. O céu e o preenchimento não contam: eles são a cor da sombra.
  unlit = full > 0.0 ? 1.0 - clamp(direct / (0.5 * full), 0.0, 1.0) : 0.0;
  return light;
}
/** Quanto do céu as bolas de contato tapam. Conta exata para uma bola e um ponto com normal. */
float contactShade(vec3 world, vec3 n) {
  float open = 1.0;
  for (int i = 0; i < uContactCount; i++) {
    vec3 to = uContacts[i].xyz - world;
    float r = uContacts[i].w, d2 = max(dot(to, to), 1e-4);
    if (d2 > r * r * 36.0) continue;
    open *= 1.0 - 0.82 * clamp(max(dot(n, to), 0.0) * inversesqrt(d2) * r * r / d2, 0.0, 1.0);
  }
  return open;
}
/** Luz que chega de todos os lados, sem normal: neblina e gotas. */
vec3 scatteredLight(vec3 world) {
  vec3 light = (uSky + uGround) * 0.7;
  for (int i = 0; i < uDirCount; i++) light += uDirColor[i] * 0.35;
  for (int i = 0; i < uPointCount; i++) light += uPointColor[i] * 0.35 * falloff(i, max(length(uPointPosition[i] - world), 1e-3));
  return light;
}`;
