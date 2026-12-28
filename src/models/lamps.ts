/** Lampiões, braseiros e tochas feitos por código, cada um com a sua luz. */
import { type BufferGeometry, CylinderGeometry, Group, LatheGeometry, Mesh, MeshBasicMaterial, PointLight, Quaternion, SphereGeometry, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { Kit } from './kit';

/** Materiais usados pelas malhas deste arquivo; o nome da malha é o nome do material. */
export const LAMP_MATERIALS: Record<string, AsciiMaterialDef> = {
  // Peça fina não leva contorno: seriam dois traços com um vazio no meio.
  estaca: { glyphs: 'HMWN#E3I][!i:', color: '#856e5f', ink: [0.3, 0.95], variety: 0.7, contour: 0, detail: { size: [0.05, 0.22, 0.05], strength: 0.5 } },
  poste: { glyphs: 'HMWN#I][!i:', color: '#977d6a', ink: [0.36, 0.95], variety: 0.5, contour: 0, crease: 0, detail: { size: [0.1, 0.3, 0.1], strength: 0.45 } },
  soco: { glyphs: '8%&#0S$oxs=+:', color: '#9a9a97', ink: [0.3, 0.95], variety: 0.8, contour: 0, crease: 0 },
  ferro: { glyphs: 'HMWN#8%X=+!i:', color: '#828489', ink: [0.35, 0.95], variety: 0.35, contour: 0, crease: 0 },
  // A bacia é a única peça larga de ferro: com contorno, a boca redonda aparece.
  bacia: { glyphs: '#%&8X=+:', color: '#787b82', ink: [0.4, 0.95], variety: 0.15, contour: 1.15, crease: 0 },
  pano: { glyphs: '#%&8XZ=+~:', color: '#988c80', ink: [0.3, 0.95], variety: 0.4, contour: 0, crease: 0 },
  'vidro-quente': { glyphs: '@#8%&0', color: '#ffab4a', core: '#fff2c0', ink: [0.88, 1], variety: 0.25, contour: 0, crease: 0, glow: 1.5 },
  'vidro-frio': { glyphs: '@#8%&0', color: '#5cc0ff', core: '#e8fbff', ink: [0.88, 1], variety: 0.25, contour: 0, crease: 0, glow: 1.5 },
  'vidro-apagado': { glyphs: 'xs=+:', color: '#8b969d', ink: [0.25, 0.8], variety: 0.2, contour: 0, crease: 0 },
  // Brasa acesa mesmo sem chama: de dia é ela que diz que aquilo é um braseiro.
  brasa: { glyphs: '@%#8&*o', color: '#e0451c', core: '#ffb347', ink: [0.6, 1], variety: 1, contour: 0, crease: 0, glow: 0.75, detail: { size: [0.07, 0.07, 0.07], strength: 0.75 } },
  // Pouco `hold`: o fogo precisa trocar de glifo, ou congela.
  chama: {
    glyphs: '@8&S$s*o+^~:', color: '#ff5414', core: '#ffe07a', ink: [0.66, 1], gamma: 1.1, variety: 0.5, contour: 0, crease: 0, hold: 0.3, glow: 1.15,
    detail: { size: [0.06, 0.11, 0.06], strength: 0.6, flow: [0, 0.75, 0] },
  },
};

const nameOf = (mesh: Mesh) => (mesh.material as MeshBasicMaterial).name;
/** Fogo e vidro aceso não fazem sombra: a luz está dentro deles. */
const GLOWING = new Set(['vidro-quente', 'vidro-gas', 'vidro-frio', 'chama', 'brasa', 'cristal', 'magia']);
export const castsShadow = (mesh: Mesh) => !GLOWING.has(nameOf(mesh)) && !mesh.userData.open;

export interface LightSource {
  object: Group;
  light: PointLight;
  /** Acende ou apaga. */
  set(on: boolean): void;
  /** Mexe a chama. A mesma hora dá sempre a mesma chama; num lampião não faz nada. */
  burn(time: number): void;
}

export const part = (geometry: BufferGeometry, material: string) => new Mesh(geometry, Object.assign(new MeshBasicMaterial(), { name: material }));
const tube = (top: number, bottom: number, height: number, y: number, sides = 10) => new CylinderGeometry(top, bottom, height, sides).translate(0, y, 0);
/** Vara reta entre dois pontos. */
export const rod = (a: Vector3, b: Vector3, radius: number, sides = 6) => {
  const along = b.clone().sub(a);
  return new CylinderGeometry(radius, radius, along.length(), sides).applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), along.clone().normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
};

/**
 * Lanterna quadrada pendurada num poste de madeira com mão-francesa. `height` é a altura da lanterna. O braço
 * vai para o lado +x: assim o poste não faz sombra no próprio pé da luz.
 */
export function lamp(height: number, glass: 'vidro-quente' | 'vidro-frio', color: string, intensity = 5, distance = 6.2): LightSource {
  const REACH = 0.5, top = height + 0.62, k = new Kit(), object = new Group();
  k.taper('soco', 0, 0, 0, 0.17, 0.2, 0.12);
  k.box('poste', -0.065, 0.2, -0.065, 0.065, top, 0.065);
  k.taper('ferro', 0, 0, top, 0.095, top + 0.11, 0.02);
  k.box('poste', -0.14, top - 0.2, -0.045, REACH + 0.09, top - 0.1, 0.045);
  k.beam('poste', 0.03, top - 0.56, 0.31, top - 0.17, -0.035, 0.07, 0.07);
  k.box('ferro', REACH - 0.016, height + 0.36, -0.016, REACH + 0.016, top - 0.2, 0.016);
  const hood = new Kit();
  hood.taper('ferro', 0, 0, 0.17, 0.21, 0.2, 0.21);
  hood.taper('ferro', 0, 0, 0.2, 0.19, 0.36, 0.035);
  hood.taper('ferro', 0, 0, -0.21, 0.14, -0.17, 0.16);
  // As quinas da armação ficam em volta da luz: fariam quatro riscos de sombra no chão.
  const frame = new Kit();
  for (const x of [-0.13, 0.13]) for (const z of [-0.13, 0.13]) frame.taper('ferro', x, z, -0.17, 0.02, 0.17, 0.02);
  const bars = frame.build();
  for (const m of bars) m.userData.open = true;
  const pane = new Kit();
  pane.taper(glass, 0, 0, -0.17, 0.115, 0.17, 0.125);
  const lit = pane.build()[0]!, dark = part(lit.geometry, 'vidro-apagado');
  const light = new PointLight(color, intensity, distance, 1.3);
  light.castShadow = true;
  const lantern = new Group();
  lantern.position.set(REACH, height, 0);
  lantern.add(...hood.build(), ...bars, lit, dark, light);
  object.add(...k.build(), lantern);
  const set = (on: boolean) => { lit.visible = light.visible = on; dark.visible = !on; };
  set(true);
  return { object, light, set, burn() {} };
}

/** Soma de ondas sem período curto: treme sem parecer um laço. */
export const flutter = (t: number, seed: number) => (Math.sin(t * 9.1 + seed) + Math.sin(t * 14.7 + seed * 2.3) * 0.6 + Math.sin(t * 23.3 + seed * 4.1) * 0.4) / 2;

/** Língua de fogo de altura 1, com o pé em y = 0: barriga embaixo, ponta fina em cima e corpo torto. */
function tongue(radius: number, bend: number, phase: number) {
  const RINGS = 16, profile = Array.from({ length: RINGS + 1 }, (_, i) => {
    const t = i / RINGS;
    return new Vector2(Math.max(1e-3, radius * 2.05 * Math.sqrt(t) * (1 - t) ** 0.95), t);
  });
  const g = new LatheGeometry(profile, 10), p = g.getAttribute('position'), normal = g.getAttribute('normal'), v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i);
    v.set(normal.getX(i), 0, normal.getZ(i)).normalize();
    // O alto olha para baixo, longe da câmera: ali o brilho esfria para a cor da borda.
    v.y = 0.9 - 2.6 * t * t;
    v.normalize();
    normal.setXYZ(i, v.x, v.y, v.z);
    const sway = bend * t * Math.sin(t * 4.2 + phase);
    p.setX(i, p.getX(i) + sway * Math.cos(phase * 1.7));
    p.setZ(i, p.getZ(i) + sway * Math.sin(phase * 1.7));
  }
  return g;
}

/** Fogueira pequena: uma língua alta no meio, outras menores em volta e fagulhas que sobem e somem. */
export function fire(seed: number, spread: number, tall: number, small: number, material = 'chama') {
  const object = new Group();
  const flames = Array.from({ length: small + 1 }, (_, i) => part(tongue(spread * (i ? 0.52 : 0.82), spread * (i ? 0.45 : 0.7), seed + i * 1.9), material));
  const sparks = [0, 1, 2].map(() => part(tube(0.012, 0.012, 0.035, 0, 4), material));
  object.add(...flames, ...sparks);
  const burn = (time: number) => {
    flames.forEach((flame, i) => {
      const s = seed * 1.7 + i * 2.1, a = seed + (i * 2 * Math.PI) / small, away = i ? spread * 0.62 : 0;
      flame.scale.set(1, tall * (i ? 0.5 + 0.12 * Math.sin(seed * 3 + i * 5) : 1) * (1 + 0.24 * flutter(time, s)), 1);
      flame.position.set(Math.cos(a) * away, 0, Math.sin(a) * away);
      flame.rotation.set(0.2 * flutter(time * 0.7, s + 1) + (i ? Math.sin(a) * 0.18 : 0), 0.9 * flutter(time * 0.31, s + 3), 0.2 * flutter(time * 0.7, s + 5) - (i ? Math.cos(a) * 0.18 : 0));
    });
    sparks.forEach((spark, i) => {
      const life = time * 0.55 + i * 0.37 + seed * 0.13, t = life % 1, turn = Math.floor(life) * 2.4 + i * 2;
      spark.visible = t < 0.85;
      spark.position.set(Math.cos(turn + t * 2) * spread * (0.4 + t), tall * (0.7 + t * 0.9), Math.sin(turn + t * 2) * spread * (0.4 + t));
    });
  };
  return { object, burn };
}

/** Junta corpo, fogo e luz, que é o que muda entre um braseiro e uma tocha. */
function burning(seed: number, body: readonly Mesh[], at: number, spread: number, tall: number, small: number, intensity: number, distance: number): LightSource {
  const object = new Group(), flames = fire(seed, spread, tall, small), light = new PointLight('#ff9b4a', intensity, distance, 1.3);
  flames.object.position.y = at;
  light.position.y = at + tall * 0.95; // no alto da chama: mais baixa, a bacia taparia o chão em volta
  light.castShadow = true;
  object.add(...body, flames.object, light);
  const burn = (time: number) => {
    flames.burn(time);
    light.intensity = intensity * (1 + 0.1 * flutter(time * 0.7, seed));
  };
  burn(0);
  return { object, light, burn, set(on) { flames.object.visible = light.visible = on; } };
}

/** Braseiro: bacia de ferro em três pés, com lenha e fogo. */
export function brazier(seed: number, { height = 0.62, intensity = 6.4, distance = 6.5 } = {}): LightSource {
  const around = (i: number, n: number, r: number, y: number) => new Vector3(Math.cos(seed + (i * 2 * Math.PI) / n) * r, y, Math.sin(seed + (i * 2 * Math.PI) / n) * r);
  const iron = mergeGeometries([
    ...[0, 1, 2].map((i) => rod(around(i, 3, 0.27, 0), around(i, 3, 0.15, height - 0.06), 0.027)),
    ...[0, 1, 2].map((i) => rod(around(i, 3, 0.23, height * 0.36), around(i + 1, 3, 0.23, height * 0.36), 0.016)),
  ]);
  const bowl = mergeGeometries([tube(0.25, 0.12, 0.19, height - 0.095, 14), tube(0.28, 0.27, 0.05, height, 14)]);
  // Três toras em pé, afastadas: entre elas aparece o monte de brasas.
  const wood = mergeGeometries([0, 1, 2].map((i) => rod(around(i, 3, 0.2, height), around(i, 3, 0.03, height + 0.24), 0.032)));
  const coals = new SphereGeometry(0.235, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2).deleteAttribute('uv').scale(1, 0.5, 1).translate(0, height + 0.01, 0);
  return burning(seed, [part(iron, 'ferro'), part(bowl, 'bacia'), part(coals, 'brasa'), part(wood, 'estaca')], height + 0.05, 0.17, 0.62, 5, intensity, distance);
}

/** Tocha de mão: vara com a ponta enrolada em pano. A origem é onde a mão segura, a `grip` do pé da vara. */
export function torch(seed: number, { length = 0.5, grip = 0.16, intensity = 4.6, distance = 6 } = {}): LightSource {
  const cloth = mergeGeometries([0, 1, 2, 3].map((i) => tube(0.05 + 0.008 * (i % 2), 0.052 + 0.008 * ((i + 1) % 2), 0.042, length - 0.13 + i * 0.04, 9)));
  const body = [part(tube(0.03, 0.024, length, length / 2, 7), 'estaca'), part(cloth, 'pano'), part(tube(0.046, 0.046, 0.025, length - 0.17, 8), 'ferro')];
  const source = burning(seed, body, length - 0.05, 0.1, 0.44, 2, intensity, distance), object = new Group();
  source.object.position.y = -grip;
  object.add(source.object);
  return { ...source, object };
}

/** Um poste de luz de cidade, todo de ferro, tombado e apagado: a lanterna deitada no chão, com o vidro escuro. O pé fica na origem e a cabeça para o lado +x. */
export function fallenLamp(): Group {
  const k = new Kit(), post = new Group(), whole = new Group();
  k.taper('bacia', 0, 0, 0, 0.36, 0.28, 0.3);
  k.taper('bacia', 0, 0, 0.28, 0.2, 0.5, 0.13);
  k.taper('bacia', 0, 0, 0.5, 0.115, 3.5, 0.095);
  k.taper('bacia', 0, 0, 3.5, 0.16, 3.64, 0.3);
  k.taper('vidro-apagado', 0, 0, 3.64, 0.26, 4.2, 0.34);
  k.taper('bacia', 0, 0, 4.2, 0.42, 4.3, 0.42);
  k.taper('bacia', 0, 0, 4.3, 0.36, 4.62, 0.05);
  post.add(...k.build());
  post.rotation.z = -Math.PI / 2 + 0.03;
  post.position.y = 0.32;
  whole.add(post);
  return whole;
}
