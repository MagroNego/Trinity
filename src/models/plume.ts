/** Penacho ou cabelo comprido: um fio de pontos com peso, preso na cabeça, que cai para trás e atrasa em relação ao corpo. */
import { BufferAttribute, BufferGeometry, Matrix4, Mesh, MeshBasicMaterial, type Object3D, type SkinnedMesh, Sphere, Vector3 } from 'three';

const POINTS = 11, AROUND = 8, STEP = 1 / 120;

export interface Plume {
  object: Mesh;
  /** Uma vez por quadro, depois de animar o corpo. */
  update(dt: number): void;
  /** Penacho em repouso, onde a cabeça está. Use depois de teletransportar. */
  reset(): void;
}

export interface PlumeOptions {
  /** Um material, ou vários da base à ponta. */
  material: string | readonly string[];
  /** Pontos na pose de repouso do modelo, da base à ponta, em metros. */
  points: readonly Vector3[];
  /** Grossura ao longo dele, de 0 (base) a 1 (ponta). */
  radius: (along: number) => number;
  /** Largura de lado a lado em relação à grossura. Menos que 1 é uma crista; mais que 1, uma cabeleira. */
  wide?: number;
}

export function plume(root: Object3D, skin: SkinnedMesh, { material, points: rest, radius, wide = 0.62 }: PlumeOptions): Plume {
  const head = root.getObjectByName('DEF-head')!, toBone = skin.skeleton.boneInverses[skin.skeleton.bones.indexOf(head as never)]!.clone().multiply(skin.bindMatrix);
  const at = (k: number) => { const f = k * (rest.length - 1), i = Math.min(rest.length - 2, Math.floor(f)); return rest[i]!.clone().lerp(rest[i + 1]!, f - i); };
  const home = Array.from({ length: POINTS }, (_, i) => at(i / (POINTS - 1)).applyMatrix4(toBone)), goal = home.map(() => new Vector3());
  const now = home.map(() => new Vector3()), speed = home.map(() => new Vector3());

  const position = new BufferAttribute(new Float32Array(POINTS * AROUND * 3), 3), index: number[] = [];
  for (let i = 0; i + 1 < POINTS; i++) for (let k = 0; k < AROUND; k++) {
    const a = i * AROUND + k, b = i * AROUND + ((k + 1) % AROUND);
    index.push(a, b, a + AROUND, b, b + AROUND, a + AROUND);
  }
  const geometry = new BufferGeometry().setAttribute('position', position).setIndex(index);
  geometry.boundingSphere = new Sphere(new Vector3(0, 1.8, 0), 1.6);
  const names = [material].flat(), ends = names.map((_, i) => Math.round(((i + 1) / names.length) * (POINTS - 1)) * AROUND * 6);
  ends.forEach((end, i) => geometry.addGroup(ends[i - 1] ?? 0, end - (ends[i - 1] ?? 0), i));
  const object = new Mesh(geometry, names.map((name) => Object.assign(new MeshBasicMaterial(), { name })));
  root.add(object);

  const place = () => { root.updateWorldMatrix(true, true); home.forEach((h, i) => goal[i]!.copy(h).applyMatrix4(head.matrixWorld)); };
  const back = new Matrix4(), way = new Vector3(), side = new Vector3(), over = new Vector3(), v = new Vector3(), was = new Vector3();
  function shape(): void {
    back.copy(root.matrixWorld).invert();
    const p = now.map((n) => v.copy(n).applyMatrix4(back).clone());
    p.forEach((c, i) => {
      way.subVectors(p[Math.min(POINTS - 1, i + 1)]!, p[Math.max(0, i - 1)]!).normalize();
      side.set(1, 0, 0).addScaledVector(way, -way.x).normalize();
      over.crossVectors(way, side);
      const r = radius(i / (POINTS - 1));
      for (let k = 0; k < AROUND; k++) {
        const a = (k / AROUND) * Math.PI * 2;
        v.copy(c).addScaledVector(side, Math.cos(a) * r * wide).addScaledVector(over, Math.sin(a) * r);
        position.setXYZ(i * AROUND + k, v.x, v.y, v.z);
      }
    });
    position.needsUpdate = true;
    geometry.computeVertexNormals();
  }
  function reset(): void {
    place();
    goal.forEach((g, i) => { now[i]!.copy(g); speed[i]!.set(0, 0, 0); });
    was.copy(goal[0]!);
    shape();
  }
  function update(dt: number): void {
    const from = goal.map((g) => g.clone());
    place();
    if (goal[0]!.distanceTo(was) > 0.8 * Math.max(1, root.scale.y)) { reset(); return; }
    was.copy(goal[0]!);
    const n = Math.max(1, Math.ceil(dt / STEP - 1e-6)), h = dt / n;
    for (let s = 1; s <= n; s++) for (let i = 0; i < POINTS; i++) {
      const t = i / (POINTS - 1), g = v.lerpVectors(from[i]!, goal[i]!, s / n);
      if (i < 2) { now[i]!.copy(g); continue; } // a base é presa no elmo
      const stiff = 24 - 15 * t;
      speed[i]!.addScaledVector(g.sub(now[i]!), stiff * stiff * h).multiplyScalar(Math.max(0, 1 - 0.95 * stiff * h));
      now[i]!.addScaledVector(speed[i]!, h);
      // Nenhum pedaço estica: cada ponto fica à distância certa do anterior.
      const long = home[i]!.distanceTo(home[i - 1]!) * root.scale.y;
      way.subVectors(now[i]!, now[i - 1]!);
      now[i]!.copy(now[i - 1]!).addScaledVector(way, long / Math.max(1e-6, way.length()));
    }
    shape();
  }
  reset();
  return { object, update, reset };
}
