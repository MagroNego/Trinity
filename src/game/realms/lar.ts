/**
 * O desenho do que se colhe e da casa dele: os pés em cada lugar de coleta, de pé ou já colhidos, a ferramenta batendo, e o terreiro, com os canteiros
 * no ponto em que estão e a árvore de maestria com os botões que ele já abriu. As contas estão em `src/game/life.ts`; onde fica tudo, em
 * `src/world/gather.ts`.
 */
import { Box3, BufferGeometry, Group, InstancedMesh, Matrix4, type Mesh, Quaternion, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { barrel, fence, house, woodpile } from '../../models/buildings';
import { gear } from '../../models/gear';
import { flowers } from '../../models/nature';
import { bed, FEW, FRUITS, oven, plot, ROWS, sapling, workbench } from '../../models/plots';
import { HOME, HOME_SPOTS, type Spot as Pick, SPOTS } from '../../world/gather';
import { FIELD, STRIKE } from '../foraging';
import { bedsOf, type Branch, BRANCHES, nowGrows, type Raw, RAW, ripe, standing, TALENT_IDS, TALENTS, type Tool, toolArt } from '../life';
import type { Spot } from '../place';
import { byName, FACING, HOUSE, type Site, wild } from './common';

/** Quem se usa e o que se colhe, para as regras do jogo saberem de quem ele está perto. */
export const LAR_MARKS = [...HOME_SPOTS, ...SPOTS.map((s) => [s.id, ...s.at] as const)] as const;
export const LAR_HAVEN = [HOME.at[0], HOME.at[1], HOME.haven] as const;
/** Tronco, copa e pedra na grade do cenário; o miúdo e o que tem brilho, na fina. */
const FINE = /^(pe-(?!betula)|capim|trigo|ferro-fundido|vidro|ferragem|janela|porta|travessa|botao)/, LIT = /^(vidro|janela|pe-(?!betula|folha))/;
/** Até onde se desenha o que está nos lugares de coleta: um pouco além da tela. */
const SIGHT = 40;
/** Quantas formas diferentes há de cada coisa: três bastam, viradas cada uma para um lado. */
const SHAPES = 3;

interface Stand { readonly spot: Pick; readonly root: Group; readonly kinds: ReadonlyMap<Raw, { up: Group; left: Group; sway: number }>; readonly at: Spot; k: number; hit: number }

export function lar(site: Site): (time: number, dt: number, hero: Spot & { speed: number }) => void {
  const { engine } = site, UP = new Vector3(0, 1, 0), made = new Map<string, ReturnType<typeof plot>>();
  const mould = (r: Raw, seed: number) => { const key = `${r}${seed}`; let m = made.get(key); if (!m) made.set(key, (m = plot(r, seed))); return m; };

  // ------------------------------------------------------------------------------------------------ os lugares de coleta
  const stands: Stand[] = SPOTS.map((spot, i) => {
    const root = new Group(), kinds = new Map([...new Set(spot.grows)].map((r) => { const m = mould(r, i % SHAPES), up = m.up.clone(), left = m.left.clone(); up.visible = left.visible = false; root.add(up, left); return [r, { up, left, sway: m.sway }] as const; }));
    site.mount(root, spot.at[0], spot.at[1], spot.turn, 0, FINE, LIT).scale.setScalar(0.92 + 0.2 * wild(i * 5.3));
    root.visible = false;
    return { spot, root, kinds, at: site.at(...spot.at), k: -1, hit: 9 };
  });

  // ------------------------------------------------------------------------------------------------------------ a casa
  const [hu, hv] = HOME.house, home = site.home(house({ width: 3.6, length: 3, walls: 2.3, roof: 1.6, skin: 'tabua', front: [{ kind: 'door', x: 0.5, width: 0.86, bottom: 0.14, height: 1.78 }, { kind: 'window', x: -0.86, width: 0.6, bottom: 0.98, height: 0.74 }] }), hu, hv);
  site.screen(home.object, hu, hv, 3.6, 3, 3.9 * HOUSE.y);
  site.mount(oven(), HOME.stove[0], HOME.stove[1], FACING, 0, FINE, LIT);
  site.mount(workbench(), HOME.bench[0], HOME.bench[1], FACING, 0, FINE, LIT);
  site.build(barrel(), 42.4, 133.5); site.build(barrel(0.6, 0.21), 34.9, 132.9); site.build(woodpile(3), 42.6, 131.7);
  // A cerca fecha os fundos e abre para o caminho.
  site.build(fence([[0, 0], [2.4, 0.1], [4.4, 0]]), 29.4, 133.8);
  site.build(fence([[0, 0], [2.3, -0.1], [4.4, 0.1]]), 47.8, 132.8);
  for (const [u, v, i] of [[38, 133.7, 1], [41.9, 134, 2], [46.6, 134.6, 3], [49.6, 134.5, 4]] as const) site.plant(flowers(i + 5, i % 2 ? 'amarela' : 'branca', 7, 0.4), u, v);

  const beds = HOME.beds.map(([u, v]) => { const o = site.mount(bed(), u, v, FACING, 0, /^travessa$/, /^$/), p = site.at(u, v); o.visible = false; return { o, ...p, y: site.rise(p.x, p.z) }; });
  /** O que cresce nos canteiros: uma malha por parte de cada planta, feita quando se planta a primeira. */
  interface Crop { readonly body: InstancedMesh[]; readonly fruit: InstancedMesh[] }
  const crops = new Map<Raw, Crop>(), swarm = (all: readonly Group[]): InstancedMesh[] => {
    const by = new Map<string, { at: Mesh; parts: BufferGeometry[] }>();
    for (const g of all) for (const c of g.children as Mesh[]) c.traverse((o) => { const m = o as Mesh; if (!m.isMesh) return; const { name } = m.material as { name: string }, plainer = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()); for (const a of Object.keys(plainer.attributes)) if (a !== 'position' && a !== 'normal') plainer.deleteAttribute(a); const e = by.get(name) ?? { at: m, parts: [] }; e.parts.push(plainer); by.set(name, e); });
    return [...by.values()].map(({ at, parts }) => { const o = new InstancedMesh(mergeGeometries(parts)!, at.material, ROWS.length * HOME.beds.length); o.count = 0; o.frustumCulled = false; site.roots.push(o); return engine.add(o, { layer: (_m, s) => (FINE.test(s.name) ? 'detail' : 'scenery'), material: byName, castShadow: false }); });
  };
  const cropOf = (r: Raw): Crop => { let c = crops.get(r); if (!c) { const m = mould(r, 0); crops.set(r, (c = FRUITS.has(r) ? { body: swarm([m.left]), fruit: swarm([m.up]) } : { body: swarm([m.up]), fruit: [] })); } return c; };

  const talents = Object.fromEntries((Object.keys(BRANCHES) as Branch[]).map((b) => [b, TALENT_IDS.filter((t) => TALENTS[t].branch === b)])) as unknown as Record<Branch, typeof TALENT_IDS>;
  const tree = sapling(Object.fromEntries((Object.keys(BRANCHES) as Branch[]).map((b) => [b, talents[b].reduce((n, t) => n + TALENTS[t].top, 0)])) as Record<Branch, number>);
  site.mount(tree.object, HOME.tree[0], HOME.tree[1], FACING, 0, FINE, LIT);

  // ------------------------------------------------------------------------------------------------------- a ferramenta
  const tools = new Map<string, Group>(), toolOf = (t: Tool, level: 1 | 2 | 3): Group => {
    const id = toolArt(t, level);
    let g = tools.get(id);
    if (!g) {
      // O cabo fica embaixo e a cabeça em cima, na altura de quem trabalha: o giro parte da ponta do cabo.
      const model = gear(id), box = new Box3().setFromObject(model), size = box.getSize(new Vector3()), mid = box.getCenter(new Vector3()), k = 1.05 / Math.max(size.x, size.y);
      model.position.set(-mid.x * k, -box.min.y * k, -mid.z * k); model.scale.setScalar(k);
      g = new Group().add(model);
      site.roots.push(g);
      engine.add(g, { layer: 'detail', material: byName });
      tools.set(id, g);
    }
    return g;
  };

  const m = new Matrix4(), q = new Quaternion(), p = new Vector3(), s = new Vector3(), yard = site.at(...HOME.at);
  /** Troca o que se vê num ponto: a coisa inteira, ou o que sobrou dela. */
  const show = (e: Stand, raw: Raw, up: boolean): void => { for (const [r, v] of e.kinds) { v.left.visible = r === raw && (!up || FRUITS.has(r)); v.up.visible = r === raw && up; } };
  let was = '';
  return (time, dt, hero) => {
    const { journey: j, toil } = FIELD;
    for (const e of stands) {
      const near = !!j && Math.hypot(e.at.x - hero.x, e.at.z - hero.z) < SIGHT;
      e.root.visible = near;
      if (!near) { e.k = -1; continue; }
      const up = standing(j, e.spot), { grows } = e.spot, raw = up ? nowGrows(j.life, e.spot) : grows[((j.life.picked[e.spot.id]?.[1] ?? 1) - 1) % grows.length]!, v = e.kinds.get(raw)!;
      // Quem chega encontra como está; quem fica vê voltar a nascer.
      const want = up ? 1 : 0;
      e.k = e.k < 0 || dt === 0 ? want : want ? Math.min(1, e.k + dt * 1.1) : 0;
      show(e, raw, up);
      const grow = e.k >= 1 ? 1 : Math.max(0.02, 1 - (1 - e.k) ** 2 * (1 + 1.6 * e.k)), hit = toil?.id === e.spot.id && toil.struck ? toil.t - toil.each * STRIKE : 9;
      e.hit = hit < 9 ? hit : e.hit + dt;
      const shake = e.hit < 0.5 ? v.sway * Math.sin(e.hit * 34) * Math.exp(-e.hit * 8) : 0;
      v.up.scale.setScalar(grow);
      v.up.rotation.set(shake, 0, shake * 0.7);
      v.left.rotation.set(shake * 0.4, 0, shake * 0.3);
    }
    // A ferramenta, presa à luz da lanterna, bate no que ele está colhendo: sobe devagar e desce de uma vez.
    for (const g of tools.values()) g.visible = false;
    if (toil && j) {
      const e = stands.find((o) => o.spot.id === toil.id);
      if (e) {
        const g = toolOf(toil.tool, Math.max(1, j.life.tools[toil.tool]) as 1 | 2 | 3), dx = hero.x - e.at.x, dz = hero.z - e.at.z, d = Math.hypot(dx, dz) || 1, k = toil.t / toil.each, tall = RAW[toil.raw].stuff === 'arvore' ? 0.55 : 0.1, up = k < STRIKE ? k / STRIKE : 1;
        const swing = k < STRIKE ? -0.95 + 0.3 * Math.sin(up * Math.PI) - 0.2 * up + 1.75 * up ** 5 : 0.6 - 1.35 * ((k - STRIKE) / (1 - STRIKE)) ** 2;
        g.visible = true;
        g.position.set(e.at.x + (dx / d) * 0.95, site.rise(e.at.x, e.at.z) + tall, e.at.z + (dz / d) * 0.95);
        // O modelo olha para +z: vira de lado para quem vê, e o giro o leva até o alvo.
        g.rotation.set(0, Math.atan2(-dx, -dz) - Math.PI / 2, 0);
        g.rotateZ(-swing);
      }
    }
    const here = !!j && Math.hypot(yard.x - hero.x, yard.z - hero.z) < SIGHT + 8;
    if (!here) { if (was !== 'longe') { was = 'longe'; for (const c of crops.values()) for (const o of [...c.body, ...c.fruit]) o.visible = false; } return; }
    // Os canteiros só se refazem quando algum muda de tamanho o bastante para se ver.
    const open = bedsOf(j.life), stage = j.life.beds.map((b, i) => (b ? `${b.crop}${Math.floor(ripe(j, i) * 24)}` : '-')).join() + open;
    if (stage !== was) {
      was = stage;
      beds.forEach((b, i) => { b.o.visible = i < open; });
      const rows = new Map<Raw, { bed: number; k: number }[]>();
      j.life.beds.forEach((b, i) => { if (b && i < open) rows.set(b.crop, [...(rows.get(b.crop) ?? []), { bed: i, k: ripe(j, i) }]); });
      for (const r of crops.keys()) if (!rows.has(r)) rows.set(r, []);
      for (const [r, all] of rows) {
        const c = cropOf(r), few = FRUITS.has(r) || r === 'cogumelo', at = few ? FEW : ROWS, size = few ? 0.6 : 0.72, body: Matrix4[] = [], fruit: Matrix4[] = [];
        for (const { bed: i, k } of all) {
          const b = beds[i]!;
          at.forEach(([x, z], n) => {
            const cos = Math.SQRT1_2, w = x * cos + z * cos, h = -x * cos + z * cos, big = size * (0.88 + 0.24 * wild(i * 9 + n)) * (0.2 + 0.8 * k);
            q.setFromAxisAngle(UP, wild(i * 3 + n * 7) * 6.28);
            m.compose(p.set(b.x + w, b.y + 0.15, b.z + h), q, s.setScalar(big));
            body.push(m.clone());
            if (k >= 1) fruit.push(m.clone());
          });
        }
        for (const [list, put] of [[c.body, body], [c.fruit, fruit]] as const) for (const o of list) { o.count = put.length; o.visible = put.length > 0; put.forEach((n, i) => o.setMatrixAt(i, n)); o.instanceMatrix.needsUpdate = true; }
      }
    }
    // Um botão por ponto aprendido; o que acabou de abrir cresce.
    for (const b of Object.keys(talents) as Branch[]) {
      const n = talents[b].reduce((sum, t) => sum + j.life.learned[t], 0);
      tree.buds[b].forEach((o, i) => { const on = i < n; o.visible = on; tree.dark[b][i]!.visible = !on; });
    }
    tree.object.rotation.z = 0.008 * Math.sin(time * 0.9);
  };
}
