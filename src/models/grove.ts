/**
 * A árvore que anda. Parada no posto, é só mais uma na mata: galhos para o alto, raízes no chão, olhos fechados. Desperta, ela se arranca, os dois
 * galhos grandes descem e viram braços, e no oco do tronco se acende alguma coisa. Com um druida cantando por ela, a seiva brilha nas fendas.
 */
import { type BufferGeometry, CatmullRomCurve3, ConeGeometry, Group, MathUtils, OctahedronGeometry, SphereGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TubeGeometry } from 'three';
import type { AsciiMaterialDef } from 'glifo3d';
import { part } from './lamps';
import type { Beast, Prey } from './quadruped';

export const GROVE_MATERIALS: Record<string, AsciiMaterialDef> = {
  'desperta-casca': { glyphs: '.:i[H#', color: '#8b7160', ink: [0.34, 0.96], gamma: 1.15, variety: 0.35, contour: 1, crease: 0.5 },
  'desperta-escura': { glyphs: ':+x%', color: '#54443c', ink: [0.3, 0.8], variety: 0.2, contour: 0.8, crease: 0.4 },
  'desperta-folha': { glyphs: '*o%&', color: '#c4622e', core: '#ffc27a', ink: [0.4, 1], variety: 0.6, contour: 0.9, crease: 0, glow: 0.3 },
  'desperta-seiva': { glyphs: '*x8', color: '#8fdc6a', core: '#f2ffd6', ink: [0.85, 1], variety: 0, contour: 0, crease: 0, glow: 1.9 },
  'desperta-olho': { glyphs: '#@', color: '#ffb14e', core: '#fff3cf', ink: [1, 1], variety: 0, contour: 0, crease: 0, glow: 2.1 },
};

export const v = (x: number, y: number, z = 0) => new Vector3(x, y, z);
const bare = (g: BufferGeometry) => { const f = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(f.attributes)) if (n !== 'position' && n !== 'normal') f.deleteAttribute(n); return f; };
export const skin = (name: string, g: readonly BufferGeometry[]) => part(mergeGeometries(g.map(bare)), name);
/** Um galho que afina: a grossura vai de `a` a `b` ao longo da curva. */
export function bough(points: readonly Vector3[], a: number, b: number, n = 12, around = 8): BufferGeometry {
  const curve = new CatmullRomCurve3([...points]), g = new TubeGeometry(curve, n, 1, around), at = g.attributes.position!, mid = new Vector3(), p = new Vector3();
  for (let i = 0; i <= n; i++) { curve.getPointAt(i / n, mid); const r = a + (b - a) * (i / n); for (let j = 0; j <= around; j++) { const k = i * (around + 1) + j; p.fromBufferAttribute(at as never, k).sub(mid).multiplyScalar(r).add(mid); at.setXYZ(k, p.x, p.y, p.z); } }
  g.computeVertexNormals();
  return g;
}
export const wild = (n: number) => { const s = Math.sin(n * 71.3 + 5.7) * 43758.5453; return s - Math.floor(s); };
/** Um punhado de folhas soltas em volta de um miolo pequeno: a beirada fica picada, e entre uma e outra se vê o céu. */
export const tuft = (x: number, y: number, z: number, r: number, k: number) => mergeGeometries(Array.from({ length: 15 }, (_, i) => {
  const n = k * 31 + i * 7.7, a = wild(n) * 6.28, up = wild(n + 1) * 1.7 - 0.7, far = r * (0.45 + 0.8 * wild(n + 2)), s = r * (0.3 + 0.28 * wild(n + 3));
  return bare(new OctahedronGeometry(s, 0).scale(1, 0.34, 0.62).rotateZ(wild(n + 4) * 2.6 - 1.3).rotateY(wild(n + 5) * 6.28).translate(x + Math.cos(a) * far * 1.15, y + up * r * 0.62, z + Math.sin(a) * far));
}));

/** O que muda de um instante para o outro: desperta, giro do tronco, inclinação, tombo, e em cada braço o quanto levanta e avança. */
const IDLE = { wake: 0, twist: 0, lean: 0, droop: 0, fall: 0, rise0: 0, reach0: 0, rise1: 0, reach1: 0, shake: 0 };

export function tree(): Beast {
  const root = new Group(), body = new Group(), trunk = new Group(), crown = new Group(), arms = [new Group(), new Group()], fores = [new Group(), new Group()], roots = Array.from({ length: 6 }, () => new Group());
  root.add(body);
  body.add(trunk, ...roots);
  // O tronco: grosso embaixo, com um nó no meio e o oco do rosto virado para a frente.
  trunk.position.y = 0.5;
  trunk.add(skin('desperta-casca', [
    bough([v(0, -0.12), v(0.05, 0.55, 0.03), v(-0.04, 1.2, 0.02), v(0.03, 1.95, -0.02), v(0, 2.5, -0.04)], 0.5, 0.27, 16, 11),
    ...([[0.36, 0.5, 0.14, 0.17], [-0.34, 0.95, 0.12, 0.15], [0.1, 0.3, 0.42, 0.14], [-0.22, 1.9, 0.22, 0.12]] as const).map(([x, y, z, r]) => new SphereGeometry(r, 9, 7).scale(1, 1.3, 0.8).translate(x, y, z)),
    // As sobrancelhas do oco, e o que lhe serve de nariz.
    bough([v(-0.27, 1.78, 0.3), v(-0.12, 1.7, 0.42), v(-0.02, 1.62, 0.42)], 0.05, 0.035, 6, 6), bough([v(0.27, 1.8, 0.3), v(0.12, 1.7, 0.42), v(0.02, 1.62, 0.42)], 0.05, 0.035, 6, 6), bough([v(0, 1.62, 0.42), v(0.01, 1.42, 0.48)], 0.045, 0.06, 4, 6),
  ]));
  trunk.add(skin('desperta-escura', [new SphereGeometry(0.13, 9, 7).scale(1.2, 0.95, 0.5).translate(-0.165, 1.55, 0.32), new SphereGeometry(0.13, 9, 7).scale(1.2, 0.95, 0.5).translate(0.165, 1.55, 0.32), new SphereGeometry(0.24, 10, 8).scale(1.05, 0.72, 0.4).translate(0, 1.1, 0.36)]));
  const eyes = skin('desperta-olho', [new SphereGeometry(0.085, 8, 6).scale(1.15, 0.8, 0.6).translate(-0.165, 1.55, 0.385), new SphereGeometry(0.085, 8, 6).scale(1.15, 0.8, 0.6).translate(0.165, 1.55, 0.385), ...[-0.13, 0, 0.12].map((x, i) => new ConeGeometry(0.03, 0.15 + 0.04 * (i % 2), 5).rotateX(Math.PI).translate(x, 1.08, 0.46))]);
  // As fendas da seiva: correm do pé aos ombros, na frente e nos lados.
  const sap = skin('desperta-seiva', [
    bough([v(0.16, 0.0, 0.44), v(0.22, 0.4, 0.4), v(0.1, 0.72, 0.42), v(0.17, 1.0, 0.36)], 0.026, 0.02, 12, 5), bough([v(-0.24, 0.1, 0.4), v(-0.13, 0.5, 0.42), v(-0.25, 0.86, 0.34)], 0.024, 0.018, 10, 5),
    bough([v(-0.32, 1.1, 0.2), v(-0.36, 1.5, 0.05), v(-0.24, 1.98, 0.08)], 0.024, 0.016, 10, 5), bough([v(0.34, 1.05, 0.12), v(0.34, 1.6, 0.02), v(0.22, 2.02, 0.1)], 0.024, 0.016, 10, 5), bough([v(-0.05, 1.9, 0.27), v(0.04, 2.2, 0.24), v(0, 2.44, 0.2)], 0.022, 0.014, 8, 5),
  ]);
  trunk.add(eyes, sap, crown, ...arms);
  // A copa: cinco galhos que se abrem, com o pouco de folha que sobrou.
  crown.position.y = 2.4;
  const twigs = [[0.86, 0.8, 0.1], [-0.82, 0.95, -0.12], [0.18, 1.35, -0.3], [-0.34, 0.95, 0.5], [0.42, 0.75, -0.55]] as const;
  crown.add(skin('desperta-casca', twigs.flatMap(([x, y, z], i) => [bough([v(0, -0.1), v(x * 0.4, y * 0.42, z * 0.5), v(x, y, z)], 0.13, 0.035, 9, 7), bough([v(x * 0.55, y * 0.55, z * 0.6), v(x * 0.7 + 0.22 * (i % 2 ? -1 : 1), y * 0.82, z * 0.9), v(x * 0.75 + 0.38 * (i % 2 ? -1 : 1), y * 1.12, z)], 0.055, 0.02, 7, 5)])));
  crown.add(skin('desperta-folha', twigs.flatMap(([x, y, z], i) => [tuft(x, y + 0.06, z, 0.34, i), tuft(x * 0.75 + 0.38 * (i % 2 ? -1 : 1), y * 1.12, z, 0.27, i + 9), tuft(x * 0.55, y * 0.72, z * 0.7, 0.2, i + 21)])));
  // Os braços: um galho até o cotovelo, outro até os dedos. Apontam para cima no repouso do modelo.
  arms.forEach((arm, i) => {
    const s = i ? -1 : 1, fore = fores[i]!;
    arm.rotation.order = 'YXZ';
    arm.position.set(s * 0.26, 1.98, 0.02);
    arm.add(skin('desperta-casca', [bough([v(0, -0.05), v(s * 0.08, 0.45, 0.02), v(0, 0.98)], 0.17, 0.12, 9, 8), bough([v(s * 0.05, 0.5), v(s * 0.26, 0.74, -0.06), v(s * 0.34, 1.02, -0.04)], 0.05, 0.02, 6, 5)]), skin('desperta-folha', [tuft(s * 0.35, 1.04, -0.04, 0.2, i + 40)]), fore);
    fore.position.y = 0.96;
    fore.add(skin('desperta-casca', [
      bough([v(0, -0.06), v(-s * 0.06, 0.4, 0.05), v(0, 0.86)], 0.13, 0.09, 9, 8),
      ...([[-0.2, 0.42, 0.06], [-0.04, 0.5, 0.12], [0.13, 0.46, 0.04], [0.24, 0.3, -0.08]] as const).map(([x, y, z]) => bough([v(0, 0.8), v(x * 0.7, 0.8 + y * 0.55, z), v(x, 0.8 + y, z * 2.2)], 0.055, 0.016, 6, 5)),
    ]));
  });
  // As raízes: seis, em volta. Andando, elas se soltam e pisam uma de cada vez.
  roots.forEach((r, i) => { const a = (i / 6) * Math.PI * 2 + 0.3; r.position.set(Math.sin(a) * 0.26, 0.52, Math.cos(a) * 0.26); r.rotation.y = a; r.add(skin('desperta-casca', [bough([v(0, 0.12, -0.06), v(0, -0.02, 0.28), v(0.05 * (i % 2 ? 1 : -1), -0.36, 0.6), v(0.1 * (i % 2 ? 1 : -1), -0.5, 0.98)], 0.17, 0.045, 10, 7)])); });

  const at = { ...IDLE }, goal = { ...IDLE }, was = { x: 0, z: 0 };
  let yaw = 0, phase = 0, walk = 0, clock = Math.random() * 9;
  const place = () => {
    const { wake } = at, up = 1 - wake, sway = 0.03 * Math.sin(clock * 0.9) + 0.05 * walk * Math.sin(phase * Math.PI * 2);
    root.rotation.set(at.fall, yaw, 0, 'YXZ');
    // Dormindo, metade das raízes está enterrada; desperta, o corpo sobe.
    body.position.y = -0.3 * up - 0.16 * at.droop + 0.05 * walk * Math.abs(Math.sin(phase * Math.PI * 2));
    trunk.rotation.set(at.lean + 0.24 * at.droop + 0.02 * Math.sin(clock * 0.7), at.twist, sway + 0.05 * at.shake * Math.sin(clock * 46));
    crown.rotation.set(0.35 * at.droop - 0.4 * at.lean, 0, -sway * 1.6 + 0.02 * Math.sin(clock * 1.7));
    arms.forEach((arm, i) => {
      const s = i ? -1 : 1, rise = i ? at.rise1 : at.rise0, reach = i ? at.reach1 : at.reach0;
      // `z` abre para o lado, `x` leva para a frente: de galho erguido a braço caído.
      const open = MathUtils.lerp(0.62 + 0.05 * Math.sin(clock * 0.8 + i), 2.35 - 1.95 * rise + 0.45 * at.droop, wake);
      arm.rotation.set(wake * (0.35 + 1.25 * reach), 0, -s * open);
      fores[i]!.rotation.set(wake * (0.55 - 0.5 * reach + 0.3 * at.droop), 0, -s * MathUtils.lerp(-0.35, 0.18 + 0.1 * Math.sin(clock * 1.3 + i * 2), wake));
    });
    roots.forEach((r, i) => { const k = (phase * 2 + i / 3) % 1, lift = Math.max(0, Math.sin(k * Math.PI * 2)) * walk; r.rotation.x = -0.34 * lift + 0.2 * at.droop - 0.12 * wake; r.position.y = 0.52 + 0.08 * lift; });
    eyes.visible = wake > 0.35;
  };
  return {
    root,
    reset(f) { Object.assign(at, IDLE); Object.assign(was, { x: f.x, z: f.z }); yaw = f.heading; walk = 0; place(); },
    update(f: Prey, dt, look) {
      if (dt <= 0) return;
      clock += dt;
      const { state, t } = f, moved = Math.min(0.3, Math.hypot(f.x - was.x, f.z - was.z));
      Object.assign(was, { x: f.x, z: f.z });
      const steps = state === 'anda' || state === 'retorna';
      walk += ((steps ? Math.min(1, moved / dt / 0.9) : 0) - walk) * (1 - Math.exp(-dt * 6));
      phase = (phase + moved / 1.5) % 1;
      Object.assign(goal, IDLE, { wake: state === 'vigia' || state === 'nasce' ? 0 : 1 });
      let quick = 5;
      if (state === 'golpe' && f.blow === 1) {
        // Ergue os dois braços, segura, e deixa cair o corpo todo.
        const down = t > 1.14;
        Object.assign(goal, down ? { lean: 0.62, rise0: 0.5, rise1: 0.5, reach0: 1.25, reach1: 1.25 } : { lean: -0.24, rise0: 1.12, rise1: 1.12, reach0: -0.5, reach1: -0.5 });
        quick = down ? (t > 1.6 ? 4 : 26) : 5.5;
      } else if (state === 'golpe') {
        // Varre com o braço que está do lado de quem apanha, e o tronco vai atrás.
        const s = f.side > 0 ? 1 : -1, hit = t > 0.88;
        Object.assign(goal, { twist: s * (hit ? 1.15 : -0.95), lean: hit ? 0.2 : 0.02, [`rise${s > 0 ? 1 : 0}`]: 0.52, [`reach${s > 0 ? 1 : 0}`]: hit ? 0.72 : 0.1 });
        quick = hit ? (t > 1.3 ? 4 : 20) : 6;
      } else if (state === 'aparado') { goal.droop = 1; quick = 7; }
      else if (state === 'ferido') { goal.shake = 1; goal.lean = -0.12; quick = 16; }
      else if (state === 'morto') { goal.droop = 0.4; goal.fall = 1.5 * Math.min(1, (t / 0.85) ** 2.2); quick = 18; }
      const ease = 1 - Math.exp(-dt * quick);
      for (const k of Object.keys(at) as (keyof typeof at)[]) at[k] += (goal[k] - at[k]) * (k === 'wake' ? 1 - Math.exp(-dt * 4.2) : ease);
      const near = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
      if (state !== 'vigia' && state !== 'nasce' && state !== 'morto') yaw += near((state === 'golpe' ? f.heading : Math.atan2(look.x - f.x, look.z - f.z)) - yaw) * (1 - Math.exp(-dt * 4));
      sap.visible = !!f.bond && at.wake > 0.3;
      place();
    },
  };
}

/** Um feixe de raízes que rompe o chão, para o golpe do druida: pontas tortas em roda, todas para dentro. */
export function rootBurst(): Group {
  return new Group().add(skin('desperta-casca', Array.from({ length: 9 }, (_, i) => { const a = i * 0.7 + 0.2 * (i % 3), r = 0.55 + 0.35 * (i % 2), h = 0.85 + 0.35 * ((i * 7) % 5) / 5; return bough([v(Math.cos(a) * r * 1.25, -0.2, Math.sin(a) * r * 1.25), v(Math.cos(a) * r * 1.1, h * 0.55, Math.sin(a) * r * 1.1), v(Math.cos(a) * r * 0.45, h, Math.sin(a) * r * 0.45)], 0.1, 0.018, 8, 6); })),
    skin('desperta-seiva', Array.from({ length: 5 }, (_, i) => { const a = i * 1.26 + 0.5; return bough([v(Math.cos(a) * 0.86, -0.1, Math.sin(a) * 0.86), v(Math.cos(a) * 0.95, 0.4, Math.sin(a) * 0.95), v(Math.cos(a) * 0.55, 0.95, Math.sin(a) * 0.55)], 0.045, 0.02, 7, 5); })));
}
