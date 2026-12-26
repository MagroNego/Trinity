import { Box3, type Mesh, type Object3D, Raycaster, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { LAYOUT, lake } from '../../src/game/realms/bosque';
import { layPlace } from '../../src/game/realms/common';
import { keepNear } from '../../src/game/place';
import { createFall, garden, PLACES, RIVER } from '../../src/demo/scene';
import { ROUTE_SECONDS, routeAt, Walker } from '../../src/demo/walker';
import { house } from '../../src/models/buildings';
import { waterway } from '../../src/models/river';

const materialOf = (o: Object3D) => ((o as Mesh).material as { name: string } | undefined)?.name;

it('o percurso do demo não encosta em casa, pedra, tronco, luz, água nem paredão', () => {
  const home = house().object;
  home.position.set(PLACES.house[0], 0, PLACES.house[1]);
  home.updateMatrixWorld(true);
  const walls = new Box3();
  for (const m of home.children) if (materialOf(m) === 'alvenaria') walls.expandByObject(m);
  // Capim e pedrinha são para serem pisados, e copa não conta: o raio desce da altura da cintura.
  const solid = garden().flatMap((o) => { o.updateMatrixWorld(true); return o.children.filter((m) => !['capim', 'folha', 'pinheiro', 'seixo'].includes(materialOf(m)!)); });
  const lights = [...PLACES.lamps, ...PLACES.braziers, PLACES.crystal].map(([x, z]) => new Vector3(x, 0, z));
  const fall = createFall(), way = waterway({ x: 1.45, z: 3.15, radiusX: 1.5, radiusZ: 0.98 }, RIVER);
  const walker = new Walker(1.09), at = new Vector3(), ray = new Raycaster(), down = new Vector3(0, -1, 0), touched = new Set<string>();
  walker.place(0, 0, 0.55);
  for (let f = 0; f < 60 * ROUTE_SECONDS; f++) {
    const step = routeAt(f / 60);
    walker.update(1 / 60, step.want, step.walk);
    at.set(walker.x, 0, walker.z);
    if (walls.distanceToPoint(at) < 0.2) touched.add('casa');
    if (way.shore(at.x, at.z) < 0.1) touched.add('água');
    if ((fall.level(at.x - 0.4, at.z - 0.4) > 0)) touched.add('paredão');
    for (const l of lights) if (l.distanceTo(at) < 0.45) touched.add(`luz (${l.x}, ${l.z})`);
    if (f % 6) continue;
    for (let a = 0; a < 8; a++) {
      ray.set(new Vector3(walker.x + Math.cos(a * Math.PI / 4) * 0.16, 0.9, walker.z + Math.sin(a * Math.PI / 4) * 0.16), down);
      for (const hit of ray.intersectObjects(solid, false)) touched.add(`${materialOf(hit.object)} (${hit.object.parent!.position.x}, ${hit.object.parent!.position.z})`);
    }
  }
  expect([...touched]).toEqual([]);
}, 30_000);

it('no bosque ninguém anda sobre o lago nem dentro do paredão, por mais que saia do caminho', () => {
  const place = layPlace(LAYOUT), { way, fall } = lake(), { x, z } = place.start;
  let near = Infinity;
  for (let dx = -14; dx <= 14; dx += 0.4) for (let dz = -14; dz <= 14; dz += 0.4) {
    const p = keepNear({ x: x + dx, z: z + dz }, 0.36, place);
    near = Math.min(near, way.shore(p.x, p.z));
    expect(fall.level(p.x, p.z)).toBe(0);
  }
  expect(near).toBeGreaterThan(0.3);
  expect(near).toBeLessThan(2.5); // mas chega à beira
});
