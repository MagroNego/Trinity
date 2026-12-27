import { type Mesh, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { Fight, isWolf, PACK } from '../../src/game/rules';
import { MOON } from '../../src/game/place';
import type { Prey } from '../../src/models/quadruped';
import { wolf } from '../../src/models/wolf';

const STEP = 1 / 60;
const meshes = (w: ReturnType<typeof wolf>) => { const out: Mesh[] = []; w.root.traverse((o) => { if ('isMesh' in o) out.push(o as Mesh); }); return out; };

describe('corpo do lobo', () => {
  it('nenhuma forma tem face morta: um número inválido apagaria a tela inteira', () => {
    for (const m of meshes(wolf())) {
      const { position, normal } = m.geometry.attributes, n = new Vector3();
      for (let i = 0; i < position!.count; i++) { n.fromBufferAttribute(normal as never, i); expect(n.length(), `normal ${i}`).toBeCloseTo(1, 1); }
      expect([...(position!.array as Float32Array)].every(Number.isFinite)).toBe(true);
    }
  });
  it('em todo estado as peças ficam no lugar, e a pata no chão não escorrega', () => {
    const w = wolf(), f: Prey = { state: 'nasce', t: 0, x: 0, z: 0, heading: 0.4, side: 1, down: 0 }, look = { x: 3, z: 3 };
    w.reset(f);
    for (const state of ['nasce', 'anda', 'golpe', 'ferido', 'anda', 'aparado', 'ar', 'morto']) for (f.state = state, f.t = 0; f.t < 1.2; f.t += STEP) {
      if (state === 'anda') { f.x += Math.sin(0.4) * 5 * STEP; f.z += Math.cos(0.4) * 5 * STEP; }
      w.root.position.set(f.x, 0, f.z);
      w.update(f, STEP, look);
      w.root.updateMatrixWorld(true);
      for (const m of meshes(w)) { const p = new Vector3().setFromMatrixPosition(m.matrixWorld), e = m.matrixWorld.elements; expect(e.every(Number.isFinite), `${state} ${f.t.toFixed(2)}`).toBe(true); expect(p.distanceTo(w.root.position)).toBeLessThan(1.9); expect(p.y).toBeGreaterThan(-0.06); }
    }
  });
});

describe('matilha', () => {
  it('ninguém morde pela frente enquanto pode esperar, e no máximo dois saltam juntos', () => {
    const f = new Fight(MOON.start, 5);
    f.kit = 'nove';
    f.skipTo(0);
    Object.assign(f, { queue: [] });
    f.foes = [];
    for (const [x, z] of [[3, 3], [-3, 3], [3, -3], [-3, -3]]) (f as unknown as { spawn(k: string, at: object): void }).spawn('lobo', { x: f.hero.x + x!, z: f.hero.z + z! });
    let front = 0, bites = 0, most = 0;
    for (let i = 0; i < 60 * 14; i++) {
      f.hero.life = 100;
      f.update(STEP, { x: 0, z: 0 });
      most = Math.max(most, f.foes.filter((o) => isWolf(o.kind) && o.state === 'golpe').length);
      for (const e of f.events) if (e.type === 'bote') {
        bites++;
        const a = Math.atan2(e.foe.x - f.hero.x, e.foe.z - f.hero.z) - f.hero.heading;
        if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < PACK.blind) front++;
      }
    }
    expect(bites).toBeGreaterThan(6);
    expect(most).toBeLessThanOrEqual(2);
    expect(front / bites).toBeLessThan(0.35);
  });
});
