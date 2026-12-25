import { Box3, type BufferGeometry, type Group, type Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { MaterialLibrary } from '../../src/engine/materials/library';
import { barrel, bridge, BUILDING_MATERIALS, buildingCastsShadow, buildingLayer, fence, house, well, woodpile } from '../../src/models/buildings';
import { brazier, castsShadow, lamp, LAMP_MATERIALS, torch } from '../../src/models/lamps';
import { crystal, MAGIC_MATERIALS } from '../../src/models/magic';
import { CAST_MATERIALS } from '../../src/models/cast';
import { fallenWeapon } from '../../src/models/fallen';
import { scythe } from '../../src/models/scythe';
import { iceAxe } from '../../src/models/valkyrie';
import { bush, flowers, grass, lilies, NATURE_MATERIALS, pebbles, pine, reeds, rocks, tree } from '../../src/models/nature';
import { waterfall, WATERFALL_MATERIALS } from '../../src/models/waterfall';

const MAKERS: Record<string, (seed: number) => Group> = {
  tree, pine, rocks, bush: (s) => bush(s, 0.42, true), grass, flowers: (s) => flowers(s, 'roxa'), reeds, lilies, pebbles, torch: (s) => torch(s).object, brazier: (s) => brazier(s).object, crystal: (s) => crystal(s).object, scythe: () => scythe().object, iceAxe: () => iceAxe().object, sword: () => fallenWeapon('guerreiro'), spear: () => fallenWeapon('lanceiro'), maul: () => fallenWeapon('bruto'), bridge: () => bridge(),
  waterfall: () => waterfall({ at: [0, 0], turn: 0, left: [[-6, -4], [-2, -1]], right: [[2, -1], [6, -4]], bed: [[0, -8, 0.6, 1], [0, 0, 0.6, 1]] }).object,
  lamp: () => lamp(1.5, 'vidro-quente', '#fff').object, house: () => house().object, shed: () => house({ skin: 'tabua', chimney: false, roof: 0.9, shutters: false }).object,
  barrel: () => barrel(), well: () => well(), woodpile: (s) => woodpile(s), fence: () => fence([[0, 0], [2, 1], [2.5, 3]]),
};
const ALL = { ...NATURE_MATERIALS, ...LAMP_MATERIALS, ...BUILDING_MATERIALS, ...MAGIC_MATERIALS, ...CAST_MATERIALS, ...WATERFALL_MATERIALS };
const meshes = (g: Group) => { const out: Mesh[] = []; g.traverse((o) => { if ((o as Mesh).isMesh) out.push(o as Mesh); }); return out; };
const nameOf = (m: Mesh) => (m.material as { name: string }).name;
const numbers = (g: BufferGeometry, name: string) => Array.from(g.getAttribute(name).array);

describe.each(Object.entries(MAKERS))('modelo por código: %s', (_name, make) => {
  it('a mesma semente dá a mesma forma', () => {
    const [a, b] = [meshes(make(5)), meshes(make(5))];
    expect(a.map((m) => numbers(m.geometry, 'position'))).toEqual(b.map((m) => numbers(m.geometry, 'position')));
  });
  it('não tem número inválido, e toda normal tem comprimento 1', () => {
    for (let seed = 0; seed < 12; seed++) for (const m of meshes(make(seed))) {
      const p = numbers(m.geometry, 'position'), n = numbers(m.geometry, 'normal');
      expect(p.length).toBeGreaterThan(0);
      expect(p.every(Number.isFinite)).toBe(true);
      let worst = 0;
      for (let i = 0; i < n.length; i += 3) worst = Math.max(worst, Math.abs(Math.hypot(n[i]!, n[i + 1]!, n[i + 2]!) - 1));
      expect(worst, `semente ${seed}, ${nameOf(m)}`).toBeLessThan(1e-3);
    }
  });
  it('só usa materiais definidos junto com ele', () => {
    // Água e grama são do jogo: a cachoeira só continua as que já existem na cena.
    for (const m of meshes(make(1))) expect({ ...ALL, grama: 1, agua: 1 }).toHaveProperty([nameOf(m)]);
  });
});

it('sementes diferentes dão formas diferentes', () => {
  for (const make of [tree, pine, rocks, bush, grass]) {
    const all = (seed: number) => meshes(make(seed)).flatMap((m) => numbers(m.geometry, 'position'));
    expect(all(1)).not.toEqual(all(2));
  }
});

it('a engine aceita todos os materiais dos modelos', () => {
  const library = new MaterialLibrary();
  for (const [name, def] of Object.entries(ALL)) library.define(name, def);
  expect(library.all).toHaveLength(Object.keys(NATURE_MATERIALS).length + Object.keys(LAMP_MATERIALS).length + Object.keys(BUILDING_MATERIALS).length + Object.keys(MAGIC_MATERIALS).length + Object.keys(CAST_MATERIALS).length + Object.keys(WATERFALL_MATERIALS).length);
});

describe('tochas e lampiões', () => {
  it('fogo e vidro aceso não tapam a própria luz', () => {
    for (const source of [torch(1), brazier(1), lamp(1.5, 'vidro-frio', '#fff'), crystal(1)]) {
      const lit = meshes(source.object).filter((m) => !castsShadow(m) && !m.userData.open).map(nameOf);
      expect(lit.length).toBeGreaterThan(0);
      expect(lit.every((n) => /^(chama|brasa|cristal|magia|vidro-(quente|frio))$/.test(n))).toBe(true);
    }
  });
  it('a chama depende só da hora, e a luz treme pouco', () => {
    const a = brazier(3), b = brazier(3), rest = 6.4, seen = new Set<number>();
    for (let t = 0; t < 4; t += 0.05) { a.burn(t); seen.add(Number(a.light.intensity.toFixed(4))); expect(Math.abs(a.light.intensity / rest - 1)).toBeLessThan(0.12); }
    a.burn(1.7);
    b.burn(1.7);
    expect(a.light.intensity).toBe(b.light.intensity);
    expect(seen.size).toBeGreaterThan(40);
  });
  it('apagada, some a chama e a luz, e no braseiro ficam as brasas', () => {
    const t = brazier(1);
    t.set(false);
    expect(t.light.visible).toBe(false);
    expect(meshes(t.object).filter((m) => nameOf(m) === 'chama').every((m) => !m.parent!.visible)).toBe(true);
    expect(meshes(t.object).filter((m) => nameOf(m) === 'brasa').map((m) => m.visible && m.parent!.visible)).toEqual([true]);
  });
});

it('magia: a mesma hora dá a mesma cena, a luz só pulsa, e apagada sobra o cristal sem luz', () => {
  {
    const [a, b] = [crystal(4), crystal(4)], where = (s: typeof a) => meshes(s.object).map((m) => m.position.toArray());
    a.burn(9); a.burn(2.3); b.burn(2.3);
    expect(where(a)).toEqual(where(b));
    const seen = Array.from({ length: 200 }, (_, i) => { a.burn(i * 0.05); return a.light.intensity; });
    expect(Math.max(...seen) / Math.min(...seen)).toBeLessThan(1.5);
    a.set(false);
    expect(a.light.visible).toBe(false);
  }
  const c = crystal(1);
  c.set(false);
  expect(meshes(c.object).filter((m) => nameOf(m) === 'cristal').every((m) => m.visible)).toBe(true);
});

describe('construções', () => {
  const area = (m: Mesh) => { let sum = 0; const p = numbers(m.geometry, 'position'); for (let i = 0; i < p.length; i += 9) { const [ax, ay, az, bx, by, bz, cx, cy, cz] = p.slice(i, i + 9) as number[]; const u = [bx! - ax!, by! - ay!, bz! - az!], v = [cx! - ax!, cy! - ay!, cz! - az!]; sum += Math.hypot(u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!) / 2; } return sum; };
  const named = (g: Group, name: string) => meshes(g).filter((m) => nameOf(m) === name);

  it('as janelas trocam de vidro ao acender, e só o vidro e a fumaça deixam a luz passar', () => {
    const h = house();
    h.set(true);
    expect([named(h.object, 'janela-acesa')[0]!.visible, named(h.object, 'janela-apagada')[0]!.visible, h.light.visible]).toEqual([true, false, true]);
    h.set(false);
    expect([named(h.object, 'janela-acesa')[0]!.visible, named(h.object, 'janela-apagada')[0]!.visible, h.light.visible]).toEqual([false, true, false]);
    for (const m of meshes(h.object)) expect(buildingCastsShadow(m)).toBe(!/^(janela|fumaca)/.test(nameOf(m)));
  });
  it('um vão tira parede: a área de reboco cai com cada janela a mais', () => {
    const window = (x: number) => ({ kind: 'window' as const, x, width: 0.6, bottom: 1, height: 0.7 });
    const wall = (openings: ReturnType<typeof window>[]) => area(named(house({ front: openings, side: [] }).object, 'reboco')[0]!);
    // Sai o buraco (0,42 m²) e entram as quatro faces de dentro dele (0,22 m de fundo).
    expect(wall([]) - wall([window(0.5)])).toBeCloseTo(0.6 * 0.7 - 2 * (0.6 + 0.7) * 0.22, 5);
    expect(wall([]) - wall([window(0.5), window(-0.5)])).toBeCloseTo(2 * (0.6 * 0.7 - 2 * (0.6 + 0.7) * 0.22), 5);
  });
  it('a casa é bem mais alta que o personagem, e telhado e chaminé ficam na grade do cenário', () => {
    const h = house(), box = new Box3().setFromObject(h.object);
    expect(box.max.y).toBeGreaterThan(3.5);
    expect(box.min.y).toBeGreaterThanOrEqual(0);
    const source = (name: string) => buildingLayer(named(h.object, name)[0]!, { name });
    expect([source('telha'), source('chamine'), source('reboco'), source('viga')]).toEqual(['scenery', 'scenery', 'detail', 'detail']);
  });
});
