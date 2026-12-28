/** O relevo: a água no fundo do vale, o que se construiu em chão plano, ladeira que não esconde ninguém, e a malha na mesma altura do pé. */
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { describe, expect, it } from 'vitest';
import { drape, level } from '../../src/game/realms/drape';
import { carve } from '../../src/game/realms/terra';
import { bosqueLand as land, regionAt } from '../../src/world/bosque';
import { CITY_FOLK, CITY, STREETLAMPS } from '../../src/world/cidade';
import { crest, face, lip, rim, spans } from '../../src/world/crags';
import { CHUNK } from '../../src/world/land';
import { Router } from '../../src/world/route';

const { bounds: b } = land.def, every = (step: number, put: (x: number, z: number, u: number, v: number) => void) => { for (let u = b.u0 + 4; u < b.u1 - 4; u += step) for (let v = b.v0 + 4; v < b.v1 - 4; v += step) { const p = land.at(u, v); put(p.x, p.z, u, v); } };
describe('o relevo', () => {
  it('há serra, morro e bacia, e na margem da água o chão está sempre na cota zero', () => {
    let low = 0, high = 0, open = 0;
    every(3, (x, z, u, v) => {
      const h = land.rise(x, z), shore = land.shore(x, z);
      low = Math.min(low, h); high = Math.max(high, h);
      if (land.thicket(u, v).away > 2) open = Math.max(open, h);
      if (shore < 0.6) expect(Math.abs(h), `${u}, ${v}`).toBeLessThan(0.05);
    });
    expect(low).toBeLessThan(-3.5);
    expect(open).toBeGreaterThan(5);
    expect(high).toBeGreaterThan(14);
  });
  it('cidade, vila, Refúgio, arenas, grupos e fogueiras ficam em chão plano', () => {
    for (const id of ['refugio', 'vila', 'cidade', 'templo', 'portao-sul', 'lago-gelado', 'moinho', 'mina']) { const m = land.mark(id); expect(Math.abs(land.rise(m.x, m.z)), id).toBeLessThan(0.02); expect(level(land, m.x, m.z, 6), id).toBe(true); }
    for (const [u, v] of [...STREETLAMPS, ...Object.values(CITY_FOLK)]) { const p = land.at(CITY.at[0] + u, CITY.at[1] + v); expect(Math.abs(land.rise(p.x, p.z)), `${u}, ${v}`).toBeLessThan(0.02); expect(regionAt(p.x, p.z)).toBe('cidade'); }
    // Num grupo, a ladeira embaixo de cada um é das que mal se sentem.
    for (const r of land.rounds) for (const p of r.packs) for (const [, dx, dz] of p.foes) { const s = land.slope(p.x + dx, p.z + dz); expect(Math.hypot(s.x, s.z), p.id).toBeLessThan(0.45); }
  });
  it('onde se anda a ladeira é suave, fora dos penhascos', () => {
    let all = 0, steep = 0;
    every(2, (x, z, u, v) => { if (land.thicket(u, v).away < 0.5 || land.rock(u, v).away < 1 || land.shore(x, z) < 0 || land.crags.some((c) => spans(c, u, v, 1.5))) return; const m = land.steep(x, z); all++; if (m > 0.55) steep++; expect(m, `${u}, ${v}`).toBeLessThan(1.45); });
    expect(steep / all).toBeLessThan(0.06);
    // E nas estradas, mais ainda.
    let worst = 0;
    for (const r of land.def.roads) for (let i = 0; i + 1 < r.points.length; i++) for (let t = 0; t < 1; t += 0.1) { const [a, c] = [r.points[i]!, r.points[i + 1]!], p = land.at(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t), s = land.slope(p.x, p.z); worst = Math.max(worst, Math.hypot(s.x, s.z)); }
    expect(worst).toBeLessThan(0.95);
  });
  it('morro nenhum esconde quem anda: do pé à câmera, nada passa da altura do peito', () => {
    let worst = 0, hidden = 0, all = 0;
    every(2, (x, z, u, v) => {
      if (land.thicket(u, v).away < 0.3 || land.rock(u, v).away < 0.3 || land.shore(x, z) < 0) return;
      const on = land.stand({ x, z }, 0.36), f = land.from(on.x, on.z), h = land.rise(on.x, on.z);
      let over = 0;
      for (let k = 1; k < 45; k++) { const q = land.at(f.u, f.v + k); over = Math.max(over, land.rise(q.x, q.z) - h - k / 1.42); }
      all++; if (over > 0.7) hidden++; worst = Math.max(worst, over);
    });
    expect(worst).toBeLessThan(1.25);
    expect(hidden / all).toBeLessThan(0.002);
  });
  it('o chão que se desenha está na altura em que o pé pisa, em pedaço plano, em morro e na beira do riacho', () => {
    for (const [u, v] of [[100, 270], [36, 214], [-40, 20], [-8, 62], [30, 44], [70, 150]] as const) {
      const at = land.at(u, v), i = Math.floor(at.x / CHUNK), j = Math.floor(at.z / CHUNK), p = carve(land, i, j).ground.getAttribute('position');
      let area = 0;
      for (let k = 0; k < p.count; k += 3) {
        const q = [0, 1, 2].map((n) => [p.getX(k + n), p.getY(k + n), p.getZ(k + n)] as const), [a, c, d] = q as [typeof q[0], typeof q[0], typeof q[0]];
        area += Math.abs((c[0] - a[0]) * (d[2] - a[2]) - (d[0] - a[0]) * (c[2] - a[2])) / 2;
        // Nas pontas e no meio do triângulo: entre um ponto da grade e outro vale o mesmo plano.
        for (const [x, y, z] of [...q, [(a[0] + c[0] + d[0]) / 3, (a[1] + c[1] + d[1]) / 3, (a[2] + c[2] + d[2]) / 3] as const]) expect(Math.abs(y - land.rise(x, z)), `${x}, ${z}`).toBeLessThan(0.02);
      }
      expect(area).toBeLessThan(CHUNK * CHUNK * 1.001);
      expect(area).toBeGreaterThan(CHUNK * CHUNK * 0.5);
    }
  });
  it('uma mancha chata deitada no morro o acompanha, girada ou não', () => {
    const c = land.at(-20, 20), sheet = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([-6, 0, -6, -6, 0, 6, 6, 0, 6, -6, 0, -6, 6, 0, 6, 6, 0, -6], 3)), turn = 0.7, p = drape(sheet, land, { x: c.x, y: 0, z: c.z, turn }, 0.02).getAttribute('position');
    expect(p.count).toBeGreaterThan(400);
    for (let k = 0; k < p.count; k++) { const x = c.x + p.getX(k) * Math.cos(turn) + p.getZ(k) * Math.sin(turn), z = c.z - p.getX(k) * Math.sin(turn) + p.getZ(k) * Math.cos(turn); const over = p.getY(k) - land.rise(x, z); expect(over).toBeGreaterThan(-1e-3); expect(over).toBeLessThan(0.0201); }
  });
});
describe('os morros de pedra', () => {
  const router = new Router(land);
  it('há muitos, longe das estradas, da água, das casas e dos grupos', () => {
    expect(land.crags.length).toBeGreaterThan(18);
    for (const c of land.crags) for (const p of rim(c, 1)) {
      const at = land.at(c.u + p.x, c.v + p.z);
      expect(land.roads.near(at.x, at.z).edge, `${c.u}, ${c.v}`).toBeGreaterThan(1.2);
      expect(land.shore(at.x, at.z)).toBeGreaterThan(4);
      for (const r of land.rounds) for (const k of r.packs) expect(Math.hypot(k.x - at.x, k.z - at.z), k.id).toBeGreaterThan(5);
    }
  });
  it('pela frente não se sobe nem se desce; por trás se sobe a pé, e lá em cima se fica de pé', () => {
    for (const c of land.crags) {
      const foot = land.at(c.u, c.v + 3.4), top = land.at(c.u, c.v - lip(c, 0) - face(crest(c, 0)) - 0.6), id = `${c.u.toFixed(0)}, ${c.v.toFixed(0)}`;
      let at = land.stand(foot, 0.36);
      for (let i = 0; i < 60; i++) { const p = land.from(at.x, at.z); at = land.stand(land.at(p.u, p.v - 0.12), 0.36); }
      expect(land.rise(at.x, at.z) - land.rise(foot.x, foot.z), id).toBeLessThan(0.5);
      at = land.stand(top, 0.36);
      expect(land.rise(at.x, at.z) - land.rise(foot.x, foot.z), id).toBeGreaterThan(0.45 * c.tall);
      const high = land.rise(at.x, at.z);
      for (let i = 0; i < 60; i++) { const p = land.from(at.x, at.z); at = land.stand(land.at(p.u, p.v + 0.12), 0.36); }
      expect(high - land.rise(at.x, at.z), id).toBeLessThan(0.6 + 0.5 * c.tall);
      expect(land.parted(foot, top), id).toBe(true);
      expect(land.parted(foot, land.at(c.u + 2, c.v + 5)), id).toBe(false);
      const path = router.find(foot, top), end = path.at(-1);
      expect(path.length, id).toBeGreaterThan(4);
      expect(Math.hypot(end!.x - top.x, end!.z - top.z), id).toBeLessThan(2.5);
    }
  });
});
