/**
 * Os bichos do leste, em volta da Cidade do Vapor: o javali do brejo, novo e velho, e a mula de ferro. Andam no mesmo esqueleto de quatro patas do cervo e do urso.
 */
import { BoxGeometry, type BufferGeometry, CatmullRomCurve3, CylinderGeometry, Group, type Object3D, SphereGeometry, TorusGeometry, TubeGeometry, Vector3 } from 'three';
import type { AsciiMaterialDef } from 'glifo3d';
import { ball, bare, type Beast, calmStates, hull, type Plan, type Pose, type Prey, quadruped, skin, tuft } from './quadruped';

const fur = { variety: 0, contour: 1, crease: 0.15 } as const, iron = { variety: 0, contour: 1, crease: 0.35 } as const;
/** Ficam no fim da fila de materiais: é pelo lugar nela que se sorteiam as letras, e o que já existia continua igual. */
export const EASTERN_MATERIALS: Record<string, AsciiMaterialDef> = {
  'javali-pelo': { glyphs: '~s8', color: '#a08468', ink: [0.42, 1], ...fur }, 'javali-crina': { glyphs: '~x%', color: '#5a4438', ink: [0.42, 0.95], ...fur }, 'javali-focinho': { glyphs: '=o0', color: '#d09a86', ink: [0.45, 1], ...fur },
  'velho-pelo': { glyphs: '~s8', color: '#77727a', ink: [0.42, 1], ...fur }, 'velho-crina': { glyphs: '~x%', color: '#d3cbc0', ink: [0.42, 1], ...fur }, 'velho-limo': { glyphs: '"~*%', color: '#8ea04a', ink: [0.45, 1], variety: 0.4, contour: 0.8, crease: 0 },
  'maquina-ferro': { glyphs: '=o8', color: '#6f8f88', ink: [0.4, 1], ...iron }, 'maquina-cobre': { glyphs: '=o8', color: '#c9804f', ink: [0.42, 1], ...iron }, 'maquina-latao': { glyphs: '=8', color: '#e4b654', core: '#fff0b8', ink: [0.55, 1], variety: 0, contour: 0.6, crease: 0, glow: 0.3 },
  'arte-vinho': { glyphs: '+xX', color: '#a8434f', ink: [0.4, 0.95], gamma: 1.2, variety: 0, contour: 0.9, crease: 0.4 },
  'maquina-farda': { glyphs: '+xX', color: '#5d6f9e', ink: [0.4, 1], ...iron }, 'maquina-olho': { glyphs: '*8@', color: '#ffb24a', core: '#fff4d0', ink: [0.95, 1], variety: 0, contour: 0, crease: 0, glow: 2 },
  'oficial-casaca': { glyphs: '+xX', color: '#8e3b46', ink: [0.4, 1], ...iron }, 'oficial-galao': { glyphs: '=8', color: '#e0b25c', ink: [0.55, 1], variety: 0, contour: 0.4, crease: 0 }, 'oficial-bandeira': { glyphs: '+x8', color: '#d2483f', core: '#ffc08a', ink: [0.5, 1], variety: 0, contour: 1, crease: 0.4, glow: 0.35 },
};
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const tusk = (points: Vector3[], thick: number): BufferGeometry[] => { const c = new CatmullRomCurve3(points), end = points.at(-1)!, way = end.clone().sub(points.at(-2)!).normalize(); return [bare(new TubeGeometry(c, 8, thick, 6)), tuft([end.x, end.y, end.z], [way.x, way.y, way.z], thick * 3.4, thick)]; };

/** Apanhar, tontear, voar, cair e morrer, na altura de cada um. */
function hurt(f: Prey, goal: Pose, stand: number, thick: number): number {
  const { state, t } = f, flat = stand - thick;
  if (state === 'ferido') { Object.assign(goal, { low: 0.08, roll: 0.16 * f.side, neck: -0.1, head: -0.1, jaw: 0.5 }); return 20; }
  if (state === 'aparado') { Object.assign(goal, { low: 0.22 * stand, pitch: 0.12, roll: 0.09 * Math.sin(t * 6), neck: -0.5, head: 0.2 * Math.sin(t * 5), jaw: 0.3 }); return 11; }
  if (state === 'ar') { Object.assign(goal, { low: 0.06, roll: 2 * f.side, jaw: 0.6, limp: 1 }); return 12; }
  if (state === 'derrubado') { const up = f.down - t < 0.45; Object.assign(goal, up ? { low: 0.25 * stand, roll: 0.3 * f.side } : { low: flat, roll: 1.42 * f.side, neck: 0.1 * Math.sin(t * 12), jaw: 0.5, limp: 1 }); return up ? 9 : 14; }
  if (state === 'morto') { Object.assign(goal, { low: flat, roll: 1.48 * f.side, neck: 0.05, jaw: 0.35, limp: 1 }); return 4 + 6 * Math.min(1, t * 3); }
  return 9;
}

// ----------------------------------------------------------------------------------------------------------- o javali

/** Pesado na frente e fino atrás, de cernelha alta, focinho comprido e perna curta. O velho é o mesmo bicho, com vinte anos de brejo em cima. */
const boarPlan = (old: boolean, PELO = old ? 'velho-pelo' : 'javali-pelo', CRINA = old ? 'velho-crina' : 'javali-crina'): Plan => ({
  ...(old && { big: 1.44 }),
  stand: 0.78, fore: [0.32, 0.34], hind: [0.3, 0.29], hock: { up: 0.2, back: 0.06 },
  shoulder: [0.16, -0.13, 0.15], hip: [0.13, -0.08, -0.16], rest: { x: 0.17, fore: 0.44, hind: -0.44 }, chest: 0.28, hips: -0.24,
  foreLimb: [[0.115, 0.06], [0.055, 0.04]], hindLimb: [[0.135, 0.07], [0.065, 0.04], [0.04, 0.036]], paw: () => bare(new CylinderGeometry(0.036, 0.05, 0.075, 8).translate(0, 0.036, 0.012)),
  thigh: PELO, shin: CRINA, foot: CRINA, stride: [0.72, 0.25], gallop: [2.2, 4.4], idle: { low: 0.02, neck: -0.12, head: 0.02, jaw: 0.05, tail: 0.2 },
  dress({ chest, hips, neck, head, jaw, tails }) {
    chest.add(skin([hull([[-0.32, 0.01, 0.185, 0.215], [-0.1, 0.04, 0.235, 0.275], [0.1, 0.075, 0.25, 0.315], [0.27, 0.06, 0.215, 0.275], [0.4, 0.02, 0.14, 0.18]], 14)], PELO),
      // A cernelha, com a crina em pé: é por ela que se conhece um javali de longe.
      skin([ball(0, 0.27, 0.1, 0.135, 0.13, 0.27), ...[-0.24, -0.12, 0, 0.12, 0.24, 0.34].flatMap((z, i) => [tuft([0, 0.3 + 0.07 * Math.sin((i / 5) * Math.PI), z], [0, 1, -0.55], 0.23, 0.058), ...[-1, 1].map((s) => tuft([s * 0.075, 0.27 + 0.05 * Math.sin((i / 5) * Math.PI), z + 0.04], [s * 0.45, 1, -0.7], 0.17, 0.046))]), ball(0, -0.2, 0.2, 0.13, 0.1, 0.2)], CRINA));
    hips.add(skin([hull([[0.28, 0.02, 0.19, 0.22], [0.08, 0.01, 0.185, 0.205], [-0.12, 0, 0.185, 0.2], [-0.27, -0.01, 0.135, 0.155], [-0.35, -0.02, 0.06, 0.08]], 14)], PELO), skin([0.18, 0.06, -0.06, -0.17].map((z, i) => tuft([0, 0.2 - 0.012 * i, z], [0, 0.8, -1], 0.17 - 0.02 * i, 0.045)), CRINA));
    neck.position.set(0, 0.05, 0.32);
    neck.add(skin([hull([[-0.14, 0.02, 0.19, 0.25], [0.04, -0.01, 0.17, 0.205], [0.2, -0.05, 0.135, 0.155]], 14)], PELO), skin([0, 0.09, 0.17].map((z) => tuft([0, 0.19 - 0.5 * z, z], [0, 1, -0.6], 0.2, 0.055)), CRINA));
    head.position.set(0, -0.045, 0.2);
    // A cabeça é uma cunha: larga atrás, e o focinho comprido que acaba num disco.
    head.add(skin([hull([[-0.1, 0.02, 0.125, 0.14], [0.05, 0.005, 0.118, 0.12], [0.19, -0.035, 0.08, 0.082], [0.33, -0.065, 0.058, 0.056], [0.42, -0.075, 0.052, 0.048]], 12), ...[-1, 1].map((s) => tuft([s * 0.09, 0.12, -0.02], [s * 0.55, 1, 0.15], 0.17, 0.055))], PELO),
      skin([bare(new CylinderGeometry(0.056, 0.052, 0.035, 12).rotateX(Math.PI / 2).scale(1, 0.86, 1).translate(0, -0.075, 0.435))], old ? 'velho-crina' : 'javali-focinho'), skin([-1, 1].map((s) => ball(s * 0.085, 0.052, 0.12, 0.019, 0.018, 0.02)), 'brasa'),
      skin([-1, 1].flatMap((s) => tusk([v(s * 0.045, -0.105, 0.3), v(s * 0.1, -0.09, 0.345), v(s * 0.13, -0.02, 0.34), v(s * 0.115, 0.05 + (old ? 0.05 : 0), 0.3)], old ? 0.02 : 0.017)), 'osso'));
    jaw.position.set(0, -0.085, 0.1);
    jaw.add(skin([hull([[0, 0, 0.062, 0.036], [0.15, -0.012, 0.042, 0.026], [0.28, -0.008, 0.028, 0.017]])], CRINA));
    tails[0]!.position.set(0, 0.05, -0.34);
    hips.add(tails[0]!);
    tails[0]!.add(skin([bare(new CylinderGeometry(0.012, 0.018, 0.2, 6).rotateX(-1.9).translate(0, 0, -0.09)), tuft([0, 0.03, -0.18], [0, -0.7, -1], 0.13, 0.03)], CRINA));
    if (old) {
      chest.add(skin([[-0.2, 0.1, 0.24], [-0.05, -0.12, 0.3], [0.14, 0.13, 0.28], [0.26, -0.08, 0.26]].flatMap(([z, x, y]) => [ball(x!, y!, z!, 0.09, 0.045, 0.1), tuft([x!, y! + 0.03, z!], [x! * 3, -0.4, -0.3], 0.2, 0.05)]), 'velho-limo'));
      hips.add(skin([[0.12, 0.09, 0.17], [-0.06, -0.08, 0.17]].flatMap(([z, x, y]) => [ball(x!, y!, z!, 0.085, 0.04, 0.09), tuft([x!, y!, z!], [x! * 4, -0.5, -0.2], 0.18, 0.045)]), 'velho-limo'));
    }
  },
  grounded: (f) => calmStates.has(f.state) || (f.state === 'golpe' && f.blow === 1 && f.t > (old ? 0.82 : 0.62)),
  pose(f, goal, clock) {
    const { state, t } = f, go = old ? 0.82 : 0.62, hit = old ? 0.52 : 0.42;
    // Fuçando o barro: a cabeça vai ao chão e empurra, e de vez em quando sobe para ouvir.
    if (state === 'vigia') { if (Math.sin(clock * 0.5 + f.side) > -0.45) Object.assign(goal, { neck: -0.72, head: -0.25 + 0.16 * Math.sin(clock * 4.4), low: 0.06, pitch: 0.07 }); return 4; }
    if (state === 'avisa') { Object.assign(goal, { neck: 0.12, head: -0.1 + 0.2 * Math.sin(t * 15), jaw: 0.6, dig: 1, tail: 1 }); return 12; }
    if (state === 'golpe' && f.blow === 1) {
      if (t < go) { Object.assign(goal, { neck: -0.4, head: -0.16, low: 0.12, dig: t > 0.1 ? 1 : 0, tail: 1 }); return 14; }
      if (t < go + 0.6) { Object.assign(goal, { neck: -0.34, head: -0.12, low: 0.09, tail: 1 }); return 18; }
      Object.assign(goal, { neck: 0.3, head: 0.3, low: 0.1, pitch: 0.1 });
      return 8;
    }
    if (state === 'golpe') {
      // O dente vem de baixo para cima, e de lado.
      if (t < hit) { Object.assign(goal, { neck: -0.7, head: -0.3, low: 0.1, roll: 0.14 * f.side, twist: -0.18 * f.side }); return 17; }
      if (t < hit + 0.22) { Object.assign(goal, { neck: 0.34, head: 0.34, jaw: 0.5, roll: -0.2 * f.side, twist: 0.3 * f.side, pitch: -0.12, reach: 0.4 }); return 32; }
      return 9;
    }
    return hurt(f, goal, 0.78, 0.2);
  },
});

// ------------------------------------------------------------------------------------------------------ a mula de ferro

const box = (x: number, y: number, z: number, w: number, h: number, d: number) => bare(new BoxGeometry(w, h, d).translate(x, y, z));
/** Um cilindro deitado, ao longo do corpo. */
const drum = (z: number, y: number, r: number, long: number, sides = 18) => bare(new CylinderGeometry(r, r, long, sides).rotateX(Math.PI / 2).translate(0, y, z));
const hoop = (z: number, y: number, r: number, thick: number) => bare(new TorusGeometry(r, thick, 6, 22).translate(0, y, z));
/** Roda dentada, de pé, virada para o lado. */
const cog = (r: number): BufferGeometry[] => [bare(new TorusGeometry(r, r * 0.17, 6, 20).rotateY(Math.PI / 2)), ...Array.from({ length: 10 }, (_, i) => bare(new BoxGeometry(r * 0.3, r * 0.3, r * 0.3).translate(0, r * 1.2, 0).rotateX((i / 10) * Math.PI * 2))), ...[0, 1, 2].map((i) => bare(new BoxGeometry(r * 0.18, r * 2, r * 0.16).rotateX((i / 3) * Math.PI)))];

/** Uma caldeira com quatro pernas e cara de mula: orelhas de tubo, um farol em cada olho, cestos de carvão no lombo e uma chaminé atrás. */
function mulePlan(cogs: Object3D[]): Plan {
  const FERRO = 'maquina-ferro', COBRE = 'maquina-cobre', LATAO = 'maquina-latao';
  return {
    stand: 1.2, fore: [0.55, 0.56], hind: [0.5, 0.5], hock: { up: 0.34, back: 0.09 },
    shoulder: [0.24, -0.16, 0.2], hip: [0.23, -0.12, -0.2], rest: { x: 0.27, fore: 0.6, hind: -0.6 }, chest: 0.38, hips: -0.36,
    foreLimb: [[0.075, 0.058], [0.055, 0.045]], hindLimb: [[0.09, 0.062], [0.058, 0.046], [0.046, 0.044]], paw: () => bare(new CylinderGeometry(0.07, 0.1, 0.13, 10).translate(0, 0.064, 0.015)),
    thigh: COBRE, shin: FERRO, foot: FERRO, stride: [1.05, 0.26], gallop: [2.8, 5], idle: { neck: 0.62, head: -0.5, tail: 0.1 },
    dress({ chest, hips, neck, head, jaw, tails }) {
      chest.add(skin([drum(0, 0.02, 0.33, 0.78), bare(new SphereGeometry(0.33, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.5).translate(0, 0.02, 0.39))], COBRE),
        skin([hoop(-0.3, 0.02, 0.335, 0.026), hoop(0.02, 0.02, 0.335, 0.026), hoop(0.35, 0.02, 0.335, 0.026), bare(new TorusGeometry(0.1, 0.018, 6, 16).rotateX(Math.PI / 2).translate(0, 0.42, 0.24)), bare(new CylinderGeometry(0.022, 0.022, 0.1, 8).translate(0, 0.37, 0.24))], LATAO),
        // Os cestos, um de cada lado, com o carvão aparecendo, e a cinta que os segura.
        skin([...[-1, 1].flatMap((s) => [box(s * 0.44, 0.05, -0.12, 0.2, 0.34, 0.46), box(s * 0.44, 0.23, -0.12, 0.24, 0.04, 0.5)]), box(0, 0.36, -0.12, 0.8, 0.035, 0.16)], FERRO), skin([-1, 1].flatMap((s) => [-0.26, -0.12, 0.02].map((z, i) => ball(s * 0.44, 0.27, z, 0.075, 0.05 + 0.014 * (i % 2), 0.075))), 'velho-pelo'),
        // Os ombros, por onde a perna entra.
        skin([-1, 1].map((s) => bare(new CylinderGeometry(0.12, 0.12, 0.1, 14).rotateZ(Math.PI / 2).translate(s * 0.29, -0.14, 0.2))), LATAO));
      hips.add(skin([drum(0.02, 0.01, 0.29, 0.6), bare(new SphereGeometry(0.29, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 1, 0.55).translate(0, 0.01, -0.28))], FERRO), skin([hoop(0.26, 0.01, 0.31, 0.03), hoop(-0.24, 0.01, 0.295, 0.026)], LATAO),
        // A chaminé, com a boca aberta para trás.
        skin([bare(new CylinderGeometry(0.075, 0.085, 0.5, 12).rotateX(-0.16).translate(0, 0.5, -0.06)), bare(new CylinderGeometry(0.13, 0.08, 0.1, 12).rotateX(-0.16).translate(0, 0.76, -0.105))], COBRE));
      for (const s of [-1, 1]) { const w = new Group().add(skin(cog(0.17), LATAO)); w.position.set(s * 0.32, -0.04, -0.06); hips.add(w); cogs.push(w); }
      // O pescoço é um fole.
      neck.position.set(0, 0.14, 0.42);
      neck.add(skin([0, 0.1, 0.2, 0.3, 0.4].map((z, i) => hoop(z, 0.012 * i, 0.155 - 0.014 * i, 0.05)), FERRO), skin([bare(new CylinderGeometry(0.1, 0.14, 0.5, 12).rotateX(Math.PI / 2).translate(0, 0.02, 0.2))], COBRE));
      head.position.set(0, 0.05, 0.48);
      head.add(skin([hull([[-0.12, 0.01, 0.105, 0.115], [0.02, 0.02, 0.12, 0.125], [0.18, -0.005, 0.092, 0.095], [0.34, -0.03, 0.08, 0.082], [0.42, -0.035, 0.068, 0.07]], 8), ...[-1, 1].map((s) => bare(new CylinderGeometry(0.05, 0.026, 0.34, 8).rotateZ(-s * 0.2).rotateX(-0.28).translate(s * 0.095, 0.26, -0.1)))], COBRE),
        skin([hoop(0.3, -0.026, 0.09, 0.018), ...[-1, 1].map((s) => bare(new TorusGeometry(0.052, 0.018, 6, 14).rotateY(Math.PI / 2).translate(s * 0.118, 0.045, 0.06)))], LATAO), skin([-1, 1].map((s) => ball(s * 0.115, 0.045, 0.06, 0.022, 0.04, 0.04)), 'maquina-olho'),
        // As ventas, por onde sai o vapor.
        skin([-1, 1].map((s) => bare(new TorusGeometry(0.022, 0.011, 5, 10).translate(s * 0.032, -0.02, 0.425))), FERRO));
      jaw.position.set(0, -0.07, 0.12);
      jaw.add(skin([hull([[0, -0.01, 0.07, 0.036], [0.16, -0.016, 0.06, 0.032], [0.28, -0.014, 0.048, 0.026]], 8)], FERRO));
      tails[0]!.position.set(0, 0.12, -0.42);
      hips.add(tails[0]!);
      tails[0]!.add(skin([bare(new CylinderGeometry(0.018, 0.018, 0.34, 6).rotateX(1.2).translate(0, -0.05, -0.13)), ball(0, -0.11, -0.29, 0.045, 0.06, 0.045)], FERRO));
    },
    // As rodas dos quadris giram com o passo; paradas, ainda tremem.
    live(f, dt) { for (const [i, w] of cogs.entries()) w.rotation.x += (f.state === 'morto' ? 0 : (i ? 1 : -1) * (0.5 + (f.state === 'golpe' ? 9 : 2.4))) * dt; },
    grounded: (f) => calmStates.has(f.state),
    pose(f, goal, clock) {
      const { state, t } = f;
      if (state === 'vigia') { Object.assign(goal, { neck: 0.05 + 0.05 * Math.sin(clock * 0.7), head: -0.1, roll: 0.012 * Math.sin(clock * 23) }); return 2.4; }
      if (state === 'golpe' && f.blow === 1) {
        // Enche, treme, e solta tudo de boca aberta; depois murcha, enquanto esfria.
        if (t < 0.9) { Object.assign(goal, { neck: 0.95, head: 0.1, jaw: 0.1, pitch: -0.08, roll: 0.035 * Math.sin(t * 60) * t }); return 11; }
        if (t < 1.75) { Object.assign(goal, { neck: 0.1, head: -0.02, jaw: 0.95, low: 0.1, pitch: 0.05, twist: 0.16 * Math.sin(t * 6), roll: 0.02 * Math.sin(t * 50) }); return 20; }
        Object.assign(goal, { neck: -0.45, head: -0.3, low: 0.2, jaw: 0.3 });
        return 5;
      }
      if (state === 'golpe') {
        // A patada: ergue a frente e desce.
        if (t < 0.66) { Object.assign(goal, { rear: 0.4, paw: 1, neck: 0.75, head: -0.3 }); return 12; }
        if (t < 0.92) { Object.assign(goal, { rear: 0, paw: 0.1, low: 0.12, pitch: 0.12, neck: 0.1, jaw: 0.4 }); return 28; }
        return 7;
      }
      return hurt(f, goal, 1.2, 0.36);
    },
  };
}
export const boar = (old: boolean): Beast => quadruped(boarPlan(old));
export const mule = (): Beast => quadruped(mulePlan([]));
