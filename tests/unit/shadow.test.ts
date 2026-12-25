import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { GridCamera } from '../../src/engine';
import { fitShadow, SHADOW_HEIGHTS, SHADOW_SIZE } from '../../src/engine/scene/shadow';

const LIGHTS = { diagonal: new Vector3(-3, 6, 4.5), rasante: new Vector3(5, 1, -2), 'a pino': new Vector3(0, 1, 0) };
const camera = new GridCamera();
const view = (x: number, y: number, z: number) => { camera.target.set(x, y, z); return camera.view(1920, 1080); };

describe.each(Object.entries(LIGHTS))('área da sombra, luz %s', (_name, raw) => {
  const light = raw.clone().normalize();

  it('cobre todo ponto do mundo que aparece na tela, nas alturas que recebem sombra', () => {
    const v = view(1.3, 1, -0.7), f = fitShadow(light, v);
    for (let i = -0.5; i <= 0.5; i += 0.125) for (let j = -0.5; j <= 0.5; j += 0.125) for (const h of [SHADOW_HEIGHTS[0], 0, 2, SHADOW_HEIGHTS[1]]) {
      const p = v.center.clone().addScaledVector(v.right, i * v.width).addScaledVector(v.up, j * v.height);
      p.addScaledVector(v.back, (h - p.y) / v.back.y);
      expect(Math.abs(p.dot(f.x) - f.cx)).toBeLessThanOrEqual(f.halfX);
      expect(Math.abs(p.dot(f.y) - f.cy)).toBeLessThanOrEqual(f.halfY);
      expect(Math.abs(p.dot(light) - f.cz)).toBeLessThanOrEqual(f.halfZ);
    }
  });

  it('andar com a câmera não muda o tamanho e desloca o centro em texels inteiros', () => {
    const first = fitShadow(light, view(0, 1, 0)), texel = (2 * first.halfX) / SHADOW_SIZE, texelY = (2 * first.halfY) / SHADOW_SIZE;
    let moved = 0;
    for (let k = 1; k < 200; k++) {
      const f = fitShadow(light, view(k * 0.0137, 1, k * -0.0091));
      expect([f.halfX, f.halfY, f.halfZ]).toEqual([first.halfX, first.halfY, first.halfZ]);
      const dx = (f.cx - first.cx) / texel, dy = (f.cy - first.cy) / texelY;
      expect(Math.abs(dx - Math.round(dx))).toBeLessThan(1e-6);
      expect(Math.abs(dy - Math.round(dy))).toBeLessThan(1e-6);
      if (Math.round(dx) || Math.round(dy)) moved++;
    }
    expect(moved).toBeGreaterThan(150);
  });
});
