/**
 * Os gestos do Ashband. O anel fica na mão direita, e é ela que manda em todos: a esquerda carrega a lanterna e só acompanha. Os tempos são os de
 * `ASH`: a pose do golpe cai na mesma hora em que a regra fere.
 */
import { type AnimationClip, BoxGeometry, Group, type Object3D, OctahedronGeometry, TorusGeometry } from 'three';
import type { AsciiMaterialDef } from '../engine';
import { ASH } from '../game/ashes';
import { part } from './lamps';
import { choreographer, type Stance } from './moves';

export const RING_MATERIALS: Record<string, AsciiMaterialDef> = {
  'anel-aro': { glyphs: '8@#', color: '#3a3032', core: '#8f7a72', ink: [0.8, 1], variety: 0.1, contour: 0.6, crease: 0.4, glow: 0.3 },
  'anel-brasa': { glyphs: '8@*', color: '#ff5a24', core: '#ffe0a0', ink: [0.9, 1], variety: 0.1, contour: 0, crease: 0, hold: 0.4, glow: 2.6 },
};
/** O anel: um aro largo de ferro queimado, com uma brasa presa por quatro garras. Origem no centro do aro, com o furo em +y. */
export function ashband(size = 1): Group {
  const bezel = new BoxGeometry(0.62, 0.34, 0.62).translate(1.02, 0, 0), claw = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([y, z]) => new BoxGeometry(0.3, 0.1, 0.1).translate(1.34, 0.18 * y!, 0.24 * z!));
  const g = new Group().add(
    part(new TorusGeometry(1, 0.24, 8, 28).rotateX(Math.PI / 2).scale(1, 1.7, 1), 'anel-aro'), part(bezel, 'anel-aro'), ...claw.map((c) => part(c, 'anel-aro')),
    part(new OctahedronGeometry(0.34).scale(1, 0.8, 1).translate(1.4, 0, 0), 'anel-brasa'), part(new TorusGeometry(1.02, 0.07, 5, 28).rotateX(Math.PI / 2).translate(0, 0.02, 0).scale(1.2, 1, 1.2), 'anel-brasa'),
  );
  g.scale.setScalar(size);
  return g;
}

export interface AshMoves {
  /** Os cortes comuns, na ordem em que se alternam: palma, varrida e revés. Cada um bate em `HAND.hit` e acaba em `HAND.end`. */
  hands: readonly AnimationClip[];
  punhado: AnimationClip; brasas: AnimationClip; estalo: AnimationClip; rajada: AnimationClip; roda: AnimationClip; recuo: AnimationClip; mira: AnimationClip; solta: AnimationClip; esfera: AnimationClip; salto: AnimationClip;
  /** A palma aberta à frente, com a cinza por escudo; e o que ela faz ao aparar. */
  escudo: AnimationClip; devolve: AnimationClip;
}
/** O relógio dos golpes de mão, antes de o jogo os esticar para o tempo de cada corte. */
export const HAND = { hit: 0.18, end: 0.5 } as const;

/** Chame antes de `engine.add`, com a raiz na origem, como os outros gestos. */
export function ashMoves(root: Object3D, idle: AnimationClip, fist: AnimationClip): AshMoves {
  const make = choreographer(root, idle, fist), clip = (name: string, keys: readonly (readonly [number, Stance])[]) => {
    const c = make(name, keys, 40);
    // Sem cabo para segurar, os dedos da direita ficam como o corpo parado os deixa: abertos.
    c.tracks = c.tracks.filter((t) => !/^DEF-(f_|thumb).*R\./.test(t.name));
    return c;
  };
  const LAMP = [0.3, 1.02, 0.18] as const, palm = { way: [0.9, 0.35, 0.1], edge: [0, 0.2, 1] } as const, up = { way: [0.95, 0.1, -0.2], edge: [0, 1, 0.1] } as const;
  const rest: Stance = { grip: [-0.3, 1.02, 0.2], ...palm, free: LAMP };
  /** A pose inteira `h` metros mais alta: ele está no ar. */
  const lifted = (s: Stance, h: number): Stance => ({ ...s, hips: [s.hips?.[0] ?? 0, (s.hips?.[1] ?? 0) + h, s.hips?.[2] ?? 0], grip: [s.grip[0], s.grip[1] + h, s.grip[2]], free: s.free && [s.free[0], s.free[1] + h, s.free[2]], left: [s.left![0], s.left![1] + h, s.left![2], s.left![3]], right: [s.right![0], s.right![1] + h, s.right![2], s.right![3]] });

  // Golpes de mão: o quadril vai na frente, e o braço chega depois.
  const thrust = clip('Palma', [
    [0, rest], [0.08, { ...rest, grip: [-0.42, 1.16, -0.18], turn: [0, -0.5, 0], bend: [0.05, -0.35, 0], hips: [0, -0.08, -0.05], right: [-0.2, 0, -0.28, -0.7] }],
    [HAND.hit, { ...rest, grip: [-0.06, 1.34, 0.66], turn: [0.12, 0.45, 0], bend: [0.12, 0.35, 0], hips: [0, -0.12, 0.2], left: [0.16, 0, 0.42, 0.1], free: [0.42, 1.0, -0.1] }],
    [0.28, { ...rest, grip: [-0.06, 1.34, 0.64], turn: [0.12, 0.42, 0], bend: [0.1, 0.3, 0], hips: [0, -0.11, 0.18], left: [0.16, 0, 0.42, 0.1], free: [0.42, 1.0, -0.1] }], [HAND.end, rest],
  ]);
  const swipe = clip('Varrida de mão', [
    [0, rest], [0.08, { ...rest, grip: [-0.68, 1.42, 0.05], turn: [0, -0.55, 0], bend: [0, -0.45, 0], hips: [-0.04, -0.06, 0] }],
    [HAND.hit, { ...rest, grip: [-0.02, 1.26, 0.66], turn: [0.06, 0.2, 0], bend: [0.08, 0.2, 0], hips: [0.02, -0.1, 0.12], left: [0.18, 0, 0.32, 0.2], free: [0.44, 1.02, 0.02] }],
    [0.27, { ...rest, grip: [0.36, 1.16, 0.42], turn: [0.06, 0.6, 0], bend: [0.06, 0.45, 0], hips: [0.04, -0.09, 0.1], left: [0.18, 0, 0.32, 0.2], free: [0.5, 1.0, -0.12] }], [HAND.end, rest],
  ]);
  const back = clip('Revés de mão', [
    [0, { ...rest, grip: [0.2, 1.2, 0.4], turn: [0, 0.4, 0] }], [0.08, { ...rest, grip: [0.34, 1.36, 0.26], turn: [0, 0.62, 0], bend: [0, 0.4, 0], hips: [0.04, -0.07, 0], free: [0.46, 1.0, -0.06] }],
    [HAND.hit, { ...rest, grip: [-0.36, 1.4, 0.6], turn: [0.04, -0.2, 0], bend: [0.02, -0.25, 0], hips: [-0.02, -0.1, 0.12], right: [-0.18, 0, 0.26, -0.3], left: [0.17, 0, -0.1, 0.4] }],
    [0.27, { ...rest, grip: [-0.72, 1.36, 0.2], turn: [0, -0.55, 0], bend: [-0.04, -0.4, 0], hips: [-0.04, -0.08, 0.1], right: [-0.18, 0, 0.26, -0.3], left: [0.17, 0, -0.1, 0.4] }], [HAND.end, rest],
  ]);

  // Punhado: colhe baixo, leva atrás da cabeça e atira por cima.
  const p = ASH.punhado, punhado = clip('Punhado de cinzas', [
    [0, rest], [0.06, { ...rest, grip: [-0.44, 0.8, 0.14], bend: [0.3, -0.25, 0], hips: [0, -0.16, 0] }], [0.115, { ...rest, grip: [-0.44, 1.78, -0.2], turn: [0, -0.5, 0], bend: [-0.2, -0.3, 0], hips: [0, -0.02, -0.08] }],
    [p.from, { ...rest, grip: [-0.14, 1.62, 0.56], turn: [0.16, 0.3, 0], bend: [0.2, 0.25, 0], hips: [0, -0.08, 0.18], left: [0.16, 0, 0.4, 0.1], free: [0.44, 1.0, -0.1] }],
    [0.27, { ...rest, grip: [0.12, 1.02, 0.58], turn: [0.3, 0.5, 0], bend: [0.28, 0.3, 0], hips: [0, -0.14, 0.2], left: [0.16, 0, 0.4, 0.1], free: [0.46, 1.0, -0.14] }], [p.end, rest],
  ]);
  // Brasas: a palma sobe e as chama do chão.
  const b = ASH.brasas, brasas = clip('Brasas ao alto', [
    [0, { ...rest, grip: [-0.34, 0.86, 0.42], ...up, bend: [0.16, 0, 0], hips: [0, -0.1, 0.02] }], [b.from, { ...rest, grip: [-0.36, 1.92, 0.34], ...up, bend: [-0.16, -0.1, 0], look: [-0.24, 0, 0], hips: [0, 0.03, 0.02] }],
    [0.26, { ...rest, grip: [-0.36, 1.98, 0.3], ...up, bend: [-0.18, -0.1, 0], look: [-0.26, 0, 0], hips: [0, 0.04, 0.02] }], [b.end, rest],
  ]);
  // Estalo: uma volta inteira, o braço fechado, e a mão que para no alto, à frente, bem na hora dos dedos.
  const s = ASH.estalo, tight: Stance = { ...rest, grip: [-0.12, 1.24, 0.3], free: [0.2, 1.12, 0.24], hips: [0, -0.14, 0], bend: [0.18, 0, 0], left: [0.1, 0, 0.12, 0.2], right: [-0.12, 0, -0.08, -0.4] };
  const flick: Stance = { ...rest, grip: [-0.26, 1.7, 0.52], ...up, spin: 6.283, turn: [0, -0.3, 0], bend: [-0.06, -0.15, 0], hips: [0, -0.04, 0.04], left: [0.18, 0, 0.28, 0.2], right: [-0.2, 0, -0.24, -0.6], free: [0.46, 1.0, -0.12] };
  const estalo = clip('Estalo', [
    [0, rest], [0.07, tight], [0.2, { ...tight, spin: 3.4 }], [s.snap - 0.05, { ...flick, grip: [-0.24, 1.56, 0.5], spin: 6.1 }], [s.snap, flick], [s.snap + 0.035, { ...flick, grip: [-0.3, 1.86, 0.44] }],
    [s.from, { ...flick, grip: [-0.3, 1.84, 0.42] }], [s.next, { ...flick, grip: [-0.44, 1.6, 0.2], hips: [0, -0.1, -0.1] }], [s.end, { ...rest, spin: 6.283 }],
  ]);
  // Rajada: mão estendida, o corpo atrás dela. O tranco de cada tiro quem põe é o jogo.
  const r = ASH.rajada, aim: Stance = { ...rest, grip: [-0.12, 1.5, 0.68], ...palm, turn: [0.02, 0.35, 0], bend: [0.04, 0.2, 0], hips: [0, -0.13, 0.06], left: [0.2, 0, 0.36, 0.15], right: [-0.2, 0, -0.34, -0.7], free: [0.4, 1.06, 0.02] };
  const rajada = clip('Rajada de cinzas', [
    [0, rest], [r.from, aim], [r.from + (r.hits - 2) * r.tick, { ...aim, grip: [-0.13, 1.52, 0.64], hips: [0, -0.15, 0] }], [r.from + (r.hits - 1.4) * r.tick, { ...aim, grip: [-0.3, 1.4, 0.2], turn: [0, -0.2, 0], hips: [0, -0.16, -0.06] }],
    [r.from + (r.hits - 1) * r.tick, { ...aim, grip: [-0.06, 1.46, 0.72], turn: [0.1, 0.5, 0], hips: [0, -0.16, 0.16] }], [r.next, aim], [r.end, rest],
  ]);
  // Roda: a mão risca um círculo no ar e o larga no chão.
  const o = ASH.roda, roda = clip('Roda de cinzas', [
    [0, { ...rest, grip: [-0.5, 1.0, 0.3] }], [0.07, { ...rest, grip: [-0.62, 1.55, 0.26], ...up, bend: [-0.06, -0.3, 0] }], [0.13, { ...rest, grip: [-0.2, 1.96, 0.38], ...up, bend: [-0.12, 0, 0], look: [-0.14, 0, 0] }],
    [o.from, { ...rest, grip: [0.14, 1.5, 0.6], ...palm, turn: [0.08, 0.3, 0], bend: [0.1, 0.25, 0], hips: [0, -0.08, 0.1] }], [o.next, { ...rest, grip: [-0.1, 1.34, 0.64], ...palm, turn: [0.08, 0.2, 0], bend: [0.1, 0.1, 0], hips: [0, -0.1, 0.12] }], [o.end, rest],
  ]);
  // Flecha: salta para trás, com o corpo baixo; a lanterna vira a mão do arco e a direita puxa a corda.
  const f = ASH.flecha, bow: Stance = { ...rest, grip: [-0.34, 1.5, -0.04], way: [0.2, 0.9, 0.2], edge: [0, 0, 1], free: [0.12, 1.5, 0.62], turn: [0, -0.75, 0], bend: [0, -0.35, 0], look: [0, 0.15, 0], hips: [0, -0.12, -0.02], left: [0.12, 0, 0.36, 0.1], right: [-0.2, 0, -0.32, -1.1] };
  const recuo = clip('Recuo', [[0, { ...rest, hips: [0, -0.16, 0.06], bend: [0.24, 0, 0] }], [f.dash * 0.5, { ...bow, grip: [-0.14, 1.34, 0.36], hips: [0, -0.22, 0.02], left: [0.14, 0.1, 0.42, 0.1], right: [-0.18, 0, -0.1, -0.7], bend: [0.2, -0.2, 0] }], [f.dash, { ...bow, grip: [-0.12, 1.42, 0.4] }], [f.dash + f.draw * 0.8, bow]]);
  const mira = clip('Mira', [[0, bow]]), solta = clip('Flecha solta', [[0, bow], [0.05, { ...bow, grip: [-0.6, 1.5, -0.24], bend: [-0.04, -0.5, 0] }], [0.16, { ...bow, grip: [-0.62, 1.42, -0.22], bend: [-0.02, -0.45, 0] }], [f.end, rest]]);
  // Esfera: a palma se fecha embaixo, junta a cinza, e sobe aberta com a bolinha em cima.
  const m = ASH.esfera, esfera = clip('Esfera de cinzas', [
    [0, rest], [0.1, { ...rest, grip: [-0.2, 0.98, 0.42], ...up, bend: [0.16, 0.1, 0], look: [0.22, 0, 0], hips: [0, -0.07, 0.02] }], [m.from - 0.06, { ...rest, grip: [-0.22, 1.12, 0.46], ...up, bend: [0.12, 0.08, 0], look: [0.18, 0, 0], hips: [0, -0.06, 0.02] }],
    [m.from + 0.06, { ...rest, grip: [-0.42, 1.66, 0.36], ...up, bend: [-0.06, -0.12, 0], look: [-0.12, -0.2, 0], hips: [0, -0.02, 0.02] }], [m.next, { ...rest, grip: [-0.46, 1.62, 0.3], ...up, bend: [-0.05, -0.14, 0], look: [-0.1, -0.22, 0], hips: [0, -0.02, 0.02] }], [m.end, rest],
  ]);
  // Salto: encolhe girando, sobe girando, crava a mão no chão e volta de costas, no mesmo giro.
  const j = ASH.salto, ball: Stance = { ...rest, grip: [-0.1, 1.0, 0.26], free: [0.18, 0.96, 0.22], hips: [0, -0.34, 0], bend: [0.55, 0, 0], look: [-0.1, 0, 0], left: [0.12, 0, 0.14, 0.2], right: [-0.14, 0, -0.1, -0.4] };
  const slam: Stance = { ...rest, grip: [-0.12, 0.42, 0.56], way: [0.9, 0.1, 0.2], edge: [0, -1, 0.1], hips: [0, -0.42, 0.1], bend: [0.75, 0.2, 0], left: [0.24, 0, 0.42, 0.3], right: [-0.2, 0, -0.3, -0.6], free: [0.56, 1.1, -0.2], spin: 12.566 };
  const hit = j.wind + j.leap, home = hit + j.hold, salto = clip('Salto em brasa', [
    [0, rest], [0.08, { ...ball, spin: 0.9 }], [j.wind, { ...ball, spin: 6.0 }], [j.wind + j.leap * 0.5, { ...lifted({ ...ball, hips: [0, -0.1, 0] }, 1.05), spin: 9.6 }], [j.wind + j.leap * 0.85, { ...lifted({ ...slam, grip: [-0.26, 1.7, 0.2], bend: [0.1, 0, 0], hips: [0, 0, 0] }, 0.5), spin: 12.2 }],
    [hit, slam], [home, slam], [home + j.back * 0.5, { ...lifted({ ...ball, hips: [0, -0.1, 0] }, 0.85), spin: 9.4 }], [home + j.back, { ...rest, hips: [0, -0.2, 0], bend: [0.2, 0, 0], spin: 6.283 }], [j.end, { ...rest, spin: 6.283 }],
  ]);
  const shield: Stance = { ...rest, grip: [-0.08, 1.44, 0.58], ...palm, turn: [0, 0.25, 0], bend: [0.08, 0.1, 0], hips: [0, -0.12, -0.02], left: [0.2, 0, 0.3, 0.2], right: [-0.2, 0, -0.26, -0.6] };
  return {
    hands: [thrust, swipe, back], punhado, brasas, estalo, rajada, roda, recuo, mira, solta, esfera, salto,
    escudo: clip('Escudo de cinzas', [[0, rest], [0.07, shield], [0.5, shield]]), devolve: clip('Cinza que devolve', [[0, shield], [0.06, { ...shield, grip: [-0.5, 1.62, 0.5], bend: [-0.05, -0.2, 0] }], [0.3, { ...shield, grip: [-0.54, 1.58, 0.42] }], [0.45, rest]]),
  };
}
