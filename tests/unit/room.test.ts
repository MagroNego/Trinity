import { describe, expect, it } from 'vitest';
import { type Box, meet, Room } from '../../src/game/ui/room';

describe('os textos soltos na tela', () => {
  it('nenhum cobre outro, por mais que caiam no mesmo lugar, e só sobem', () => {
    let s = 5;
    const roll = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let round = 0; round < 60; round++) {
      const room = new Room(), asked: Box[] = Array.from({ length: 17 }, () => ({ x: 400 + 160 * roll(), y: 500 + 40 * roll(), w: 40 + 180 * roll(), h: 16 + 26 * roll() }));
      const at = asked.map((b) => room.put(b));
      at.forEach((y, i) => expect(y).toBeLessThanOrEqual(asked[i]!.y));
      room.boxes.forEach((a, i) => room.boxes.slice(i + 1).forEach((b) => expect(meet(a, b)).toBe(false)));
    }
  });
  it('quem tem lugar fica onde pediu', () => {
    const room = new Room();
    expect(room.put({ x: 100, y: 200, w: 80, h: 20 })).toBe(200);
    expect(room.put({ x: 300, y: 200, w: 80, h: 20 })).toBe(200);
    expect(room.put({ x: 100, y: 200, w: 80, h: 20 })).toBe(177);
  });
  it('recomeça com o que outros já puseram', () => {
    const room = new Room();
    room.put({ x: 0, y: 0, w: 10, h: 10 });
    room.clear([{ x: 100, y: 200, w: 80, h: 20 }]);
    expect(room.put({ x: 0, y: 0, w: 10, h: 10 })).toBe(0);
    expect(room.put({ x: 110, y: 195, w: 40, h: 30 })).toBe(177);
  });
});
