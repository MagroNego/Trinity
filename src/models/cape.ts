/** Capa do personagem: um pano por código, que segue o corpo com atraso em vez de simular tecido de verdade. */
import { BufferAttribute, BufferGeometry, Matrix4, Mesh, MeshBasicMaterial, type Object3D, type SkinnedMesh, Sphere, Vector3 } from 'three';

const ROWS = 11, COLUMNS = 26;
/** Medidas de cada fileira na pose de repouso, do pescoço à barra. `arc` é até onde ela dá a volta no corpo. */
const profile = Array.from({ length: ROWS + 1 }, (_, i) => {
  // A última fileira é estreita: é a barra, de outra cor.
  const t = i === ROWS ? 1 : (i / (ROWS - 1)) * 0.94, over = Math.min(1, t / 0.13);
  return {
    t, y: 1.555 - 0.065 * over - 0.9 * Math.max(0, t - 0.13), back: 0.1 + 0.095 * over - 0.02 * t,
    half: 0.105 + 0.135 * Math.sqrt(over) + 0.1 * t, deep: 0.17 - 0.04 * t, arc: 2.1 - 0.7 * over - 0.05 * t,
  };
});
/** O que empurra o pano: raio e ossos, de cima para baixo. */
const LIMBS = (['L', 'R'] as const).flatMap((s) => [
  { radius: 0.085, bones: [`DEF-thigh${s}`, `DEF-shin${s}`, `DEF-foot${s}`] },
  { radius: 0.06, bones: [`DEF-upper_arm${s}`, `DEF-forearm${s}`, `DEF-hand${s}`] },
]);
/** A coluna, de baixo para cima: as fileiras do alto acompanham as costas. */
const SPINE = ['DEF-hips', 'DEF-spine001', 'DEF-spine002', 'DEF-spine003'];
const TAU = Math.PI * 2, STEP = 1 / 120;

interface Spring { at: number; speed: number }
const pull = (s: Spring, to: number, stiff: number, dt: number) => {
  s.speed += (stiff * stiff * (to - s.at) - 1.1 * stiff * s.speed) * dt;
  s.at += s.speed * dt;
};

export interface Cape {
  object: Mesh;
  /** Uma vez por quadro, depois de animar o corpo. */
  update(dt: number): void;
  /** Pano em repouso, onde o corpo está. Use depois de teletransportar. */
  reset(): void;
}

/** `skin` é a malha do corpo: dela saem os ossos e a pose de repouso. */
export function cape(root: Object3D, skin: SkinnedMesh): Cape {
  const bone = (name: string) => root.getObjectByName(name)!;
  const spine = SPINE.map((name) => {
    const b = bone(name), rest = skin.skeleton.boneInverses[skin.skeleton.bones.indexOf(b as never)]!.clone().multiply(skin.bindMatrix);
    return { bone: b, rest, y: new Vector3().setFromMatrixPosition(rest.clone().invert()).y, now: new Matrix4() };
  });
  // Da cintura para baixo o pano pende: usa o apoio da cintura.
  const support = profile.map((p) => {
    const y = Math.max(1.02, p.y), i = Math.max(0, Math.min(spine.length - 2, spine.findIndex((s) => s.y > y) - 1 + (spine.at(-1)!.y <= y ? spine.length : 0))), a = spine[i]!, b = spine[i + 1]!;
    return { a, b, k: Math.min(1, Math.max(0, (y - a.y) / (b.y - a.y))), rest: new Vector3(0, y, -p.back), at: new Vector3() };
  });
  const limbs = LIMBS.map((l) => ({ radius: l.radius, bones: l.bones.map(bone), at: l.bones.map(() => new Vector3()) }));

  const width = COLUMNS + 1, position = new BufferAttribute(new Float32Array((ROWS + 1) * width * 3), 3), index: number[] = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLUMNS; c++) {
    const a = r * width + c;
    index.push(a, a + width, a + 1, a + 1, a + width, a + width + 1);
  }
  const geometry = new BufferGeometry().setAttribute('position', position).setIndex(index), trim = COLUMNS * 6;
  geometry.addGroup(0, index.length - trim, 0);
  geometry.addGroup(index.length - trim, trim, 1);
  geometry.boundingSphere = new Sphere(new Vector3(0, 1, 0), 1.3);
  const object = new Mesh(geometry, ['capa', 'barra'].map((name) => Object.assign(new MeshBasicMaterial(), { name })));
  object.name = 'capa';
  root.add(object);

  const rows = profile.map(() => ({ yaw: { at: 0, speed: 0 }, trail: { at: 0, speed: 0 }, side: { at: 0, speed: 0 } }));
  const last = new Vector3(), now = new Vector3(), v = new Vector3(), toLocal = new Matrix4();
  let yaw = 0, time = 0, walking = 0;
  const heading = () => { v.set(0, 0, 1).transformDirection(root.matrixWorld); return Math.atan2(v.x, v.z); };

  function shape(): void {
    toLocal.copy(root.matrixWorld).invert();
    for (const s of spine) s.now.multiplyMatrices(toLocal, s.bone.matrixWorld).multiply(s.rest);
    support.forEach(({ a, b, k, rest, at }, r) => {
      at.copy(rest).applyMatrix4(a.now).lerp(v.copy(rest).applyMatrix4(b.now), k);
      // Pende do ponto mais saliente das costas: daí para baixo não volta para a frente.
      if (r) at.z = Math.min(at.z, support[r - 1]!.at.z);
    });
    for (const l of limbs) l.bones.forEach((b, i) => root.worldToLocal(l.at[i]!.setFromMatrixPosition(b.matrixWorld)));
    profile.forEach((p, r) => {
      const s = rows[r]!, turn = Math.min(0.75, Math.max(-0.75, s.yaw.at - yaw)), cos = Math.cos(turn), sin = Math.sin(turn), base = support[r]!.at, drop = base.y - support[r]!.rest.y;
      const lift = Math.abs(s.trail.at) * 0.35; // o que vai para trás também sobe um pouco
      for (let c = 0; c < width; c++) {
        const a = (c / COLUMNS - 0.5) * 2 * p.arc, fold = p.t ** 0.7 * (0.04 * Math.cos(a * 6.5) + (0.004 + 0.012 * walking) * Math.sin(time * 5 - p.t * 5 + a * 2));
        const x = Math.sin(a) * (p.half + fold), z = (1 - Math.cos(a)) * p.deep - s.trail.at - fold, y = p.y + drop + lift;
        const px = base.x + x * cos + z * sin + s.side.at;
        let pz = base.z + z * cos - x * sin;
        // Perna ou braço que vem para trás empurra o pano, em vez de furar.
        if (Math.abs(a) < 1.45) for (const { at, radius } of limbs) for (let i = 0; i < 2; i++) {
          const top = at[i]!, low = at[i + 1]!;
          if (y > Math.max(top.y, low.y) || y < Math.min(top.y, low.y)) continue;
          const k = (top.y - y) / (top.y - low.y || 1), away = (px - (top.x + (low.x - top.x) * k)) / (radius * 2.2);
          if (Math.abs(away) < 1) pz = Math.min(pz, top.z + (low.z - top.z) * k - radius * (1.15 - away * away * 0.9));
        }
        position.setXYZ(r * width + c, px, y, pz);
      }
    });
    position.needsUpdate = true;
    geometry.computeVertexNormals();
  }

  function reset(): void {
    root.updateWorldMatrix(true, true);
    last.setFromMatrixPosition(root.matrixWorld);
    yaw = heading();
    time = walking = 0;
    for (const s of rows) { s.yaw = { at: yaw, speed: 0 }; s.trail = { at: 0, speed: 0 }; s.side = { at: 0, speed: 0 }; }
    shape();
  }

  function update(dt: number): void {
    root.updateWorldMatrix(true, true);
    now.setFromMatrixPosition(root.matrixWorld);
    if (now.distanceTo(last) > 0.8) { reset(); return; }
    const facing = heading();
    yaw += facing - yaw - TAU * Math.round((facing - yaw) / TAU); // sem saltar de volta ao dar a volta
    const speed = dt > 0 ? now.distanceTo(last) / dt : 0, along = dt > 0 ? ((now.x - last.x) * Math.sin(yaw) + (now.z - last.z) * Math.cos(yaw)) / dt : 0;
    last.copy(now);
    time += dt;
    walking += (Math.min(1, speed) - walking) * Math.min(1, dt * 6);
    const n = Math.ceil(dt / STEP - 1e-6), h = dt / n;
    for (let i = 0; i < n; i++) rows.forEach((s, r) => {
      const { t } = profile[r]!, stiff = 26 - 18 * t; // embaixo o pano é mais lento
      pull(s.yaw, yaw, stiff, h);
      pull(s.trail, 0.2 * t ** 1.3 * along, stiff, h);
      // Na curva a barra é jogada para fora.
      pull(s.side, -0.035 * t * s.yaw.speed * Math.abs(along), stiff, h);
    });
    shape();
  }
  reset();
  return { object, update, reset };
}
