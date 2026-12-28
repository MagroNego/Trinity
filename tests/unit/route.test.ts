import { bosqueLand } from '../../src/world/bosque';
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
  const place = layPlace(LAYOUT), { way, fall } = lake();
  let near = Infinity, close = Infinity;
  // Do começo, em toda direção, escorregando no que encontrar: passo de quem corre e passo de quem investe.
  for (const step of [0.09, 0.3]) for (let k = 0; k < 72; k++) {
    let p = { x: place.start.x, z: place.start.z };
    for (let n = 0; n < 26 / step; n++) {
      p = keepNear({ x: p.x + Math.sin((k * Math.PI) / 36) * step, z: p.z + Math.cos((k * Math.PI) / 36) * step }, 0.36, place);
      // Só perto do lago: mais abaixo o riacho tem um raso, e ali se entra na água.
      if (bosqueLand.pondEdge(p.x, p.z) < 3) near = Math.min(near, way.shore(p.x, p.z));
      const { u, v } = bosqueLand.from(p.x, p.z);
      close = Math.min(close, bosqueLand.rock(u, v).away);
      expect(fall.level(p.x, p.z), `direção ${k * 5}°, em ${u.toFixed(1)}, ${v.toFixed(1)}`).toBe(0);
    }
  }
  expect(near).toBeGreaterThan(0.2);
  expect(near).toBeLessThan(0.5); // mas chega à beira
  expect(close).toBeLessThan(0.5); // e ao pé da rocha
});
