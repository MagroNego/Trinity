import { readFileSync } from 'node:fs';
import { AnimationMixer, Box3, type Object3D, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { greatsword, holdSword, sheatheSword, shoulderCarry } from '../../src/models/greatsword';

const load = async () => {
  const file = readFileSync(new URL('../../assets/models/humanoide.glb', import.meta.url));
  return new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer, '');
};
const at = (root: Object3D, name: string) => root.getObjectByName(name)!.getWorldPosition(new Vector3());
/** Pontos da lâmina, da guarda até a ponta, no mundo. */
const blade = (sword: Object3D) => Array.from({ length: 24 }, (_, i) => sword.localToWorld(new Vector3(0, 0.12 + i * 0.05, 0)));

it('tem o tamanho de uma espada de duas mãos', () => {
  const size = new Box3().setFromObject(greatsword()).getSize(new Vector3());
  expect(size.y).toBeGreaterThan(1.5);
  expect(size.y).toBeLessThan(1.75);
  expect(size.x).toBeGreaterThan(0.4); // guarda larga
});

describe('montante no personagem', () => {
  /** Cada clipe em vários instantes, com o braço da espada por cima. */
  const poses = async (visit: (root: Object3D, sword: Object3D) => void, carried: boolean) => {
    const { scene, animations } = await load(), clip = (n: string) => animations.find((a) => a.name === n)!;
    const pose = shoulderCarry(scene, clip('Idle_Loop'), clip('Idle_Torch_Loop')), sword = greatsword(), mixer = new AnimationMixer(scene);
    (carried ? holdSword : sheatheSword)(scene, sword);
    for (const name of ['Idle_Loop', 'Walk_Loop']) {
      mixer.stopAllAction();
      mixer.clipAction(clip(name)).play();
      for (let i = 0; i < 12; i++) {
        mixer.setTime((clip(name).duration * i) / 12);
        if (carried) for (const t of pose.tracks) scene.getObjectByName(t.name.split('.')[0]!)!.quaternion.fromArray(t.values as unknown as number[]);
        scene.updateMatrixWorld(true);
        visit(scene, sword);
      }
    }
  };
  it('no ombro: a mão fica na frente do corpo, a lâmina sobe para trás e não corta a cabeça', async () => {
    let closest = 9, shoulder = 9, seen = 9;
    await poses((root, sword) => {
      const points = blade(sword), tip = points.at(-1)!, head = at(root, 'DEF-head').add(new Vector3(0, 0.12, 0)), hand = at(root, 'DEF-handR');
      expect(hand.z).toBeGreaterThan(at(root, 'DEF-upper_armR').z);
      expect(tip.y).toBeGreaterThan(head.y);
      // Vista de qualquer lado pela câmera isométrica, sobra um bom pedaço de lâmina na tela.
      const dir = tip.clone().sub(points[0]!), long = dir.length();
      for (let i = 0; i < 24; i++) { const a2 = (i / 24) * Math.PI * 2, eye = new Vector3(Math.sin(a2), Math.SQRT1_2, Math.cos(a2)).normalize(); seen = Math.min(seen, Math.sqrt(long ** 2 - dir.dot(eye) ** 2)); }
      expect(tip.z).toBeLessThan(head.z - 0.2);
      for (const p of points) { closest = Math.min(closest, p.distanceTo(head)); shoulder = Math.min(shoulder, p.distanceTo(at(root, 'DEF-upper_armR'))); }
    }, true);
    expect(closest).toBeGreaterThan(0.13);
    expect(seen).toBeGreaterThan(0.35);
    expect(shoulder).toBeLessThan(0.25); // apoiada, não solta no ar
  });
  it('nas costas: cabo no ombro direito, ponta para baixo e à esquerda, sem arrastar no chão nem atravessar o corpo', async () => {
    await poses((root, sword) => {
      const points = blade(sword), tip = points.at(-1)!, grip = sword.localToWorld(new Vector3(0, -0.15, 0)), chest = at(root, 'DEF-spine003');
      expect(grip.y).toBeGreaterThan(at(root, 'DEF-upper_armR').y);
      expect(tip.x).toBeGreaterThan(grip.x + 0.4);
      expect(tip.y).toBeGreaterThan(0.12);
      for (const p of points.slice(0, 12)) expect(p.z).toBeLessThan(chest.z - 0.12);
    }, false);
  });
});
