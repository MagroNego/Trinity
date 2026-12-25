/** O que o jogador guarda: nada estragado pode derrubar o jogo, e nenhuma ação fica sem tecla. */
import { describe, expect, it } from 'vitest';
import { PROFILES } from '../../src/game/graphics';
import { rank } from '../../src/game/ui/hud';
import { DOTS, SIGNS, SLOT } from '../../src/game/ui/plate';
import { type Action, keyName, rebind, restore } from '../../src/game/ui/settings';

describe('opções guardadas', () => {
  it('sem nada, ou com lixo, vem o padrão', () => {
    for (const text of [null, '', '{', 'null', '[]', '{"quality":"ultra","keys":{"cima":[]},"graphics":7}']) {
      const s = restore(text);
      expect([s.quality, s.graphics, s.keys.cima], String(text)).toEqual(['cinema', PROFILES.cinema, ['KeyW', 'ArrowUp']]);
    }
  });
  it('perfil próprio volta campo a campo, sem os valores impossíveis', () => {
    const s = restore(JSON.stringify({ quality: 'sua', graphics: { scale: 0.75, glow: 0.3, motion: -4, shadows: false, focus: 'muito' }, reached: 'vila', stats: true }));
    expect(s.graphics).toEqual({ ...PROFILES.cinema, scale: 0.75, glow: 0.3, shadows: false });
    expect([s.reached, s.stats]).toEqual(['vila', true]);
  });
  it('um perfil pronto segue o do jogo, mesmo que o guardado seja antigo', () => { expect(restore(JSON.stringify({ quality: 'leve', graphics: { glow: 0 } })).graphics).toEqual(PROFILES.leve); });
});

describe('troca de teclas', () => {
  it('a tecla sai de quem a tinha, e ninguém fica sem tecla', () => {
    const { keys } = restore(null);
    rebind(keys, 'ataque', 'KeyQ');
    expect(keys.ataque[0]).toBe('KeyQ');
    expect(keys.crescente).toEqual(['KeyJ']);
    rebind(keys, 'pausa', 'ArrowUp');
    expect(keys.cima).toEqual(['KeyW']);
    const all = (Object.keys(keys) as Action[]).flatMap((a) => keys[a]);
    expect(new Set(all).size).toBe(all.length);
    expect((Object.keys(keys) as Action[]).every((a) => keys[a].length > 0)).toBe(true);
  });
  it('de fábrica, nenhuma tecla serve a duas ações', () => { const all = Object.values(restore(null).keys).flat(); expect(new Set(all).size).toBe(all.length); });
  it('os nomes cabem numa tecla', () => { expect(['KeyW', 'Space', 'Digit3', 'ArrowLeft', 'Mouse2'].map(keyName)).toEqual(['W', 'Espaço', '3', '←', 'Botão dir.']); });
});

it('a nota cai com o dano e com as quedas', () => { expect([rank({ hurt: 0, falls: 0 }), rank({ hurt: 80, falls: 0 }), rank({ hurt: 60, falls: 1 }), rank({ hurt: 0, falls: 3 })]).toEqual(['S', 'A', 'B', 'C']); });

describe('painel em caracteres', () => {
  it('os sinais cabem no lugar deles e só usam luz e traço', () => {
    for (const [id, rows] of Object.entries(SIGNS)) {
      expect(rows.length, id).toBe(7);
      expect(Math.max(...rows.map((r) => r.length)), id).toBeLessThan(SLOT);
      expect(rows.join(''), id).toMatch(/^[8* /\\|_-]+$/);
      expect(rows.join('').replace(/[^8*]/g, '').length, `luz em ${id}`).toBeGreaterThan(3);
    }
  });
  it('toda letra dos avisos existe, com cinco linhas da mesma largura', () => {
    const shapes = new Set<string>();
    for (const ch of new Set('ONDA 0123456789 DE A PASSAGEM ABRIU ESQUIVA EXATA ELA CAIU')) {
      const rows = DOTS[ch];
      expect(rows?.length, ch).toBe(5);
      expect(new Set(rows!.map((r) => r.length)).size, ch).toBe(1);
      shapes.add(rows!.join('\n'));
    }
    expect(shapes.size).toBeGreaterThanOrEqual(new Set('ONDA0123456789EPSGMBRIUQVXTLC ').size - 2); // O e 0 são iguais
  });
});
