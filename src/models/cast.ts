/** O elenco: todos são o mesmo humanoide com outra roupa, outra arma, outro tamanho e os seus golpes. */
import type { AnimationClip, Object3D, PointLight, Vector3 } from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { BRUTE, FALLEN_MATERIALS, type FallenKind, fallenMoves, type FallenMoves, fallenOutfit, fallenWeapon } from './fallen';
import { guardCarry, GUARD_MATERIALS, guardOutfit, guardWeapon } from './guardians';
import { lantern, type Lantern, LANTERN_MATERIALS } from './lantern';
import { arm, type Tow, tow } from './moves';
import { REAPER } from './reaper';
import { type Scythe, scythe, SCYTHE_MATERIALS, SCYTHE_TOW, type ScytheMoves, scytheMoves } from './scythe';
import { dress, type Dressed } from './tailor';
import { GIANT, iceAxe, VALKYRIE, type ValkyrieMoves, valkyrieMoves } from './valkyrie';

export interface Model { scene: Object3D; animations: readonly AnimationClip[] }
export interface Weapon { object: Object3D; light: PointLight; heel: Vector3; tip: Vector3 }
export interface Actor<M> { root: Object3D; dressed: Dressed; weapon: Weapon | null; moves: M }

export const CAST_MATERIALS: Record<string, AsciiMaterialDef> = { ...REAPER.materials, ...SCYTHE_MATERIALS, ...LANTERN_MATERIALS, ...VALKYRIE.materials, ...FALLEN_MATERIALS, ...GUARD_MATERIALS };

export function clipOf(model: Model, name: string): AnimationClip {
  const c = model.animations.find((a) => a.name === name);
  if (!c) throw new Error(`O modelo não tem a animação "${name}"`);
  return c;
}
const base = (model: Model) => ({ root: clone(model.scene), idle: clipOf(model, 'Idle_Loop'), fist: clipOf(model, 'Idle_Torch_Loop') });

/** O ceifador, com a foice na mão direita e a lanterna, apagada até alguém a mostrar, na esquerda. */
export function reaper(model: Model): Actor<ScytheMoves> & { weapon: Scythe; lantern: Lantern; /** A foice arrastada, para correr. */ tow: Tow } {
  const { root, idle, fist } = base(model), moves = scytheMoves(root, idle, fist), dressed = dress(root, REAPER), weapon = scythe();
  arm(root, weapon.object);
  const light = lantern(root);
  light.object.visible = false;
  return { root, dressed, moves, weapon, lantern: light, tow: tow(root, SCYTHE_TOW) };
}

/** A valquíria, já no tamanho dela. */
export function valkyrie(model: Model): Actor<ValkyrieMoves> & { weapon: Weapon } {
  const { root, idle, fist } = base(model), moves = valkyrieMoves(root, idle, fist), dressed = dress(root, VALKYRIE), weapon = iceAxe();
  arm(root, weapon.object);
  root.scale.setScalar(GIANT);
  return { root, dressed, moves, weapon };
}

/** Um guardião da torre. As cores são as de `guardPaint(id)`: quem o mostra pinta os materiais antes. */
export function guardian(model: Model, id: string, size: number, color: string): Actor<ValkyrieMoves> & { weapon: Weapon } {
  const { root, idle, fist } = base(model), moves = valkyrieMoves(root, idle, fist, guardCarry(id)), dressed = dress(root, guardOutfit(id)), weapon = guardWeapon(id, color);
  arm(root, weapon.object);
  root.scale.setScalar(GIANT * size);
  return { root, dressed, moves, weapon };
}

/** Uma fábrica de caídos de um tipo: a roupa é costurada uma vez, e cada chamada devolve mais um igual. */
export function fallen(model: Model, kind: FallenKind): () => Actor<FallenMoves> {
  const { root, idle, fist } = base(model), moves = fallenMoves(kind, root, idle, fist, clipOf(model, 'Sword_Attack')), dressed = dress(root, fallenOutfit(kind));
  arm(root, fallenWeapon(kind));
  if (kind === 'bruto') root.scale.setScalar(BRUTE);
  return () => ({ root: clone(root), dressed, weapon: null, moves });
}
