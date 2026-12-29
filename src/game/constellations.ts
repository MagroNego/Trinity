/** As constelações que os homúnculos abrem no chão: as estrelas caem uma por uma, os fios se ligam, e a figura fecha. A faixa vermelha é onde não se pode estar. */
import { BoxGeometry, type BufferGeometry, Group, type Mesh, type Object3D, PlaneGeometry } from 'three';
import type { AsciiEngine } from 'glifo3d';
import { STARS } from '../world/crowford';
import { part } from '../models/lamps';
import { bare } from './arena';
import { SIGN, type SignMark, starsOf } from './rules';

const byName = (_: Object3D, source: { name: string }) => source.name, smooth = (a: number, b: number, v: number) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
const cross = (): BufferGeometry[] => [bare(new BoxGeometry(0.62, 0.04, 0.15)), bare(new BoxGeometry(0.15, 0.04, 0.62))];
interface Drawn { readonly root: Group; readonly stars: Group[]; readonly lines: { root: Group; core: Mesh; band: Mesh }[]; id: number }
/** Mais estrelas e fios do que a maior figura tem. */
const MOST = 11, POOL = 4;

export class Constellations {
  private readonly pool: Drawn[] = [];
  constructor(private readonly engine: AsciiEngine) {}
  private take(id: number): Drawn {
    let d = this.pool.find((o) => o.id === id) ?? this.pool.find((o) => o.id === 0);
    if (!d) {
      if (this.pool.length >= POOL) d = this.pool[0]!;
      else {
        const root = new Group(), stars = Array.from({ length: MOST }, () => { const g = new Group(); for (const c of cross()) g.add(part(c, 'homunculo-estrela')); root.add(g); return g; });
        const lines = Array.from({ length: MOST }, () => { const g = new Group(), core = part(bare(new BoxGeometry(0.11, 0.03, 1).translate(0, 0, 0.5)), 'homunculo-fio'), band = part(bare(new PlaneGeometry(SIGN.wide * 2, 1).rotateX(-Math.PI / 2).translate(0, -0.02, 0.5)), 'aviso-fundo'); g.add(core, band); root.add(g); return { root: g, core, band }; });
        this.engine.add(root, { layer: 'detail', material: byName, castShadow: false }); d = { root, stars, lines, id: 0 }; this.pool.push(d);
      }
    }
    d.id = id;
    return d;
  }
  /** `rise` é a altura do chão em cada ponto. */
  update(signs: readonly SignMark[], rise: (x: number, z: number) => number): void {
    for (const d of this.pool) if (d.id && !signs.some((s) => s.id === d.id)) { d.id = 0; d.root.visible = false; }
    for (const s of signs.slice(-POOL)) {
      const d = this.take(s.id), at = starsOf(s), { lines } = STARS[s.sign], k = s.t / s.fuse, gone = s.done ? Math.max(0.001, 1 - (s.t - s.fuse) / SIGN.fade) : 1;
      d.root.visible = true;
      d.stars.forEach((g, i) => {
        const p = at[i]; g.visible = !!p; if (!p) return;
        // Cai do alto, e bate no lugar.
        const fall = smooth(0.3 * (i / at.length), 0.3 * (i / at.length) + 0.16, k);
        g.position.set(p.x, rise(p.x, p.z) + 0.09 + 5 * (1 - fall) ** 2, p.z); g.rotation.y = 0.785 + s.t * 1.4; g.scale.setScalar((0.5 + 0.5 * fall) * (s.done ? 1.7 * gone : 1));
      });
      d.lines.forEach((l, i) => {
        const pair = lines[i]; l.root.visible = !!pair; if (!pair) return;
        const a = at[pair[0]]!, b = at[pair[1]]!, ya = rise(a.x, a.z) + 0.08, yb = rise(b.x, b.z) + 0.08, flat = Math.hypot(b.x - a.x, b.z - a.z), grow = smooth(0.34 + 0.3 * (i / lines.length), 0.62 + 0.3 * (i / lines.length), k);
        l.root.position.set(a.x, ya, a.z); l.root.rotation.set(-Math.atan2(yb - ya, flat), Math.atan2(b.x - a.x, b.z - a.z), 0, 'YXZ');
        const long = Math.hypot(flat, yb - ya); l.core.scale.set(s.done ? 3.4 * gone : 1, 1, Math.max(0.001, long * grow)); l.band.scale.set(Math.max(0.001, s.done ? 0.001 : smooth(0.28, 0.6, k)), 1, long);
      });
    }
  }
}
