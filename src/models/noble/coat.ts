/** As abas do casaco: da cintura à barra, abertas na frente, com forro claro por dentro e bordado que acompanha o pano. O corpo as empurra; o andar as leva para trás. */
import { BufferAttribute, BufferGeometry, Matrix4, Mesh, MeshBasicMaterial, type Object3D, type SkinnedMesh, Sphere, Vector3 } from 'three';
import type { P } from './filigree';

const COLS = 52, ROWS = 16, STEP = 1 / 120, TAU = Math.PI * 2;
/** Até onde o pano dá a volta, a partir do meio das costas. O que falta é a abertura da frente. */
const AROUND = 2.78;
/** Metros de pano por radiano: é nesta medida que o bordado é desenhado. */
export const PER_RADIAN = 0.2;
export interface CoatArt { material: string; /** `barra`: x a partir do meio das costas, y a partir da barra para cima. `frente`: x a partir da beira da frente para dentro, y da cintura para baixo; sai dos dois lados. */ from: 'barra' | 'frente'; triangles: readonly P[] }
export interface CoatOptions { cloth: string; lining: string; trim: string; art: readonly CoatArt[]; /** Onde a cintura fica na pose de repouso, já com o corpo afinado. */ waist: readonly [y: number, z: number]; radius: readonly [x: number, z: number]; /** Comprimento do pano em cada ângulo. */ long(a: number): number }
export interface Loose { object: Object3D; update(dt: number): void; reset(): void }

interface Spring { at: number; speed: number }
const pull = (s: Spring, to: number, stiff: number, dt: number) => { s.speed += (stiff * stiff * (to - s.at) - 1.15 * stiff * s.speed) * dt; s.at += s.speed * dt; };

export function coat(root: Object3D, skin: SkinnedMesh, { cloth, lining, trim, art, waist: [waistY, waistZ], radius: [rx, rz], long }: CoatOptions): Loose {
  const bone = (n: string) => root.getObjectByName(n)!, hips = bone('DEF-hips'), rest = skin.skeleton.boneInverses[skin.skeleton.bones.indexOf(hips as never)]!.clone().multiply(skin.bindMatrix);
  const legs = (['L', 'R'] as const).map((s) => ({ bones: [`DEF-thigh${s}`, `DEF-shin${s}`, `DEF-foot${s}`].map(bone), at: [0, 1, 2].map(() => new Vector3()) }));
  const arms = (['L', 'R'] as const).map((s) => ({ bones: [`DEF-forearm${s}`, `DEF-hand${s}`].map(bone), at: [0, 1].map(() => new Vector3()) }));
  const W = COLS + 1, H = ROWS + 1;
  // A última fileira e as duas colunas da ponta são estreitas: é o debrum.
  const angle = Array.from({ length: W }, (_, c) => { const k = c === 0 ? 0 : c === COLS ? 1 : 0.013 + ((c - 1) / (COLS - 2)) * 0.974; return (k * 2 - 1) * AROUND; }), down = Array.from({ length: H }, (_, r) => (r === ROWS ? 1 : (r / (ROWS - 1)) * 0.976));
  const outer = new BufferAttribute(new Float32Array(W * H * 3), 3), inner = new BufferAttribute(new Float32Array(W * H * 3), 3), body: number[] = [], edge: number[] = [], back: number[] = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const a = r * W + c, quad = [a, a + 1, a + W, a + 1, a + W + 1, a + W];
    (r === ROWS - 1 || c === 0 || c === COLS - 1 ? edge : body).push(...quad);
    back.push(a, a + W, a + 1, a + 1, a + W, a + W + 1);
  }
  const ball = new Sphere(new Vector3(0, 0.7, 0), 1.6), named = (name: string) => Object.assign(new MeshBasicMaterial(), { name });
  const front = new BufferGeometry().setAttribute('position', outer).setIndex([...body, ...edge]);
  front.addGroup(0, body.length, 0); front.addGroup(body.length, edge.length, 1);
  const behind = new BufferGeometry().setAttribute('position', inner).setIndex(back);
  front.boundingSphere = behind.boundingSphere = ball;
  const object = new Mesh(front, [named(cloth), named(trim)]), inside = new Mesh(behind, named(lining));
  root.add(object, inside);
  // O bordado: cada ponto guarda em que quadradinho do pano está.
  const spotOf = (a: number, t: number) => { let c = 0, r = 0; while (c < COLS - 1 && angle[c + 1]! < a) c++; while (r < ROWS - 1 && down[r + 1]! < t) r++; const clamp = (k: number) => Math.min(1, Math.max(0, k)); return { c, r, u: clamp((a - angle[c]!) / (angle[c + 1]! - angle[c]!)), v: clamp((t - down[r]!) / (down[r + 1]! - down[r]!)) }; };
  const patches = art.map(({ material, from, triangles }) => {
    const sides = from === 'frente' ? [1, -1] : [1], spots = sides.flatMap((s) => triangles.map(([x, y]) => { const a = from === 'frente' ? s * (AROUND - x / PER_RADIAN) : x / PER_RADIAN, l = long(a); return spotOf(a, from === 'frente' ? y / l : 1 - y / l); }));
    const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(spots.length * 3), 3)).setAttribute('normal', new BufferAttribute(new Float32Array(spots.length * 3), 3));
    g.boundingSphere = ball;
    root.add(new Mesh(g, named(material)));
    return { g, spots };
  });

  const rows = down.map((): { yaw: Spring; trail: Spring; side: Spring; sway: Spring } => ({ yaw: { at: 0, speed: 0 }, trail: { at: 0, speed: 0 }, side: { at: 0, speed: 0 }, sway: { at: 0, speed: 0 } }));
  const last = new Vector3(), now = new Vector3(), v = new Vector3(), n = new Vector3(), back4 = new Matrix4(), hip = new Matrix4(), top = new Vector3(), corner = new Vector3();
  let yaw = 0, time = 0, pace = 0;
  const heading = () => { v.set(0, 0, 1).transformDirection(root.matrixWorld); return Math.atan2(v.x, v.z); };
  /** Cada fileira da frente é empurrada por igual pela perna: a conta usa a perna na altura dela. */
  const shove = (px: number, pz: number, y: number, limbs: typeof legs, r: number): readonly [number, number] => {
    for (const { at } of limbs) for (let i = 0; i + 1 < at.length; i++) {
      const a = at[i]!, b = at[i + 1]!;
      if (y > Math.max(a.y, b.y) + 0.02 || y < Math.min(a.y, b.y) - 0.02) continue;
      const k = Math.min(1, Math.max(0, (a.y - y) / (a.y - b.y || 1))), lx = a.x + (b.x - a.x) * k, lz = a.z + (b.z - a.z) * k, dx = px - lx, dz = pz - lz, d = Math.hypot(dx, dz);
      if (d >= r) continue;
      // Para fora do corpo, e não para dentro das pernas.
      const ox = px - top.x, oz = pz - top.z, ol = Math.hypot(ox, oz) || 1, need = r - d;
      px += (ox / ol) * need * 1.15; pz += (oz / ol) * need * 1.15;
    }
    return [px, pz];
  };
  function shape(): void {
    back4.copy(root.matrixWorld).invert();
    hip.multiplyMatrices(back4, hips.matrixWorld).multiply(rest);
    top.set(0, waistY, waistZ).applyMatrix4(hip);
    for (const l of [...legs, ...arms]) l.bones.forEach((b, i) => root.worldToLocal(l.at[i]!.setFromMatrixPosition(b.matrixWorld)));
    const open = Math.min(1, pace / 4);
    for (let r = 0; r < H; r++) {
      const t = down[r]!, s = rows[r]!, turn = Math.max(-0.7, Math.min(0.7, s.yaw.at - yaw)), cos = Math.cos(turn), sin = Math.sin(turn);
      for (let c = 0; c < W; c++) {
        const a0 = angle[c]!, l = long(a0), face = Math.max(0, (Math.abs(a0) - 1.5) / 1.28);
        // Andando, as beiras da frente abrem para os lados e mostram o forro.
        const a = a0 * (1 - (0.06 + 0.2 * open) * face * t), pleat = 0.016 * t ** 0.8 * Math.cos(a0 * 8.4) + 0.01 * open * t * Math.sin(time * 6.4 - t * 5 + a0 * 2), flap = open * t ** 1.4 * (0.055 * Math.sin(time * 9.5 - t * 6.5 + a0 * 1.7) + 0.03 * Math.sin(time * 15.3 - t * 9 - a0 * 3.1));
        const wide = 0.055 * t ** 0.9 + 0.09 * t * (0.35 + 0.65 * Math.abs(Math.sin(a0))), x = Math.sin(a) * (rx + wide + pleat), z = -Math.cos(a) * (rz + (a0 * a0 < 2.4 ? 0.1 : 0.045) * t + pleat) - s.trail.at * (1 - 0.55 * face);
        let px = top.x + x * cos + z * sin + s.side.at + (s.sway.at + 0.5 * flap) * t, pz = top.z + z * cos - x * sin - flap, y = top.y - t * l + Math.abs(s.trail.at) * 0.32 * (0.4 + 0.6 * t) + 0.7 * flap;
        [px, pz] = shove(px, pz, y, legs, 0.088 + 0.012 * t);
        if (y < 0.03) { pz -= (0.03 - y) * 0.8; y = 0.03; }
        outer.setXYZ(r * W + c, px, y, pz);
      }
    }
    front.computeVertexNormals();
    outer.needsUpdate = true;
    const normal = front.getAttribute('normal');
    for (let i = 0; i < W * H; i++) { n.fromBufferAttribute(normal, i); inner.setXYZ(i, outer.getX(i) - n.x * 0.013, outer.getY(i) - n.y * 0.013, outer.getZ(i) - n.z * 0.013); }
    inner.needsUpdate = true;
    behind.computeVertexNormals();
    for (const { g, spots } of patches) {
      const p = g.getAttribute('position'), q = g.getAttribute('normal');
      spots.forEach(({ c, r, u, v: w }, i) => {
        v.set(0, 0, 0); n.set(0, 0, 0);
        for (const [dc, dr, k] of [[0, 0, (1 - u) * (1 - w)], [1, 0, u * (1 - w)], [0, 1, (1 - u) * w], [1, 1, u * w]] as const) { const at = (r + dr) * W + c + dc; v.addScaledVector(corner.fromBufferAttribute(outer, at), k); n.addScaledVector(corner.fromBufferAttribute(normal, at), k); }
        n.normalize();
        p.setXYZ(i, v.x + n.x * 0.007, v.y + n.y * 0.007, v.z + n.z * 0.007);
        q.setXYZ(i, n.x, n.y, n.z);
      });
      p.needsUpdate = q.needsUpdate = true;
    }
  }
  function reset(): void {
    root.updateWorldMatrix(true, true);
    last.setFromMatrixPosition(root.matrixWorld);
    yaw = heading(); time = pace = 0;
    for (const s of rows) { s.yaw = { at: yaw, speed: 0 }; s.trail = { at: 0, speed: 0 }; s.side = { at: 0, speed: 0 }; s.sway = { at: 0, speed: 0 }; }
    shape();
  }
  function update(dt: number): void {
    root.updateWorldMatrix(true, true);
    now.setFromMatrixPosition(root.matrixWorld);
    if (now.distanceTo(last) > 0.8 * Math.max(1, root.scale.y)) { reset(); return; }
    const facing = heading();
    yaw += facing - yaw - TAU * Math.round((facing - yaw) / TAU);
    const speed = dt > 0 ? now.distanceTo(last) / dt : 0, raw = dt > 0 ? ((now.x - last.x) * Math.sin(yaw) + (now.z - last.z) * Math.cos(yaw)) / dt / root.scale.y : 0, along = 2.1 * Math.tanh(raw / 2.1);
    last.copy(now);
    time += dt;
    pace += (speed - pace) * Math.min(1, dt * 7);
    // O quadril balança de um lado para o outro a cada passo, e o pano o segue atrasado.
    const swing = (legs[0]!.at[1]!.z - legs[1]!.at[1]!.z) * 0.12, steps = Math.ceil(dt / STEP - 1e-6), h = dt / steps;
    for (let i = 0; i < steps; i++) rows.forEach((s, r) => {
      const t = down[r]!, stiff = 25 - 16 * t;
      pull(s.yaw, yaw, stiff, h);
      pull(s.trail, 0.21 * t ** 1.35 * along + 0.012 * t * Math.sin(time * 1.1), stiff, h);
      pull(s.side, -0.035 * t * s.yaw.speed * Math.abs(along), stiff, h);
      pull(s.sway, swing, stiff, h);
    });
    shape();
  }
  reset();
  return { object, update, reset };
}
