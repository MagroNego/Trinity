import { type Object3D, Quaternion, Vector3 } from 'three';

const a = new Vector3(), b = new Vector3(), c = new Vector3();
const ab = new Vector3(), bc = new Vector3(), ac = new Vector3(), at = new Vector3(), axis = new Vector3();
const turn = new Quaternion(), world = new Quaternion(), parent = new Quaternion(), tipWorld = new Quaternion();

/** Quanto a perna estica no máximo. Abaixo de 1 para o joelho não travar reto. */
export const MAX_REACH = 0.995;

/** Aplica uma rotação de mundo a um osso, mantendo a posição dele. */
export function rotateWorld(bone: Object3D, rotation: Quaternion): void {
  bone.getWorldQuaternion(world).premultiply(rotation);
  bone.parent!.getWorldQuaternion(parent).invert();
  bone.quaternion.copy(parent.multiply(world));
  bone.updateWorldMatrix(false, true);
}

/**
 * Leva a ponta (tornozelo) até o alvo girando coxa e canela. O joelho continua dobrando no plano
 * em que a animação já dobrava. A orientação do pé no mundo é mantida.
 *
 * `hinge` aponta para a esquerda do corpo: é o eixo do joelho quando a perna está reta demais para
 * a animação dizer, e impede que ele dobre para trás.
 * Alvo longe demais estica a perna até 99,5% e devolve o quanto faltou.
 */
export function solveTwoBone(upper: Object3D, lower: Object3D, tip: Object3D, target: Vector3, hinge: Vector3): number {
  upper.getWorldPosition(a);
  lower.getWorldPosition(b);
  tip.getWorldPosition(c);
  tip.getWorldQuaternion(tipWorld);
  ab.subVectors(b, a);
  bc.subVectors(c, b);
  at.subVectors(target, a);
  const upperLength = ab.length(), lowerLength = bc.length(), wanted = at.length();
  const reach = Math.min(wanted, (upperLength + lowerLength) * MAX_REACH);

  // Joelho: muda a dobra até a distância entre quadril e tornozelo bater.
  axis.crossVectors(ab, bc).divideScalar(upperLength * lowerLength);
  const sine = axis.dot(hinge) < 0 ? -axis.length() : axis.length();
  const now = Math.atan2(sine, ab.dot(bc) / (upperLength * lowerLength));
  if (sine < 0.05) axis.copy(hinge).addScaledVector(ab, -ab.dot(hinge) / ab.lengthSq());
  const cosine = (reach * reach - upperLength * upperLength - lowerLength * lowerLength) / (2 * upperLength * lowerLength);
  const next = Math.acos(Math.min(1, Math.max(-1, cosine)));
  rotateWorld(lower, turn.setFromAxisAngle(axis.normalize(), next - now));

  // Quadril: aponta a perna inteira para o alvo.
  ac.subVectors(tip.getWorldPosition(c), a);
  rotateWorld(upper, turn.setFromUnitVectors(ac.normalize(), at.normalize()));

  tip.parent!.getWorldQuaternion(parent).invert();
  tip.quaternion.copy(parent.multiply(tipWorld));
  tip.updateWorldMatrix(false, true);
  return wanted - reach;
}
