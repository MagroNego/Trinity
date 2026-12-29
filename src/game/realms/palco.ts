/** O que se vê das provas e das lutas dos três herdeiros: o trigo do Simão, as comportas da Lídia, os braseiros do Abel, e a roda que se fecha em volta de cada luta. A conta está em `src/game/tasks.ts` e em `src/game/rules.ts`. */
import { type BufferGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, Group, InstancedMesh, Matrix4, type Mesh, PointLight, Quaternion, TorusGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit } from '../../models/kit';
import type { AsciiMaterialDef } from 'glifo3d';
import { brazier, part } from '../../models/lamps';
import { bare } from '../../models/quadruped';
import { EMBERS, GATES, HARVEST, HEARTHS, type HeirId, STANDS } from '../../world/heirs';
import { HEIR } from '../duelists';
import type { Heir } from '../rules';
import { TASKS } from '../tasks';
import { byName, FACING, type Site, wild } from './common';
import { shards } from './passo';
import { sheaf } from './provas';

/** A água que a Lídia segura: tem luz própria, porque na vila é noite e a roda tem de se ver. */
export const HEIR_MATERIALS: Record<string, AsciiMaterialDef> = {
  'agua-viva': { glyphs: "!i:;'", color: '#5fa8e6', core: '#e2f4ff', ink: [0.45, 1], variety: 0.8, contour: 0, crease: 0, hold: 0.3, glow: 0.5, fill: 0.3 },
  'agua-alta': { glyphs: ' .:~=', color: '#2f73a8', core: '#8cc8f0', ink: [0.24, 0.62], variety: 0.7, shade: 0.35, fill: 0.46, glow: 0.1, mirror: 0.4, contour: 0, crease: 0, hold: 0.4, detail: { size: [0.34, 0.34, 0.34], strength: 0.7, flow: [0.09, 0.02, 0.05] } },
};
/** Quem está em cena e onde o herói está. Quem preenche é o jogo, a cada passo. */
export const PALCO: { heir: Heir | null; hero: { x: number; y: number; z: number; heading: number } | null } = { heir: null, hero: null };
export interface Palco { update(time: number, dt: number): void }

/** Quantas peças há na roda, e quanto mais longe que ela elas ficam. */
const RING = { n: 46, out: 0.75 } as const;
/** Um jorro d'água em pé, fino em cima. */
const jet = (): BufferGeometry => mergeGeometries([0, 1, 2].map((i) => bare(new ConeGeometry(0.17 - 0.03 * i, 1.5 - 0.35 * i, 6)).translate(0.16 * Math.cos(i * 2.1), (1.5 - 0.35 * i) / 2, 0.16 * Math.sin(i * 2.1))))!;
/** Uma comporta: dois pilares, a prancha que sobe, a roda de ferro e a água que sai. */
function sluice(): { still: Group; plank: Group; wheel: Group; gush: Mesh } {
  const k = new Kit(), p = new Kit(), still = new Group(), plank = new Group(), wheel = new Group();
  for (const s of [-1, 1]) { k.box('muro', s * 0.86 - 0.2, 0, -0.24, s * 0.86 + 0.2, 1.5, 0.24); k.box('muro-claro', s * 0.86 - 0.25, 1.5, -0.29, s * 0.86 + 0.25, 1.62, 0.29); }
  k.box('viga', -1.06, 1.62, -0.09, 1.06, 1.8, 0.09);
  k.box('muro', -0.66, 0, -0.3, 0.66, 0.12, 0.5);
  p.box('tabua-velha', -0.64, 0.05, -0.06, 0.64, 1.1, 0.06);
  for (const y of [0.3, 0.8]) p.box('ferro', -0.64, y, 0.06, 0.64, y + 0.07, 0.09);
  p.box('ferro', -0.035, 1.1, -0.035, 0.035, 2.05, 0.035);
  still.add(...k.build());
  plank.add(...p.build());
  wheel.add(part(mergeGeometries([bare(new TorusGeometry(0.34, 0.035, 5, 16)), ...[0, 1, 2].map((i) => bare(new CylinderGeometry(0.022, 0.022, 0.66, 5)).rotateZ((i * Math.PI) / 3))])!, 'ferro'));
  wheel.position.set(0, 1.42, 0.2);
  const gush = part(mergeGeometries([bare(new CylinderGeometry(0.5, 0.86, 1.7, 9, 1).scale(1, 1, 0.3)).rotateX(1.25).translate(0, 0.32, 1.05), bare(new CircleGeometry(1.5, 18)).rotateX(-Math.PI / 2).translate(0, 0.05, 2)])!, 'agua-parada') as Mesh;
  return { still, plank, wheel, gush };
}

export function palco(site: Site): Palco {
  const m = new Matrix4(), q = new Quaternion(), at = new Vector3(), size = new Vector3(), UP = new Vector3(0, 1, 0);
  const many = (g: BufferGeometry, name: string, n: number, layer: 'detail' | 'scenery' = 'detail') => { const o = new InstancedMesh(g, (part(g, name) as Mesh).material, n); o.frustumCulled = false; site.roots.push(o); return site.engine.add(o, { layer, material: byName, castShadow: false }) as InstancedMesh; };
  // ---- o trigo
  const [su, sv] = STANDS[0]!.at, wheat = HARVEST.map(([u, v], i) => { const p = site.at(su + u, sv + v); return { x: p.x, z: p.z, y: site.rise(p.x, p.z), turn: wild(i * 5 + 2) * 6.28, size: 0.92 + 0.3 * wild(i * 7 + 1), k: 1 }; });
  const tall = many(sheaf(true), 'trigo-velho', wheat.length), stub = many(sheaf(false), 'trigo', wheat.length);
  let sown = false;
  // ---- as comportas
  const gates = GATES.map((g, i) => {
    const { still, plank, wheel, gush } = sluice(), turn = FACING + [0.2, -0.3, 0.1][i]!;
    for (const o of [still, plank, wheel]) { const y = o.position.y; site.build(o, g.at[0], g.at[1], turn); o.position.y += y; }
    // A roda fica na frente da viga, para o lado da câmera.
    wheel.position.x += Math.sin(turn) * 0.2; wheel.position.z += Math.cos(turn) * 0.2;
    site.lay(gush, g.at[0], g.at[1], turn);
    gush.visible = false;
    return { plank, wheel, gush, base: plank.position.y, k: 0 };
  });
  // ---- os braseiros do caminho, e as três fogueiras da luta
  const [au, av] = STANDS[2]!.at, trail = EMBERS.map(([u, v], i) => ({ l: site.light(brazier(i + 21, { height: 0.78, intensity: 7.5, distance: 8 }), u, v), on: true }));
  const hearths = HEARTHS.map(([u, v], i) => ({ l: site.light(brazier(i + 31, { height: 0.5, intensity: 7, distance: 7.5 }), au + u, av + v), on: true }));
  const light = (o: { l: ReturnType<typeof brazier>; on: boolean }, on: boolean) => { if (o.on !== on) { o.on = on; o.l.set(on); } };
  // ---- a brasa na mão
  const ember = new Group(), warm = new PointLight('#ffb066', 9, 7, 1.3), tongue = part(mergeGeometries([bare(new ConeGeometry(0.11, 0.42, 8)).translate(0, 0.21, 0), bare(new ConeGeometry(0.06, 0.26, 6)).translate(0.07, 0.15, 0.03)])!, 'chama');
  ember.add(tongue, warm);
  ember.visible = false;
  site.roots.push(ember);
  site.engine.add(ember, { layer: 'character', material: byName, castShadow: false });
  // ---- a roda de cada luta, e a água da Lídia
  const pieces: Readonly<Record<HeirId, readonly [BufferGeometry, string]>> = { simao: [sheaf(true), 'trigo-velho'], lidia: [jet(), 'agua-viva'], abel: [(shards(5, 0.95) as Mesh).geometry, 'pedra-neve'] };
  const rings = STANDS.map((s) => {
    const mid = site.at(...s.at), spots = Array.from({ length: RING.n }, (_, i) => { const a = (i / RING.n) * Math.PI * 2, r = HEIR.ring + RING.out + 0.35 * (wild(i * 3 + 1) - 0.5), x = mid.x + Math.sin(a) * r, z = mid.z + Math.cos(a) * r; return { x, z, y: site.rise(x, z), turn: wild(i * 11) * 6.28, size: 1.05 + 0.5 * wild(i * 5 + 3) }; });
    const o = many(pieces[s.id][0], pieces[s.id][1], RING.n);
    o.visible = false;
    return { s, o, spots, k: 0 };
  });
  const [lu, lv] = STANDS[1]!.at, pool = site.lay(part(bare(new CircleGeometry(HEIR.ring + 1.1, 40)).rotateX(-Math.PI / 2), 'agua-alta') as Mesh, lu, lv), floor = pool.position.y;
  pool.visible = false;
  let tide = 0;
  return {
    update(time, dt) {
      const { state, done } = TASKS, now = state?.now ?? null, { heir, hero } = PALCO;
      const reaping = now?.id === 'simao', cleared = done('simao');
      let moved = !sown;
      wheat.forEach((o, i) => { const want = reaping ? (now.cut[i] ? 0 : 1) : cleared ? 0 : 1; if (o.k === want) return; moved = true; o.k = !sown || dt === 0 ? want : want ? Math.min(1, o.k + dt * 1.2) : Math.max(0, o.k - dt * 7); });
      if (moved) {
        sown = true;
        wheat.forEach((o, i) => { q.setFromAxisAngle(UP, o.turn); tall.setMatrixAt(i, m.compose(at.set(o.x, o.y, o.z), q, size.set(o.size, Math.max(0.001, o.k) * o.size, o.size).multiplyScalar(o.k > 0.02 ? 1 : 0.001))); stub.setMatrixAt(i, m.compose(at, q, size.setScalar(o.k > 0.5 ? 0.001 : o.size))); });
        tall.instanceMatrix.needsUpdate = stub.instanceMatrix.needsUpdate = true;
      }
      gates.forEach((g, i) => {
        const open = done('lidia') || (now?.id === 'lidia' && now.open[i]!);
        g.k += ((open ? 1 : 0) - g.k) * Math.min(1, dt * (open ? 5 : 2.4) + (dt === 0 ? 1 : 0));
        g.plank.position.y = g.base + 0.78 * g.k;
        g.wheel.rotation.z = -g.k * Math.PI * 2.5;
        g.gush.visible = g.k > 0.15;
        g.gush.scale.z = Math.max(0.05, g.k);
      });
      const carrying = now?.id === 'abel' ? now : null;
      // Feita a prova, só o da curva e o que chegou até ele ficam: a tela aguenta poucas luzes de uma vez.
      const dueling = heir?.mode === 'luta';
      trail.forEach((o, i) => light(o, !dueling && (i === 0 || (carrying ? i <= carrying.stop && i > carrying.stop - 2 : done('abel') && i === trail.length - 1))));
      hearths.forEach((o, i) => light(o, heir?.post.kind === 'herdeiro-neve' && dueling ? heir.fires[i]?.lit ?? false : false));
      ember.visible = !!carrying?.held && !!hero;
      if (carrying?.held && hero) {
        const k = 0.35 + 0.65 * (carrying.left / carrying.whole), blown = carrying.blow === 'sopra' ? 1 : carrying.blow === 'avisa' ? 0.4 : 0;
        ember.position.set(hero.x + Math.sin(hero.heading + 0.75) * 0.5, hero.y + 1.18, hero.z + Math.cos(hero.heading + 0.75) * 0.5);
        tongue.scale.set(k * 1.5, k * (1.7 + 0.25 * Math.sin(time * 21)), k * 1.5);
        tongue.rotation.set(-0.9 * blown + 0.1 * Math.sin(time * 13), 0, 0.8 * blown);
        warm.intensity = 9 * k * (1 + 0.15 * Math.sin(time * 17));
      }
      for (const r of rings) {
        const want = heir?.post.kind === r.s.kind && heir.mode === 'luta' ? 1 : 0;
        if (!want && r.k === 0) { r.o.visible = false; continue; }
        r.k = want ? Math.min(1, r.k + dt * 1.6) : Math.max(0, r.k - dt * 1.3);
        r.o.visible = r.k > 0;
        r.spots.forEach((p, i) => {
          // Sobe em onda, dando a volta; a água não para quieta.
          const up = Math.min(1, Math.max(0, r.k * 2 - (i / RING.n))), live = r.s.id === 'lidia' ? 0.75 + 0.35 * Math.sin(time * 5 + i * 1.7) : 1, sway = r.s.id === 'simao' ? 0.1 * Math.sin(time * 1.9 + i) : 0;
          q.setFromAxisAngle(UP, p.turn + sway);
          r.o.setMatrixAt(i, m.compose(at.set(p.x, p.y, p.z), q, size.set(p.size, Math.max(0.001, up * up * (3 - 2 * up)) * p.size * live, p.size)));
        });
        r.o.instanceMatrix.needsUpdate = true;
      }
      const level = heir?.post.kind === 'herdeira-chuva' ? heir.tide : 0;
      tide += (level - tide) * Math.min(1, dt * 4);
      pool.visible = tide > 0.015;
      pool.position.y = floor + 0.02 + 0.46 * tide;
    },
  };
}
