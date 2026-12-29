/** O desenho das provas da terra: os trigais velhos com a foice fincada, e os postes perdidos com a chama que foge. A conta está em `src/game/deeds.ts`. */
import { BoxGeometry, type BufferGeometry, ConeGeometry, CylinderGeometry, Group, InstancedMesh, Matrix4, type Mesh, PointLight, Quaternion, SphereGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { gasLamp } from '../../models/city';
import { part } from '../../models/lamps';
import { grass } from '../../models/nature';
import { bare } from '../../models/quadruped';
import { DEEDS, POSTES, SEARAS } from '../../world/deeds';
import { TRIALS } from '../deeds';
import { byName, FACING, type Site } from './common';

const wild = (n: number): number => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };
/** O trigo velho: mais claro que o do campo, porque é ele que se procura com os olhos. */
export const DEED_MATERIALS: Record<string, AsciiMaterialDef> = {
  'trigo-velho': { glyphs: "i!;:vY*W", color: '#f0c25a', core: '#ffd98a', ink: [0.5, 1], variety: 0.6, contour: 0, crease: 0, glow: 0.22 },
};
/** Um feixe em pé, com a espiga caindo de um lado, e o que sobra dele: um palmo de palha. */
export function sheaf(tall: boolean): BufferGeometry {
  const tufts = Array.from({ length: tall ? 6 : 3 }, (_, i) => bare((grass(i * 7 + 3, tall ? 1.16 - 0.06 * (i % 3) : 0.2, tall ? 7 : 5).children[0] as Mesh).geometry.clone()).rotateY(i * 2.1).translate((i ? 0.24 : 0) * Math.cos(i * 1.26), 0, (i ? 0.24 : 0) * Math.sin(i * 1.26)));
  return mergeGeometries(tufts.map((g) => { for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n); return g; }))!;
}
/** A foice de quem começou e não terminou, fincada na terra. */
function oldScythe(): Group {
  const bar = (r: number, a: Vector3, b: Vector3) => { const d = b.clone().sub(a); return bare(new CylinderGeometry(r * 0.8, r, d.length(), 6)).applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.clone().normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); };
  const blade = [0, 1, 2, 3, 4].map((i) => { const a = 0.25 + i * 0.3, r = 0.86; return bare(new BoxGeometry(0.3, 0.15 - 0.024 * i, 0.03)).rotateZ(-a).translate(0.2 + Math.sin(a) * r, 1.02 + Math.cos(a) * r - 0.1, 0); });
  return new Group().add(part(mergeGeometries([bar(0.045, new Vector3(-0.42, -0.1, 0.05), new Vector3(0.18, 1.86, 0)), bar(0.03, new Vector3(-0.2, 0.7, 0.03), new Vector3(-0.5, 0.86, 0.12))])!, 'viga'), part(mergeGeometries(blade)!, 'ferro-fundido'));
}

export interface Provas { /** Desenha o estado delas: as que já foram feitas, a que está correndo, e onde está a chama. */ update(time: number, dt: number): void }
/** Quanto a chama corre de uma parada à outra, em metros por segundo. */
const DASH = 15;

export function provas(site: Site): Provas {
  const up = sheaf(true), low = sheaf(false), m = new Matrix4(), q = new Quaternion(), at = new Vector3(), size = new Vector3(), UP = new Vector3(0, 1, 0);
  const fields = SEARAS.map((d, s) => {
    const all = d.sheaves.map(([u, v], i) => { const p = site.at(d.at[0] + u, d.at[1] + v); return { x: p.x, z: p.z, y: site.rise(p.x, p.z), turn: wild(i * 3 + s) * 6.28, size: 0.86 + 0.34 * wild(i * 7 + s), k: 1 }; });
    const [tall, stub] = [up, low].map((g) => { const o = new InstancedMesh(g, (part(g, g === up ? 'trigo-velho' : 'trigo') as Mesh).material, all.length); o.frustumCulled = false; site.roots.push(o); return site.engine.add(o, { layer: 'detail', material: byName, castShadow: false }); }) as [InstancedMesh, InstancedMesh];
    site.build(oldScythe(), d.mark[0], d.mark[1], FACING + 0.3, 'detail');
    return { d, all, tall, stub, was: -1 };
  });
  const posts = POSTES.map((d) => { const l = site.light(gasLamp(26, 11), d.at[0], d.at[1], FACING); l.set(false); return { d, l, on: false }; });
  // Uma chama só serve a todos: só um poste corre por vez.
  const flame = new Group(), glow = new PointLight('#7ea6ff', 16, 9, 1.3), tongue = part(mergeGeometries([bare(new SphereGeometry(0.17, 10, 8)).translate(0, 0.17, 0), bare(new ConeGeometry(0.15, 0.5, 8)).translate(0, 0.5, 0), bare(new ConeGeometry(0.07, 0.3, 6)).translate(0.1, 0.42, 0.04)])!, 'chama-lua');
  glow.position.y = 0.4;
  flame.add(tongue, glow);
  flame.visible = false;
  site.roots.push(flame);
  site.engine.add(flame, { layer: 'character', material: byName, castShadow: false });
  const spot = { x: 0, z: 0, live: false };
  return {
    update(time, dt) {
      const { state, done } = TRIALS, now = state?.now ?? null;
      for (const f of fields) {
        const cut = done(f.d.id) ? 'tudo' : now?.deed === f.d ? now.cut : null, want = (i: number) => (cut === 'tudo' || (cut && cut[i]) ? 0 : 1);
        let moved = f.was < 0;
        f.all.forEach((o, i) => { const w = want(i); if (o.k === w) return; moved = true; o.k = dt === 0 || f.was < 0 ? w : w ? Math.min(1, o.k + dt * 1.4) : Math.max(0, o.k - dt * 7); });
        if (!moved) continue;
        f.was = 1;
        f.all.forEach((o, i) => {
          q.setFromAxisAngle(UP, o.turn);
          f.tall.setMatrixAt(i, m.compose(at.set(o.x, o.y, o.z), q, size.set(o.size, Math.max(0.001, o.k) * o.size, o.size).multiplyScalar(o.k > 0.02 ? 1 : 0.001)));
          f.stub.setMatrixAt(i, m.compose(at, q, size.setScalar(o.k > 0.5 ? 0.001 : o.size)));
        });
        f.tall.instanceMatrix.needsUpdate = f.stub.instanceMatrix.needsUpdate = true;
      }
      for (const p of posts) { const on = done(p.d.id); if (on !== p.on) { p.on = on; p.l.set(on); } }
      const goal = state?.flame ?? null;
      flame.visible = !!goal;
      if (!goal) { spot.live = false; return; }
      if (!spot.live) { const home = site.at(...now!.deed.at); Object.assign(spot, { x: home.x, z: home.z, live: true }); }
      const d = Math.hypot(goal.x - spot.x, goal.z - spot.z), go = Math.min(d, DASH * dt);
      if (d > 0.01) { spot.x += ((goal.x - spot.x) / d) * go; spot.z += ((goal.z - spot.z) / d) * go; }
      // Parada, ela espera pulando no lugar, com pressa.
      flame.position.set(spot.x, site.rise(spot.x, spot.z) + 0.5 + (d > 0.4 ? 0.5 : 0.2 * Math.abs(Math.sin(time * 6))), spot.z);
      flame.rotation.y = time * 3;
      tongue.scale.set(1, 1 + 0.18 * Math.sin(time * 17), 1);
      glow.intensity = 16 + 4 * Math.sin(time * 13);
    },
  };
}
/** Onde se começa cada uma: o que o herói usa. */
export const DEED_MARKS = DEEDS.map((d) => [d.id, d.mark[0], d.mark[1]] as const);
