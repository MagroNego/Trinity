/** Quem passa na rua: anda pela calçada, para um pouco, volta, e dá passagem ao herói. Serve para qualquer cidade grande. */
import type { Object3D } from 'three';
import type { Stroller } from '../../models/townsfolk';
import type { Spot } from '../place';
import { byName, type Site } from './common';

export interface Stroll { readonly way: readonly (readonly [u: number, v: number])[]; readonly loop?: true; readonly pace: number }

/** `make` são as fábricas de corpo, usadas em rodízio. Com `high`, quem anda sobe e desce com o chão. */
export function passersBy(site: Site, make: readonly (() => Stroller)[], strolls: readonly Stroll[], cu: number, cv: number, high = false): (dt: number, hero: Spot, near: (x: number, z: number) => boolean) => void {
  const { engine } = site, passers = strolls.map(({ way, loop, pace }, i) => {
    const body = make[i % make.length]!(), points = way.map(([u, v]) => site.at(cu + u, cv + v)), route = loop ? [...points, points[0]!] : points;
    engine.add(body.root as Object3D, { layer: 'character', material: byName });
    engine.contact(body.root, 0.34, 0.42);
    site.roots.push(body.root);
    return { body, route, loop: !!loop, pace, leg: 0, gone: (i * 7.3) % 5, way: 1, wait: (i * 1.7) % 3, heading: 0, dx: 0, dz: 0, seen: true };
  });
  type Walker = (typeof passers)[number];
  const stroll = (w: Walker, dt: number, hero: Spot, near: (x: number, z: number) => boolean) => {
    const a = w.route[w.leg]!, b = w.route[w.leg + 1]!, long = Math.hypot(b.x - a.x, b.z - a.z);
    w.wait -= dt;
    const go = w.wait <= 0 ? w.pace : 0;
    w.gone += go * dt * w.way;
    if (w.gone > long || w.gone < 0) {
      const next = w.leg + w.way;
      if (next >= 0 && next < w.route.length - 1) { w.leg = next; const c = w.route[next]!, d = w.route[next + 1]!; w.gone = w.way > 0 ? 0 : Math.hypot(d.x - c.x, d.z - c.z); }
      else if (w.loop) { w.leg = 0; w.gone = 0; }
      else { w.gone = Math.min(long, Math.max(0, w.gone)); w.way = -w.way; w.wait = 2.5 + (long % 3); }
    }
    const p = w.route[w.leg]!, q = w.route[w.leg + 1]!, l = Math.hypot(q.x - p.x, q.z - p.z) || 1, x = p.x + ((q.x - p.x) / l) * w.gone, z = p.z + ((q.z - p.z) / l) * w.gone;
    const seen = near(x, z);
    if (seen !== w.seen) w.body.root.visible = w.seen = seen;
    if (!seen) return;
    // Dá passagem: quem está no caminho dele é contornado, e não atravessado.
    const ox = x - hero.x, oz = z - hero.z, d = Math.hypot(ox, oz), room = Math.max(0, 1.15 - d), k = 1 - Math.exp(-7 * dt), away = d > 0.05 ? room / d : 0;
    w.dx += (ox * away - w.dx) * k;
    w.dz += (oz * away - w.dz) * k;
    const want = Math.atan2((q.x - p.x) * w.way, (q.z - p.z) * w.way), off = Math.atan2(Math.sin(want - w.heading), Math.cos(want - w.heading));
    w.heading += off * (1 - Math.exp(-(go ? 6 : 0) * dt));
    w.body.root.position.set(x + w.dx, high ? site.rise(x + w.dx, z + w.dz) : 0, z + w.dz);
    w.body.root.rotation.y = w.heading;
    w.body.step(dt, go);
  };
  return (dt, hero, near) => { for (const w of passers) stroll(w, dt, hero, near); };
}
