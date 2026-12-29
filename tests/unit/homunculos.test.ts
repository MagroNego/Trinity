/** Os homúnculos de Crowford têm corpo inteiro: nada se solta nem troca de lugar, nem na falha. A versão com carne está guardada, fora do jogo, e continua funcionando. */
import type { Group, Mesh, Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import * as carne from '../../src/models/guardados/homunculos-carne';
import * as jogo from '../../src/models/homunculos';
import type { Beast, Prey } from '../../src/models/quadruped';

const KINDS = ['twins', 'scorpion', 'archer'] as const, STEP = 1 / 30;
const prey = (more: Partial<Prey>): Prey => ({ x: 0, z: 0, y: 0, heading: 0, state: 'anda', t: 0, down: 1, side: 1, blow: 0, ...more }) as Prey;
const wears = (o: Object3D): Set<string> => { const all = new Set<string>(); o.traverse((m) => { const { material } = m as Mesh; if (material && 'name' in material) all.add(material.name); }); return all; };
const live = (b: Beast, more: Partial<Prey>, seconds: number, see: (t: number) => void) => { for (let t = 0; t < seconds; t += STEP) { b.update(prey({ ...more, t }), STEP, { x: 0, z: 3 }); see(t); } };

describe.each([['do jogo', jogo], ['guardados', carne]] as const)('os homúnculos %s', (_where, from) => {
  it.each(KINDS)('%s não quebra em pose nenhuma, andando, batendo, ferido e morto', (kind) => {
    const beast = from[kind]();
    beast.reset(prey({}));
    for (const state of ['nasce', 'anda', 'golpe', 'ferido', 'aparado', 'derrubado', 'morto'] as const) for (const blow of [0, 1, 2]) live(beast, { state, blow }, 1.7, (t) => beast.root.traverse((o) => { for (const n of [o.position.x, o.position.y, o.position.z, o.rotation.x, o.rotation.y, o.rotation.z, o.scale.x, o.scale.y]) if (!Number.isFinite(n)) throw new Error(`${state} ${blow} ${t.toFixed(2)}`); }));
  });
});

describe('em Crowford', () => {
  it.each(KINDS)('%s: nem carne, nem osso, nem sangue', (kind) => { expect([...wears(jogo[kind]().root)].filter((n) => /carne|osso|sangue|pele/.test(n))).toEqual([]); });
  it.each(KINDS)('%s: a falha é do corpo todo, e nenhuma parte sai do lugar', (kind) => {
    const beast = jogo[kind](), frame = beast.root.children[0] as Group; beast.reset(prey({}));
    // As peças são os grupos; a última é a auréola, que acende e apaga.
    const parts = frame.children.filter((o) => (o as Mesh).isMesh !== true).slice(0, -1), first = new Map<Object3D, { x: number; y: number }>(); let far = 0, dark = 0, lit = 0;
    live(beast, { state: 'vigia' }, 24, () => { for (const o of parts) { const was = first.get(o) ?? { x: o.position.x, y: o.position.y }; first.set(o, was); far = Math.max(far, Math.abs(o.position.y - was.y)); if (!o.visible) dark++; } if (frame.children.filter((o) => (o as Mesh).isMesh !== true).at(-1)!.visible) lit++; });
    expect(far, 'quanto uma parte subiu ou desceu').toBeLessThan(0.3);
    expect(dark, 'pisca em sombra').toBeGreaterThan(0);
    expect(lit, 'a auréola acende').toBeGreaterThan(0);
  });
});
