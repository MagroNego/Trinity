/** O herói de casaco bordado: veste, se mexe e tira o capuz sem nenhum ponto inválido, e usa as mesmas animações do outro. */
import { readFileSync } from 'node:fs';
import { AnimationMixer, Box3, type Mesh, type Object3D, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { CAST_MATERIALS, clipOf, type Model, reaper } from '../../src/models/cast';
import { HOUSE } from '../../src/game/realms/common';
import { regalia } from '../../src/models/noble/regalia';
import { scythe } from '../../src/models/scythe';

const load = async (): Promise<Model> => { const file = readFileSync(new URL('../../assets/models/humanoide.glb', import.meta.url)); return new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer, ''); };
const meshes = (o: Object3D) => { const out: Mesh[] = []; o.traverse((m) => { if ((m as Mesh).isMesh) out.push(m as Mesh); }); return out; };
const sound = (o: Object3D) => { for (const m of meshes(o)) for (const name of ['position', 'normal']) { const a = m.geometry.getAttribute(name); expect([...a.array].every(Number.isFinite), `${(m.material as { name?: string }).name ?? 'roupa'} ${name}`).toBe(true); } };

describe('o herói de casaco bordado', () => {
  it('todo material que ele usa existe, e nenhuma malha tem ponto inválido, parado, correndo e com o capuz indo e voltando', async () => {
    const him = reaper(await load(), 'nobre'), mixer = new AnimationMixer(him.root), run = mixer.clipAction(clipOf(him.model, 'Sprint_Loop'));
    for (const m of [...meshes(him.root), ...meshes(him.weapon.object)]) for (const one of [m.material].flat()) expect(CAST_MATERIALS, one.name).toHaveProperty([one.name]);
    sound(him.weapon.object);
    run.play();
    for (let i = 0; i < 150; i++) {
      if (i === 20) him.hood!.want = true;
      if (i === 95) him.hood!.want = false;
      mixer.update(1 / 60);
      him.root.position.z += 5 / 60;
      him.root.rotation.y = 0.4 * Math.sin(i / 20);
      him.dressed.update(1 / 60);
      if (i % 25 === 0) sound(him.root);
      if (i === 80) expect(him.hood!.up).toBe(1);
    }
    expect(him.hood!.up).toBe(0);
  });
  it('o casaco pende da cintura até perto do chão sem atravessá-lo', async () => {
    const him = reaper(await load(), 'nobre');
    him.root.updateMatrixWorld(true);
    him.dressed.reset();
    const tails = meshes(him.root).filter((m) => [m.material].flat().some((n) => n.name === 'nb-forro')), box = new Box3();
    for (const t of tails) { const p = t.geometry.getAttribute('position'), v = new Vector3(); for (let i = 0; i < p.count; i++) box.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(t.matrixWorld)); }
    expect(box.min.y).toBeGreaterThan(0.015);
    expect(box.min.y).toBeLessThan(0.35);
    expect(box.max.y).toBeGreaterThan(1);
  });
  it('a foice nova é maior que a de antes, e os pontos que o jogo usa ficam na lâmina', () => {
    const size = (o: Object3D) => new Box3().setFromObject(o).getSize(new Vector3()), a = size(scythe().object), b = regalia(), n = size(b.object);
    expect([n.x > a.x, n.y > a.y]).toEqual([true, true]);
    b.charge(1, 0.25);
    expect(b.tip.x).toBeCloseTo(1.46 * 1.25);
    b.charge(0);
    expect(b.tip.x).toBeCloseTo(1.46);
  });
  it('em pé, não passa da altura de uma porta de casa', async () => {
    const { root } = reaper(await load(), 'nobre'), top = new Vector3();
    root.updateMatrixWorld(true);
    // Do osso da cabeça ao alto do cabelo há um palmo e pouco.
    root.getObjectByName('DEF-head')!.getWorldPosition(top);
    expect(top.y + 0.27 * root.scale.y).toBeLessThan((0.14 + 1.78) * HOUSE.y);
    expect(top.y + 0.27 * root.scale.y).toBeGreaterThan(1.75);
  });
});
