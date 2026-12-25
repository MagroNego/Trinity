import type { BufferGeometry, Group, Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { MaterialLibrary } from '../../src/engine/materials/library';
import { castsShadow, lamp, LAMP_MATERIALS, torch } from '../../src/models/lamps';
import { bush, grass, NATURE_MATERIALS, pine, rocks, tree } from '../../src/models/nature';

const MAKERS: Record<string, (seed: number) => Group> = {
  tree, pine, rocks, bush: (s) => bush(s, 0.42, true), grass, torch: (s) => torch(s).object, lamp: () => lamp(1.5, 'vidro-quente', '#fff').object,
};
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
    const known = { ...NATURE_MATERIALS, ...LAMP_MATERIALS };
    for (const m of meshes(make(1))) expect(known).toHaveProperty([nameOf(m)]);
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
  for (const [name, def] of Object.entries({ ...NATURE_MATERIALS, ...LAMP_MATERIALS })) library.define(name, def);
  expect(library.all).toHaveLength(Object.keys(NATURE_MATERIALS).length + Object.keys(LAMP_MATERIALS).length);
});

describe('tochas e lampiões', () => {
  it('fogo e vidro aceso não tapam a própria luz', () => {
    for (const source of [torch(1), lamp(1.5, 'vidro-frio', '#fff')]) {
      const lit = meshes(source.object).filter((m) => !castsShadow(m)).map(nameOf);
      expect(lit.length).toBeGreaterThan(0);
      expect(lit.every((n) => /^(chama|vidro-(quente|frio))$/.test(n))).toBe(true);
    }
  });
  it('a chama depende só da hora, e a luz treme pouco', () => {
    const a = torch(3), b = torch(3), seen = new Set<number>();
    for (let t = 0; t < 4; t += 0.05) { a.burn(t); seen.add(Number(a.light.intensity.toFixed(4))); expect(Math.abs(a.light.intensity / 3.2 - 1)).toBeLessThan(0.12); }
    a.burn(1.7);
    b.burn(1.7);
    expect(a.light.intensity).toBe(b.light.intensity);
    expect(seen.size).toBeGreaterThan(40);
  });
  it('apagada, some a chama e a luz', () => {
    const t = torch(1);
    t.set(false);
    expect(t.light.visible).toBe(false);
    expect(meshes(t.object).filter((m) => nameOf(m) === 'chama').every((m) => !m.parent!.visible)).toBe(true);
  });
});
