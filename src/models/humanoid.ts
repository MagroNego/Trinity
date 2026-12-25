/** O que o jogo precisa saber sobre o esqueleto de `assets/models/humanoide.glb`. */
import { type Object3D, Vector3 } from 'three';
import type { LegBones } from 'glifo3d';

const leg = (side: 'L' | 'R'): LegBones => ({ thigh: `DEF-thigh${side}`, shin: `DEF-shin${side}`, foot: `DEF-foot${side}`, toe: `DEF-toe${side}` });
/** Nomes dos ossos, já sem os pontos que o GLTFLoader remove. */
export const HUMANOID_LEGS = [leg('L'), leg('R')] as const;

/** Quem antecipa a curva. */
export const HUMANOID_TORSO = { spine: 'DEF-spine001', head: 'DEF-head' } as const;

/** Osso de onde o braço esquerdo levanta no clipe `Idle_Torch_Loop`. */
export const TORCH_ARM = 'DEF-shoulderL';

/** Medidos na pose do clipe, no espaço do osso da mão: o meio dos dedos fechados e a direção do cabo. */
const GRIP = new Vector3(0.041, 0.114, 0.002), HANDLE = new Vector3(0.187, 0.234, 0.954).normalize();

/** Põe um objeto na mão esquerda: a origem dele nos dedos, o +y ao longo do cabo. */
export function holdInHand(humanoid: Object3D, object: Object3D): void {
  object.position.copy(GRIP);
  object.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), HANDLE);
  humanoid.getObjectByName('DEF-handL')!.add(object);
}
