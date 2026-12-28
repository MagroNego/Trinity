/**
 * Uma volta só pela cena: põe em dia o lugar de cada objeto no mundo e já separa o que está à vista. O Three.js pede uma volta para cada coisa, e numa
 * cena de milhares de objetos a volta pesa mais que o trabalho.
 *
 * O que está escondido na raiz da cena fica como está e entra em dia no quadro em que aparecer: é um terço de tudo, como os inimigos que ainda não
 * nasceram. Quem precisa do lugar de algo escondido pede com `updateWorldMatrix`.
 */
import { AttachedBindMode, type Mesh, Object3D, type Scene, SkinnedMesh } from 'three';

const PLAIN = Object3D.prototype.updateMatrixWorld, SKINNED = SkinnedMesh.prototype.updateMatrixWorld;

function visit(o: Object3D, seen: boolean, found: Object3D[]): void {
  const own = o.updateMatrixWorld, shown = seen && o.visible;
  if (own !== PLAIN && own !== SKINNED) {
    // Quem tem conta própria, como uma câmera, faz a dela, com os filhos.
    o.updateMatrixWorld(true);
    if (shown) o.traverseVisible((c) => keep(c, found));
    return;
  }
  if (o.matrixAutoUpdate) o.updateMatrix();
  if (o.matrixWorldAutoUpdate) {
    o.matrixWorld.multiplyMatrices(o.parent!.matrixWorld, o.matrix);
    if (own === SKINNED) { const s = o as SkinnedMesh; s.bindMatrixInverse.copy(s.bindMode === AttachedBindMode ? s.matrixWorld : s.bindMatrix).invert(); }
  }
  o.matrixWorldNeedsUpdate = false;
  if (shown) keep(o, found);
  const { children } = o;
  for (let i = 0; i < children.length; i++) visit(children[i]!, shown, found);
}
function keep(o: Object3D, found: Object3D[]): void {
  const k = o as Object3D & { isLight?: boolean; isLooseGlyphs?: boolean };
  if (k.isLight || (o as Mesh).material || k.isLooseGlyphs) found.push(o);
}

/** Enche `found` com as luzes e o que se desenha, na ordem da cena, só do que está à vista. */
export function walk(scene: Scene, found: Object3D[]): void {
  found.length = 0;
  if (scene.matrixAutoUpdate) scene.updateMatrix();
  scene.matrixWorld.copy(scene.matrix);
  const { children } = scene;
  for (let i = 0; i < children.length; i++) if (children[i]!.visible) visit(children[i]!, scene.visible, found);
}
