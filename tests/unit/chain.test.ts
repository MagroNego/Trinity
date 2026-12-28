/** A corrente da lanterna: sempre pendurada na mão, sem esticar, sem pular de um quadro para o outro e sem passar por cima dela. */
import { Group, Object3D, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { lantern } from '../../src/models/lantern';

const RIGHT = new Vector3(Math.SQRT1_2, 0, -Math.SQRT1_2), HOLD = new Vector3(0.041, 0.114, 0.002);
/** Um corpo de mentira: o peito, e uma mão que se põe onde quiser, para a direita da tela e para quem olha. */
function body() {
  const owner = new Group(), hand = new Object3D(), chest = new Object3D();
  hand.name = 'DEF-handL'; chest.name = 'DEF-spine003'; chest.position.y = 1.2;
  owner.add(hand, chest);
  const l = lantern(owner), ring = new Vector3(), pin = new Vector3();
  const step = (dt: number, t: number, across: number, deep = 0, up = 0.95) => {
    hand.position.set((across + deep) * Math.SQRT1_2, up, (deep - across) * Math.SQRT1_2);
    owner.updateMatrixWorld(true);
    l.update(dt, t, 1, 0, RIGHT);
    owner.updateMatrixWorld(true);
    ring.setFromMatrixPosition(owner.getObjectByName('lanterna')!.matrixWorld);
    pin.copy(HOLD).applyMatrix4(hand.matrixWorld);
    return ring.clone().sub(pin);
  };
  return { owner, step };
}
describe('a corrente da lanterna', () => {
  it('andando, correndo e golpeando, a argola fica abaixo da mão, a um braço de corrente, e nunca salta', () => {
    for (const [name, move] of Object.entries({
      parado: () => [0.4, 0], passo: (t: number) => [0.18 * Math.sin(t * 9), 0.2 * Math.cos(t * 9)], corrida: (t: number) => [0.3 * Math.sin(t * 14), 0.25 * Math.cos(t * 14)], golpe: (t: number) => [0.7 * Math.sin(t * 22), 0.5 * Math.cos(t * 17)],
    } satisfies Record<string, (t: number) => [number, number]>)) {
      const { owner, step } = body();
      let last: Vector3 | null = null;
      for (let i = 0; i < 400; i++) {
        const t = i / 60;
        // E o corpo anda, com uma arrancada no meio.
        if (name !== 'parado') owner.position.x += i % 100 < 8 ? 0.3 : 0.07;
        const [a, d] = move(t), k = step(1 / 60, t, a!, d!), long = k.length();
        expect(long, name).toBeGreaterThan(0.14);
        expect(long, name).toBeLessThan(0.56);
        expect(-k.y / long, `${name}: ângulo`).toBeGreaterThan(0.45);
        if (last) expect(k.distanceTo(last), `${name}: salto`).toBeLessThan(0.075);
        last = k;
      }
    }
  });
  it('com a mão na frente do corpo ela sai para o lado, e depois de um teleporte já aparece no lugar', () => {
    const { owner, step } = body();
    let k = new Vector3();
    for (let i = 0; i < 120; i++) k = step(1 / 60, i / 60, 0.05);
    expect(k.dot(RIGHT)).toBeGreaterThan(0.25);
    owner.position.set(80, 6, -40);
    k = step(1 / 60, 2, 0.05);
    expect(k.length()).toBeLessThan(0.56);
    // Um quadro muito longo, de quando o jogo engasga, também não a joga para longe.
    for (let i = 0; i < 20; i++) k = step(0.25, 3 + i, 0.3 * Math.sin(i), 0.3 * Math.cos(i * 2));
    expect(k.length()).toBeLessThan(0.56);
  });
});
