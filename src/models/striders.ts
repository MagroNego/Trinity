/**
 * As árvores que aprenderam a andar em duas pernas. Dormindo são troncos altos de galhos erguidos; acordadas, o tronco se parte embaixo em duas pernas de raiz torcida, os galhos grandes
 * descem e viram braços que passam do joelho, e no alto se abre um rosto com barba de musgo. Há dois: o andarilho, comprido e seco, e o ancião, largo, barbudo e coberto de folha.
 */
import { type BufferGeometry, CatmullRomCurve3, ConeGeometry, Group, MathUtils, SphereGeometry, TubeGeometry, Vector3 } from 'three';
import type { AsciiMaterialDef } from 'glifo3d';
import { bough, skin, tuft, v, wild } from './grove';
import type { Beast, Prey } from './quadruped';

export type Strider = 'andarilho' | 'anciao';
export const STRIDER_MATERIALS: Record<string, AsciiMaterialDef> = {
  'andante-casca': { glyphs: '.:i[H#', color: '#a08468', ink: [0.36, 1], gamma: 1.1, variety: 0.3, contour: 0.9, crease: 0.5 },
  'andante-escura': { glyphs: ':+x%', color: '#4f3d33', ink: [0.3, 0.8], variety: 0.2, contour: 0.7, crease: 0.4 },
  'andante-musgo': { glyphs: ':;iY', color: '#93a65c', ink: [0.4, 1], variety: 0.4, contour: 0.5, crease: 0.1 },
  'andante-ouro': { glyphs: '*o%&', color: '#d9902f', core: '#ffdc8a', ink: [0.42, 1], variety: 0.6, contour: 0.9, crease: 0, glow: 0.35 },
};
interface Build { readonly big: number; readonly stout: number; readonly leaf: string; readonly beard: number; readonly crown: number }
const BUILDS: Readonly<Record<Strider, Build>> = {
  andarilho: { big: 1, stout: 1, leaf: 'desperta-folha', beard: 0.5, crown: 5 },
  anciao: { big: 1.3, stout: 1.3, leaf: 'andante-ouro', beard: 1.15, crown: 8 },
};
/** Onde o quadril fica do chão, e os dois ossos da perna. */
const HIP = 1.82, THIGH = 0.94, SHIN = 0.9, STRIDE = 3;

/** Um tronco cuja grossura muda pelo caminho: `radii` se lê do começo ao fim da curva. */
function stem(points: readonly Vector3[], radii: readonly number[], n = 18, around = 11): BufferGeometry {
  const curve = new CatmullRomCurve3([...points]), g = new TubeGeometry(curve, n, 1, around), at = g.attributes.position!, mid = new Vector3(), p = new Vector3();
  for (let i = 0; i <= n; i++) {
    curve.getPointAt(i / n, mid);
    const k = (i / n) * (radii.length - 1), a = Math.min(radii.length - 2, Math.floor(k)), r = MathUtils.lerp(radii[a]!, radii[a + 1]!, MathUtils.smoothstep(k - a, 0, 1));
    for (let j = 0; j <= around; j++) { const o = i * (around + 1) + j, rib = 1 + 0.07 * Math.sin(j * 2.4 + i * 0.35); p.fromBufferAttribute(at as never, o).sub(mid).multiplyScalar(r * (j % around ? rib : 1)).add(mid); at.setXYZ(o, p.x, p.y, p.z); }
  }
  g.computeVertexNormals();
  return g;
}

const IDLE = { wake: 0, twist: 0, lean: 0, droop: 0, fall: 0, sink: 0, shake: 0, open0: 0.2, reach0: 0, bend0: 0.35, open1: 0.2, reach1: 0, bend1: 0.35, lift0: 0, lift1: 0 };

export function strider(kind: Strider): Beast {
  const { big, stout: w, leaf, beard, crown: many } = BUILDS[kind], root = new Group(), body = new Group(), trunk = new Group(), arms = [new Group(), new Group()], fores = [new Group(), new Group()], thighs = [new Group(), new Group()], shins = [new Group(), new Group()], feet = [new Group(), new Group()];
  root.scale.setScalar(big);
  root.add(body);
  body.add(trunk, ...thighs);
  // O tronco: quadril estreito, peito largo, e o pescoço que já é a cabeça.
  trunk.add(skin('andante-casca', [
    stem([v(0, -0.22, 0), v(0.03, 0.35, -0.02), v(-0.02, 0.95, 0.02), v(0, 1.5, 0.06), v(0, 2.02, 0.14), v(0, 2.5, 0.12)], [0.34 * w, 0.33 * w, 0.42 * w, 0.5 * w, 0.36 * w, 0.3 * w]),
    // Os ombros, dois nós de galho.
    ...[1, -1].map((s) => new SphereGeometry(0.27 * w, 10, 8).scale(1.2, 0.95, 1).translate(s * 0.5 * w, 1.5, 0.02)),
    // Cordões de casca que descem do peito ao quadril.
    ...[-0.24, -0.06, 0.13, 0.28].map((x, i) => bough([v(x * w * 1.25, 1.6, 0.4 * w), v(x * w, 0.95, 0.42 * w), v(x * w * 0.8, 0.3, 0.33 * w), v(x * w * 1.2, -0.2, 0.26 * w)], 0.045, 0.03, 10, 5 + (i % 2))),
    // As sobrancelhas e o nariz, compridos.
    bough([v(-0.31 * w, 2.36, 0.28 * w), v(-0.15 * w, 2.33, 0.45 * w), v(-0.03, 2.25, 0.47 * w)], 0.07, 0.045, 7, 6), bough([v(0.31 * w, 2.38, 0.28 * w), v(0.15 * w, 2.33, 0.45 * w), v(0.03, 2.25, 0.47 * w)], 0.07, 0.045, 7, 6),
    bough([v(0, 2.28, 0.42 * w), v(0.01, 2.08, 0.55 * w), v(0, 1.95, 0.56 * w)], 0.055, 0.085, 7, 7),
  ]), skin('andante-escura', [
    ...[1, -1].map((s) => new SphereGeometry(0.115 * w, 9, 7).scale(1.2, 0.9, 0.55).translate(s * 0.165 * w, 2.2, 0.37 * w)),
    new SphereGeometry(0.15 * w, 9, 7).scale(1.25, 0.5, 0.5).translate(0, 1.83, 0.42 * w),
  ]));
  const eyes = skin('desperta-olho', [1, -1].map((s) => new SphereGeometry(0.068 * w, 8, 6).scale(1.1, 0.85, 0.6).translate(s * 0.165 * w, 2.2, 0.43 * w)));
  // A barba: fios de musgo que nascem do queixo e das bochechas, os do meio mais compridos.
  const strands = Math.round(9 + 7 * beard);
  trunk.add(eyes, skin('andante-musgo', [
    ...Array.from({ length: strands }, (_, i) => { const k = i / (strands - 1) - 0.5, long = beard * (1.05 - 1.5 * Math.abs(k)) * (0.8 + 0.35 * wild(i + 3)), x = k * 0.62 * w, z = (0.47 - 0.42 * k * k) * w; return bough([v(x, 1.8 + 0.2 * Math.abs(k), z), v(x * 1.08, 1.8 - long * 0.5, z + 0.07), v(x * 0.9 + 0.05 * (wild(i) - 0.5), 1.8 - long, z + 0.02)], 0.05, 0.012, 7, 5); }),
    // E o que cresceu nos ombros.
    ...[1, -1].flatMap((s) => Array.from({ length: 4 }, (_, i) => bough([v(s * (0.36 + 0.12 * i) * w, 1.72 - 0.03 * i, 0.16), v(s * (0.38 + 0.13 * i) * w, 1.5, 0.27 * w), v(s * (0.38 + 0.13 * i) * w, 1.2 - 0.18 * wild(i + s), 0.25 * w)], 0.05, 0.014, 6, 5))),
  ]));
  // A copa sai do alto da cabeça e das costas.
  const twigs = Array.from({ length: many }, (_, i) => { const a = (i / many) * Math.PI * 2 + 0.5, far = (0.55 + 0.35 * wild(i + 11)) * w; return [Math.cos(a) * far, 0.62 + 0.55 * wild(i + 5), Math.sin(a) * far * 0.8 - 0.14] as const; });
  const crown = new Group();
  crown.position.set(0, 2.42, 0.06);
  crown.add(skin('andante-casca', twigs.flatMap(([x, y, z], i) => [bough([v(x * 0.15, -0.12, z * 0.15), v(x * 0.45, y * 0.45, z * 0.5), v(x, y, z)], 0.1 * w, 0.03, 9, 7), bough([v(x * 0.5, y * 0.5, z * 0.6), v(x * 0.75, y * 0.95, z * 0.4), v(x * 0.6, y * 1.35, z * 0.7)], 0.05, 0.018, 7, 5 + (i % 2))])),
    skin(leaf, twigs.flatMap(([x, y, z], i) => [tuft(x, y + 0.04, z, 0.3 * w, i + 60), tuft(x * 0.62, y * 1.32, z * 0.7, 0.25 * w, i + 80)])));
  trunk.add(crown, ...arms);
  arms.forEach((arm, i) => {
    const s = i ? -1 : 1, fore = fores[i]!;
    arm.position.set(s * 0.62 * w, 1.48, 0.03);
    arm.add(skin('andante-casca', [stem([v(0, 0.08), v(s * 0.07, -0.45, 0.02), v(0, -1.02)], [0.19 * w, 0.14 * w, 0.13 * w], 10, 8), bough([v(s * 0.04, -0.3), v(s * 0.26, -0.12, -0.12), v(s * 0.34, 0.2, -0.16)], 0.055, 0.02, 6, 5)]), skin(leaf, [tuft(s * 0.35, 0.24, -0.16, 0.2 * w, i + 40)]), fore);
    fore.position.y = -1;
    fore.add(skin('andante-casca', [
      stem([v(0, 0.08), v(-s * 0.06, -0.5, 0.05), v(0, -0.98)], [0.14 * w, 0.17 * w, 0.11 * w], 10, 8),
      ...([[-0.15, 0.5, 0.1], [-0.03, 0.58, 0.16], [0.1, 0.54, 0.12], [0.2, 0.36, -0.06]] as const).map(([x, y, z]) => bough([v(0, -0.92), v(x * 0.9, -0.94 - y * 0.5, z * 0.8), v(x * 0.8, -0.94 - y, z * 1.9)], 0.06 * w, 0.018, 7, 5)),
    ]), skin('andante-musgo', [0, 1, 2].map((k) => bough([v(-s * 0.04, -0.35 - 0.2 * k, -0.08), v(-s * 0.05, -0.55 - 0.2 * k, -0.16), v(-s * 0.02, -0.8 - 0.2 * k, -0.15)], 0.045, 0.012, 6, 5))));
  });
  // As pernas: raiz torcida até o joelho, outra até o chão, e dedos de raiz que se abrem.
  thighs.forEach((thigh, i) => {
    const s = i ? -1 : 1, shin = shins[i]!, foot = feet[i]!;
    thigh.position.set(s * 0.27 * w, 0, 0);
    thigh.add(skin('andante-casca', [stem([v(-s * 0.04, 0.16), v(s * 0.05, -0.45, 0.04), v(0, -THIGH)], [0.27 * w, 0.21 * w, 0.18 * w], 10, 9), bough([v(-s * 0.1, 0.1, 0.2 * w), v(s * 0.16, -0.4, 0.17 * w), v(-s * 0.04, -THIGH, 0.17 * w)], 0.05, 0.04, 9, 5)]), shin);
    shin.position.y = -THIGH;
    shin.add(skin('andante-casca', [new SphereGeometry(0.2 * w, 9, 7).translate(0, 0, 0.04), stem([v(0, 0.06), v(-s * 0.04, -0.42, -0.03), v(0, -SHIN + 0.04)], [0.18 * w, 0.15 * w, 0.23 * w], 10, 9)]), foot);
    foot.position.y = -SHIN;
    foot.add(skin('andante-casca', [-1.05, -0.45, 0.1, 0.65, 1.25, 2.7, 3.7].map((a, k) => { const long = (k > 4 ? 0.34 : 0.56) * w; return bough([v(0, 0.17, 0), v(Math.sin(a) * long * 0.5, 0.13, Math.cos(a) * long * 0.5), v(Math.sin(a) * long, 0.03, Math.cos(a) * long)], 0.12 * w, 0.03, 7, 6); })));
  });
  // Lascas do lenho partido nas costas: de trás também se vê que aquilo foi uma árvore.
  trunk.add(skin('andante-casca', [0.5, 0.95, 1.35].map((y, i) => new ConeGeometry(0.07 * w, 0.4, 5).rotateX(-0.9).translate((i % 2 ? 0.12 : -0.14) * w, y, -0.42 * w))));

  const at = { ...IDLE }, goal = { ...IDLE }, was = { x: 0, z: 0 };
  let yaw = 0, phase = 0, walk = 0, clock = Math.random() * 9;
  const place = () => {
    const { wake } = at, cycle = phase * Math.PI * 2, breath = 0.018 * Math.sin(clock * 1.1);
    root.rotation.set(at.fall, yaw, 0, 'YXZ');
    // Cada perna vai à frente com a outra atrás; o joelho dobra enquanto o pé está no ar, e o pé fica rente ao chão.
    let low = 0;
    thighs.forEach((thigh, i) => {
      const own = cycle + i * Math.PI, lift = i ? at.lift1 : at.lift0, swing = -0.44 * walk * Math.sin(own) - 1.25 * lift - 0.55 * at.sink, knee = walk * 0.95 * Math.max(0, Math.cos(own)) + 1.45 * lift + 1.1 * at.sink;
      thigh.rotation.set(swing, 0, (i ? -1 : 1) * (0.05 * wake + 0.05 * at.sink));
      shins[i]!.rotation.x = knee;
      feet[i]!.rotation.x = -(swing + knee) * (1 - 0.35 * lift);
      low = Math.max(low, THIGH * Math.cos(swing) + SHIN * Math.cos(swing + knee));
    });
    // Dormindo, os pés estão enterrados: o que se vê é um tronco. O corpo apoia-se sempre na perna mais comprida.
    body.position.y = low - (THIGH + SHIN) + HIP - 0.55 * (1 - wake);
    trunk.rotation.set(at.lean + 0.3 * at.droop + 0.06 * walk + breath, at.twist - 0.1 * walk * Math.sin(cycle), 0.05 * walk * Math.cos(cycle) + 0.05 * at.shake * Math.sin(clock * 46));
    crown.rotation.set(-0.3 * at.lean + 0.2 * at.droop, 0, 0.03 * Math.sin(clock * 1.6));
    arms.forEach((arm, i) => {
      const s = i ? -1 : 1, open = i ? at.open1 : at.open0, reach = i ? at.reach1 : at.reach0, bend = i ? at.bend1 : at.bend0, sway = 0.42 * walk * Math.sin(cycle + i * Math.PI);
      arm.rotation.set(wake * (-reach + sway + 0.25 * at.droop), 0, s * MathUtils.lerp(2.5 + 0.05 * Math.sin(clock * 0.8 + i), open + breath, wake), 'ZXY');
      fores[i]!.rotation.set(wake * (-bend - 0.12 * walk), 0, s * MathUtils.lerp(0.4, 0, wake));
    });
    eyes.visible = wake > 0.4;
  };
  return {
    root,
    reset(f) { Object.assign(at, IDLE); Object.assign(was, { x: f.x, z: f.z }); yaw = f.heading; walk = 0; place(); },
    update(f: Prey, dt, look) {
      if (dt <= 0) return;
      clock += dt;
      const { state, t } = f, moved = Math.min(0.4, Math.hypot(f.x - was.x, f.z - was.z)), rush = state === 'golpe' && f.blow === 2;
      Object.assign(was, { x: f.x, z: f.z });
      walk += ((state === 'anda' || state === 'retorna' || rush ? Math.min(rush ? 1.35 : 1, moved / dt / 1.1) : 0) - walk) * (1 - Math.exp(-dt * 7));
      phase = (phase + moved / (STRIDE * big)) % 1;
      Object.assign(goal, IDLE, { wake: state === 'vigia' || state === 'nasce' ? 0 : 1 });
      let quick = 6;
      const s = f.side > 0 ? 0 : 1, arm = (i: number, open: number, reach: number, bend: number) => { Object.assign(goal, i ? { open1: open, reach1: reach, bend1: bend } : { open0: open, reach0: reach, bend0: bend }); };
      if (state === 'avisa') { arm(0, 1.5, 0.3, 0.9); arm(1, 1.5, 0.3, 0.9); goal.lean = -0.2; }
      else if (state === 'golpe' && f.blow === 1) {
        // Ergue o joelho até o peito, segura, e pisa.
        const down = t > 1.12; goal[s ? 'lift1' : 'lift0'] = down ? 0 : 1; goal.lean = down ? 0.3 : -0.22; goal.sink = down ? 0.25 : 0; arm(s, down ? 0.4 : 1.1, 0, 0.5); arm(1 - s, down ? 0.4 : 1.4, 0, 0.4); quick = down ? (t > 1.6 ? 5 : 30) : 6;
      } else if (rush) {
        // Baixa a cabeça e vem, de braços abertos.
        goal.lean = t < 0.75 ? -0.12 : 0.5; arm(0, 0.95, t < 0.75 ? -0.3 : 0.9, 0.5); arm(1, 0.95, t < 0.75 ? -0.3 : 0.9, 0.5); quick = 8;
      } else if (state === 'golpe') {
        // O braço vai todo para trás, e o tronco traz.
        const hit = t > 0.86, turn = s ? -1 : 1; goal.twist = turn * (hit ? 0.95 : -0.9) * -1; goal.lean = hit ? 0.28 : -0.05; goal.sink = hit ? 0.2 : 0.05; arm(s, hit ? 1.05 : 1.5, hit ? 1.15 : -0.2, hit ? 0.12 : 0.7); arm(1 - s, 0.5, -0.3, 0.6); quick = hit ? (t > 1.3 ? 5 : 22) : 6.5;
      } else if (state === 'aparado') { goal.droop = 1; goal.sink = 0.55; quick = 7; }
      else if (state === 'ferido') { goal.shake = 1; goal.lean = -0.1; quick = 16; }
      else if (state === 'morto') { goal.droop = 0.2; goal.fall = 1.5 * Math.min(1, (t / 1.05) ** 2.3); quick = 18; }
      const ease = 1 - Math.exp(-dt * quick);
      for (const k of Object.keys(at) as (keyof typeof at)[]) at[k] += (goal[k] - at[k]) * (k === 'wake' ? 1 - Math.exp(-dt * 4.2) : ease);
      if (state !== 'vigia' && state !== 'nasce' && state !== 'morto') { const d = (state === 'golpe' ? f.heading : Math.atan2(look.x - f.x, look.z - f.z)) - yaw; yaw += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * 4.5)); }
      place();
    },
  };
}
