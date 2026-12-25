/** Lampiões e tochas feitos por código, cada um com a sua luz. */
import {
  type BufferGeometry, CatmullRomCurve3, CylinderGeometry, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, PointLight,
  TubeGeometry, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';

/** Materiais usados pelas malhas deste arquivo; o nome da malha é o nome do material. */
export const LAMP_MATERIALS: Record<string, AsciiMaterialDef> = {
  // Peça fina não leva contorno: seriam dois traços com um vazio no meio.
  estaca: { glyphs: 'HMWN#E3I][!i:', color: '#94684a', ink: [0.3, 0.95], variety: 0.7, contour: 0, detail: { size: [0.05, 0.22, 0.05], strength: 0.5 } },
  ferro: { glyphs: 'HMWN#8%I][=!i:', color: '#7d8088', ink: [0.32, 0.95], variety: 0.35, contour: 0 },
  cesta: { glyphs: '#%&8XxH=+', color: '#86777a', ink: [0.35, 1], variety: 0.5, contour: 1.3, crease: 0 },
  telhado: { glyphs: '#%&8XZ=+~', color: '#8b8e97', ink: [0.4, 1], variety: 0.3, contour: 1.35, crease: 0 },
  'vidro-quente': { glyphs: '@#8%&0', color: '#ff9a3c', core: '#fff0b8', ink: [0.85, 1], variety: 0.25, contour: 1.2, crease: 0, glow: 1.6 },
  'vidro-frio': { glyphs: '@#8%&0', color: '#4fb8ff', core: '#e6fbff', ink: [0.85, 1], variety: 0.25, contour: 1.2, crease: 0, glow: 1.6 },
  'vidro-apagado': { glyphs: 'xs=+:', color: '#8d9299', ink: [0.25, 0.8], variety: 0.2, crease: 0 },
  // Pouco `hold`: o fogo precisa trocar de glifo, ou congela.
  chama: {
    glyphs: '@8&S$s*o+^~:', color: '#ff5a16', core: '#ffe68a', ink: [0.62, 1], gamma: 1.1, variety: 0.5, contour: 1.2, crease: 0, hold: 0.3, glow: 0.55,
    detail: { size: [0.07, 0.13, 0.07], strength: 0.75, flow: [0, 0.75, 0] },
  },
};

const nameOf = (mesh: Mesh) => (mesh.material as MeshBasicMaterial).name;
/** Fogo e vidro aceso não fazem sombra: a luz está dentro deles. */
const GLOWING = new Set(['vidro-quente', 'vidro-frio', 'chama']);
export const castsShadow = (mesh: Mesh) => !GLOWING.has(nameOf(mesh));

export interface LightSource {
  object: Group;
  light: PointLight;
  /** Acende ou apaga. */
  set(on: boolean): void;
  /** Mexe a chama. A mesma hora dá sempre a mesma chama; num lampião não faz nada. */
  burn(time: number): void;
}

const part = (geometry: BufferGeometry, material: string) => new Mesh(geometry, Object.assign(new MeshBasicMaterial(), { name: material }));
const tube = (top: number, bottom: number, height: number, y: number, sides = 10) => new CylinderGeometry(top, bottom, height, sides).translate(0, y, 0);

/** Lampião pendurado num braço para o lado +x: assim o poste não faz sombra no próprio pé da luz. */
export function lamp(height: number, glass: 'vidro-quente' | 'vidro-frio', color: string, intensity = 3.4, distance = 4.6): LightSource {
  const REACH = 0.46, hang = height - 0.46, object = new Group();
  const hook = new CatmullRomCurve3([new Vector3(0, height - 0.24, 0), new Vector3(0.03, height - 0.03, 0), new Vector3(0.14, height, 0), new Vector3(REACH, height, 0)]);
  const post = part(mergeGeometries([
    tube(0.05, 0.055, height - 0.2, (height - 0.2) / 2), tube(0.075, 0.12, 0.16, 0.08), tube(0.08, 0.08, 0.07, height * 0.52), new TubeGeometry(hook, 16, 0.045, 8),
  ]), 'ferro');
  const roof = part(mergeGeometries([tube(0.05, 0.23, 0.15, 0.26, 14), tube(0.05, 0.05, 0.1, 0.37, 8)]), 'telhado');
  const base = part(tube(0.17, 0.1, 0.09, -0.2, 14), 'telhado');
  const lit = part(new CylinderGeometry(0.19, 0.15, 0.36, 14), glass), dark = part(lit.geometry, 'vidro-apagado');
  const light = new PointLight(color, intensity, distance, 1.4);
  light.castShadow = true;
  const lantern = new Group();
  lantern.position.set(REACH, hang, 0);
  lantern.add(roof, base, lit, dark, light);
  object.add(post, lantern);
  const set = (on: boolean) => { lit.visible = light.visible = on; dark.visible = !on; };
  set(true);
  return { object, light, set, burn() {} };
}

/** Soma de ondas sem período curto: treme sem parecer um laço. */
const flutter = (t: number, seed: number) => (Math.sin(t * 9.1 + seed) + Math.sin(t * 14.7 + seed * 2.3) * 0.6 + Math.sin(t * 23.3 + seed * 4.1) * 0.4) / 2;

/** Língua de fogo: bojuda embaixo, em ponta em cima. A base fica em y = 0 e a altura é 1. */
function tongue(radius: number) {
  const g = new IcosahedronGeometry(1, 5), p = g.getAttribute('position'), normal = g.getAttribute('normal'), v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const t = (v.y + 1) / 2, slim = radius * (1 - t ** 1.6 * 0.82);
    p.setXYZ(i, v.x * slim, t, v.z * slim);
    // O alto olha para baixo, longe da câmera: ali o brilho esfria para a cor da borda.
    v.y = 0.35 - 1.5 * t * t;
    v.normalize();
    normal.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

/**
 * Tocha com `length` de cabo e `thick` de grossura. A origem é o pé do cabo; `grip` sobe a origem até onde
 * a mão segura.
 */
export function torch(seed: number, { length = 1.15, grip = 0, thick = 1, intensity = 3.2, distance = 4.6 } = {}): LightSource {
  const object = new Group(), body = new Group();
  body.position.y = -grip;
  const handle = part(tube(0.052 * thick, 0.042 * thick, length, length / 2, 8), 'estaca');
  // A cesta abre para cima e segura o fogo; o anel embaixo separa o ferro da madeira.
  const basket = part(mergeGeometries([tube(0.15 * thick, 0.07 * thick, 0.17, length + 0.045), tube(0.085 * thick, 0.085 * thick, 0.05, length - 0.09)]), 'cesta');
  const fire = new Group(), tall = (1 + thick) / 2;
  fire.position.y = length + 0.06;
  const tongues = [0.15, 0.09, 0.085].map((r) => part(tongue(r * thick), 'chama'));
  fire.add(...tongues);
  const light = new PointLight('#ff9b4a', intensity, distance, 1.4);
  light.position.y = length + 0.34 * tall;
  light.castShadow = true;
  body.add(handle, basket, fire, light);
  object.add(body);
  const burn = (time: number) => {
    tongues.forEach((flame, i) => {
      const s = seed * 1.7 + i * 2.1, a = seed + i * 2.4, away = i ? 0.085 * thick : 0;
      flame.scale.set(1, (i ? 0.33 : 0.54) * tall * (1 + 0.22 * flutter(time, s)), 1);
      flame.position.set(Math.cos(a) * away, 0, Math.sin(a) * away);
      flame.rotation.set(0.22 * flutter(time * 0.7, s + 1), 0, 0.22 * flutter(time * 0.7, s + 5));
    });
    light.intensity = intensity * (1 + 0.1 * flutter(time * 0.7, seed));
  };
  burn(0);
  return { object, light, burn, set(on) { fire.visible = light.visible = on; } };
}
