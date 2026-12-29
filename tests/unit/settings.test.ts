/** O que o jogador guarda: nada estragado pode derrubar o jogo, e nenhuma ação fica sem tecla. */
import { describe, expect, it } from 'vitest';
import { PROFILES } from '../../src/game/graphics';
import { rank } from '../../src/game/ui/hud';
import { DOTS } from '../../src/game/ui/plate';
import { type Action, keyName, rebind, restore, withoutKeys } from '../../src/game/ui/settings';

describe('opções guardadas', () => {
  it('sem nada, ou com lixo, vem o padrão', () => {
    for (const text of [null, '', '{', 'null', '[]', '{"quality":"ultra","keys":{"cima":[]},"graphics":7}']) {
      const s = restore(text);
      expect([s.quality, s.graphics, s.keys.cima], String(text)).toEqual(['cinema', PROFILES.cinema, ['KeyW', 'ArrowUp']]);
    }
  });
  it('perfil próprio volta campo a campo, sem os valores impossíveis', () => {
    const s = restore(JSON.stringify({ quality: 'sua', graphics: { scale: 0.75, glow: 0.3, motion: -4, shadows: false, focus: 'muito' }, reached: 'vila', stats: true, fps: true, between: 'sim' }));
    expect(s.graphics).toEqual({ ...PROFILES.cinema, scale: 0.75, glow: 0.3, shadows: false });
    expect([s.reached, s.stats, s.fps, s.between]).toEqual(['vila', true, true, false]);
  });
  it('um perfil pronto segue o do jogo, mesmo que o guardado seja antigo', () => { expect(restore(JSON.stringify({ quality: 'leve', graphics: { glow: 0 } })).graphics).toEqual(PROFILES.leve); });
});

it('de uma versão com outras teclas volta tudo, menos elas', () => {
  const s = restore(withoutKeys(JSON.stringify({ quality: 'leve', zoom: 1.2, keys: { ataque: ['KeyX'], pesado: ['KeyK'] } })));
  expect([s.quality, s.zoom, s.keys]).toEqual(['leve', 1.2, restore(null).keys]);
  expect(restore(withoutKeys('{')).quality).toBe('cinema');
});

it('quem vem de uma versão antiga passa ao casaco bordado; daí em diante, vale o que escolher', () => {
  expect(restore(JSON.stringify({ figure: 'esbelto' })).wears).toBe('nobre');
  expect([restore(JSON.stringify({ wears: 'esbelto' })).wears, restore(JSON.stringify({ hood: true })).hood, restore(null).hood]).toEqual(['esbelto', true, false]);
});

it('o risco da lanterna: vem ligado na metade, guarda o que se escolheu e recusa o impossível', () => {
  expect(restore(null).lantern).toEqual({ on: true, at: 0.5 });
  expect(restore(JSON.stringify({ lantern: { on: false, at: 0.35 } })).lantern).toEqual({ on: false, at: 0.35 });
  for (const at of [0, 5, 'x', null]) expect(restore(JSON.stringify({ lantern: { on: true, at } })).lantern).toEqual({ on: true, at: 0.5 });
});

describe('troca de teclas', () => {
  it('a tecla sai de quem a tinha, e ninguém fica sem tecla', () => {
    const { keys } = restore(null);
    rebind(keys, 'ataque', 'KeyQ');
    expect(keys.ataque[0]).toBe('KeyQ');
    expect(keys.colheita).toEqual(['KeyJ']);
    rebind(keys, 'pausa', 'ArrowUp');
    expect(keys.cima).toEqual(['KeyW']);
    const all = (Object.keys(keys) as Action[]).flatMap((a) => keys[a]);
    expect(new Set(all).size).toBe(all.length);
    expect((Object.keys(keys) as Action[]).every((a) => keys[a].length > 0)).toBe(true);
  });
  it('de fábrica, nenhuma tecla serve a duas ações', () => { const all = Object.values(restore(null).keys).flat(); expect(new Set(all).size).toBe(all.length); });
  it('os nomes cabem numa tecla', () => { expect(['KeyW', 'Space', 'Digit3', 'ArrowLeft', 'Mouse2'].map(keyName)).toEqual(['W', 'Espaço', '3', '←', 'Botão dir.']); });
});

it('a nota olha que parte da vida se perdeu, e não o número', () => { expect([rank({ hurt: 125, falls: 0 }), rank({ hurt: 125, falls: 0 }, 400), rank({ hurt: 125, falls: 0 }, 240)]).toEqual(['B', 'A', 'A']); });
it('a nota cai com o dano e com as quedas', () => { expect([rank({ hurt: 0, falls: 0 }), rank({ hurt: 80, falls: 0 }), rank({ hurt: 60, falls: 1 }), rank({ hurt: 0, falls: 3 })]).toEqual(['S', 'A', 'B', 'C']); });

describe('painel da luta', () => {
  it('toda letra dos avisos existe, com cinco linhas da mesma largura', () => {
    const shapes = new Set<string>();
    for (const ch of new Set('ONDA 0123456789 DE A PASSAGEM ABRIU ESQUIVA EXATA ELA CAIU APAROU CONTRA ATAQUE')) {
      const rows = DOTS[ch];
      expect(rows?.length, ch).toBe(5);
      expect(new Set(rows!.map((r) => r.length)).size, ch).toBe(1);
      shapes.add(rows!.join('\n'));
    }
    expect(shapes.size).toBeGreaterThanOrEqual(new Set('ONDA0123456789EPSGMBRIUQVXTLC ').size - 2); // O e 0 são iguais
  });
});
