/** O arquivo de som: o que ele tem dentro, e se tudo o que o jogo pede está lá. Não toca nada. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { spot } from '../../src/game/audio/decks';
import { SOUNDS, STEPS_ON } from '../../src/game/audio/effects';
import { BOSS_BODIES, bossBody, cryOf, FIGHT_SONGS, FOE_BODIES, type Layer, MIXES, songOf } from '../../src/game/audio/layers';
import { LOOSE, open } from '../../src/game/audio/pack';
import { AMBIENCES, TAPES } from '../../src/game/audio/sound';
import { FLOORS } from '../../src/game/tower';
import { FOE_KINDS } from '../../src/game/foes';
import { FOES, isWolf } from '../../src/game/rules';

const raw = readFileSync(new URL('../../assets/som/trinity.som', import.meta.url)), file = open(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer), { index } = file;
const recipe = JSON.parse(readFileSync(new URL('../../assets/som/receita.json', import.meta.url), 'utf8')) as { sons: Record<string, unknown[]>; fundos: Record<string, { a: number; b: number }>; musicas: Record<string, { a: number; b: number }> };

describe('o arquivo de som', () => {
  it('traz tudo o que a receita manda, na ordem dela, e cada trecho é um som inteiro', () => {
    expect(Object.fromEntries(Object.entries(index.sons).map(([k, v]) => [k, v.length]))).toEqual(Object.fromEntries(Object.entries(recipe.sons).map(([k, v]) => [k, v.length])));
    for (const kind of ['fundos', 'musicas'] as const) expect(Object.fromEntries(Object.entries(index[kind]).map(([k, [, , a, b]]) => [k, { a, b }]))).toEqual(Object.fromEntries(Object.entries(recipe[kind]).map(([k, { a, b }]) => [k, { a, b }])));
    const all = [...Object.values(index.sons).flat(), ...Object.values(index.fundos), ...Object.values(index.musicas)];
    let end = 0;
    for (const p of all) { expect(p[0]).toBe(end); end = p[0] + p[1]; expect(new TextDecoder('latin1').decode(file.slice(p).slice(0, 4))).toBe('OggS'); }
    expect(8 + raw.readUInt32LE(4) + end).toBe(raw.length);
  });
  it('não é uma pasta de sons: nenhum trecho aparece solto para quem abre o arquivo', () => {
    expect(raw.includes('OggS')).toBe(false);
    expect(raw.includes('OpusHead')).toBe(false);
    expect(raw.length).toBeLessThan(20e6);
  });
  it('recusa um arquivo que não é dele', () => { expect(() => open(new ArrayBuffer(4))).toThrow(/trinity\.som/); expect(() => open(new TextEncoder().encode('ID3 outra coisa').buffer as ArrayBuffer)).toThrow(/trinity\.som/); });
});

describe('quem usa as gravações', () => {
  const there = (l: Layer | undefined, who: string) => { if (l) { if (!(l[0] in LOOSE)) expect(index.sons[l[0]], `${who}: ${l[0]}`).toBeDefined(); expect(l[1]).toBeGreaterThan(0); expect(l[2] ?? 1).toBeGreaterThan(0.5); expect(l[2] ?? 1).toBeLessThan(1.6); } };
  it('toda camada de todo som existe no arquivo', () => { for (const [name, mix] of Object.entries(MIXES)) { expect(SOUNDS, name).toHaveProperty(name); for (const l of mix.layers) there(l, name); } });
  it('as gravações soltas são FLAC de verdade, não repetem nome do pacote, e têm a origem nos créditos', () => {
    const told = readFileSync('assets/CREDITOS.md', 'utf8');
    for (const name of Object.keys(LOOSE)) { expect(index.sons, name).not.toHaveProperty(name); expect(readFileSync(`assets/som/${name}.flac`).subarray(0, 4).toString(), name).toBe('fLaC'); expect(told).toContain(`som/${name}.flac`); }
  });
  it('todo inimigo e todo chefe soa como aquilo de que é feito', () => {
    expect(Object.keys(FOE_BODIES).sort()).toEqual(Object.keys(FOES).sort());
    for (const { guard } of FLOORS) expect(BOSS_BODIES, guard.id).toHaveProperty(guard.id);
    for (const [who, b] of [...Object.entries(FOE_BODIES), ...Object.entries(BOSS_BODIES), ['outro', bossBody('outro')] as const]) { expect(index.sons[`golpe-${b.matter}`], who).toBeDefined(); for (const l of [b.under, b.hurt, b.dies, b.roar]) there(l, who); }
  });
  it('ao armar o golpe, cada um usa a própria voz: só lobo rosna como lobo', () => {
    // O espantalho do treino não arma golpe nenhum: não tem o que gritar.
    expect([FOES.boneco.damage, cryOf('boneco', 0)]).toEqual([0, null]);
    for (const k of FOE_KINDS.filter((k) => k !== 'boneco')) for (let b = 0; b <= (FOES[k].more?.length ?? 0); b++) { const cry = cryOf(k, b); expect(cry, k).not.toBeNull(); there(cry!, k); if (!isWolf(k)) expect(cry![0], k).not.toBe('lobo-rosna'); }
    expect(cryOf('druida', 2)![1]).toBeGreaterThan(cryOf('druida', 1)![1]);
  });
  it('todo chão tem passos gravados, mais de quatro de cada, para dois seguidos nunca serem iguais', () => { for (const g of Object.keys(STEPS_ON)) expect(index.sons[`passo-${g}`]?.length ?? 0, g).toBeGreaterThan(4); });
  it('todo lugar tem música e todo fundo tem gravação', () => {
    for (const place of Object.keys(AMBIENCES)) expect(index.musicas, place).toHaveProperty(songOf(place));
    for (const s of Object.values(FIGHT_SONGS)) expect(index.musicas).toHaveProperty(s);
    for (const [name] of Object.values(TAPES)) expect(index.fundos).toHaveProperty(name);
  });
});

it('a música dá a volta: passa do fim do laço e volta para o começo dele, e não para o começo da faixa', () => {
  const loop = { from: 10, to: 50 };
  expect(spot(loop, 0, 30)).toBe(30);
  expect(spot(loop, 0, 55)).toBe(15);
  expect(spot(loop, 45, 90)).toBe(15);
});
