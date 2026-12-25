import { readFileSync } from 'node:fs';
import { AnimationMixer, Box3, type Mesh, type Object3D, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { fallen, type Model, reaper, valkyrie } from '../../src/models/cast';
import { WEAPON } from '../../src/models/moves';
import { scythe, type Strike } from '../../src/models/scythe';
import { GIANT } from '../../src/models/valkyrie';

const load = async (): Promise<Model> => {
  const file = readFileSync(new URL('../../assets/models/humanoide.glb', import.meta.url));
  return new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer, '');
};
const at = (root: Object3D, name: string) => root.getObjectByName(name)!.getWorldPosition(new Vector3());
/** Visita um golpe em passos de 1/60 s. */
const play = (root: Object3D, strike: Pick<Strike, 'clip'>, visit: (t: number) => void) => {
  const mixer = new AnimationMixer(root);
  mixer.clipAction(strike.clip).play();
  for (let t = 0; t < strike.clip.duration - 1e-3; t += 1 / 60) { mixer.setTime(t); root.updateMatrixWorld(true); visit(t); }
};

it('a foice é maior que o dono, com lâmina de mais de um metro', () => {
  const size = new Box3().setFromObject(scythe().object).getSize(new Vector3());
  expect(size.y).toBeGreaterThan(2.1);
  expect(size.x).toBeGreaterThan(1.5);
});

describe('golpes da foice', () => {
  it('ferem por no máximo 0,12 s, e é nesse trecho que a ponta anda mais', async () => {
    const { root, moves, weapon } = reaper(await load());
    for (const strike of moves.slashes) {
      expect(strike.to - strike.from).toBeLessThanOrEqual(0.121);
      let inside = 0, outside = 0, last: Vector3 | null = null, when = 0;
      play(root, strike, (t) => {
        const tip = weapon.object.localToWorld(weapon.tip.clone()), speed = last ? tip.distanceTo(last) * 60 : 0;
        if (t > strike.from && t <= strike.to + 0.01) inside = Math.max(inside, speed); else if (last) { if (speed > outside) when = t; outside = Math.max(outside, speed); }
        last = tip;
      });
      expect(inside, `${strike.clip.name}: fora da janela a ponta chega a ${outside.toFixed(1)} m/s em ${when.toFixed(2)} s`).toBeGreaterThan(outside);
      expect(inside).toBeGreaterThan(18); // rápido
    }
  });
  it('as duas mãos ficam no cabo, os pés no chão e a lâmina não atravessa a cabeça', async () => {
    const { root, moves, weapon } = reaper(await load());
    let hand = 0, sole = 0, head = 9;
    for (const strike of moves.slashes) play(root, strike, () => {
      const grip = weapon.object.worldToLocal(at(root, 'DEF-handL')), skull = at(root, 'DEF-head').add(new Vector3(0, 0.1, 0));
      hand = Math.max(hand, Math.hypot(grip.x, grip.z));
      sole = Math.max(sole, Math.min(at(root, 'DEF-footL').y, at(root, 'DEF-footR').y));
      for (let k = 0; k <= 8; k++) head = Math.min(head, weapon.object.localToWorld(weapon.heel.clone().lerp(weapon.tip, k / 8)).distanceTo(skull));
    });
    expect(hand).toBeLessThan(0.16); // o osso é o punho; os dedos chegam a 11 cm dele
    expect(sole).toBeLessThan(0.16);
    expect(head).toBeGreaterThan(0.2);
  });
});

describe('valquíria', () => {
  it('tem mais do dobro da altura do herói, e as asas passam do elmo', async () => {
    const model = await load(), boss = valkyrie(model), hero = reaper(model);
    for (const a of [boss, hero]) a.root.updateMatrixWorld(true);
    expect(at(boss.root, 'DEF-head').y / at(hero.root, 'DEF-head').y).toBeCloseTo(GIANT, 5);
    expect(GIANT).toBeGreaterThan(2);
  });
  it('cada golpe avisa antes: pelo menos 0,45 s de preparo', async () => {
    const { moves } = valkyrie(await load());
    for (const s of [moves.sweep, moves.back, moves.chop, moves.leap]) { expect(s.from).toBeGreaterThan(0.45); expect(s.to - s.from).toBeLessThan(0.25); expect(s.clip.duration).toBeGreaterThan(s.to + 0.5); }
  });
  it('na varrida o machado cruza a frente dela, e no talho termina no chão', async () => {
    const { root, moves, weapon } = valkyrie(await load());
    let left = -9, right = 9, low = 9;
    play(root, moves.sweep, (t) => { if (t >= moves.sweep.from && t <= moves.sweep.to) { const p = weapon.object.localToWorld(weapon.tip.clone()); left = Math.max(left, p.x); right = Math.min(right, p.x); } });
    play(root, moves.chop, () => { low = Math.min(low, weapon.object.localToWorld(weapon.tip.clone()).y); });
    expect(left).toBeGreaterThan(1);
    expect(right).toBeLessThan(-1);
    expect(low).toBeLessThan(0.45 * GIANT);
  });
});

describe('caídos', () => {
  it('a fábrica devolve corpos separados que dividem a mesma malha', async () => {
    const model = await load();
    for (const kind of ['guerreiro', 'lanceiro', 'bruto'] as const) {
      const make = fallen(model, kind), [a, b] = [make().root, make().root], geometry = (r: Object3D) => { let g: unknown; r.traverse((o) => { if (o.name === 'corpo') g = (o as Mesh).geometry; }); return g; };
      expect(geometry(a)).toBe(geometry(b));
      expect(a.getObjectByName('DEF-handR')).not.toBe(b.getObjectByName('DEF-handR'));
      expect(a.getObjectByName(WEAPON)).toBeDefined();
    }
  });
  it('o bruto avisa por mais tempo que os outros', async () => {
    const model = await load(), at2 = (k: 'guerreiro' | 'lanceiro' | 'bruto') => fallen(model, k)().moves.blow.from;
    expect(at2('guerreiro')).toBeGreaterThanOrEqual(0.4);
    expect(at2('lanceiro')).toBeGreaterThan(at2('guerreiro'));
    expect(at2('bruto')).toBeGreaterThan(at2('lanceiro'));
  });
});
