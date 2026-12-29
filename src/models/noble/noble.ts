/**
 * O herói: casaco comprido preto com bordado de ouro, forro claro, cabelo cinza-lilás em camadas, luvas, botas de salto e capuz.
 * Usa o mesmo esqueleto e as mesmas animações do outro; só o que ele veste e a foice mudam.
 */
import { type BufferGeometry, ConeGeometry, CylinderGeometry, Group, type Object3D, type SkinnedMesh, TorusGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { part } from '../lamps';
import { ball, box, dress, type Dressed, type Outfit, patch, type Ring, shell, type Slim, type Tailor } from '../tailor';
import { coat, type CoatArt } from './coat';
import { fill, flourish, leaf, type Line, mirror, type P, ribbon, scroll, star, through } from './filigree';
import { haircut } from './hair';
import { hood, type Hood } from './hood';

const up = new Vector3(0, 1, 0);
export const NOBLE_SLIM: Slim = { torso: 0.74, limb: 0.72, head: 1, legs: 1.24 };
/** Os anéis do rosto, do queixo ao alto da testa: altura, meia largura, meia profundidade e o avanço da frente. */
const FACE: readonly Ring[] = [[1.566, 0.012, 0.05, 0.012], [1.578, 0.032, 0.078, 0.012], [1.6, 0.053, 0.09, 0.008], [1.635, 0.069, 0.098, 0.005], [1.67, 0.078, 0.104, 0.003], [1.71, 0.083, 0.108, 0], [1.76, 0.085, 0.109, 0], [1.805, 0.076, 0.098, 0], [1.835, 0.052, 0.068, 0], [1.848, 0.012, 0.016, 0]];

const wear = (t: Tailor): void => {
  const torso = /hips|spine|neck|shoulder/, arms = /arm|hand/, legs = /shin|foot|toe/;
  // ---- por baixo: camisa fechada até o queixo, gravata clara com broche
  t.rigid('DEF-neck', 'nb-camisa', shell([[1.462, 0.085, 0.09, 0], [1.5, 0.066, 0.072, 0], [1.545, 0.062, 0.068, 0.004]], 21));
  t.rigid('DEF-neck', 'nb-ouro', new TorusGeometry(0.064, 0.0055, 5, 26).deleteAttribute('uv').rotateX(Math.PI / 2).scale(1, 1, 1.08).translate(0, 1.546, 0));
  const tie: Line = [[-0.018, 1.47], [0.018, 1.47], [0.034, 1.3], [0.03, 1.21], [0, 1.18], [-0.03, 1.21], [-0.034, 1.3]];
  t.inlay('nb-gravata', 'front', fill(tie, 0.02), 0.026, torso);
  t.inlay('nb-gravata', 'front', fill([[-0.045, 1.485], [0.045, 1.485], [0.04, 1.455], [0.012, 1.44], [-0.012, 1.44], [-0.04, 1.455]], 0.02), 0.032, torso);
  t.inlay('nb-ouro', 'front', [...flourish([scroll([0.03, 1.46], 0.02, 1.1, Math.PI), scroll([-0.03, 1.46], 0.02, -1.1, 0)], 0.007), ...star([0, 1.27], 0.016)], 0.037, torso);
  t.rigid('DEF-spine003', 'nb-ouro', new TorusGeometry(0.019, 0.006, 6, 16).deleteAttribute('uv').translate(0, 1.452, 0.114), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => new ConeGeometry(0.005, 0.024, 4).deleteAttribute('uv').translate(0, 0.031, 0).rotateZ((i * Math.PI) / 4).translate(0, 1.452, 0.112)));
  t.rigid('DEF-spine003', 'nb-joia', ball(0, 1.452, 0.118, 0.014, 0.014, 0.009));
  // ---- lapelas largas, com debrum de ouro, e o casaco fechado só na cintura
  const lapel: P[] = [[0.05, 1.505], [0.115, 1.47], [0.128, 1.425], [0.112, 1.405], [0.15, 1.385], [0.135, 1.33], [0.1, 1.23], [0.062, 1.11], [0.028, 1.06], [0.022, 1.08], [0.036, 1.2], [0.044, 1.34], [0.046, 1.44]];
  const rim: Line = [[0.052, 1.505], [0.116, 1.47], [0.129, 1.425], [0.113, 1.405], [0.151, 1.385], [0.136, 1.33], [0.101, 1.23], [0.063, 1.11], [0.028, 1.058]];
  for (const s of [1, -1]) {
    const on = (l: readonly P[]) => (s > 0 ? [...l] : mirror(l));
    t.inlay('nb-lapela', 'front', on(fill(lapel, 0.022)), 0.03, torso);
    t.inlay('nb-ouro', 'front', on(ribbon(rim, 0.016)), 0.036, torso);
    // Na lateral, um ramo que sobe da cintura até o ombro, com volutas grandes.
    t.inlay('nb-bordado', 'front', on([...flourish([through([[0.1, 1.06], [0.142, 1.14], [0.135, 1.24], [0.172, 1.32]]), scroll([0.172, 1.185], 0.034, 1.15, Math.PI), scroll([0.182, 1.36], 0.032, -1.1, -1.2)], 0.018), ...leaf([0.135, 1.23], 2.5, 0.05, 0.5)]), 0.026, torso);
    // Costas: a espinha de ouro e dois ramos simétricos, abertos em cima e fechados na cintura.
    t.inlay('nb-bordado', 'back', on([...flourish([through([[0.03, 1.07], [0.085, 1.15], [0.075, 1.26], [0.12, 1.37]]), scroll([0.125, 1.195], 0.036, 1.15, Math.PI), scroll([0.07, 1.375], 0.036, -1.15, 0.4)], 0.018), ...leaf([0.085, 1.27], 0.7, 0.05, 0.5)]), 0.026, torso);
    // Corrente do broche até a lapela.
    t.inlay('nb-ouro', 'front', on(ribbon(through([[0.02, 1.445], [0.065, 1.4], [0.12, 1.405]]), 0.012)), 0.044, torso);
  }
  t.inlay('nb-ouro', 'back', ribbon([[0, 1.05], [0, 1.46]], 0.016), 0.025, torso);
  // O galão, que só aparece de longe: a beira da lapela, a espinha das costas e o cinto, em traço da largura de uma letra.
  for (const s of [1, -1]) t.inlay('nb-galao', 'front', ribbon(s > 0 ? rim : mirror(rim), 0.034), 0.034, torso);
  t.inlay('nb-galao', 'back', ribbon([[0, 1.05], [0, 1.44]], 0.036), 0.0235, torso);
  t.band({ material: 'nb-galao', center: new Vector3(0, 1.005, 0), normal: up, width: 0.05, lift: 0.0345, reach: 0.34 });
  // Só do lado esquerdo, uma corrente mais funda com um berloque.
  t.inlay('nb-ouro', 'front', [...ribbon(through([[0.01, 1.44], [0.06, 1.345], [0.142, 1.335]]), 0.012), ...star([0.142, 1.325], 0.03, 0.4), ...leaf([0.142, 1.3], -Math.PI / 2, 0.05, 0.4)], 0.045, torso);
  // Botões de ouro aos pares, onde o casaco fecha.
  for (const y of [1.09, 1.045]) for (const s of [1, -1]) t.rigid('DEF-spine001', 'nb-ouro', new CylinderGeometry(0.0125, 0.0125, 0.012, 10).deleteAttribute('uv').rotateX(Math.PI / 2).translate(s * 0.05, y, 0.146));
  // ---- cinto
  t.band({ material: 'nb-couro', center: new Vector3(0, 1.005, 0), normal: up, width: 0.036, lift: 0.036, reach: 0.34 });
  t.rigid('DEF-hips', 'nb-ouro', ...[[0, 0.019, 0.062, 0.008], [0, -0.019, 0.062, 0.008], [0.028, 0, 0.008, 0.046], [-0.028, 0, 0.008, 0.046]].map(([x, y, w, h]) => box(x!, 1.005 + y!, 0.158, w!, h!, 0.014)), box(0.004, 1.005, 0.16, 0.036, 0.006, 0.01));
  // ---- mangas, dragonas, punhos virados
  for (const side of ['L', 'R'] as const) {
    const s = side === 'L' ? 1 : -1, shoulder = t.joint(`DEF-upper_arm${side}`), arm = t.joint(`DEF-forearm${side}`), hand = t.joint(`DEF-hand${side}`), along = hand.clone().sub(arm).normalize(), shin = t.joint(`DEF-shin${side}`), foot = t.joint(`DEF-foot${side}`), thigh = t.joint(`DEF-thigh${side}`);
    const board = `DEF-shoulder${side}`, bx = shoulder.x - s * 0.002, by = shoulder.y + 0.098, bz = shoulder.z + 0.012;
    t.rigid(board, 'nb-lapela', box(bx - s * 0.035, by - 0.004, bz, 0.12, 0.014, 0.072).rotateZ(0));
    t.rigid(board, 'nb-ouro', ...[[-0.035, 0.037, 0.13, 0.008], [-0.035, -0.037, 0.13, 0.008], [0.026, 0, 0.008, 0.082]].map(([x, z, w, d]) => box(bx + s * x!, by, bz + z!, w!, 0.02, d!)), new CylinderGeometry(0.012, 0.012, 0.014, 9).deleteAttribute('uv').translate(bx - s * 0.075, by + 0.008, bz));
    // Franja da dragona: fios que caem pela beira de fora.
    t.rigid(board, 'nb-ouro', ...Array.from({ length: 11 }, (_, i) => { const a = ((i / 10) - 0.5) * 2.7; return new CylinderGeometry(0.0042, 0.0058, 0.062, 5).deleteAttribute('uv').rotateZ(s * 0.2).translate(bx + s * (0.012 + 0.036 * Math.cos(a)), by - 0.032, bz + 0.05 * Math.sin(a)); }));
    t.band({ material: 'nb-ouro', center: shoulder.clone().lerp(arm, 0.17), normal: along, width: 0.012, lift: 0.014, reach: 0.2 });
    // Punho virado logo abaixo do cotovelo; dele sai a renda, e depois a luva.
    t.band({ material: 'nb-lapela', center: arm.clone().lerp(hand, 0.22), normal: along, width: 0.085, lift: 0.03, reach: 0.2, flare: 0.012 });
    for (const k of [0.07, 0.37]) t.band({ material: 'nb-ouro', center: arm.clone().lerp(hand, k), normal: along, width: 0.012, lift: k > 0.2 ? 0.037 : 0.034, reach: 0.2 });
    for (const face of ['front', 'top'] as const) {
      const mid = face === 'front' ? shoulder.y : shoulder.z, on = (l: readonly P[]) => l.map(([x, y]) => [s * x, y + mid] as const);
      t.inlay('nb-bordado', face, on([...flourish([through([[0.26, -0.03], [0.33, 0.022], [0.4, -0.018], [0.47, 0.012]]), scroll([0.33, -0.012], 0.028, 1.1, 1.4)], 0.018), ...star([0.24, 0.012], 0.028, 0.36)]), 0.026, arms);
      t.inlay('nb-ouro', face, on([...leaf([0.7, 0], Math.PI, 0.075, 0.42)]), 0.018, arms);
    }
    for (const k of [0.09, 0.36]) t.band({ material: 'nb-galao', center: arm.clone().lerp(hand, k), normal: along, width: 0.036, lift: k > 0.2 ? 0.036 : 0.033, reach: 0.2 });
    t.band({ material: 'nb-galao', center: shin.clone().lerp(foot, 0.41), normal: up, width: 0.05, lift: 0.023, reach: 0.14 });
    t.band({ material: 'nb-ouro', center: arm.clone().lerp(hand, 0.86), normal: along, width: 0.012, lift: 0.014, reach: 0.12 });
    // ---- pernas: corrente na coxa, cano de bota debruado, fivelas e salto
    t.band({ material: 'nb-couro', center: thigh.clone().lerp(shin, s > 0 ? 0.42 : 0.55), normal: up, width: 0.02, lift: 0.012, reach: 0.16 });
    t.band({ material: 'nb-ouro', center: shin.clone().lerp(foot, 0.36), normal: up, width: 0.014, lift: 0.026, reach: 0.14 });
    t.band({ material: 'nb-bota-dobra', center: shin.clone().lerp(foot, 0.41), normal: up, width: 0.04, lift: 0.024, reach: 0.14 });
    t.band({ material: 'nb-ouro', center: shin.clone().lerp(foot, 0.47), normal: up, width: 0.008, lift: 0.024, reach: 0.14 });
    for (const k of [0.78, 0.92]) t.band({ material: 'nb-couro', center: shin.clone().lerp(foot, k), normal: up, width: 0.017, lift: 0.017, reach: 0.14 });
    t.rigid(`DEF-shin${side}`, 'nb-ouro', ...[0.78, 0.92].map((k) => box(shin.x + s * 0.058, shin.y + (foot.y - shin.y) * k, shin.z + 0.018, 0.012, 0.024, 0.022)));
    // Ouro na lateral de fora e no peito do pé.
    t.inlay('nb-bordado', s > 0 ? 'left' : 'right', [...flourish([through([[-0.05, 0.12], [-0.01, 0.19], [-0.045, 0.26], [-0.02, 0.32]]), scroll([-0.045, 0.19], 0.026, -1.1, 0)], 0.018)], 0.019, new RegExp(`(shin|foot)${side}`));
    t.inlay('nb-bordado', 'front', [...flourish([scroll([foot.x, 0.225], 0.03, 1.15, 0)], 0.017), ...leaf([foot.x, 0.27], Math.PI / 2, 0.055, 0.5)], 0.019, legs);
    t.rigid(`DEF-foot${side}`, 'nb-sola', box(foot.x, 0.017, foot.z - 0.036, 0.052, 0.034, 0.05), box(foot.x, 0.006, foot.z + 0.13, 0.068, 0.012, 0.13));
    t.rigid(`DEF-foot${side}`, 'nb-ouro', box(foot.x, 0.037, foot.z - 0.036, 0.056, 0.007, 0.054));
  }
  // Uma corrente do cinto até a correia da coxa direita, com um berloque.
  t.inlay('nb-ouro', 'front', ribbon(through([[-0.12, 0.985], [-0.135, 0.89], [-0.09, 0.8]]), 0.012), 0.03, /hips|thigh/);
  t.inlay('nb-ouro', 'front', [...star([-0.088, 0.78], 0.034, 0.42)], 0.032, /hips|thigh/);
  // ---- o rosto: olhos, sobrancelhas, nariz e boca, em poucos traços
  const skin = (...g: BufferGeometry[]) => t.rigid('DEF-head', 'nb-pele', ...g);
  skin(shell(FACE, 33), ...[-1, 1].map((s) => ball(s * 0.086, 1.69, -0.002, 0.01, 0.026, 0.017)));
  skin(new ConeGeometry(0.0105, 0.05, 4).deleteAttribute('uv').scale(1, 1, 0.9).rotateX(-0.2).translate(0, 1.672, 0.107));
  for (const s of [1, -1]) {
    const eye = (rows: readonly (readonly [number, number, number])[], lift: number) => patch(FACE, rows.map(([y, a, b]) => [y, Math.min(s * a, s * b), Math.max(s * a, s * b)] as const), lift);
    // O olho é baixo e comprido, com o cílio fino em cima, que desce um pouco no canto de fora. A sobrancelha é da cor do cabelo: escura, ela abriria um buraco no rosto.
    t.rigid('DEF-head', 'nb-branco', eye([[1.678, 0.28, 0.48], [1.685, 0.2, 0.58], [1.696, 0.18, 0.6], [1.703, 0.23, 0.57]], 0.0022));
    t.rigid('DEF-head', 'nb-iris', eye([[1.6785, 0.33, 0.45], [1.686, 0.3, 0.48], [1.697, 0.3, 0.48], [1.704, 0.32, 0.46]], 0.004));
    t.rigid('DEF-head', 'nb-cilio', eye([[1.7025, 0.17, 0.66], [1.7105, 0.22, 0.6]], 0.0055));
    t.rigid('DEF-head', 'nb-cabelo-fundo', eye([[1.735, 0.17, 0.56], [1.7435, 0.21, 0.6]], 0.003));
  }
  t.rigid('DEF-head', 'nb-boca', patch(FACE, [[1.6185, -0.13, 0.13], [1.6225, -0.18, 0.18]], 0.003));
  // Brincos: um pingente comprido de cada lado.
  for (const s of [1, -1]) t.rigid('DEF-head', 'nb-ouro', ball(s * 0.091, 1.662, 0.002, 0.005, 0.005, 0.005), new CylinderGeometry(0.0018, 0.0018, 0.032, 4).deleteAttribute('uv').translate(s * 0.091, 1.644, 0.002), new ConeGeometry(0.0065, 0.024, 5).deleteAttribute('uv').rotateX(Math.PI).translate(s * 0.091, 1.618, 0.002));
};

/** O galão é o contrário do bordado: de longe é ele que desenha a roupa, em traços da largura de uma letra; de perto se recolhe na cor do pano, e quem aparece é o bordado fino. */
const CLOTH: AsciiMaterialDef = { glyphs: '.:+xo', color: '#6d7290', ink: [0.13, 0.86], gamma: 0.78, body: 0.64, variety: 0, contour: 1, crease: 0.6 };
export const braid = (level: 0 | 1 | 2): AsciiMaterialDef => (level ? { ...CLOTH, contour: 0, crease: 0 } : { glyphs: '=o8', color: '#d2a468', core: '#ffdfae', ink: [0.4, 0.98], variety: 0, contour: 0, crease: 0, glow: 0.2, rank: 0.9 });

/** Preto que se lê no escuro: na sombra o pano quase some, na luz ele mostra as dobras (`body`), e quem desenha a roupa é o ouro. */
export const NOBLE: Outfit = {
  materials: {
    'nb-casaco': CLOTH,
    'nb-lapela': { glyphs: ':+xX', color: '#7d819f', ink: [0.2, 0.9], body: 0.6, variety: 0, contour: 0.9, crease: 0.4 },
    'nb-camisa': { glyphs: '.:+', color: '#565a75', ink: [0.12, 0.42], body: 0.5, variety: 0, contour: 0.7, crease: 0.3 },
    'nb-calca': { glyphs: '.:+x', color: '#5c607c', ink: [0.12, 0.78], body: 0.55, variety: 0, contour: 1, crease: 0.4 },
    'nb-bota': { glyphs: ':+xX', color: '#7a7386', ink: [0.16, 0.95], body: 0.65, gamma: 1.25, variety: 0, contour: 1.1, crease: 0.45 },
    'nb-bota-dobra': { glyphs: '+xX', color: '#8084a0', ink: [0.25, 0.8], body: 0.6, variety: 0, contour: 0.9, crease: 0.2 },
    'nb-sola': { glyphs: '.:', color: '#4a4c60', ink: [0.15, 0.4], variety: 0, contour: 0.8, crease: 0 },
    'nb-luva': { glyphs: ':+x', color: '#62667f', ink: [0.16, 0.86], body: 0.65, variety: 0, contour: 1, crease: 0.4 },
    'nb-renda': { glyphs: '.:*', color: '#8c86a0', ink: [0.22, 0.62], body: 0.4, variety: 0, contour: 0.7, crease: 0.2 },
    'nb-couro': { glyphs: ':xX', color: '#6f6474', ink: [0.25, 0.8], body: 0.5, variety: 0, contour: 0.6, crease: 0.2 },
    'nb-gravata': { glyphs: '=o8', color: '#cdb89a', ink: [0.42, 0.95], body: 0.4, variety: 0, contour: 0.8, crease: 0.3, glow: 0.12 },
    'nb-ouro': { glyphs: 'o8', color: '#e0b273', core: '#fff0d0', ink: [0.6, 1], variety: 0, contour: 0.75, crease: 0, glow: 0.42, rank: 1.3 },
    'nb-bordado': { glyphs: 'xo8', color: '#d2a468', core: '#ffdfae', ink: [0.52, 0.98], variety: 0, contour: 0, crease: 0, glow: 0.36, rank: 1.7 },
    'nb-joia': { glyphs: '08', color: '#6f9bff', core: '#ffffff', ink: [0.85, 1], variety: 0, contour: 0, crease: 0, glow: 1.8 },
    'nb-pele': { glyphs: '=o0', color: '#e8b698', ink: [0.5, 1], body: 0.75, gamma: 0.9, variety: 0, contour: 0.6, crease: 0.1, glow: 0.1, core: '#ffd9bf' },
    'nb-branco': { glyphs: '=o', color: '#dcd6de', ink: [0.62, 0.95], body: 0.6, variety: 0, contour: 0, crease: 0, rank: 0.3, glow: 0.12 },
    'nb-iris': { glyphs: 'o8', color: '#568cd6', core: '#86b2ee', ink: [0.72, 1], body: 0.5, variety: 0, contour: 0, crease: 0, glow: 0.32, rank: 1 },
    'nb-cilio': { glyphs: ':x', color: '#80606c', ink: [0.52, 0.72], body: 0.5, variety: 0, contour: 0, crease: 0, rank: 0.3 },
    'nb-boca': { glyphs: '.:', color: '#c98d80', ink: [0.5, 0.8], body: 0.6, variety: 0, contour: 0, crease: 0, rank: 0.6 },
    'nb-cabelo': { glyphs: '~s8&', color: '#c3b9d2', core: '#efe8f8', ink: [0.32, 0.94], body: 0.5, gamma: 0.95, variety: 0, contour: 1, crease: 0.2, inner: 0.55, glow: 0.02 },
    'nb-cabelo-fundo': { glyphs: '~xs', color: '#9187a4', ink: [0.26, 0.8], body: 0.45, variety: 0, contour: 0.8, crease: 0.15, inner: 0.4 },
    'nb-forro': { glyphs: '.:=o', color: '#e2dccf', ink: [0.36, 0.92], body: 0.5, variety: 0, contour: 0.8, crease: 0.4 },
    'nb-capuz': { glyphs: '.:+xo', color: '#767b9c', ink: [0.15, 0.92], gamma: 0.78, body: 0.64, variety: 0, contour: 1.2, crease: 0.55 },
    'nb-capuz-dentro': { glyphs: '.:', color: '#3b3a52', ink: [0.06, 0.24], variety: 0, contour: 0.3, crease: 0 },
    'nb-galao': braid(0),
  },
  garment(bone, x, y, z) {
    if (/head/.test(bone)) return 'nb-pele';
    if (/neck/.test(bone)) return 'nb-camisa';
    if (/spine|shoulder/.test(bone)) return z > 0.02 && Math.abs(x) < 0.03 + 0.05 * Math.max(0, y - 1.06) / 0.42 ? 'nb-camisa' : 'nb-casaco';
    if (/upper_arm/.test(bone)) return 'nb-casaco';
    if (/forearm/.test(bone)) return Math.abs(x) < 0.56 ? 'nb-casaco' : Math.abs(x) < 0.695 ? 'nb-renda' : 'nb-luva';
    if (/hand|f_|thumb/.test(bone)) return 'nb-luva';
    if (/hips/.test(bone)) return y > 0.99 ? 'nb-casaco' : 'nb-calca';
    if (/thigh/.test(bone)) return 'nb-calca';
    return y > 0.345 ? 'nb-calca' : 'nb-bota';
  },
  ease: { 'nb-casaco': 0.02, 'nb-camisa': 0.004, 'nb-calca': 0.004, 'nb-bota': 0.012, 'nb-luva': 0.007, 'nb-renda': 0.006 },
  shape(at, bone) {
    // A cabeça do manequim some dentro da dele.
    if (/head/.test(bone)) { at.x *= 0.7; at.z = at.z * 0.62 - 0.004; at.y = 1.6 + (at.y - 1.6) * 0.72; }
    const waist = Math.exp(-(((at.y - 1.09) / 0.1) ** 2));
    if (/spine|hips/.test(bone)) { at.x *= 1 - 0.13 * waist; at.z *= 1 - 0.1 * waist; }
    if (/shoulder|spine003/.test(bone) && at.y > 1.34) at.x *= 1.05;
    // Bota fina de bico, com o calcanhar no alto do salto.
    if (/foot|toe/.test(bone)) {
      const side = at.x > 0 ? 0.089 : -0.089, tip = Math.max(0, (at.z - 0.02) / 0.18);
      at.x = side + (at.x - side) * (0.8 - 0.3 * Math.min(1, tip));
      at.z = -0.04 + (at.z + 0.04) * 1.06;
      if (at.z < 0.05) at.y += 0.032 * Math.min(1, (0.05 - at.z) / 0.07) * Math.max(0, 1 - at.y / 0.1);
    }
  },
  slim: NOBLE_SLIM,
  wear,
};

/** Comprimento da aba em cada ângulo: curta na frente, bicos compridos dos lados, e o esquerdo mais que o direito. */
const long = (a: number): number => { const k = Math.abs(a), front = Math.max(0, (k - 1.9) / 0.88), side = Math.exp(-(((k - 1.75) / 0.42) ** 2)); return 0.92 + 0.2 * side + (a > 0 ? 0.05 : -0.02) * side + 0.04 * Math.cos(a * 2) - 0.3 * front ** 1.3; };
const coatArt = (): CoatArt[] => {
  const hem: P[] = [], line: P[] = [], bloom: P[] = [];
  // A barra: uma onda que corre o pano todo entre dois filetes, com uma voluta a cada duas cristas. Mais que isto vira ruído de longe.
  hem.push(...ribbon(Array.from({ length: 73 }, (_, i) => { const x = -0.54 + i * 0.015; return [x, 0.118 + 0.022 * Math.sin(x * 26)] as const; }), 0.018));
  for (const x of [-0.42, -0.18, 0.06, 0.3]) hem.push(...flourish([scroll([x + 0.045, 0.2], 0.05, 1.1, -Math.PI / 2)], 0.02));
  line.push(...ribbon(Array.from({ length: 41 }, (_, i) => [-0.54 + i * 0.027, 0.052] as const), 0.018));
  // Um ramo grande nas costas e um em cada bico, o da esquerda maior: haste, duas volutas e a folha da ponta.
  const climb = (x: number, y: number, h: number, r: number, s: 1 | -1) => { bloom.push(...flourish([through([[x, y], [x + s * r * 0.8, y + h * 0.3], [x - s * r * 0.5, y + h * 0.64], [x + s * r * 0.2, y + h]]), scroll([x - s * r * 0.45, y + h * 0.3], r, s * 1.1, s > 0 ? 0 : Math.PI), scroll([x + s * r * 0.75, y + h * 0.68], r * 0.85, -s * 1.1, s > 0 ? Math.PI : 0)], 0.021), ...leaf([x + s * r * 0.2, y + h], Math.PI / 2 - s * 0.2, 0.095, 0.46)); };
  climb(0.36, 0.27, 0.42, 0.066, -1); climb(-0.36, 0.27, 0.34, 0.06, 1); climb(0, 0.29, 0.36, 0.066, 1);
  // As beiras da frente: um filete e uma haste com uma voluta só.
  const edge = [...flourish([through([[0.075, 0.08], [0.105, 0.2], [0.07, 0.32], [0.09, 0.44]]), scroll([0.115, 0.32], 0.045, 1.05, Math.PI)], 0.019)];
  // De longe, o que se lê é o galão: uma faixa na barra, outra em cada beira da frente e a costura das costas. Mais que isto vira ruído.
  const band = (y: number, w: number) => ribbon(Array.from({ length: 61 }, (_, i) => [-0.55 + i * (1.1 / 60), y] as const), w);
  const far = [...band(0.075, 0.06), ...ribbon(through([[0, 0.3], [0, 0.86]]), 0.04)];
  const front = ribbon(Array.from({ length: 33 }, (_, i) => [0.026, i * 0.031] as const), 0.05);
  return [{ material: 'nb-galao', from: 'barra', triangles: far, lift: 0.0045 }, { material: 'nb-galao', from: 'frente', triangles: front, lift: 0.0045 }, { material: 'nb-bordado', from: 'barra', triangles: [...hem, ...bloom] }, { material: 'nb-ouro', from: 'barra', triangles: line }, { material: 'nb-bordado', from: 'frente', triangles: edge }];
};

export interface NobleBody { dressed: Dressed; hood: Hood }
/** Veste o manequim. Chame antes de `engine.add`, com a raiz na origem. */
export function dressNoble(root: Object3D): NobleBody {
  const dressed = dress(root, NOBLE), skin = dressed.body as SkinnedMesh, tails = coat(root, skin, { cloth: 'nb-casaco', lining: 'nb-forro', trim: 'nb-ouro', art: coatArt(), waist: [1.03, -0.008], radius: [0.128, 0.108], long });
  // O cabelo é preso no osso da cabeça: é ela que o leva.
  const head = root.getObjectByName('DEF-head')!, home = skin.skeleton.boneInverses[skin.skeleton.bones.indexOf(head as never)]!.clone().multiply(skin.bindMatrix), { crown, under, nape, fringe } = haircut();
  const tuft = (g: BufferGeometry[], name: string) => part(mergeGeometries(g).applyMatrix4(home), name), top = new Group().add(tuft([...crown, ...nape], 'nb-cabelo'), tuft(under, 'nb-cabelo-fundo'));
  head.add(top, tuft(fringe, 'nb-cabelo'));
  const cowl = hood(root, skin, { cloth: 'nb-capuz', lining: 'nb-capuz-dentro', trim: 'nb-ouro', slim: { head: NOBLE_SLIM.head, torso: NOBLE_SLIM.torso } }, (k) => { top.visible = k < 0.8; });
  const { update, reset } = dressed;
  return { hood: cowl, dressed: { ...dressed, update(dt) { update(dt); tails.update(dt); cowl.update(dt); }, reset() { reset(); tails.reset(); cowl.update(0); } } };
}

/**
 * O bordado conforme o tamanho dele na tela, em pixels por metro: de longe se recolhe na cor do pano, porque ali viraria confete; a meia distância é
 * um fio discreto, abaixo do debrum; de perto acende inteiro.
 */
export const EMBROIDERY = [215, 370] as const;
export const embroidery = (level: 0 | 1 | 2): AsciiMaterialDef => (level === 0 ? { ...NOBLE.materials['nb-casaco']!, contour: 0, crease: 0 } : { ...NOBLE.materials['nb-bordado']!, ...(level === 1 && { ink: [0.4, 0.72], glow: 0.24, color: '#bd935d' }) });
