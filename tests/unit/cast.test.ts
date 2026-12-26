import { readFileSync } from 'node:fs';
import { AnimationMixer, Box3, type Mesh, type Object3D, Quaternion, Vector3 } from 'three';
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
  it('as duas mãos ficam no cabo e a lâmina não atravessa a cabeça', async () => {
    const { root, moves, weapon } = reaper(await load());
    let hand = 0, head = 9;
    for (const strike of moves.slashes) play(root, strike, () => {
      const grip = weapon.object.worldToLocal(at(root, 'DEF-handL')), skull = at(root, 'DEF-head').add(new Vector3(0, 0.1, 0));
      hand = Math.max(hand, Math.hypot(grip.x, grip.z));
      for (let k = 0; k <= 8; k++) head = Math.min(head, weapon.object.localToWorld(weapon.heel.clone().lerp(weapon.tip, k / 8)).distanceTo(skull));
    });
    expect(hand).toBeLessThan(0.16); // o osso é o punho; os dedos chegam a 11 cm dele
    expect(head).toBeGreaterThan(0.2);
  });
  it('o primeiro golpe não tira os pés do chão, o giro sai rente e o terceiro salta; todos terminam pisando', async () => {
    const { root, moves } = reaper(await load()), high = moves.slashes.map((strike) => {
      let top = 0, end = 0;
      play(root, strike, () => { end = Math.min(at(root, 'DEF-footL').y, at(root, 'DEF-footR').y); top = Math.max(top, end); });
      expect(end, strike.clip.name).toBeLessThan(0.12); // o osso do pé fica a 10 cm da sola
      return top;
    });
    expect(high[0]).toBeLessThan(0.16);
    expect(high[1]).toBeLessThan(0.35);
    expect(high[2]).toBeGreaterThan(0.5);
  });
  it('no segundo golpe o corpo dá uma volta inteira, e a lâmina passa pelas costas dentro da janela', async () => {
    const { root, moves, weapon } = reaper(await load()), spin = moves.slashes[1]!;
    let turned = 0, last: number | null = null, back = 9;
    play(root, spin, (t) => {
      const l = at(root, 'DEF-thighL').sub(at(root, 'DEF-thighR')), yaw = Math.atan2(-l.z, l.x);
      if (last !== null) turned += yaw - last - Math.PI * 2 * Math.round((yaw - last) / (Math.PI * 2));
      last = yaw;
      if (t >= spin.from && t <= spin.to) back = Math.min(back, weapon.object.localToWorld(weapon.tip.clone()).z);
    });
    expect(turned).toBeGreaterThan(5);
    expect(back).toBeLessThan(-1);
  });
});

describe('lanterna', () => {
  it('pende do lado livre do corpo na tela, em qualquer ângulo, e não troca de lado à toa', async () => {
    const { root, moves, lantern } = reaper(await load()), mixer = new AnimationMixer(root), right = new Vector3(Math.SQRT1_2, 0, -Math.SQRT1_2);
    mixer.clipAction(moves.bear).play();
    mixer.setTime(0.01);
    let swaps = 0, before = 0;
    const aside = () => lantern.heart.clone().sub(root.position).dot(right);
    for (let i = 0; i < 24; i++) {
      root.rotation.y = (i / 12) * Math.PI;
      root.updateMatrixWorld(true);
      for (let k = 0; k < 90; k++) lantern.update(1 / 60, k / 60, 1, 0, right);
      expect(Math.abs(aside()), `${i}`).toBeGreaterThan(0.42);
      expect(lantern.heart.y).toBeGreaterThan(0.75);
      if (before && Math.sign(aside()) !== before) swaps++;
      before = Math.sign(aside());
    }
    expect(swaps).toBeLessThanOrEqual(4); // duas voltas inteiras, duas trocas em cada uma
  });
  it('acompanha quem corre e assenta depois de uma parada brusca', async () => {
    const { root, lantern } = reaper(await load()), hand = () => at(root, 'DEF-handL').z;
    let far = 0;
    for (let i = 0; i < 240; i++) {
      root.position.z = i < 60 ? i * 0.1 : 6; // corre a 6 m/s e para de uma vez
      root.updateMatrixWorld(true);
      lantern.update(1 / 60, i / 60, 1, 0);
      far = Math.max(far, Math.abs(lantern.heart.z - root.position.z));
    }
    expect(far).toBeLessThan(0.35);
    // Assentada, ela pende bem embaixo da mão.
    expect(Math.abs(lantern.heart.z - hand())).toBeLessThan(0.12);
  });
});

describe('foice arrastada', () => {
  /** Vira o herói 90° de uma vez, no segundo 0,5, com a foice arrastada; devolve a direção do cabo a cada passo. */
  const drag = async (fps: number) => {
    const hero = reaper(await load()), { root, weapon } = hero, ways: Vector3[] = [], tips: Vector3[] = [];
    // No jogo, a animação refaz a pose do braço a cada quadro.
    const pose: [Object3D, Quaternion][] = [];
    root.traverse((o) => void pose.push([o, o.quaternion.clone()]));
    for (let i = 0; i < fps * 1.5; i++) {
      for (const [o, q] of pose) o.quaternion.copy(q);
      root.rotation.y = i < fps * 0.5 ? 0 : Math.PI / 2;
      root.updateMatrixWorld(true);
      hero.tow.update(1 / fps, 1);
      ways.push(new Vector3(0, 1, 0).transformDirection(weapon.object.matrixWorld));
      tips.push(root.worldToLocal(weapon.object.localToWorld(weapon.tip.clone())));
    }
    return { ways, tips, fps };
  };
  it('fica baixa e atrás dele, sem entrar no chão', async () => {
    const { tips, fps } = await drag(60), rest = tips[fps / 2 - 1]!;
    expect(rest.z).toBeLessThan(-0.9);
    expect(rest.y).toBeGreaterThan(0.05);
    expect(rest.y).toBeLessThan(0.8);
  });
  it('na virada se atrasa e chega sem passar do ponto, igual a 30 e a 120 quadros por segundo', { timeout: 20_000 }, async () => {
    const [slow, fast] = [await drag(30), await drag(120)], turned = ({ ways, fps }: typeof slow, t: number) => ways[Math.round((0.5 + t) * fps) - 1]!.angleTo(ways[fps / 2 - 1]!);
    expect(turned(fast, 0.05)).toBeLessThan(1.3);
    expect(turned(fast, 0.95)).toBeCloseTo(turned(slow, 0.95), 2);
    expect(turned(slow, 0.2)).toBeCloseTo(turned(fast, 0.2), 1);
    const path = fast.ways.slice(60).map((w) => w.angleTo(fast.ways.at(-1)!));
    for (let i = 1; i < path.length; i++) expect(path[i]!).toBeLessThan(path[i - 1]! + 0.01);
  });
  it('com parte 0 não mexe no braço', async () => {
    const hero = reaper(await load()), hand = hero.root.getObjectByName('DEF-handR')!, was = hand.quaternion.clone();
    hero.tow.update(1 / 60, 0);
    expect(hand.quaternion.equals(was)).toBe(true);
  });
});

describe('valquíria', () => {
  it('tem mais do triplo da altura do herói', async () => {
    const model = await load(), boss = valkyrie(model), hero = reaper(model);
    for (const a of [boss, hero]) a.root.updateMatrixWorld(true);
    expect(at(boss.root, 'DEF-head').y / at(hero.root, 'DEF-head').y).toBeCloseTo(GIANT, 5);
    expect(GIANT).toBeGreaterThan(3);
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

describe('corpo alto e fino', () => {
  const box = (root: Object3D) => { root.updateMatrixWorld(true); const b = new Box3(); root.traverse((o) => { const m = o as Mesh; if (m.isMesh && m.name === 'corpo') b.expandByObject(m, true); }); return b.getSize(new Vector3()); };
  it('é mais alto e mais estreito, com os pés no chão em todos os golpes', async () => {
    const model = await load(), slim = reaper(model, 'esbelto'), usual = reaper(model);
    const heights = [slim, usual].map(({ root, moves }) => { let top = 0; play(root, moves.slashes[0]!, () => {}); root.updateMatrixWorld(true); top = at(root, 'DEF-head').y; return top; });
    expect(heights[0]! / heights[1]!).toBeGreaterThan(1.08);
    expect(box(slim.root).y).toBeGreaterThan(box(usual.root).y * 1.05);
    for (const { root, moves } of [slim]) for (const strike of moves.slashes) {
      let low = Infinity, deep = 0;
      play(root, strike, () => { const y = Math.min(at(root, 'DEF-footL').y, at(root, 'DEF-footR').y); low = Math.min(low, y); deep = Math.max(deep, -y); });
      expect(low, strike.clip.name).toBeGreaterThan(-0.03);
      expect(deep, strike.clip.name).toBeLessThan(0.03);
    }
  });
  it('sentado, o quadril fica na altura do tronco nos dois corpos', async () => {
    const model = await load();
    const seats = (['atual', 'esbelto'] as const).map((build) => { const { root, moves } = reaper(model, build); play(root, { clip: moves.sit }, () => {}); return at(root, 'DEF-hips').y / root.scale.y; });
    expect(Math.abs(seats[0]! - seats[1]!)).toBeLessThan(0.05);
  });
});
