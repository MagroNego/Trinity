/** Folhas que se soltam das árvores quando alguém passa por perto. Só efeito visual, por código. */
import { BufferAttribute, BufferGeometry, Euler, InstancedMesh, Matrix4, type Mesh, MeshBasicMaterial, type Object3D, Quaternion, Vector3 } from 'three';
import type { AsciiMaterialDef } from 'glifo3d';
import { LEVEL, type Waterway } from './river';

export const LEAF_MATERIALS: Record<string, AsciiMaterialDef> = {
  // Quatro ou cinco glifos simples: a folha tem uma ou duas células, e o que se lê nela é o caminho.
  'folha-solta': { glyphs: '*o+~\'', color: '#d2b56c', ink: [0.6, 1], variety: 0.3, contour: 0, crease: 0, hold: 0.4 },
};

/** Alcance de quem passa, em metros; folhas por segundo de quem anda; e o que cai sozinho, sem ninguém. */
const NEAR = 4.2, WALKING = 3, IDLE = 0.3;
/** Queda, em metros por segundo, e quanto tempo a folha fica no chão. */
const FALL = 0.42, REST = 5;

export interface Leaves {
  object: InstancedMesh;
  /** Uma vez por quadro, com o lugar de quem passa e a velocidade dele. */
  update(dt: number, x: number, z: number, speed: number): void;
  reset(): void;
}

interface Crown { x: number; y: number; z: number; radius: number }
interface Leaf { life: number; x: number; z: number; from: number; ground: number; wet: boolean; sway: number; turn: number; size: number; phase: number }

/** Uma folha dobrada ao meio, com uns 14 cm: menor, sumiria entre duas células. */
function blade(): BufferGeometry {
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([0, 0, -1, -0.62, 0.22, 0, 0, 0, 1, 0, 0, -1, 0, 0, 1, 0.62, 0.22, 0]), 3));
  g.computeVertexNormals();
  return g;
}

/**
 * `trees`: árvores já no lugar; das que têm malha `folha` caem folhas. `floor` diz a altura do chão num ponto, e
 * na `water` a folha boia e desce com a corrente.
 */
export function fallingLeaves(trees: readonly Object3D[], { count = 40, floor = () => 0, water }: { count?: number; floor?: (x: number, z: number) => number; water?: Pick<Waterway, 'shore' | 'current'> } = {}): Leaves {
  const crowns: Crown[] = [], at = new Vector3();
  for (const tree of trees) {
    tree.updateMatrixWorld(true);
    tree.traverse((o) => {
      const mesh = o as Mesh;
      // Pelo nome da malha original: na engine, o material já foi trocado.
      if (!mesh.isMesh || mesh.name !== 'folha') return;
      mesh.geometry.computeBoundingSphere();
      const { center, radius } = mesh.geometry.boundingSphere!, scale = mesh.matrixWorld.getMaxScaleOnAxis();
      at.copy(center).applyMatrix4(mesh.matrixWorld);
      crowns.push({ x: at.x, y: at.y, z: at.z, radius: radius * scale });
    });
  }
  const object = new InstancedMesh(blade(), Object.assign(new MeshBasicMaterial(), { name: 'folha-solta' }), count);
  object.frustumCulled = false;
  const leaves: Leaf[] = Array.from({ length: count }, () => ({ life: -1, x: 0, z: 0, from: 0, ground: 0, wet: false, sway: 0, turn: 0, size: 0, phase: 0 }));
  const m = new Matrix4(), q = new Quaternion(), e = new Euler(), scale = new Vector3();
  let seed = 1, due = 0;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return (seed >>> 8) / 16777216; };

  /** Balança de um lado para o outro, como um pêndulo; o vento leva um pouco para a direita da tela. */
  const adrift = (l: Leaf, t: number) => {
    const swing = Math.sin(t * 2.3 + l.phase);
    return { swing, x: l.x + Math.cos(l.turn) * swing * l.sway + t * 0.05, z: l.z + Math.sin(l.turn) * swing * l.sway - t * 0.03 };
  };

  function drop(x: number, z: number): void {
    const near = crowns.filter((c) => Math.hypot(c.x - x, c.z - z) < NEAR + c.radius), leaf = leaves.find((l) => l.life < 0);
    if (!near.length || !leaf) return;
    const c = near[Math.floor(random() * near.length)]!;
    // Da metade da copa virada para quem passa: é onde dá para ver.
    const toward = Math.atan2(x - c.x, z - c.z) + (random() - 0.5) * 2.4, far = c.radius * (0.35 + 0.5 * random());
    Object.assign(leaf, { life: 0, x: c.x + Math.sin(toward) * far, z: c.z + Math.cos(toward) * far, from: c.y - c.radius * (0.1 + 0.3 * random()), ground: 0, sway: 0.12 + 0.16 * random(), turn: random() * 6.28, size: 0.072 + 0.024 * random(), phase: random() * 6.28 });
    // O chão que vale é o de onde ela pousa, não o de onde sai: a árvore pode estar na beira de um barranco.
    for (let i = 0; i < 2; i++) {
      const end = adrift(leaf, (leaf.from - leaf.ground) / FALL);
      leaf.wet = water !== undefined && floor(end.x, end.z) === 0 && water.shore(end.x, end.z) < 0;
      leaf.ground = leaf.wet ? LEVEL : floor(end.x, end.z);
    }
  }

  function pose(): void {
    leaves.forEach((l, i) => {
      if (l.life < 0) { object.setMatrixAt(i, m.makeScale(0, 0, 0)); return; }
      const fallTime = (l.from - l.ground) / FALL, t = Math.min(l.life, fallTime), landed = Math.max(0, l.life - fallTime);
      const { swing, x, z } = adrift(l, t);
      const y = Math.max(l.ground + 0.02, l.from - FALL * t + 0.05 * Math.cos(t * 4.6 + l.phase * 2)), flat = landed > 0 ? 0 : 1;
      const size = l.size * Math.min(1, l.life * 3) * Math.max(0, Math.min(1, (REST - landed) * 2));
      q.setFromEuler(e.set(flat * swing * 0.7, l.turn + t * 0.5, flat * Math.cos(t * 2.3 + l.phase) * 0.6));
      object.setMatrixAt(i, m.compose(at.set(x, y, z), q, scale.set(size, size, size)));
      if (landed > REST) l.life = -1;
    });
    object.instanceMatrix.needsUpdate = true;
  }

  function update(dt: number, x: number, z: number, speed: number): void {
    for (const l of leaves) {
      if (l.life < 0) continue;
      l.life += dt;
      const fallTime = (l.from - l.ground) / FALL;
      if (!l.wet || l.life < fallTime) continue;
      const at = adrift(l, fallTime), push = water!.current(at.x, at.z).multiplyScalar(dt);
      if (water!.shore(at.x + push.x, at.z + push.y) < -0.05) { l.x += push.x; l.z += push.y; }
    }
    for (due += dt * (IDLE + WALKING * Math.min(1, speed)); due >= 1; due--) drop(x, z);
    pose();
  }
  function reset(): void {
    for (const l of leaves) l.life = -1;
    seed = 1;
    due = 0;
    pose();
  }
  reset();
  return { object, update, reset };
}
