/** O elenco: todos são o mesmo humanoide com outra roupa, outra arma, outro tamanho e os seus golpes. */
import { type AnimationClip, type Object3D, type PointLight, Vector3 } from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { FALLEN_MATERIALS, type FallenKind, fallenMoves, type FallenMoves, fallenOutfit, fallenWeapon, SIZES } from './fallen';
import { masterMoves, type MasterMoves, masterOutfit, masterWeapon } from './duelists';
import type { MasterKind } from '../game/duelists';
import { FOES } from '../game/foes';
import { guardCarry, GUARD_MATERIALS, guardOutfit, guardWeapon } from './guardians';
import { lantern, type Lantern, LANTERN_MATERIALS } from './lantern';
import { ashband, type AshMoves, ashMoves, RING_MATERIALS } from './ashmoves';
import { arm, armLeft, choreographer, type Stance, type Tow, tow } from './moves';
import { REAPER, wearReaper } from './reaper';
import { type Scythe, scythe, SCYTHE_MATERIALS, SCYTHE_TOW, type ScytheMoves, scytheMoves } from './scythe';
import { dressNoble, NOBLE } from './noble/noble';
import type { Hood } from './noble/hood';
import { regalia, REGALIA_MATERIALS } from './noble/regalia';
import { dress, type Dressed, type Outfit } from './tailor';
import { GIANT, iceAxe, VALKYRIE, type ValkyrieMoves, valkyrieMoves } from './valkyrie';

export interface Model { scene: Object3D; animations: readonly AnimationClip[] }
export interface Weapon { object: Object3D; light: PointLight; heel: Vector3; tip: Vector3 }
export interface Actor<M> { root: Object3D; dressed: Dressed; weapon: Weapon | null; moves: M }

export const CAST_MATERIALS: Record<string, AsciiMaterialDef> = { ...NOBLE.materials, ...REGALIA_MATERIALS, ...REAPER.materials, ...SCYTHE_MATERIALS, ...LANTERN_MATERIALS, ...VALKYRIE.materials, ...FALLEN_MATERIALS, ...GUARD_MATERIALS, ...RING_MATERIALS };

export function clipOf(model: Model, name: string): AnimationClip {
  const c = model.animations.find((a) => a.name === name);
  if (!c) throw new Error(`O modelo não tem a animação "${name}"`);
  return c;
}
const base = (model: Model) => ({ root: clone(model.scene), idle: clipOf(model, 'Idle_Loop'), fist: clipOf(model, 'Idle_Torch_Loop') });

/** As proporções dele: `atual` é a de sempre; `esbelto` é mais alto, com o corpo fino, a cabeça menor e a capa estreita. */
export type Build = 'atual' | 'esbelto' | 'nobre';
const TALL = 1.05, LEGS = 1.24;
/** O de casaco bordado, em pé, passa pela porta de uma casa: 1,88 m, um palmo a mais que os moradores. A foice não encolhe com ele. */
const NOBLE_TALL = 0.92;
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
export function reaper(plain: Model, build: Build = 'atual'): Actor<ScytheMoves> & { /** De onde saem os clipes dele: o corpo comprido tem os seus. */ model: Model; weapon: Scythe; /** O Ashband no dedo, e os gestos dele. */ ring: Object3D; ash: AshMoves; lantern: Lantern; /** A foice arrastada, para correr. */ tow: Tow; /** Só o `nobre` tem: o capuz, e o braço que o puxa, primeiro atrás da nuca e depois na testa. */ hood: Hood | null; pull: readonly AnimationClip[] } {
  const slender = build !== 'atual', model = slender ? longLegs(plain, LEGS) : plain, { root, idle, fist } = base(model), moves = scytheMoves(root, idle, fist), noble = build === 'nobre' ? dressNoble(root) : null, dressed = noble?.dressed ?? dress(root, slender ? SLENDER : REAPER), weapon = noble ? regalia() : scythe();
  const carry: Stance = { grip: [-0.27, 1.05, 0.17], way: [-0.12, 0.8, -0.58], edge: [1, 0.1, -0.12], hips: [0, -0.012, 0.02], left: [0.12, 0, 0.05, 0.2], right: [-0.12, 0, 0, -0.25] }, reach = noble ? choreographer(root, idle, fist) : null;
  const pull = reach ? [reach('Capuz atrás', [[0, { ...carry, free: [0.17, 1.63, -0.16], look: [0.22, 0.12, 0] }]]), reach('Capuz na testa', [[0, { ...carry, free: [0.13, 1.9, 0.12], look: [0.26, -0.05, 0] }]])] : [];
  const ash = ashMoves(root, idle, fist), ring = ashband(0.019);
  ring.position.set(0, 0.012, 0);
  ring.visible = false;
  root.getObjectByName('DEF-f_index01R')!.add(ring);
  arm(root, weapon.object);
  // Ele cresce; a foice e a lanterna, quase nada.
  if (slender) { const tall = noble ? NOBLE_TALL : TALL; root.scale.setScalar(tall); weapon.object.scale.setScalar((noble ? 0.96 : 1.03) / tall); }
  const light = lantern(root);
  light.object.visible = false;
  return { model, root, dressed, moves, weapon, ring, ash, lantern: light, tow: tow(root, SCYTHE_TOW), hood: noble?.hood ?? null, pull };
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

/** Um mestre de arma da torre, do tamanho do herói. As cores são as de `masterPaint(kind)`: quem o mostra pinta os materiais antes. */
export function master(model: Model, kind: MasterKind, color: string): Actor<MasterMoves> & { weapon: Weapon } {
  const { root, idle, fist } = base(model), moves = masterMoves(kind, root, idle, fist), dressed = dress(root, masterOutfit(kind)), weapon = masterWeapon(kind, color);
  arm(root, weapon.object);
  if (weapon.second) armLeft(root, weapon.second);
  root.scale.multiplyScalar(FOES[kind].tall / 2.05);
  return { root, dressed, moves, weapon };
}

/** Uma fábrica de caídos de um tipo: a roupa é costurada uma vez, e cada chamada devolve mais um igual. */
export function fallen(model: Model, kind: FallenKind): () => Actor<FallenMoves> {
  const { root, idle, fist } = base(model), moves = fallenMoves(kind, root, idle, fist, clipOf(model, 'Sword_Attack')), dressed = dress(root, fallenOutfit(kind));
  arm(root, fallenWeapon(kind));
  root.scale.multiplyScalar(SIZES[kind] ?? 1);
  return () => ({ root: clone(root), dressed, weapon: null, moves });
}
