/** Corpos que o jogador vê de perto: quem mora no refúgio, e a lanterna na mão do herói. */
import { readFileSync } from 'node:fs';
import { type Object3D, Quaternion, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it } from 'vitest';
import { Fight } from '../../src/game/rules';
import type { Model } from '../../src/models/cast';
import { FOLK_IDS, person } from '../../src/models/folk';
import { lantern } from '../../src/models/lantern';

const load = async (): Promise<Model> => {
  const file = readFileSync(new URL('../../assets/models/humanoide.glb', import.meta.url));
  return new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer, '');
};
/** Para onde um osso aponta em volta do eixo vertical, em relação à raiz. */
const yaw = (root: Object3D, name: string) => {
  const front = (o: Object3D) => { const v = new Vector3(0, 0, 1).applyQuaternion(o.getWorldQuaternion(new Quaternion())); return Math.atan2(v.x, v.z); };
  const d = front(root.getObjectByName(name)!) - front(root);
  return Math.atan2(Math.sin(d), Math.cos(d));
};

it.each([60, 144, 1000])('a %i quadros por segundo, ninguém no refúgio vira a cabeça além do pescoço', async (rate) => {
  const model = await load();
  for (const id of FOLK_IDS) {
    const p = person(model, id, 0, 0, 0);
    let most = 0;
    for (let i = 0; i < rate * 3; i++) { p.update(1 / rate, { x: 1.6, z: 0.4 }); if (i % 10 === 0) most = Math.max(most, Math.abs(yaw(p.root, 'DEF-head'))); }
    expect(most, id).toBeLessThan(1.35);
  }
}, 40_000);

it('a lanterna nunca se afasta da mão mais que a corrente', async () => {
  const model = await load(), root = model.scene, l = lantern(root), hand = root.getObjectByName('DEF-handL')!, at = new Vector3();
  let most = 0;
  for (let i = 0; i < 600; i++) {
    // Investidas e viradas: o pior caso.
    root.position.set(Math.sin(i / 9) * 6, 0, Math.cos(i / 13) * 6);
    root.rotation.y = i / 7;
    root.updateMatrixWorld(true);
    l.update(1 / 60, i / 60, 1, 0);
    root.updateMatrixWorld(true);
    most = Math.max(most, l.object.children[0]!.getWorldPosition(new Vector3()).distanceTo(hand.getWorldPosition(at)));
  }
  expect(most).toBeLessThan(0.6);
});

it('parado, o herói fica virado para onde o jogador o deixou, com a mira onde for', () => {
  const f = new Fight(), h = f.hero;
  for (let i = 0; i < 40; i++) f.update(1 / 60, { x: 1, z: 0 });
  const left = h.heading;
  for (let i = 0; i < 180; i++) f.update(1 / 60, { x: 0, z: 0, look: { x: Math.sin(i / 20) * 5, z: Math.cos(i / 20) * 5 } });
  expect(h.heading).toBe(left);
  expect(h.look).not.toBeNull();
});
