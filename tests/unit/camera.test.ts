import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { alignAxis, GridCamera, ISOMETRIC_PITCH } from '../../src/engine/camera/grid-camera';

/** Gerador determinístico, para o teste falhar sempre do mesmo jeito. */
function random(seed: number) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}

describe('alinhamento de um eixo', () => {
  it('passo da grade mais sobra reconstroem a posição pedida, sem erro', () => {
    const r = random(1);
    for (let i = 0; i < 20000; i++) {
      const center = (r() - 0.5) * 2e6, viewport = 1 + Math.floor(r() * 4000), cell = 2 + Math.floor(r() * 40);
      const a = alignAxis(center, viewport, cell);
      expect(a.cell * cell + a.offset).toBe(Math.round(center) - Math.floor(viewport / 2));
      expect(a.offset).toBeGreaterThanOrEqual(0);
      expect(a.offset).toBeLessThan(cell);
      expect(a.count * cell - a.offset).toBeGreaterThanOrEqual(viewport); // cobre a tela toda
    }
  });
  it('andar dentro da mesma célula só muda a sobra', () => {
    const cells = new Set(Array.from({ length: 12 }, (_, i) => alignAxis(960 + i, 1920, 12).cell));
    expect(cells.size).toBe(1);
    expect(alignAxis(972, 1920, 12)).toEqual({ ...alignAxis(960, 1920, 12), cell: 1 });
  });
});

describe('GridCamera', () => {
  it('é ortográfica e isométrica: os três eixos têm o mesmo comprimento na tela', () => {
    const c = new GridCamera();
    c.align(1920, 1080, 12, 20);
    expect(c.object.isOrthographicCamera).toBe(true);
    const px = (v: Vector3) => { const p = v.project(c.object); return new Vector3((p.x * (c.object.right - c.object.left)) / 2, (p.y * (c.object.top - c.object.bottom)) / 2, 0); };
    const o = px(new Vector3());
    const len = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)].map((a) => px(a).distanceTo(o));
    expect(len[0]).toBeCloseTo(len[1]!, 5);
    expect(len[1]).toBeCloseTo(len[2]!, 5);
    expect(ISOMETRIC_PITCH).toBeCloseTo((35.264 * Math.PI) / 180, 4);
  });

  it('um ponto parado cai sempre no mesmo lugar dentro da célula, com a câmera em qualquer posição', () => {
    const r = random(7);
    for (const [w, h] of [[10, 16], [12, 20], [16, 26]] as const) {
      const cam = new GridCamera();
      const point = new Vector3(1.234, 0.77, -2.5);
      let ref: [number, number] | null = null;
      for (let i = 0; i < 500; i++) {
        cam.target.set((r() - 0.5) * 200, (r() - 0.5) * 10, (r() - 0.5) * 200);
        const f = cam.align(1920, 1080, w, h);
        const p = point.clone().project(cam.object);
        const world: [number, number] = [(p.x * 0.5 + 0.5) * f.x.count + f.x.cell, (p.y * 0.5 + 0.5) * f.y.count + f.y.cell];
        ref ??= world;
        expect(Math.abs(world[0] - ref[0])).toBeLessThan(1e-4);
        expect(Math.abs(world[1] - ref[1])).toBeLessThan(1e-4);
      }
    }
  });

  it('na tela, a compensação deixa o alvo no centro com erro de no máximo 1 pixel', () => {
    const r = random(3);
    const cam = new GridCamera();
    for (let i = 0; i < 500; i++) {
      cam.target.set((r() - 0.5) * 50, 0, (r() - 0.5) * 50);
      const f = cam.align(1920, 1080, 12, 20);
      const p = cam.target.clone().project(cam.object);
      expect(Math.abs((p.x * 0.5 + 0.5) * f.x.count * 12 - f.x.offset - 960)).toBeLessThanOrEqual(1);
      expect(Math.abs((p.y * 0.5 + 0.5) * f.y.count * 20 - f.y.offset - 540)).toBeLessThanOrEqual(1);
    }
  });

  it('grade presa a um personagem: ele não muda de célula, andando ele, a câmera ou os dois', () => {
    const r = random(11), cam = new GridCamera(), actor = new Vector3();
    let ref: [number, number] | null = null;
    for (let i = 0; i < 500; i++) {
      actor.set((r() - 0.5) * 60, r(), (r() - 0.5) * 60);
      cam.target.copy(actor).add(new Vector3((r() - 0.5) * 6, 0, (r() - 0.5) * 6));
      const f = cam.align(1920, 1080, 6, 10, actor);
      const p = actor.clone().add(new Vector3(0.2, 1.1, -0.3)).project(cam.object); // um ponto do corpo
      const cell: [number, number] = [(p.x * 0.5 + 0.5) * f.x.count + f.x.cell, (p.y * 0.5 + 0.5) * f.y.count + f.y.cell];
      ref ??= cell;
      expect(Math.abs(cell[0] - ref[0])).toBeLessThan(1e-4);
      expect(Math.abs(cell[1] - ref[1])).toBeLessThan(1e-4);
    }
  });

  it('câmera colada no personagem: ele fica no mesmo pixel, sem tremer', () => {
    const cam = new GridCamera(), actor = new Vector3(), seen = new Set<string>();
    for (let i = 0; i < 400; i++) {
      actor.set(i * 0.0137, 0, i * 0.0071);
      cam.target.copy(actor).add(new Vector3(0.123, 0.9, 0.456));
      const f = cam.align(1920, 1080, 6, 10, actor);
      seen.add(`${-(f.x.cell * 6 + f.x.offset)},${-(f.y.cell * 10 + f.y.offset)}`);
    }
    expect(seen.size).toBe(1);
  });
});

describe('direção da tela no chão', () => {
  it.each([[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1]])('(%i, %i) aponta para lá na imagem, com qualquer giro', (x, y) => {
    for (const yaw of [Math.PI / 4, 0, 2.1, -1.3]) {
      const cam = new GridCamera();
      cam.yaw = yaw;
      const d = cam.groundDirection(x, y), { right, up } = cam.view(100, 100);
      expect(d.length()).toBeCloseTo(1, 10);
      expect(d.y).toBe(0);
      const sx = d.dot(right), sy = d.dot(up) / Math.sin(cam.pitch); // a inclinação achata o eixo vertical
      expect(sx).toBeCloseTo(x / Math.hypot(x, y), 10);
      expect(sy).toBeCloseTo(y / Math.hypot(x, y), 10);
    }
  });
  it('sem tecla, sem direção', () => expect(new GridCamera().groundDirection(0, 0).length()).toBe(0));
});
