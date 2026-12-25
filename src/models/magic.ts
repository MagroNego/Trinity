/** Cristal flutuante e cajado: só efeito visual, cada um com a sua luz. Usam o mesmo `LightSource` das lâmpadas. */
import { type BufferGeometry, CylinderGeometry, Group, type Mesh, OctahedronGeometry, PointLight, SphereGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { flutter, type LightSource, part, rod } from './lamps';

/** O violeta não aparece em mais nada na cena: é o que separa magia de fogo, de água e de lampião. */
export const MAGIC_COLOR = '#a06bff';
export const MAGIC_MATERIALS: Record<string, AsciiMaterialDef> = {
  // As faces do cristal são dobras de verdade: aqui os riscos ajudam.
  cristal: { glyphs: '@#%&8X*+', color: '#7d3dff', core: '#cfa8ff', ink: [0.78, 1], variety: 0.3, contour: 1, crease: 0.45, glow: 2 },
  magia: {
    glyphs: '@#8&*o+', color: '#8f4dff', core: '#f1e4ff', ink: [0.7, 1], variety: 0.5, contour: 0, crease: 0, hold: 0.5, glow: 1.3,
    detail: { size: [0.05, 0.05, 0.05], strength: 0.45, flow: [0, 0.25, 0] },
  },
  runa: { glyphs: 'x+=*~', color: '#8f4dff', ink: [0.5, 1], variety: 0.8, contour: 0, crease: 0, glow: 0.55 },
  altar: { glyphs: '8%&#0S$oxs=+:', color: '#8f8f98', ink: [0.3, 0.95], variety: 0.8, contour: 1, crease: 0.5 },
};

/** Cristal comprido, de pé, com a ponta de baixo mais longa. */
const shard = (radius: number, up: number, down: number) => {
  const g = new OctahedronGeometry(1, 0).deleteAttribute('uv') as BufferGeometry, p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * radius, p.getY(i) * (p.getY(i) > 0 ? up : down), p.getZ(i) * radius);
  g.computeVertexNormals();
  return g;
};

/** Faíscas em órbita: sobem e descem enquanto giram. */
function motes(n: number, radius: number, size: number, seed: number) {
  const object = new Group(), all = Array.from({ length: n }, () => part(new SphereGeometry(size, 6, 5).deleteAttribute('uv'), 'magia'));
  object.add(...all);
  return {
    object,
    fly(time: number) {
      all.forEach((m, i) => {
        const a = time * (0.9 + 0.17 * i) + (i * 2 * Math.PI) / n + seed;
        m.position.set(Math.cos(a) * radius, Math.sin(time * 1.1 + i * 2.1 + seed) * radius * 0.55, Math.sin(a) * radius);
      });
    },
  };
}

function glowing(object: Group, light: PointLight, seed: number, lit: readonly { visible: boolean }[], fly: (time: number) => void): LightSource {
  const { intensity } = light;
  light.castShadow = true;
  const burn = (time: number) => {
    fly(time);
    // Pulso lento, de respiração. O fogo treme; a magia não.
    light.intensity = intensity * (1 + 0.14 * Math.sin(time * 1.7 + seed) + 0.03 * flutter(time * 0.4, seed));
  };
  burn(0);
  return { object, light, burn, set(on) { for (const o of [...lit, light]) o.visible = on; } };
}

/** Altar baixo com um cristal que flutua por cima e runas acesas no chão em volta. */
export function crystal(seed: number, { intensity = 4.6, distance = 4.6 } = {}): LightSource {
  const object = new Group(), ring: BufferGeometry[] = [], MARKS = 9;
  for (let i = 0; i < MARKS; i++) {
    const a = (i / MARKS) * Math.PI * 2 + seed;
    ring.push(new CylinderGeometry(0.075, 0.075, 0.02, 4).rotateY(Math.PI / 4).scale(i % 2 ? 1.5 : 0.8, 1, i % 2 ? 0.7 : 1.1).rotateY(-a).translate(Math.cos(a) * 0.56, 0.01, Math.sin(a) * 0.56));
  }
  const step = (r: number, h: number, y: number) => new CylinderGeometry(r * 0.88, r, h, 6).rotateY(seed).translate(0, y + h / 2, 0);
  const small = [0, 1, 2].map((i) => shard(0.055, 0.2 + 0.05 * i, 0.1).rotateZ(0.45).rotateY(seed + i * 2.1).translate(Math.cos(-seed - i * 2.1 + Math.PI) * 0.2, 0.36, Math.sin(-seed - i * 2.1 + Math.PI) * 0.2));
  const stone = shard(0.17, 0.36, 0.42), main: Mesh = part(stone, 'cristal'), runes = part(mergeGeometries(ring), 'runa');
  const around = motes(3, 0.34, 0.034, seed), light = new PointLight(MAGIC_COLOR, intensity, distance, 1.3);
  light.position.y = 1.0;
  object.add(part(mergeGeometries([step(0.36, 0.12, 0), step(0.26, 0.2, 0.12)]), 'altar'), part(mergeGeometries(small), 'cristal'), runes, main, around.object, light);
  return glowing(object, light, seed, [runes, around.object], (time) => {
    main.position.y = 0.94 + 0.05 * Math.sin(time * 1.1 + seed);
    main.rotation.y = time * 0.35 + seed;
    around.object.position.y = main.position.y;
    around.fly(time);
  });
}

/** Cajado com um orbe preso em garras. A origem é onde a mão segura, a `grip` do pé da vara. */
export function staff(seed: number, { length = 1.6, grip = 0.95, intensity = 4, distance = 5.2 } = {}): LightSource {
  const object = new Group(), body = new Group(), top = length + 0.12, wood: BufferGeometry[] = [], v = (x: number, y: number, z: number) => new Vector3(x, y, z);
  wood.push(new CylinderGeometry(0.027, 0.02, length, 7).translate(0, length / 2, 0).deleteAttribute('uv') as BufferGeometry);
  for (let i = 0; i < 3; i++) {
    const c = Math.cos(seed + i * 2.09), s = Math.sin(seed + i * 2.09);
    wood.push(rod(v(0, length - 0.03, 0), v(c * 0.125, length + 0.06, s * 0.125), 0.02).deleteAttribute('uv') as BufferGeometry);
    wood.push(rod(v(c * 0.125, length + 0.05, s * 0.125), v(c * 0.1, length + 0.22, s * 0.1), 0.017).deleteAttribute('uv') as BufferGeometry);
  }
  const orb = part(new SphereGeometry(0.1, 12, 9).deleteAttribute('uv'), 'magia'), around = motes(3, 0.21, 0.03, seed);
  const light = new PointLight(MAGIC_COLOR, intensity, distance, 1.3);
  orb.position.y = around.object.position.y = top;
  light.position.y = top + 0.12;
  body.position.y = -grip;
  body.add(part(mergeGeometries(wood), 'estaca'), part(new CylinderGeometry(0.036, 0.036, 0.05, 8).translate(0, length - 0.05, 0), 'ferro'), orb, around.object, light);
  object.add(body);
  return glowing(object, light, seed, [orb, around.object], around.fly);
}
