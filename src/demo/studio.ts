/** Página controlada por tools/moves.mjs: um personagem por vez, parado numa pose de um golpe, para olhar de perto. */
import { AnimationClip, DirectionalLight, HemisphereLight, Mesh, type Object3D, PlaneGeometry } from 'three';
import { AsciiEngine, WalkAnimator } from '../engine';
import { HUMANOID_LEGS, HUMANOID_TORSO } from '../models/humanoid';
import { CAST_MATERIALS, clipOf, fallen, guardian, reaper, valkyrie } from '../models/cast';
import { FOLK_IDS, FOLK_MATERIALS, type FolkId, person } from '../models/folk';
import { CITY_CLOTHS } from '../models/townsfolk';
import { GUARD_IDS, guardPaint } from '../models/guardians';
import { ELEMENTS, LAND_GUARDS, TOWER_GUARDS } from '../game/guardians';

const ALL_GUARDS = [...TOWER_GUARDS, ...Object.values(LAND_GUARDS)];
import { LAMP_MATERIALS } from '../models/lamps';
import type { Lantern } from '../models/lantern';
import type { Tow } from '../models/moves';
import { loadModel } from './model';
import { GROUND_MATERIALS } from './props';

type CastName = 'ceifador' | 'valquiria' | 'guerreiro' | 'lanceiro' | 'bruto' | (string & {});
export interface SheetOptions { who: CastName; clip: string; times: readonly number[]; heading?: number; zoom?: number; night?: boolean; width?: number; height?: number }
declare global { interface Window { sheet: (o: SheetOptions) => string; clips: (who: CastName) => string[]; studioReady: boolean } }

/** O mesmo do jogo. */
const LEAN = 0.12;
const canvas = document.querySelector<HTMLCanvasElement>('#view')!, engine = new AsciiEngine({ canvas, width: 320, height: 420 });
for (const [name, def] of Object.entries({ ...GROUND_MATERIALS, ...LAMP_MATERIALS, ...CAST_MATERIALS, ...FOLK_MATERIALS, ...CITY_CLOTHS })) engine.materials.define(name, def);
engine.add(new Mesh(new PlaneGeometry(60, 60).rotateX(-Math.PI / 2)), { material: 'terra', castShadow: false });
const sun = new DirectionalLight(), sky = new HemisphereLight(), fill = new DirectionalLight();
sun.position.set(-3, 6, 4.5);
sun.castShadow = true;
fill.position.set(5, 1.6, -0.6);
engine.scene.add(sun, sky, fill);

const model = await loadModel(), actors = new Map<CastName, { root: Object3D; actions: Map<string, ReturnType<WalkAnimator['addAction']>>; animator: WalkAnimator; tow: Tow | null; held: Lantern | null; update: (dt: number) => void; reset: () => void }>();
const byName = (_mesh: Mesh, src: { name: string }) => src.name;
function actor(who: CastName) {
  let a = actors.get(who);
  if (!a) {
    const shape = who === 'ceifador' || who === 'esbelto' ? reaper(model, who === 'esbelto' ? 'esbelto' : 'atual') : who === 'valquiria' ? valkyrie(model) : GUARD_IDS.includes(who) ? guardian(model, who, ALL_GUARDS.find((g) => g.id === who)!.size, ELEMENTS[ALL_GUARDS.find((g) => g.id === who)!.element].color) : fallen(model, who as 'bruto')(), { root, moves, dressed } = shape;
    engine.add(root, { layer: 'character', material: byName });
    const from = 'model' in shape ? shape.model : model, animator = new WalkAnimator(root, { idle: clipOf(from, who === 'guerreiro' ? 'Sword_Idle' : 'Idle_Loop'), walk: clipOf(from, 'Walk_Loop'), run: clipOf(from, new URLSearchParams(location.search).get('corrida') ?? 'Sprint_Loop'), legs: HUMANOID_LEGS, torso: HUMANOID_TORSO });
    const clips = Object.values(moves).flat().flatMap((m) => (m instanceof AnimationClip ? [m] : m && 'clip' in m ? [m.clip] : [])).filter((c) => c !== moves.carry && !('bear' in moves && c === moves.bear));
    if (moves.carry) animator.addOverlay(moves.carry, 'DEF-shoulderR');
    if ('bear' in moves) animator.addOverlay(moves.bear, 'DEF-shoulderL', 0.85);
    const held = 'lantern' in shape ? shape.lantern : null;
    if (held) held.object.visible = true;
    a = { root, animator, tow: 'tow' in shape ? shape.tow : null, held, actions: new Map([...clips, clipOf(model, 'Hit_Chest'), clipOf(model, 'Death01')].map((c) => [c.name, animator.addAction(c)])), update: dressed.update, reset: () => { dressed.reset(); held?.reset(); } };
    actors.set(who, a);
  }
  for (const [name, o] of actors) o.root.visible = name === who;
  engine.characterAnchor = a.root;
  if (GUARD_IDS.includes(who)) {
    for (const [name, def] of Object.entries(guardPaint(who))) engine.materials.retune(name, def);
    const { color, core } = ELEMENTS[ALL_GUARDS.find((g) => g.id === who)!.element];
    for (const name of ['gelo', 'fio-gelo']) engine.materials.retune(name, { ...CAST_MATERIALS[name]!, color, core });
  }
  return a;
}

/** Quem mora no refúgio não tem golpes: só a pose do ofício, olhando para onde `t` aponta. */
const neighbors = new Map<string, ReturnType<typeof person>>();
function neighbor(who: string, heading: number, look: number) {
  for (const o of actors.values()) o.root.visible = false;
  let p = neighbors.get(who);
  if (!p) { neighbors.set(who, (p = person(model, who as FolkId, 0, 0, heading))); engine.add(p.root, { layer: 'character', material: byName }); }
  for (const [name, o] of neighbors) o.root.visible = name === who;
  engine.characterAnchor = p.root;
  const to = heading + look, hero = look ? { x: Math.sin(to) * 2, z: Math.cos(to) * 2 } : { x: 99, z: 99 };
  for (let i = 0; i < 90; i++) p.update(1 / 60, hero);
}

window.clips = (who) => [...actor(who).actions.keys()];
window.sheet = ({ who, clip, times, heading = 0.35, zoom = 205, night = false, width = 330, height = 460 }) => {
  sun.color.set(night ? '#9db8f0' : '#ffe9c8'); sun.intensity = night ? 0.46 : 1.65;
  sky.color.set(night ? '#5574b8' : '#86a4d8'); sky.groundColor.set(night ? '#2a3048' : '#5c5244'); sky.intensity = night ? 0.28 : 0.82;
  fill.color.set(night ? '#5a78c8' : '#b4c4e6'); fill.intensity = night ? 0.14 : 0.42;
  const out = Object.assign(document.createElement('canvas'), { width: width * times.length, height }), g = out.getContext('2d')!;
  engine.resize(width, height);
  engine.camera.pixelsPerUnit = zoom;
  if ((FOLK_IDS as readonly string[]).includes(who)) {
    engine.camera.target.set(0, 0.95, 0);
    times.forEach((t, i) => { neighbor(who, heading, t); for (let k = 0; k < 2; k++) engine.render(); g.drawImage(canvas, i * width, 0); });
    return out.toDataURL('image/png');
  }
  for (const o of neighbors.values()) o.root.visible = false;
  const a = actor(who), scale = a.root.scale.y;
  a.root.position.set(0, 0, 0);
  engine.camera.target.set(0, 0.95 * scale, 0);
  times.forEach((t, i) => {
    // `andar` e `correr` são passadas; `parado`, a pose com a arma no ombro; o resto, golpes.
    const pace = clip === 'andar' ? a.animator.naturalSpeed : clip === 'correr' ? 4.8 : 0;
    // Como no jogo: correndo, ele se inclina e a foice vai arrastada.
    const towed = clip === 'correr' ? 1 : 0;
    if (a.tow) a.animator.lean = LEAN;
    a.root.rotation.y = clip === 'girar' ? t : heading;
    a.root.position.set(0, 0, 0);
    a.animator.reset();
    for (let k = 0; k < 40; k++) {
      a.root.position.x += Math.sin(a.root.rotation.y) * pace / 60;
      a.root.position.z += Math.cos(a.root.rotation.y) * pace / 60;
      const act = a.actions.get(clip);
      if (act) { act.weight = 1; act.time = Math.max(0, t - (39 - k) / 60); }
      a.animator.update(1 / 60);
      a.tow?.update(1 / 60, towed);
      a.held?.update(1 / 60, 0, 0.8, 0, engine.camera.groundDirection(1, 0));
      if (k === 0) a.reset(); else a.update(1 / 60);
    }
    if (pace) for (let k = 0; k < Math.round(t * 60); k++) {
      a.root.position.x += Math.sin(a.root.rotation.y) * pace / 60;
      a.root.position.z += Math.cos(a.root.rotation.y) * pace / 60;
      a.animator.update(1 / 60);
      a.tow?.update(1 / 60, towed);
      a.held?.update(1 / 60, 0, 0.8, 0, engine.camera.groundDirection(1, 0));
      a.update(1 / 60);
    }
    engine.camera.target.set(a.root.position.x, 0.95 * scale, a.root.position.z);
    for (let k = 0; k < 2; k++) engine.render();
    g.drawImage(canvas, i * width, 0);
    g.fillStyle = '#aab';
    g.font = '13px monospace';
    g.fillText(`${clip} ${t.toFixed(2)}`, i * width + 8, 16);
  });
  return out.toDataURL('image/png');
};
window.studioReady = true;
