import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { freshJourney } from '../../src/game/journey';
import { Lantern, type Moment, TIMING } from '../../src/game/lantern';
import { IDLE, MOON_SAYS } from '../../src/game/moon';
import { everything } from '../../src/game/stories';
import { MOON_SCENES } from '../../src/game/stories/lua';
import { type Beat, spoken, voiceKey } from '../../src/game/talk';
import { open } from '../../src/game/audio/pack';
import type { SpeechIndex } from '../../src/game/audio/speech';

/** Uma boca de mentira: cada fala leva dois segundos. */
const setup = () => {
  const j = freshJourney(), log: { t: number; text: string }[] = [];
  let queue: Beat[] = [], left = 0, t = 0;
  const l = new Lantern(j, { speak: (b) => { queue = b.filter((o) => 'who' in o); left = 0; }, hush: () => { const rest = left > 0.8 ? [cur!, ...queue] : queue; queue = []; left = 0; return rest; }, silent: () => !queue.length && left <= 0 });
  let cur: Beat | null = null;
  const run = (s: number, m: Partial<Moment> = {}) => { for (let k = 0; k < s * 20; k++) { t += 0.05; left -= 0.05; if (left <= 0 && queue.length) { cur = queue.shift()!; left = 2; if ('who' in cur) log.push({ t, text: cur.text }); } l.update(0.05, { fighting: false, busy: false, at: { x: 0, z: 0 }, walking: false, ...m }); } };
  return { j, l, log, run, texts: () => log.map((o) => o.text), now: () => t };
};
const first = (id: keyof typeof MOON_SAYS) => [...spoken(MOON_SAYS[id].beats)][0]!.text;

describe('a hora da lanterna', () => {
  it('no meio da briga só o aviso sai; o lugar espera o sossego', () => {
    const { l, log, run, texts, now } = setup();
    l.ask('marco:lago'); l.ask('abafou');
    run(1, { fighting: true });
    expect(texts()).toEqual([first('abafou')]);
    run(3, { fighting: true });
    expect(log).toHaveLength(1);
    const calm = now();
    run(14);
    expect(texts()[1]).toBe(first('marco:lago'));
    expect(log[1]!.t - calm).toBeGreaterThanOrEqual(TIMING.lugar.calm - 0.1);
  });
  it('não emenda um assunto no outro, e a história passa na frente do lugar', () => {
    const { l, log, run, texts } = setup();
    l.ask('marco:lago'); l.ask('queda');
    run(30);
    expect(texts()).toEqual([first('queda'), first('marco:lago')]);
    expect(log[1]!.t - log[0]!.t).toBeGreaterThan(2 + TIMING.lugar.gap - 0.2);
  });
  it('quem já foi embora não ouve do lugar; não conta como dito, e ela comenta na próxima vez', () => {
    const { j, l, run, texts } = setup();
    l.ask('marco:mina', false, { x: 0, z: 0 });
    run(1, { fighting: true });
    run(20, { at: { x: 40, z: 0 } });
    expect([texts(), j.heard.includes('marco:mina')]).toEqual([[], false]);
    expect(l.ask('marco:mina', false, { x: 0, z: 0 })).toBe(true);
    run(6);
    expect(texts()).toEqual([first('marco:mina')]);
    expect([l.ask('marco:mina'), l.ask('marco:mina', true)]).toEqual([false, true]);
  });
  it('a briga corta a história no meio, e depois ela retoma de onde estava', () => {
    const { l, run, texts } = setup(), all = [...spoken(MOON_SAYS['mirante'].beats)].map((b) => b.text);
    l.ask('mirante');
    run(6);
    const said = texts().length;
    expect(texts()).toEqual(all.slice(0, said));
    run(8, { fighting: true });
    expect(texts()).toHaveLength(said);
    run(40);
    const after = texts().slice(said);
    expect(after[0]).toBe('Onde é que eu estava?');
    expect(all.join()).toContain(after.slice(1).join());
    expect(texts().at(-1)).toBe(all.at(-1));
  });
  it('com um cartão na tela ou uma queda, ela espera', () => { const { l, run, texts } = setup(); l.ask('pouso'); run(10, { busy: true }); expect(texts()).toEqual([]); run(3); expect(texts()).toEqual([first('pouso')]); });
  it('à toa só andando, com sossego e muito espaço entre uma conversa e outra; e só as que cabem no momento', () => {
    const { j, run, log, texts } = setup();
    run(200);
    expect(log).toEqual([]);
    run(700, { walking: true });
    const heard = j.heard.filter((h) => h.startsWith('toa:'));
    expect(heard).toEqual(IDLE.filter((id) => !('when' in MOON_SAYS[id])));
    const starts = heard.map((id) => log.find((o) => o.text === first(id as 'toa:nome'))!.t);
    for (let k = 1; k < starts.length; k++) expect(starts[k]! - starts[k - 1]!).toBeGreaterThan(TIMING.toa.gap);
    j.heard.push('cena:firmina');
    run(260, { walking: true });
    expect(texts()).toContain(first('toa:quantos'));
  });
  it('trocar de lugar cala o que era de lá, e guarda a história', () => { const { l, run, texts } = setup(); l.ask('marco:lago'); l.ask('mirante'); l.clear(); run(6); expect(texts()[0]).toBe(first('mirante')); expect(texts()).not.toContain(first('marco:lago')); });
});

describe('nenhuma fala fica sem hora', () => {
  // Uma fala que ninguém provoca nunca é ouvida, e a história que conta com ela não se entende.
  it('tudo o que ela diz, e toda cena entre os dois, é pedido por alguma coisa que acontece', () => {
    const source = ['game/main', 'game/explore', 'world/bosque'].map((f) => readFileSync(new URL(`../../src/${f}.ts`, import.meta.url), 'utf8')).join('\n');
    const asked = (id: string) => source.includes(`'${id}'`) || (id.startsWith('marco:') && source.includes(`id: '${id.slice(6)}'`)) || (IDLE as readonly string[]).includes(id);
    // As dos três herdeiros são pedidas pelo nome de quem está ali: o que tem de aparecer é a parte de cada cena.
    const heir = (id: string) => { const part = /^(?:simao|lidia|abel):(\w+)$/.exec(id)?.[1]; return !!part && (source.includes(`\${s.id}:${part}\``) || source.includes(`'${part}'`)); };
    expect([...Object.keys(MOON_SAYS), ...Object.keys(MOON_SCENES)].filter((id) => !asked(id) && !heir(id))).toEqual([]);
  });
});

describe('a voz dela', () => {
  const all = everything().flatMap(([, beats]) => [...spoken(beats)]);
  it('toda fala da Lua tem a gravação escrita, e mais ninguém tem', () => { for (const b of all) expect(!!b.voice, b.text).toBe(b.who === 'lua'); });
  it('a mesma fala em português é sempre a mesma em inglês', () => { const seen = new Map<string, string>(); for (const b of all) if (b.voice) { expect(seen.get(b.text) ?? b.voice, b.text).toBe(b.voice); seen.set(b.text, b.voice); } });
});

describe('o arquivo de voz', () => {
  const raw = readFileSync(new URL('../../assets/som/voz.som', import.meta.url)), file = open(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer), { falas } = file.index as unknown as SpeechIndex;
  const lines = everything().flatMap(([, beats]) => [...spoken(beats)]).filter((b) => b.voice);
  it('toda fala dela está gravada, inteira, e nenhuma gravação sobra', () => {
    const want = new Set(lines.map((b) => voiceKey(b.voice!)));
    expect(lines.filter((b) => !falas[voiceKey(b.voice!)]).map((b) => b.voice)).toEqual([]);
    expect(Object.keys(falas).filter((k) => !want.has(k))).toEqual([]);
    for (const p of Object.values(falas)) expect(new TextDecoder('latin1').decode(file.slice(p).slice(0, 4))).toBe('OggS');
  });
  it('cada uma dura o que o texto pede: um corte errado emendaria ou comeria uma fala', () => { for (const { voice } of lines) { const text = voice!.replace(/\[[^\]]*\]/g, '').trim(), pace = text.length / falas[voiceKey(voice!)]![2]; expect(pace, text).toBeLessThan(26); if (text.length > 12) expect(pace, text).toBeGreaterThan(9); } });
  it('não traz som solto para quem abre o arquivo', () => { expect(raw.includes('OggS')).toBe(false); expect(raw.length).toBeLessThan(5.2e6); });
});
