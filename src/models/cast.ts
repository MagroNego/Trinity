/** O elenco: todos são o mesmo humanoide com outra roupa, outra arma, outro tamanho e os seus golpes. */
import { type AnimationClip, type Object3D, type PointLight, Vector3 } from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { BRUTE, FALLEN_MATERIALS, type FallenKind, fallenMoves, type FallenMoves, fallenOutfit, fallenWeapon } from './fallen';
import { guardCarry, GUARD_MATERIALS, guardOutfit, guardWeapon } from './guardians';
import { lantern, type Lantern, LANTERN_MATERIALS } from './lantern';
import { arm, type Tow, tow } from './moves';
import { REAPER, wearReaper } from './reaper';
import { type Scythe, scythe, SCYTHE_MATERIALS, SCYTHE_TOW, type ScytheMoves, scytheMoves } from './scythe';
import { dress, type Dressed, type Outfit } from './tailor';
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

/** As proporções dele: `atual` é a de sempre; `esbelto` é mais alto, com o corpo fino, a cabeça menor e a capa estreita. */
export type Build = 'atual' | 'esbelto';
const TALL = 1.05, LEGS = 1.24;
const SLENDER: Outfit = { ...REAPER, wear: wearReaper(0.34), slim: { torso: 0.72, limb: 0.76, head: 0.9, legs: LEGS }, cape: { ...REAPER.cape!, length: 1.56, width: 1.05, narrow: 0.68, away: 0.03 } };

/**
 * O mesmo manequim com as pernas `legs` vezes mais compridas: muda a distância entre as juntas, na pose e em todos os clipes, e sobe o
 * quadril na mesma conta. Deitado, sobe quase nada, porque a conta é uma proporção.
 */
export function longLegs(model: Model, legs: number): Model {
  const scene = clone(model.scene), hips = scene.getObjectByName('DEF-hips')!, leg = ['DEF-shinL', 'DEF-footL'].reduce((n, b) => n + scene.getObjectByName(b)!.position.length(), 0);
  const up = hips.position.z, k = (up + leg * (legs - 1)) / up;
  const change = (name: string, p: { x: number; y: number; z: number }) => { if (/DEF-(shin|foot)[LR]$/.test(name)) { p.x *= legs; p.y *= legs; p.z *= legs; } else if (name === 'DEF-hips') p.z *= k; };
  scene.traverse((o) => change(o.name, o.position));
  const v = new Vector3(), animations = model.animations.map((a) => {
    const c = a.clone();
    for (const t of c.tracks) {
      const [name, kind] = t.name.split('.');
      if (kind === 'position') for (let i = 0; i < t.values.length; i += 3) { v.fromArray(t.values, i); change(name!, v); v.toArray(t.values, i); }
    }
    return c;
  });
  scene.userData['legs'] = { reach: legs, rise: up * (k - 1) };
  return { scene, animations };
}

/** O ceifador, com a foice na mão direita e a lanterna, apagada até alguém a mostrar, na esquerda. */
export function reaper(plain: Model, build: Build = 'atual'): Actor<ScytheMoves> & { /** De onde saem os clipes dele: o corpo comprido tem os seus. */ model: Model; weapon: Scythe; lantern: Lantern; /** A foice arrastada, para correr. */ tow: Tow } {
  const model = build === 'esbelto' ? longLegs(plain, LEGS) : plain, { root, idle, fist } = base(model), moves = scytheMoves(root, idle, fist), dressed = dress(root, build === 'esbelto' ? SLENDER : REAPER), weapon = scythe();
  arm(root, weapon.object);
  // Ele cresce; a foice e a lanterna, quase nada.
  if (build === 'esbelto') { root.scale.setScalar(TALL); weapon.object.scale.setScalar(1.03 / TALL); }
  const light = lantern(root);
  light.object.visible = false;
  return { model, root, dressed, moves, weapon, lantern: light, tow: tow(root, SCYTHE_TOW) };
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
