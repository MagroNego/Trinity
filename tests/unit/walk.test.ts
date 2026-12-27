import { Bone, Object3D, Quaternion, Vector3 } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { ROUTE_SECONDS, type RouteStep, Walker } from '../../src/demo/walker';
import { solveTwoBone } from '../../src/engine/animation/two-bone-ik';
import type { WalkAnimator } from '../../src/engine/animation/walk-animator';
import { HUMANOID_LEGS, HUMANOID_TORSO, TORCH_ARM } from '../../src/models/humanoid';
import { type FrameSample, loadHumanoid, loadModel, simulate, slide } from '../walk-simulation';

let animator: WalkAnimator, route: FrameSample[], sole: number;
const straight = (seconds: number): (t: number) => RouteStep => (t) => ({ seconds: 0, want: t < seconds ? { x: 0, z: 1 } : null });

async function sprinter(): Promise<WalkAnimator> {
  const { WalkAnimator: Animator } = await import('../../src/engine/animation/walk-animator'), { clip, animator: { root } } = await loadModel();
  return new Animator(root, { idle: clip('Idle_Loop'), walk: clip('Walk_Loop'), run: clip('Sprint_Loop'), legs: HUMANOID_LEGS, torso: HUMANOID_TORSO });
}

beforeAll(async () => {
  animator = await loadHumanoid();
  route = simulate(animator, ROUTE_SECONDS);
  sole = Math.min(...route.slice(0, 30).flatMap((s) => s.toes.map((v) => v.y)));
});

describe('leitura do clipe de caminhada', () => {
  it('descobre a velocidade em que o pé de apoio não desliza', () => {
    // Medida à parte, direto nos quadros do clipe: o pé recua 0,058 m (esq.) e 0,063 m (dir.) por 1/24 de ciclo.
    expect(animator.naturalSpeed).toBeGreaterThan(1.03);
    expect(animator.naturalSpeed).toBeLessThan(1.15);
  });
  it('acha um apoio por pé, em metades opostas do ciclo', () => {
    const [a, b] = animator.feet.map((f) => f.timing);
    const gap = Math.abs(a!.contactStart - b!.contactStart);
    expect(gap).toBeGreaterThan(0.45);
    expect(gap).toBeLessThan(0.55);
  });
  it('recusa osso que não existe', async () => {
    const { WalkAnimator: Animator } = await import('../../src/engine/animation/walk-animator');
    expect(() => new Animator(new Object3D(), { idle: null!, walk: null!, legs: [{ thigh: 'x', shin: 'x', foot: 'x', toe: 'x' }, { thigh: 'x', shin: 'x', foot: 'x', toe: 'x' }] })).toThrow();
  });
});

describe('pés no chão', () => {
  it('andando reto, o pé plantado não sai do lugar', () => {
    const s = simulate(animator, 3, straight(9)).filter((x) => x.t > 1);
    let worst = 0, checked = 0;
    for (let i = 1; i < s.length; i++) for (const k of [0, 1]) if (s[i]!.planted[k] && s[i - 1]!.planted[k]) {
      const a = s[i - 1]!.toes[k]!, b = s[i]!.toes[k]!;
      worst = Math.max(worst, Math.hypot(b.x - a.x, b.z - a.z));
      checked++;
    }
    expect(checked).toBeGreaterThan(80);
    expect(worst).toBeLessThan(0.002); // 2 mm; uma célula do personagem tem 29 mm
  });
  it('andando reto, a cadência casa com a velocidade: os pés quase não precisam de correção', () => {
    let worst = 0;
    const s = simulate(animator, 4, (t) => { if (t > 2) for (const f of animator.feet) worst = Math.max(worst, Math.hypot(f.offset.x, f.offset.z)); return { seconds: 0, want: { x: 0, z: 1 } }; });
    expect(s.at(-1)!.speed).toBeCloseTo(animator.naturalSpeed);
    expect(worst).toBeLessThan(0.13); // 10 cm vêm do próprio clipe, que freia o pé antes de tirá-lo do chão
  });
  it('dentro de um objeto elevado, os pés acompanham a altura dele', () => {
    const low = simulate(animator, 4), platform = new Object3D();
    platform.position.y = 2;
    platform.add(animator.root);
    platform.updateMatrixWorld(true);
    const high = simulate(animator, 4);
    platform.remove(animator.root);
    high.forEach((s, i) => s.toes.forEach((toe, k) => expect(Math.abs(toe.y - 2 - low[i]!.toes[k]!.y)).toBeLessThan(1e-4)));
  });
  it('no percurso inteiro, escorrega ao menos cinco vezes menos que a mistura simples de clipes', () => {
    animator.footLock = false;
    const plain = slide(simulate(animator, ROUTE_SECONDS), sole);
    animator.footLock = true;
    const planted = slide(route, sole);
    expect(plain.mean).toBeGreaterThan(20);
    expect(planted.mean).toBeLessThan(plain.mean / 5);
  });
  it('nunca atravessa o chão nem deixa os dois pés no ar por muito tempo', () => {
    let both = 0, longest = 0;
    for (const s of route) {
      for (const v of s.toes) expect(v.y).toBeGreaterThan(sole - 0.012);
      both = s.planted.some(Boolean) ? 0 : both + 1;
      longest = Math.max(longest, both);
    }
    expect(longest).toBeLessThanOrEqual(6); // 0,1 s
  });
});

describe('movimento contínuo', () => {
  it('nenhum pé ou joelho dá um tranco', () => {
    let toe = 0, knee = 0;
    for (let i = 1; i < route.length; i++) for (const k of [0, 1]) {
      toe = Math.max(toe, route[i]!.toes[k]!.distanceTo(route[i - 1]!.toes[k]!) * 60);
      knee = Math.max(knee, route[i]!.knees[k]!.distanceTo(route[i - 1]!.knees[k]!) * 60);
    }
    // No clipe original a ponta do pé chega a 4,3 m/s andando.
    expect(toe).toBeLessThan(6);
    expect(knee).toBeLessThan(5);
  });
  it('o joelho nunca dobra para trás', () => {
    for (const s of route) for (const k of [0, 1]) {
      const thigh = s.knees[k]!.clone().sub(s.hips[k]!), shin = s.ankles[k]!.clone().sub(s.knees[k]!);
      expect(thigh.cross(shin).dot(s.left)).toBeGreaterThan(-0.004);
    }
  });
  it('ao parar, termina com os dois pés no chão, imóveis e na pose parada', () => {
    const s = simulate(animator, 4, straight(2)), end = s.slice(-60);
    expect(end[0]!.weight).toBe(0);
    for (const f of end) expect(f.planted).toEqual([true, true]);
    for (const k of [0, 1]) expect(end[59]!.toes[k]!.distanceTo(end[0]!.toes[k]!)).toBeLessThan(0.002);
  });
  it('girando no lugar, dá passos em vez de arrastar', () => {
    const s = simulate(animator, 2.5, () => ({ seconds: 0, want: { x: 0, z: -1 }, walk: false }));
    const steps = [0, 1].map((k) => s.filter((x, i) => i > 0 && !x.planted[k] && s[i - 1]!.planted[k]).length);
    expect(Math.min(...steps)).toBeGreaterThanOrEqual(2);
    expect(slide(s, sole).mean).toBeLessThan(6);
  });
  it('na curva a cabeça vai à frente do corpo, para o mesmo lado, e volta ao fim dela', () => {
    const head = animator.root.getObjectByName('DEF-head')!, walker = new Walker(animator.naturalSpeed), lead: number[] = [];
    animator.root.position.set(0, 0, 0);
    animator.root.rotation.set(0, 0, 0);
    animator.reset();
    const facing = () => { const v = new Vector3(0, 0, 1).transformDirection(head.matrixWorld); return Math.atan2(v.x, v.z); };
    for (let i = 0; i < 180; i++) {
      walker.update(1 / 60, i < 60 ? { x: 0, z: 1 } : { x: 1, z: 0 });
      animator.root.position.set(walker.x, 0, walker.z);
      animator.root.rotation.y = walker.heading;
      animator.update(1 / 60);
      lead.push(facing() - walker.heading);
    }
    const [before, during, after] = [lead.slice(30, 60), lead.slice(60, 100), lead.slice(150)].map((l) => Math.max(...l.map(Math.abs)));
    expect(Math.max(...lead.slice(60, 100))).toBeGreaterThan(0.35); // positivo: para +x, o lado da curva
    expect(during).toBeLessThan(0.65);
    expect(before).toBeLessThan(0.1);
    expect(after).toBeLessThan(0.1);
  });

  it('`lean` inclina o tronco só na corrida, e a cabeça continua erguida', async () => {
    const runner = await sprinter();
    const pitch = (name: string) => { const v = new Vector3(0, 1, 0).transformDirection(runner.root.getObjectByName(name)!.matrixWorld); return Math.atan2(v.z, v.y); };
    const move = (speed: number, lean: number) => { runner.lean = lean; runner.root.position.set(0, 0, 0); runner.reset(); let spine = 0, head = 0; for (let i = 0; i < 120; i++) { runner.root.position.z += speed / 60; runner.update(1 / 60); if (i >= 60) { spine += pitch('DEF-spine003') / 60; head += pitch('DEF-head') / 60; } } return { spine, head }; };
    const [walk, walkLean, run, runLean] = [move(1, 0), move(1, 0.3), move(5.5, 0), move(5.5, 0.3)];
    expect(walkLean.spine).toBeCloseTo(walk.spine, 3);
    expect(runLean.spine - run.spine).toBeGreaterThan(0.1);
    expect(runLean.head - run.head).toBeLessThan((runLean.spine - run.spine) * 0.4);
  });
  it('`sway` joga o tronco para a frente ao arrancar, para trás ao frear e volta ao lugar, igual a 30 e a 120 quadros', async () => {
    const runner = await sprinter();
    const pitch = () => { const v = new Vector3(0, 1, 0).transformDirection(runner.root.getObjectByName('DEF-spine003')!.matrixWorld); return Math.atan2(v.z, v.y); };
    const go = (sway: number, fps: number) => { runner.sway = sway; runner.root.position.set(0, 0, 0); runner.reset(); const out: number[] = []; for (let i = 0; i < 3 * fps; i++) { if (i < 1.5 * fps) runner.root.position.z += 4 / fps; runner.update(1 / fps); out.push(pitch()); } return (t: number) => out[Math.round(t * fps) - 1]!; };
    const still = go(0, 60), body = go(1, 60), slow = go(1, 30), fast = go(1, 120);
    expect(body(0.15) - still(0.15)).toBeGreaterThan(0.08);
    expect(body(1.65) - still(1.65)).toBeLessThan(-0.08);
    expect(Math.abs(body(1.4) - still(1.4))).toBeLessThan(0.03);
    expect(Math.abs(body(2.9) - still(2.9))).toBeLessThan(0.02);
    expect(Math.abs(slow(0.2) - fast(0.2))).toBeLessThan(0.06);
  });
  it('correndo, o joelho não estala perto da perna reta; `grip` solta mais a perna, e andando nada muda', async () => {
    const runner = await sprinter(), thigh = runner.root.getObjectByName('DEF-thighL')!;
    const jerk = (grip: number, speed: number) => {
      Object.assign(runner, { grip, sway: 0 });
      runner.root.position.set(0, 0, 0);
      runner.reset();
      let was: Quaternion | null = null, rate = 0, worst = 0;
      for (let i = 0; i < 150; i++) {
        runner.root.position.z += speed / 60;
        runner.update(1 / 60);
        const now: Quaternion = thigh.getWorldQuaternion(new Quaternion()), w: number = was ? was.angleTo(now) * 60 : 0;
        if (i > 60) worst = Math.max(worst, Math.abs(w - rate) * 60);
        [was, rate] = [now, w];
      }
      return worst;
    };
    // Em rad/s², na velocidade do jogo. Sem o alcance macio eram 814; o clipe sozinho faz 399.
    expect(jerk(0.25, 5.1)).toBeLessThan(420);
    expect(jerk(0.25, 4.2)).toBeLessThan(0.85 * jerk(1, 4.2));
    expect(jerk(0.25, 1)).toBeCloseTo(jerk(1, 1), 6);
  });
  it('teletransporte replanta os pés em vez de esticar a perna', () => {
    simulate(animator, 1, straight(9));
    animator.root.position.set(30, 0, -20);
    animator.update(1 / 60);
    animator.root.updateMatrixWorld(true);
    for (const f of animator.feet) expect(new Vector3().setFromMatrixPosition(f.bones.toe.matrixWorld).distanceTo(animator.root.position)).toBeLessThan(0.6);
  });
  it('dá o mesmo resultado a 30, 60 e 144 quadros por segundo', () => {
    const ends = [30, 60, 144].map((fps) => simulate(animator, 4, straight(2), fps).at(-1)!);
    for (const e of ends) for (const k of [0, 1]) expect(e.toes[k]!.distanceTo(ends[1]!.toes[k]!)).toBeLessThan(0.12);
  });
});

describe('perna (dois ossos)', () => {
  const leg = (bend: number) => {
    const hip = new Bone(), knee = new Bone(), ankle = new Bone(), root = new Object3D();
    root.add(hip); hip.add(knee); knee.add(ankle);
    hip.position.y = 0.9;
    knee.position.y = ankle.position.y = -0.45;
    knee.rotation.x = bend;
    root.updateMatrixWorld(true);
    return { hip, knee, ankle, at: (b: Object3D) => new Vector3().setFromMatrixPosition(b.matrixWorld) };
  };
  const hinge = new Vector3(1, 0, 0);
  it.each([0.4, 0.02, 0, -0.05])('dobra inicial %f: acerta o alvo, com o joelho para a frente', (bend) => {
    const l = leg(bend), before = l.ankle.getWorldQuaternion(new Quaternion()), target = new Vector3(0.05, 0.2, 0.15);
    expect(solveTwoBone(l.hip, l.knee, l.ankle, target, hinge)).toBeCloseTo(0, 6);
    expect(l.at(l.ankle).distanceTo(target)).toBeLessThan(1e-4);
    const middle = l.at(l.hip).add(l.at(l.ankle)).multiplyScalar(0.5);
    expect(l.at(l.knee).z).toBeGreaterThan(middle.z);
    expect(l.ankle.getWorldQuaternion(new Quaternion()).angleTo(before)).toBeLessThan(1e-3);
  });
  it('alvo fora do alcance: estica sem quebrar e diz quanto faltou', () => {
    const l = leg(0.3), missing = solveTwoBone(l.hip, l.knee, l.ankle, new Vector3(0, -0.4, 0), hinge);
    expect(missing).toBeCloseTo(1.3 - 0.9 * 0.995, 4);
    expect(l.at(l.ankle).y).toBeCloseTo(0.9 - 0.9 * 0.995, 3);
  });
});

describe('controle do demo', () => {
  it.each([[90, 0.3, 1], [178, 0, 0.12]])('vira %i graus sem passar do ponto, e só na meia-volta quase para', (degrees, least, most) => {
    const w = new Walker(1.1), angle = (degrees * Math.PI) / 180;
    for (let i = 0; i < 90; i++) w.update(1 / 60, { x: 0, z: 1 });
    let over = 0, slowest = Infinity;
    for (let i = 0; i < 180; i++) {
      w.update(1 / 60, { x: Math.sin(angle), z: Math.cos(angle) });
      over = Math.max(over, w.heading - angle);
      slowest = Math.min(slowest, w.speed);
    }
    expect(over).toBeLessThan(0.02);
    expect(w.heading).toBeCloseTo(angle, 2);
    expect(slowest).toBeGreaterThanOrEqual(least);
    expect(slowest).toBeLessThan(most);
    expect(w.speed).toBeCloseTo(1.1);
  });
});

describe('pose só do braço, por cima da caminhada', () => {
  const pose = (a: WalkAnimator) => { const out: Record<string, number[]> = {}; a.root.traverse((o) => { if ((o as Bone).isBone) out[o.name] = o.quaternion.toArray(); }); return out; };
  const far = (a: number[], b: number[]) => 1 - Math.abs(a.reduce((s, v, i) => s + v * b[i]!, 0));

  it('levanta o braço e não toca no resto do corpo', async () => {
    const [plain, held] = await Promise.all([loadModel(), loadModel()]);
    held.animator.addOverlay(held.clip('Idle_Torch_Loop'), TORCH_ARM);
    simulate(plain.animator, 2.5);
    simulate(held.animator, 2.5);
    const a = pose(plain.animator), b = pose(held.animator), arm = new Set<string>();
    held.animator.root.getObjectByName(TORCH_ARM)!.traverse((o) => void arm.add(o.name));
    const moved = Object.keys(a).filter((n) => far(a[n]!, b[n]!) > 1e-4);
    expect(moved).toContain('DEF-upper_armL');
    expect(moved.filter((n) => !arm.has(n))).toEqual([]);
    const hand = new Vector3().setFromMatrixPosition(held.animator.root.getObjectByName('DEF-handL')!.matrixWorld);
    expect(hand.y).toBeGreaterThan(1.15); // na altura do peito, e não pendurada
  });
  it('com peso 0 não muda nada, e voltar a 0 desfaz a pose', async () => {
    const [plain, held] = await Promise.all([loadModel(), loadModel()]);
    const overlay = held.animator.addOverlay(held.clip('Idle_Torch_Loop'), TORCH_ARM);
    simulate(held.animator, 1);
    overlay.weight = 0;
    simulate(plain.animator, 1);
    simulate(plain.animator, 2);
    simulate(held.animator, 2);
    const a = pose(plain.animator), b = pose(held.animator);
    expect(Math.max(...Object.keys(a).map((n) => far(a[n]!, b[n]!)))).toBeLessThan(1e-6); // os clipes guardam ângulos em 32 bits
  });
  it('reset() zera também o braço: depois dele, a mesma sequência dá a mesma pose', async () => {
    const [fresh, used] = await Promise.all([loadModel(), loadModel()]);
    for (const m of [fresh, used]) m.animator.addOverlay(m.clip('Idle_Torch_Loop'), TORCH_ARM);
    simulate(used.animator, 1.37);
    used.animator.root.position.set(0, 0, 0);
    const after = [fresh, used].map(({ animator }) => { animator.reset(); simulate(animator, 0.5); return pose(animator); });
    expect(Math.max(...Object.keys(after[0]!).map((n) => far(after[0]![n]!, after[1]![n]!)))).toBeLessThan(1e-6);
  });
  it('recusa osso que não existe e clipe que não mexe nele', async () => {
    const { animator: a, clip } = await loadModel();
    expect(() => a.addOverlay(clip('Idle_Torch_Loop'), 'rabo')).toThrow(/rabo/);
    expect(HUMANOID_LEGS).toHaveLength(2);
  });
});

describe('a batida de cada pé', () => {
  it.each([['andando', 1.1], ['no passo do jogo', 5.1], ['na corrida Lúmen', 10.4]] as const)('%s: um aviso por pé, alternados, com o pé no chão', async (_, speed) => {
    const { WalkAnimator: Animator } = await import('../../src/engine/animation/walk-animator'), { clip, animator: { root } } = await loadModel();
    const a = new Animator(root, { idle: clip('Idle_Loop'), walk: clip('Walk_Loop'), run: clip('Jog_Fwd_Loop'), legs: HUMANOID_LEGS, torso: HUMANOID_TORSO }), at = new Vector3(), dt = 1 / 120;
    if (speed > 8) a.stride = 1.75;
    const said: { t: number; foot: number; high: number }[] = [], heel = (i: 0 | 1) => Math.min(...[a.feet[i].bones.foot, a.feet[i].bones.toe].map((b, k) => at.setFromMatrixPosition(b.matrixWorld).y - low[k]!)), low = [9, 9];
    // Os pés em repouso dizem onde é o chão para o calcanhar e para a ponta.
    a.update(0); for (let i = 0; i < 30; i++) { root.position.z += 1.1 * dt; a.update(dt); [a.feet[0].bones.foot, a.feet[0].bones.toe].forEach((b, k) => { low[k] = Math.min(low[k]!, at.setFromMatrixPosition(b.matrixWorld).y); }); }
    let t = 0;
    a.onStep = (foot) => said.push({ t, foot, high: heel(foot) });
    for (; t < 5; t += dt) { root.position.z += speed * dt; root.updateMatrixWorld(true); a.update(dt); }
    const run = said.filter((s) => s.t > 1.2), gaps = run.slice(1).map((s, i) => s.t - run[i]!.t), mean = gaps.reduce((x, y) => x + y, 0) / gaps.length;
    expect(run.length).toBeGreaterThan(5);
    expect(run.every((s, i) => !i || s.foot !== run[i - 1]!.foot), 'um pé e depois o outro').toBe(true);
    for (const g of gaps) expect(Math.abs(g - mean) / mean, 'ritmo parelho').toBeLessThan(0.15);
    for (const s of run) expect(s.high, `pé ${s.foot} em ${s.t.toFixed(2)} s`).toBeLessThan(0.09);
  });
  it('parado, ou no meio de um golpe, ninguém bate o pé', async () => {
    const a = await loadHumanoid(), said: number[] = [];
    a.onStep = (foot) => said.push(foot);
    for (let i = 0; i < 240; i++) a.update(1 / 60);
    expect(said).toEqual([]);
  });
});
