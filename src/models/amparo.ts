/**
 * O Amparo: quem já virou árvore, com as botas penduradas e a cadeira de visita; as casas de pedra e palha, porque ali ninguém corta madeira; e, na
 * Derrubada, o toco que ainda vive. Tudo de frente para +z, com a origem no chão.
 */
import { BoxGeometry, type BufferGeometry, ConeGeometry, CylinderGeometry, Group, MathUtils, OctahedronGeometry, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import type { AsciiMaterialDef } from 'glifo3d';
import { bough, skin, tuft, v, wild } from './grove';
import { Kit } from './kit';
import { clump } from './nature';
import type { Beast, Prey } from './quadruped';

export const AMPARO_MATERIALS: Record<string, AsciiMaterialDef> = {
  // Gente que virou árvore: a casca é clara e lisa, e a folha é de um verde que não há em volta, onde é sempre outono.
  'virada-casca': { glyphs: '.:i[H#', color: '#a89a86', ink: [0.3, 0.98], gamma: 1.1, variety: 0.3, contour: 0.95, crease: 0.45 },
  'virada-folha': { glyphs: '@&%8#S$oxc*v"~+^:;', color: '#9dbd72', ink: [0.2, 0.94], variety: 1, crease: 0, inner: 0, pattern: { kind: 'cells', size: [0.34, 0.28], strength: 0.75, relief: 0.8, grain: 0.5, tint: '#6d9268' } },
  'virada-flor': { glyphs: '*o8@', color: '#f4d3dc', core: '#ffffff', ink: [0.75, 1], variety: 0.3, contour: 0, crease: 0, glow: 0.55 },
  palha: { glyphs: '#%&8UuOo0nmC=+:;.', color: '#c9a55e', ink: [0.14, 0.94], gamma: 1.35, variety: 0.9, fill: 0.3, contour: 0.9, crease: 0.5, pattern: { kind: 'tiles', size: [0.17, 0.4], strength: 0.75, relief: 0.8, grain: 0.7, tint: '#8f7440' } },
  'pedra-casa': { glyphs: '.:;=+xosS8#', color: '#a49c8e', ink: [0.12, 0.96], gamma: 1.2, variety: 0.7, fill: 0.32, shade: 1, contour: 0.7, crease: 0.35, pattern: { kind: 'stones', size: [0.44, 0.26], strength: 0.7, relief: 0.75, grain: 0.4, tint: '#7d7868' } },
  'pano-porta': { glyphs: '+xX', color: '#b0705c', ink: [0.4, 1], variety: 0, contour: 0.8, crease: 0.35 },
  cadeira: { glyphs: '=x#', color: '#b98d5c', ink: [0.45, 1], variety: 0.1, contour: 1, crease: 0.3 },
  giz: { glyphs: '.:o', color: '#e8e6dc', ink: [0.6, 1], variety: 0.4, contour: 0, crease: 0, glow: 0.1 },
  sino: { glyphs: '=o8', color: '#c99a4e', ink: [0.5, 1], variety: 0, contour: 1, crease: 0.2 },
  // O toco: casca grossa por fora, os anéis de trezentos anos em cima, e a seiva que ainda corre nas fendas.
  'toco-casca': { glyphs: '.:;i!lJ[H#%', color: '#85695a', ink: [0.16, 0.96], gamma: 1.3, variety: 0.9, fill: 0.26, contour: 1, crease: 0.5, pattern: { kind: 'planks', size: [0.17, 0.7], strength: 0.8, relief: 0.9, grain: 0.7, tint: '#5c4a44' } },
  'toco-anel': { glyphs: '.,:;~=+cosxe', color: '#c89a66', ink: [0.12, 0.84], gamma: 1.5, variety: 1.1, fill: 0.4, contour: 0.7, crease: 0.9 },
  'toco-seiva': { glyphs: '=#%x10*', color: '#ff1f38', core: '#ff4a44', ink: [0.55, 1], variety: 4, contour: 0, crease: 0, glow: 1.1, hold: 0.2 },
  // Três panos e cabelos que só há aqui.
  'gente-cobre': { glyphs: '~s8', color: '#c8743e', ink: [0.45, 1], variety: 0, contour: 0.8, crease: 0.1 },
  'gente-prata': { glyphs: '=~8', color: '#dfe3ea', ink: [0.5, 1], variety: 0, contour: 0.9, crease: 0.15 },
  'gente-roxo': { glyphs: '+xX', color: '#8a74b6', ink: [0.4, 1], variety: 0, crease: 0.35, glow: 0.06 },
  machado: { glyphs: '=o8', color: '#b7bfcc', ink: [0.5, 1], variety: 0, contour: 1, crease: 0.2 },
};
const box = (x: number, y: number, z: number, w: number, h: number, d: number): BufferGeometry => new BoxGeometry(w, h, d).translate(x, y, z), rod = (r: number, h: number, sides = 8) => new CylinderGeometry(r, r, h, sides);
const RIBBONS = ['gente-vinho', 'gente-azul', 'gente-mostarda', 'gente-rosa', 'gente-verde', 'gente-ouro'];

/** Um par de botas penduradas pelo cadarço. */
export function boots(size: number): Group {
  const one = (s: number, y: number) => [new CylinderGeometry(0.05, 0.058, 0.2, 9).translate(s * 0.06, y, 0), box(s * 0.06, y - 0.11, 0.05, 0.095, 0.07, 0.2), new TorusGeometry(0.052, 0.014, 5, 10).rotateX(Math.PI / 2).translate(s * 0.06, y + 0.1, 0)];
  const g = new Group().add(skin('gente-couro', [...one(-1, -0.42), ...one(1, -0.5)]), skin('gente-linho', [rod(0.008, 0.36, 4).rotateZ(0.12).translate(-0.04, -0.16, 0), rod(0.008, 0.42, 4).rotateZ(-0.1).translate(0.04, -0.2, 0)]));
  g.scale.setScalar(size);
  return g;
}

/** A cadeira de visita, virada para +z. */
export function chair(): Group {
  const legs = [[-0.19, 0.19], [0.19, 0.19], [-0.19, -0.19], [0.19, -0.19]] as const;
  return new Group().add(skin('cadeira', [...legs.map(([x, z]) => box(x, z < 0 ? 0.45 : 0.22, z, 0.045, z < 0 ? 0.9 : 0.44, 0.045)), box(0, 0.45, 0, 0.44, 0.045, 0.44), ...[0.62, 0.82].map((y) => box(0, y, -0.19, 0.38, 0.07, 0.03))]));
}

/**
 * Quem já terminou. O tronco ainda tem jeito de quem estava de pé: duas raízes que foram pernas, uma cintura, e dois galhos abertos, um mais alto que o
 * outro. Sem rosto. `bloom` é a flor, que só vem depois que o toco para.
 */
export function rooted(seed: number, size: number): { object: Group; bloom: Group } {
  const q = (k: number) => wild(seed * 9.1 + k), s = q(1) < 0.5 ? 1 : -1, lean = 0.12 * (q(2) - 0.5), object = new Group(), bloom = new Group();
  const tips = [v(s * -0.62, 2.95 + 0.3 * q(3), 0.05), v(s * 0.98, 2.55 + 0.3 * q(4), 0.24), v(0.12 * s, 3.35 + 0.25 * q(5), -0.14), v(s * 0.42, 3.15, -0.42), v(s * -0.3, 2.75, 0.44)] as const;
  object.add(skin('virada-casca', [
    // As pernas, que se abrem em raiz.
    bough([v(s * -0.05, 0.86), v(s * -0.14, 0.42, 0.02), v(s * -0.24, 0.06, 0.06), v(s * -0.52, -0.08, 0.2)], 0.17, 0.07, 9, 8), bough([v(s * 0.05, 0.86), v(s * 0.13, 0.4, 0.05), v(s * 0.2, 0.06, 0.16), v(s * 0.44, -0.08, 0.46)], 0.17, 0.07, 9, 8),
    ...[2.2, 3.4, 4.6].map((a, i) => bough([v(0, 0.3), v(Math.sin(a) * 0.24, 0.08, Math.cos(a) * 0.24), v(Math.sin(a) * (0.55 + 0.1 * i), -0.07, Math.cos(a) * 0.6)], 0.1, 0.04, 7, 6)),
    // A cintura, o peito e o que foi o pescoço.
    bough([v(0, 0.72), v(lean, 1.05, 0.02), v(-lean, 1.45, 0.03), v(lean * 0.5, 1.85), v(0, 2.2, -0.04)], 0.21, 0.13, 14, 10),
    // Os braços e a copa.
    bough([v(0, 1.62, 0.02), v(s * -0.34, 1.86, 0.05), v(s * -0.56, 2.36, 0.06), tips[0]], 0.105, 0.03, 11, 7), bough([v(0, 1.56, 0.03), v(s * 0.42, 1.66, 0.14), v(s * 0.8, 1.98, 0.22), tips[1]], 0.105, 0.03, 11, 7),
    bough([v(0, 2.12, -0.03), v(0.05 * s, 2.7, -0.08), tips[2]], 0.1, 0.03, 8, 6), bough([v(0, 2.05, -0.03), v(s * 0.24, 2.6, -0.24), tips[3]], 0.07, 0.025, 7, 5), bough([v(0, 1.95, 0.02), v(s * -0.16, 2.4, 0.26), tips[4]], 0.065, 0.025, 7, 5),
  ]));
  // A copa é rala: cada galho tem o seu punhado de folha, e entre um e outro se vê o céu.
  const heart = v(0.1 * s, 2.7, 0);
  object.add(skin('virada-folha', tips.flatMap((p, i) => { const r = 0.5 - 0.05 * (i % 3) + 0.1 * q(20 + i); return [clump(p, v(r, r * 0.72, r * 0.95), heart, seed * 3 + i * 1.7, 1.1, 4), clump(v(p.x * 0.66, p.y - 0.24, p.z * 0.7), v(r * 0.62, r * 0.45, r * 0.6), heart, seed * 3 + i * 2.9 + 8, 1.1, 3)]; })));
  bloom.add(skin('virada-flor', tips.flatMap((p, i) => Array.from({ length: 11 }, (_, k) => { const n = seed * 13 + i * 17 + k * 3.1, a = wild(n) * 6.28, r = 0.3 + 0.24 * wild(n + 1); return new OctahedronGeometry(0.034 + 0.026 * wild(n + 2), 0).translate(p.x + Math.cos(a) * r, p.y - 0.18 + 0.52 * wild(n + 3), p.z + Math.sin(a) * r); }))));
  // As botas, no galho mais baixo, e a fita no tronco.
  const pair = boots(1.3);
  pair.position.set(s * 0.76, 1.86, 0.24);
  pair.rotation.y = s * 0.5;
  object.add(pair, skin(RIBBONS[Math.floor(q(7) * RIBBONS.length)]!, [new TorusGeometry(0.19, 0.03, 5, 14).rotateX(Math.PI / 2).translate(0, 1.2, 0.02), box(0.06, 1.06, 0.2, 0.05, 0.26, 0.015).rotateZ(0.12), box(-0.03, 1.08, 0.2, 0.05, 0.2, 0.015).rotateZ(-0.16)]), bloom);
  object.scale.setScalar(size);
  bloom.visible = false;
  return { object, bloom };
}

/** Casa redonda de pedra, com telhado de palha em duas saias e um pano no lugar da porta. */
export function hut(wide: number, seed: number): { object: Group; tall: number } {
  const wall = 1.75, r = wide * 0.92, object = new Group(), up = wide * 0.95;
  object.add(skin('pedra-casa', [new CylinderGeometry(r * 0.97, r, wall, 18).translate(0, wall / 2, 0), new TorusGeometry(r * 0.99, 0.06, 5, 20).rotateX(Math.PI / 2).translate(0, 0.08, 0), box(-0.48, 0.86, r * 0.95, 0.16, 1.7, 0.2), box(0.48, 0.86, r * 0.95, 0.16, 1.7, 0.2), box(0, 1.72, r * 0.95, 1.12, 0.16, 0.22)]));
  object.add(skin('palha', [new ConeGeometry(wide * 1.3, up * 0.74, 20, 1, true).translate(0, wall + up * 0.24, 0), new ConeGeometry(wide * 0.86, up * 0.72, 18, 1, true).translate(0, wall + up * 0.62, 0), new SphereGeometry(0.13, 8, 6).translate(0, wall + up * 0.99, 0)]));
  object.add(skin(seed % 2 ? 'pano-porta' : 'gente-verde', [box(-0.02, 0.82, r + 0.02, 0.76, 1.56, 0.04)]), skin('vidro-quente', [new CylinderGeometry(0.17, 0.17, 0.08, 12).rotateX(Math.PI / 2).rotateY(0.9).translate(Math.sin(0.9) * r, 1.18, Math.cos(0.9) * r)]));
  return { object, tall: wall + up };
}

/** O portão: dois pilares de pedra, um arco de ferro e o sino que toca quando chega alguém. */
export function valeGate(): Group {
  return new Group().add(skin('pedra-casa', [-1, 1].flatMap((s) => [new CylinderGeometry(0.26, 0.32, 1.9, 10).translate(s * 1.35, 0.95, 0), new CylinderGeometry(0.34, 0.3, 0.16, 10).translate(s * 1.35, 1.96, 0)])),
    skin('gente-ferro', [new TorusGeometry(1.35, 0.045, 6, 26, Math.PI).translate(0, 2, 0), rod(0.02, 0.3, 5).translate(0, 3.2, 0)]), skin('sino', [new CylinderGeometry(0.07, 0.19, 0.26, 12).translate(0, 2.94, 0), new TorusGeometry(0.19, 0.022, 5, 16).rotateX(Math.PI / 2).translate(0, 2.81, 0), new SphereGeometry(0.045, 7, 5).translate(0, 2.77, 0)]));
}
/** O poste em que a Dita se mede: um risco por dia, e um laço no último. */
export function ruler(): Group {
  return new Group().add(skin('cadeira', [box(0, 0.95, 0, 0.13, 1.9, 0.09)]), skin('giz', Array.from({ length: 15 }, (_, i) => box(0.01 * (i % 3), 1.02 + i * 0.022, 0.05, i % 5 ? 0.07 : 0.11, 0.011, 0.012))), skin('gente-mostarda', [box(0, 1.35, 0, 0.17, 0.045, 0.13)]));
}
export const chalkRing = (r: number): Group => new Group().add(skin('giz', [new TorusGeometry(r, 0.035, 3, 40).rotateX(Math.PI / 2).scale(1, 0.25, 1), new TorusGeometry(r * 0.2, 0.025, 3, 16).rotateX(Math.PI / 2).scale(1, 0.25, 1)]));
/** Canteiro de pedra, com o que dá para comer sem mastigar muito. */
export function bed(seed: number): Group {
  const stones = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return new SphereGeometry(0.15 + 0.05 * wild(seed + i), 6, 5).scale(1.2, 0.8, 1).translate(Math.cos(a) * 1.02, 0.07, Math.sin(a) * 0.5); });
  return new Group().add(skin('pedra-casa', stones), skin('terra', [new CylinderGeometry(1, 1, 0.12, 18).scale(1, 1, 0.48).translate(0, 0.06, 0)]), skin('virada-folha', Array.from({ length: 9 }, (_, i) => tuft(-0.76 + 0.38 * (i % 5), 0.22, i < 5 ? 0.16 : -0.18, 0.15, seed + i))));
}
/** O caldeirão da sopa, em cima das pedras. */
export const pot = (): Group => new Group().add(skin('gente-ferro', [new SphereGeometry(0.4, 14, 9, 0, Math.PI * 2, 0.9, 1.7).translate(0, 0.62, 0), new TorusGeometry(0.33, 0.035, 5, 18).rotateX(Math.PI / 2).translate(0, 0.86, 0)]), skin('gente-mostarda', [new CylinderGeometry(0.31, 0.31, 0.03, 16).translate(0, 0.83, 0)]), skin('pedra-casa', [0, 1, 2, 3, 4].map((i) => new SphereGeometry(0.17, 6, 5).translate(Math.cos(i * 1.26) * 0.42, 0.1, Math.sin(i * 1.26) * 0.42))));
/** O cais: um tablado curto sobre a margem, com um poste de lampião. */
export const jetty = (): Group => new Group().add(skin('cadeira', [...Array.from({ length: 9 }, (_, i) => box(0, 0.2, -1.5 + i * 0.36, 1.5, 0.06, 0.3)), ...[-0.68, 0.68].flatMap((x) => [-1.4, 0, 1.4].map((z) => rod(0.06, 0.8).translate(x, 0.02, z)))]));

/** O machado do Anselmo, em pé, com o fio para baixo. */
const axe = (x: number, y: number, z: number, tilt: number, turn: number) => ({
  haft: rod(0.032, 1.05, 7).translate(0, 0.52, 0).rotateZ(tilt).rotateY(turn).translate(x, y, z),
  head: new BoxGeometry(0.34, 0.2, 0.06).translate(0.08, 0.02, 0).rotateZ(tilt).rotateY(turn).translate(x, y, z),
});
/** O corpo do toco, sem as raízes que se mexem: largo, partido de um lado, com três machados que ficaram. */
function stumpBody(live: boolean): Group {
  const g = new Group(), ridge = Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * Math.PI * 2, r = 1.32 + 0.16 * wild(i * 3.3), h = 1.5 + 0.5 * wild(i * 5.1); return bough([v(Math.sin(a) * (r + 0.75), -0.12, Math.cos(a) * (r + 0.75)), v(Math.sin(a) * r, 0.36, Math.cos(a) * r), v(Math.sin(a) * (r - 0.14), h * 0.7, Math.cos(a) * (r - 0.14)), v(Math.sin(a) * (r - 0.2), h, Math.cos(a) * (r - 0.2))], 0.42, 0.2, 9, 7); });
  g.add(skin('toco-casca', [new CylinderGeometry(1.24, 1.5, 1.62, 18).translate(0, 0.8, 0), ...ridge]));
  // O corte: anel dentro de anel. No meio, onde era o cerne, ainda há brilho.
  g.add(skin('toco-anel', [new CylinderGeometry(1.2, 1.2, 0.08, 26).translate(0, 1.64, 0), ...[1.02, 0.84, 0.66, 0.48].map((r) => new TorusGeometry(r, 0.03, 4, 30).rotateX(Math.PI / 2).translate(0.03, 1.69, 0.02))]));
  const axes = [axe(0.42, 1.72, 0.62, 0.55, 0.4), axe(-0.72, 1.7, 0.18, -0.7, 1.2), axe(0.1, 1.72, -0.66, 0.35, 2.4)];
  g.add(skin('cadeira', axes.map((a) => a.haft)), skin('machado', axes.map((a) => a.head)));
  if (live) g.add(skin('toco-seiva', [new CylinderGeometry(0.3, 0.3, 0.06, 14).translate(0.03, 1.7, 0.02), ...[0.3, 1.5, 2.5, 3.7, 5].map((a) => bough([v(Math.sin(a) * 1.72, 0.16, Math.cos(a) * 1.72), v(Math.sin(a + 0.1) * 1.56, 0.62, Math.cos(a + 0.1) * 1.56), v(Math.sin(a - 0.06) * 1.42, 1.12, Math.cos(a - 0.06) * 1.42)], 0.05, 0.03, 8, 5))]));
  return g;
}
/** O toco fora da luta: antes, com a seiva acesa; terminado, só madeira. */
export const stump = (live: boolean): Group => stumpBody(live);

const REST = { up0: 0, out0: 0, up1: 0, out1: 0, turn: 0, slam: 0, spin: 0, droop: 0, wake: 0, shake: 0 };
/** O toco na luta. O corpo não sai do lugar: quem luta são duas raízes grandes, uma de cada lado, e quatro menores em volta. */
export function stumpBeast(): Beast {
  const root = new Group(), core = stumpBody(true), sway = new Group(), arms = [new Group(), new Group()], tips = [new Group(), new Group()], small = Array.from({ length: 4 }, () => new Group());
  root.add(core, sway);
  arms.forEach((arm, i) => {
    const s = i ? -1 : 1, tip = tips[i]!;
    arm.position.set(s * 1.25, 0.5, 0.5);
    arm.rotation.order = 'YXZ';
    arm.add(skin('toco-casca', [bough([v(0, -0.3, -0.2), v(0, 0.5, 0.05), v(0, 1.3, 0.05), v(0, 2, 0)], 0.42, 0.28, 12, 9), new SphereGeometry(0.3, 9, 7).translate(0.1 * s, 0.9, 0.12)]), skin('toco-seiva', [bough([v(0.18 * s, 0.2, 0.32), v(0.05 * s, 0.9, 0.34), v(0.14 * s, 1.6, 0.26)], 0.04, 0.025, 8, 5)]));
    tip.position.y = 1.95;
    tip.add(skin('toco-casca', [bough([v(0, -0.1), v(0.1 * s, 0.8, 0.12), v(0, 1.6, 0.1), v(-0.1 * s, 2.3, 0.3)], 0.28, 0.07, 12, 8), ...[[0.3, 0.9, 0.3], [-0.34, 1.3, 0.2], [0.26, 1.8, 0.4]].map(([x, y, z]) => bough([v(0, y! - 0.25, 0.1), v(x! * 0.6, y!, z! * 0.7), v(x!, y! + 0.35, z!)], 0.08, 0.02, 6, 5))]));
    arm.add(tip);
    sway.add(arm);
  });
  small.forEach((r, i) => { const a = [0.7, 2.2, 3.9, 5.4][i]!; r.position.set(Math.sin(a) * 1.7, -0.1, Math.cos(a) * 1.7); r.rotation.y = a; r.add(skin('toco-casca', [bough([v(0, -0.2, -0.1), v(0, 0.5, 0.2), v(0.08, 1.05, 0.15), v(0, 1.5, 0.5)], 0.17, 0.04, 9, 6)])); sway.add(r); });
  const at = { ...REST }, goal = { ...REST };
  let yaw = 0, clock = Math.random() * 9;
  const place = () => {
    root.rotation.y = 0;
    sway.rotation.y = yaw + at.turn + at.spin;
    arms.forEach((arm, i) => {
      const s = i ? -1 : 1, up = i ? at.up1 : at.up0, out = i ? at.out1 : at.out0, calm = 1 - at.wake;
      // Dormindo, as duas raízes estão deitadas no chão; acordado, elas se erguem e balançam.
      arm.rotation.set(1.35 * calm + 1.45 * out - 0.45 * up + 0.8 * at.droop + 0.05 * Math.sin(clock * 0.9 + i), 0, -s * (0.35 + 0.12 * Math.sin(clock * 0.7 + i * 2) - 0.2 * out));
      tips[i]!.rotation.set(0.25 + 0.55 * out - 0.75 * up + 0.5 * at.droop + 0.08 * Math.sin(clock * 1.4 + i * 1.7), 0, 0.12 * Math.sin(clock * 1.1 + i));
    });
    small.forEach((r, i) => { r.position.y = -0.1 - 1.3 * (1 - at.wake) - 1.2 * at.droop + 0.12 * Math.sin(clock * 1.2 + i * 1.6); r.rotation.x = 0.22 * Math.sin(clock * 0.9 + i) - 0.4 * at.slam; });
    core.rotation.z = 0.02 * at.shake * Math.sin(clock * 44);
  };
  const near = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  return {
    root,
    reset(f) { Object.assign(at, REST); yaw = f.heading; place(); },
    update(f: Prey, dt, look) {
      if (dt <= 0) return;
      clock += dt;
      const { state, t } = f;
      Object.assign(goal, REST, { wake: state === 'vigia' || state === 'nasce' ? 0 : 1 });
      let quick = 5;
      if (state === 'golpe') {
        const s = f.side > 0 ? 0 : 1;
        if (f.blow === 1) { const down = t > 1.12; Object.assign(goal, down ? { out0: 1.05, out1: 1.05, slam: 1 } : { up0: 1.2, up1: 1.2 }); quick = down ? (t > 1.6 ? 3.5 : 26) : 5; }
        else if (f.blow === 2) { goal.out0 = goal.out1 = 0.86; goal.spin = t < 0.9 ? -0.5 : 5.8 * MathUtils.smoothstep(t, 0.9, 1.35); quick = t > 0.9 ? 22 : 6; }
        else if (f.blow === 3) { const deep = t > 0.4 && t < 1.25; Object.assign(goal, { slam: deep ? 1 : 0, out0: deep ? 0.95 : 0, out1: deep ? 0.95 : 0 }); quick = 9; }
        else { const hit = t > 0.78; Object.assign(goal, { [`out${s}`]: hit ? 0.92 : 0.2, [`up${s}`]: hit ? 0 : 0.6, turn: (s ? 1 : -1) * (hit ? -1.1 : 0.9) }); quick = hit ? (t > 1.2 ? 4 : 19) : 6; }
      } else if (state === 'aparado') { goal.droop = 1; quick = 6; }
      else if (state === 'ferido') { goal.shake = 1; quick = 14; }
      else if (state === 'morto') { goal.droop = 1.5; goal.wake = 0; quick = 2.6; }
      const ease = 1 - Math.exp(-dt * quick);
      if (state !== 'golpe' || f.blow !== 2) { at.spin = near(at.spin); }
      for (const k of Object.keys(at) as (keyof typeof at)[]) at[k] += (goal[k] - at[k]) * (k === 'wake' ? 1 - Math.exp(-dt * 2.6) : ease);
      if (state !== 'vigia' && state !== 'nasce' && state !== 'morto') yaw += near((state === 'golpe' ? f.heading : Math.atan2(look.x - f.x, look.z - f.z)) - yaw) * (1 - Math.exp(-dt * 3));
      place();
    },
  } as Beast;
}

/** O tronco caído, e os menores: lenha que ninguém veio buscar. */
export function fallenTrunk(long: number): Group {
  const cut = (x: number) => new CylinderGeometry(0.98, 0.98, 0.06, 22).rotateZ(Math.PI / 2).translate(x, 0.86, 0);
  return new Group().add(skin('toco-casca', [bough([v(-long / 2, 0.86), v(-long * 0.2, 0.92, 0.06), v(long * 0.2, 0.84, -0.05), v(long / 2, 0.8)], 1.02, 0.78, 18, 13), ...[[-0.24, 0.9], [0.1, -0.8], [0.32, 0.7]].map(([k, z]) => bough([v(k! * long, 1.3, z! * 0.5), v(k! * long + 0.4, 1.9, z!), v(k! * long + 0.5, 2.3, z! * 1.6)], 0.22, 0.07, 7, 6))]), skin('toco-anel', [cut(-long / 2 - 0.03), ...[0.72, 0.46].map((r) => new TorusGeometry(r, 0.035, 4, 24).rotateY(Math.PI / 2).translate(-long / 2 - 0.06, 0.86, 0))]));
}
export const smallStump = (r: number, seed: number): Group => new Group().add(skin('toco-casca', [new CylinderGeometry(r * 0.9, r * 1.1, 0.52, 13).translate(0, 0.24, 0), ...[0, 1, 2, 3].map((i) => { const a = i * 1.6 + seed; return bough([v(Math.sin(a) * r * 0.7, 0.2, Math.cos(a) * r * 0.7), v(Math.sin(a) * r * 1.5, -0.05, Math.cos(a) * r * 1.5)], 0.16, 0.07, 5, 6); })]), skin('toco-anel', [new CylinderGeometry(r * 0.86, r * 0.86, 0.04, 15).translate(0, 0.51, 0)]));
export const logPile = (seed: number): Group => { const at = [[-0.62, 0.24], [0, 0.24], [0.62, 0.24], [-0.31, 0.72], [0.31, 0.72], [0, 1.18]] as const; return new Group().add(skin('toco-casca', at.map(([z, y], i) => new CylinderGeometry(0.26, 0.27, 2.3 + 0.2 * wild(seed + i), 11).rotateZ(Math.PI / 2).translate(0, y, z))), skin('toco-anel', at.map(([z, y]) => new CylinderGeometry(0.23, 0.23, 0.05, 11).rotateZ(Math.PI / 2).translate(-1.24, y, z)))); };
export type { Vector3 };
/** A barraca da Vera, com a boca aberta para +z. */
export function tent(seed: number): Group {
  const k = new Kit(), W = 1.35, D = 2.5, H = 1.9 + 0.2 * wild(seed);
  k.face('lona', [v(-W, 0, 0), v(0, H, 0), v(0, H, -D), v(-W, 0, -D)]);
  k.face('lona', [v(W, 0, -D), v(0, H, -D), v(0, H, 0), v(W, 0, 0)]);
  k.face('lona', [v(W, 0, -D), v(-W, 0, -D), v(0, H, -D)]);
  k.face('escuro', [v(-W * 0.95, 0.01, -0.3), v(W * 0.95, 0.01, -0.3), v(0, H * 0.95, -0.3)]);
  // As duas abas da frente: uma presa para trás, a outra caída.
  k.face('lona', [v(-W, 0, 0.02), v(-W * 0.42, 0, 0.16), v(-0.02, H, 0.02)]);
  k.face('lona', [v(W * 0.72, 0, 0.1), v(W, 0, 0.02), v(0.02, H, 0.02)]);
  for (const z of [0.03, -D]) k.box('viga', -0.04, 0, z - 0.04, 0.04, H + 0.22, z + 0.04);
  k.box('viga', -0.035, H - 0.03, -D, 0.035, H + 0.04, 0.05);
  return new Group().add(...k.build());
}
