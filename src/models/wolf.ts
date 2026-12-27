/** O lobo do bosque, o que a chuva encharcou e o do gelo: o mesmo corpo, com pelo e olhos de cada terra. */
import type { AsciiMaterialDef } from 'glifo3d';
import { ball, type Beast, calmStates, hull, type Plan, quadruped, skin, tuft } from './quadruped';

export type Coat = 'lobo' | 'encharcado' | 'glacial' | 'lobo-veio';
/** Cor do pelo e da juba. */
const PAINT: Record<Coat, readonly [pelo: string, juba: string]> = { lobo: ['#8c7660', '#574539'], encharcado: ['#6f8496', '#3f5063'], glacial: ['#f1f5fb', '#b4c4dd'], 'lobo-veio': ['#a79cc4', '#5c5278'] };
const EYES: Record<Coat, string> = { lobo: 'brasa', encharcado: 'olho-morto', glacial: 'olho-morto', 'lobo-veio': 'olho-morto' };
/** O pelo e a juba são de cada um. O resto é emprestado: osso no ventre, nas patas e nos dentes; nos olhos, brasa ou o gelo dos caídos. */
export const WOLF_MATERIALS: Record<string, AsciiMaterialDef> = Object.fromEntries((Object.keys(PAINT) as Coat[]).flatMap((coat) => {
  const [pelo, juba] = PAINT[coat], fur = { variety: 0, contour: 1, crease: 0.15, ...(coat === 'glacial' ? { gamma: 0.72 } : {}) } as const;
  return [[`${coat}-pelo`, { glyphs: '~s8', color: pelo, ink: [0.42, 1], ...fur }], [`${coat}-juba`, { glyphs: '~x%', color: juba, ink: [0.42, 0.95], ...fur }]];
}));

const STAND = 0.86;
const plan = (coat: Coat, PELO = `${coat}-pelo`, JUBA = `${coat}-juba`): Plan => ({
  stand: STAND, fore: [0.41, 0.42], hind: [0.38, 0.38], hock: { up: 0.25, back: 0.085 },
  shoulder: [0.115, -0.08, 0.17], hip: [0.105, -0.03, -0.19], rest: { x: 0.125, fore: 0.46, hind: -0.5 }, chest: 0.26, hips: -0.24,
  foreLimb: [[0.088, 0.05], [0.05, 0.034]], hindLimb: [[0.105, 0.058], [0.06, 0.034], [0.034, 0.032]], paw: () => ball(0, 0.03, 0.035, 0.05, 0.036, 0.078),
  thigh: PELO, shin: 'osso', foot: 'osso', stride: [0.95, 0.27], gallop: [2.4, 4.6], idle: { low: 0.05, neck: 0.1, head: -0.05, jaw: 0.12 },
  dress({ chest, hips, neck, head, jaw, tails }) {
    chest.add(skin([hull([[-0.24, 0.02, 0.155, 0.17], [-0.05, 0.015, 0.19, 0.225], [0.14, 0.02, 0.205, 0.255], [0.30, 0.05, 0.175, 0.235], [0.42, 0.09, 0.11, 0.16]])], PELO),
      // A juba: a cernelha alta e eriçada, que faz a silhueta.
      skin([ball(0, 0.17, 0.12, 0.17, 0.13, 0.27), ...[-0.14, 0, 0.13, 0.26].flatMap((z, i) => [tuft([0, 0.24 - 0.02 * i, z], [0, 1, -0.75], 0.19, 0.065), tuft([0.11, 0.19, z + 0.03], [0.7, 0.7, -0.8], 0.16, 0.055), tuft([-0.11, 0.19, z + 0.03], [-0.7, 0.7, -0.8], 0.16, 0.055)])], JUBA),
      skin([ball(0, -0.13, 0.17, 0.13, 0.13, 0.23), tuft([0, -0.20, 0.26], [0, -1, 0.25], 0.15, 0.07), tuft([0.05, -0.20, 0.13], [0.1, -1, -0.2], 0.12, 0.06)], 'osso'));
    hips.add(skin([hull([[0.28, 0.015, 0.145, 0.155], [0.10, 0, 0.135, 0.15], [-0.10, 0, 0.165, 0.185], [-0.27, -0.005, 0.145, 0.165], [-0.37, 0, 0.07, 0.08]])], PELO),
      skin([0.12, -0.03, -0.17].map((z) => tuft([0, 0.13, z], [0, 0.9, -1], 0.13, 0.05)), JUBA), skin([ball(0, -0.09, 0.12, 0.10, 0.07, 0.19)], 'osso'));

    neck.position.set(0, 0.12, 0.32);
    neck.add(skin([hull([[-0.08, -0.02, 0.15, 0.19], [0.10, 0.03, 0.135, 0.165], [0.27, 0.06, 0.105, 0.12]]), tuft([0.10, -0.03, 0.08], [1, -0.5, -0.9], 0.16, 0.06), tuft([-0.10, -0.03, 0.08], [-1, -0.5, -0.9], 0.16, 0.06), tuft([0.09, -0.02, 0.20], [1, -0.4, -0.9], 0.14, 0.05), tuft([-0.09, -0.02, 0.20], [-1, -0.4, -0.9], 0.14, 0.05)], PELO),
      skin([0, 0.10, 0.19].map((z) => tuft([0, 0.13 + z * 0.12, z], [0, 1, -0.6], 0.17, 0.06)), JUBA));
    head.position.set(0, 0.07, 0.27);
    const eyes = skin([ball(0.062, 0.045, 0.118, 0.019, 0.016, 0.02), ball(-0.062, 0.045, 0.118, 0.019, 0.016, 0.02)], EYES[coat]);
    head.add(skin([hull([[-0.10, 0, 0.09, 0.09], [0, 0.015, 0.115, 0.105], [0.10, 0.01, 0.10, 0.09], [0.17, -0.005, 0.062, 0.062]]), tuft([0.085, 0.09, -0.03], [0.30, 1, -0.10], 0.17, 0.052), tuft([-0.085, 0.09, -0.03], [-0.30, 1, -0.10], 0.17, 0.052)], PELO),
      skin([hull([[0.13, -0.005, 0.062, 0.052], [0.25, -0.02, 0.048, 0.040], [0.34, -0.026, 0.036, 0.030]]), ball(0, -0.008, 0.352, 0.026, 0.022, 0.02)], JUBA),
      eyes,
      skin([[0.026, 0.31], [-0.026, 0.31], [0.034, 0.24], [-0.034, 0.24]].map(([x, z]) => tuft([x!, -0.045, z!], [0, -1, 0], 0.048, 0.011)), 'osso'));
    jaw.position.set(0, -0.045, 0.10);
    jaw.add(skin([hull([[0, -0.006, 0.050, 0.026], [0.12, -0.010, 0.036, 0.020], [0.21, -0.008, 0.026, 0.015]])], JUBA));

    tails[0]!.position.set(0, 0.07, -0.33);
    hips.add(tails[0]!);
    tails.forEach((t, i) => { const w = [0.055, 0.085, 0.070][i]!, n = [0.085, 0.080, 0.012][i]!; t.add(skin([hull([[0.02, 0, w * 0.8, w * 0.8], [-0.10, 0, w * 1.08, w * 1.08], [-0.21, 0, n, n]], 8)], i === 2 ? JUBA : PELO)); if (i) { t.position.z = -0.19; tails[i - 1]!.add(t); } });
  },
  grounded: (f) => calmStates.has(f.state),
  pose(f, goal) {
    const { state, t } = f;
    let quick = 9;
    if (state === 'nasce') Object.assign(goal, t < 0.75 ? { low: 0, neck: 0.95, head: 0.55, jaw: 0.42, tail: 0.25 } : {});
    else if (state === 'golpe') {
      quick = 24;
      if (t < 0.32) Object.assign(goal, { low: 0.27, pitch: 0.10, neck: -0.30, head: 0.12, jaw: 0.30, tail: 0.5 });
      else if (t < 0.5) Object.assign(goal, { low: -0.06, pitch: -0.30, neck: 0.10, head: 0.10, jaw: 0.85, tail: 0.6, air: 0.34, reach: 1 });
      else if (t < 0.64) Object.assign(goal, { low: 0.10, pitch: 0.16, neck: -0.20 + 0.25 * Math.sin(t * 60), head: 0, jaw: 0, reach: 0.25 });
      else quick = 11;
    } else if (state === 'ferido') { quick = 20; Object.assign(goal, { low: 0.16, roll: 0.22 * f.side, neck: -0.45, head: -0.25, jaw: 0.5, tail: -0.4 }); }
    else if (state === 'aparado') { quick = 14; Object.assign(goal, { low: 0.30, pitch: 0.12, roll: 0.08 * Math.sin(t * 7), neck: -0.62, head: -0.20, jaw: 0.25, tail: -0.5 }); }
    else if (state === 'ar') { quick = 12; Object.assign(goal, { low: 0.15, roll: 2.3 * f.side, neck: -0.25, head: -0.1, jaw: 0.6, tail: 0.5, limp: 1 }); }
    // Caído de lado, esperneando; no fim, junta as patas para levantar.
    else if (state === 'derrubado') { const up = f.down - t < 0.4; quick = up ? 12 : 14; Object.assign(goal, up ? { low: 0.2, roll: 0.3 * f.side, neck: -0.2, head: -0.1, jaw: 0.4, tail: -0.2 } : { low: STAND - 0.19, roll: 1.42 * f.side, neck: -0.1 + 0.12 * Math.sin(t * 13), head: -0.1, jaw: 0.5, tail: 0.3, limp: 1 }); }
    else if (state === 'morto') { quick = 10; Object.assign(goal, { low: STAND - 0.19, roll: 1.5 * f.side, neck: 0.1, head: -0.1, jaw: 0.3, tail: 0.6, limp: 1 }); }
    return quick;
  },
});
export const wolf = (coat: Coat = 'lobo'): Beast => quadruped(plan(coat));
