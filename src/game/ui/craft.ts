/** As linhas das telas do ofício: o fogão, a bancada, a árvore de maestria e o que se planta; e, na bolsa, as ferramentas, o que se colheu e os amuletos. Só contas e texto, sem página. */
import { groundOf } from '../bounty';
import { GATHERS } from '../../world/gather';
import { CHARMS, CHARM_ITEMS, charmId, type CharmItemId, charmOf, HOME_CHARMS, RISE, type Tier, TIERS } from '../charms';
import { emptyBed, waits } from '../foraging';
import { type Journey, LOOT, type Loot, type Might, might, itemOf, wear } from '../journey';
import {
  bedsOf, type Bill, type Biome, buySprig, carve, charmBill, CHARM_BILLS, charmPrice, copies, cook, craftLevel, CROPS, forge, graft, growth, HARD, has, lacking, levelOf, type Life, MAKES, plant, raise, type Raw, RAW, rawPrice, RAWS, RECIPES, ripe, sellCharm, sellRaw, SPRIGS, type Stuff,
  stuck, type Talent, TALENT_IDS, TALENTS, type Tool, TOOL, TOOLS, toolArt, toolBill, toolFor, unread, uproot,
} from '../life';
import { type HomeGood, HOME_GOODS, LARDER, PANTRY } from '../pantry';
import { bulkRow, coins, type Desk, giftText, list, type Row, wantedBy } from './trade';

const pct = (v: number) => `${Math.round(v * 100)}%`;
/** De onde é cada coisa, por extenso. */
export const BIOMES: Readonly<Record<Biome, string>> = { bosque: 'do Bosque', vila: 'da Vila da Chuva', passo: 'do Passo da Nevasca', cidade: 'de Montferraz', crowford: 'de Crowford', roca: 'da roça' };
export const STUFFS: Readonly<Record<Stuff, string>> = { arvore: 'Madeira', erva: 'Erva', arbusto: 'Arbusto', fruta: 'Fruta', pedra: 'Pedra', minerio: 'Minério' };
/** "Machado de ferro"; "Foicinha temperada". */
export const toolName = (t: Tool, level: 1 | 2 | 3): string => `${TOOL[t].name} ${t === 'machado' && level === 2 ? 'temperado' : MAKES[level]}`;
export const charmName = (id: CharmItemId): string => { const { id: base, tier } = charmOf(id); return `${CHARMS[base].name}${tier ? ` ${TIERS[tier]}` : ''}`; };
/** Os lugares onde isto nasce. */
export const grounds = (r: Raw): readonly string[] => GATHERS.filter((g) => g.nodes.some((n) => n.grows.includes(r))).map((g) => g.name);

/** Cada coisa que uma receita pede, numa linha, com quanto ele tem. */
export function needs(j: Journey, bill: Bill): string {
  const line = (name: string, n: number, own: number) => `${name}: ${n}, ${own >= n ? `tem ${own}` : own ? `só tem ${own}` : 'não tem nenhum'}`;
  return [
    ...Object.entries(bill.raw ?? {}).map(([r, n]) => line(n! > 1 ? RAW[r as Raw].many : RAW[r as Raw].name, n!, j.life.raw[r as Raw])),
    ...Object.entries(bill.loot ?? {}).map(([l, n]) => line(n! > 1 ? LOOT[l as Loot].many : LOOT[l as Loot].name, n!, j.bag[l as Loot])),
    ...(bill.coins ? [line('Moedas', bill.coins, j.coins)] : []),
  ].join('\n');
}
/** Quantas vezes dá para fazer com o que ele leva. */
export function rounds(j: Journey, { raw = {}, loot = {}, coins: c = 0 }: Bill): number {
  const all = [...Object.entries(raw).map(([r, n]) => j.life.raw[r as Raw] / n!), ...Object.entries(loot).map(([l, n]) => j.bag[l as Loot] / n!), ...(c ? [j.coins / c] : [])];
  return all.length ? Math.floor(Math.min(...all)) : 0;
}
/** O ofício numa linha: o nível, e quanto falta para o próximo. */
export function trade(l: Life): string { const { level, have, need } = craftLevel(l.xp); return `ofício, nível ${level}${need ? `, faltam ${need - have} para o ${level + 1}` : ', o último'}`; }
/** O que aconteceu na última vez que ele fez alguma coisa; a tela diz isto embaixo do título. */
export interface Tale { readonly text: string; readonly how: 'bom' | 'mau' }
export interface Works extends Desk { /** Diz o que aconteceu. A lista se refaz quando ela mudou de tamanho. */ told(tale: Tale, again?: boolean): void; /** Pede que ele confirme de novo o que não tem volta. Verdadeiro na segunda vez. */ sure(key: string): boolean; /** Se a pergunta já foi feita. */ asked(key: string): boolean }
const up = (l: Life, grew: boolean) => (grew ? ` Ofício, nível ${levelOf(l)}: um broto para abrir na árvore.` : '');

// ---------------------------------------------------------------------------------------------------------------- o fogão
export function kitchenRows({ journey: j, done, deny, told }: Works, roll: () => number = Math.random): Row[] {
  return HOME_GOODS.map((id): Row => {
    const { raw, makes } = RECIPES[id], { name, about } = PANTRY[id], shut = () => unread(j.life, id), room = () => LARDER.most - j.pantry[id], fit = () => Math.min(rounds(j, { raw }), Math.ceil(room() / makes)), pots = [1];
    const n = () => Math.min(Math.max(1, fit()), pots[0]!);
    return {
      name, item: () => id, off: () => !!shut() || fit() < 1, mid: () => `tem ${j.pantry[id]}`,
      value: () => { const why = shut(); return why ? `<i>${why}</i>` : fit() < 1 ? `<i>${room() < 1 ? 'despensa cheia' : 'falta'}</i>` : fit() > 1 ? `<i>&lt; </i>${n()} de ${fit()}<i> &gt;</i>` : '<b class="usa">dá para uma</b>'; },
      turn: (d) => { const most = fit(); if (most < 2) return deny(); pots[0] = ((n() - 1 + d + most) % most) + 1; done(true); },
      about: () => `${about}\n${needs(j, { raw })}\n${shut() ? `Pede ${shut()!}.` : `Cada panela dá ${makes} ${makes > 1 ? 'porções' : 'porção'}.${fit() > 1 ? ' Para os lados, quantas panelas.' : ''}`}`,
      go() {
        let made = 0, grew = false;
        for (let k = n(); k > 0; k--) { const dish = cook(j, id, roll); if (!dish) break; made += dish.n; grew ||= dish.up; }
        if (!made) return deny();
        pots[0] = 1;
        done();
        told({ text: `${made} ${(made > 1 ? PANTRY[id].many : name).toLowerCase()} na bolsa.${up(j.life, grew)}`, how: 'bom' });
      },
    };
  });
}

// -------------------------------------------------------------------------------------------------------------- a bancada
const toolRow = ({ journey: j, done, deny, told }: Works, t: Tool): Row => {
  const l = j.life, next = () => (l.tools[t] < 3 ? l.tools[t] + 1 : 3) as 1 | 2 | 3, bill = () => toolBill(l, t);
  return {
    name: TOOL[t].name, item: () => toolArt(t, next()), off: () => !l.tools[t] || !bill() || !!lacking(j, bill()!),
    value: () => (!l.tools[t] ? '<i>compre no Refúgio</i>' : !bill() ? 'a melhor que há' : lacking(j, bill()!) ? `<i>${MAKES[l.tools[t]]}</i>` : `<b class="usa">${next() === 2 ? 'temperar' : 'adamantita'}</b>`),
    about: () => (!l.tools[t] ? `${TOOL[t].about}\nA primeira se compra com o Bastião, no Refúgio.` : !bill() ? `${TOOL[t].about}\nNão há o que melhorar.` : `${TOOL[t].about}\n${needs(j, bill()!)}\nDá conta ${next() === 2 ? 'do que há no Passo e em Montferraz' : 'do que há em Crowford'}. Ferramenta não quebra.`),
    go() { if (!l.tools[t]) return deny(); const f = forge(j, t); if (!f) return deny(); done(); told({ text: `${toolName(t, f.level as 1 | 2 | 3)}.${up(l, f.up)}`, how: 'bom' }); },
  };
};
/** O que a bancada mostra: melhorar ferramentas, entalhar amuletos e tentar subir os que ele tem. */
export function benchRows(works: Works, roll: () => number = Math.random): Row[] {
  const { journey: j, done, deny, told, sure, asked } = works, l = j.life;
  const own = CHARM_ITEMS.filter((id) => copies(j, id) > 0 && charmOf(id).tier < 3);
  return [
    ...TOOLS.map((t) => toolRow(works, t)),
    ...HOME_CHARMS.map((id): Row => {
      const bill = () => charmBill(l, id), { level } = CHARM_BILLS[id], shut = () => levelOf(l) < level;
      return {
        name: CHARMS[id].name, item: () => id, off: () => shut() || !!lacking(j, bill()), mid: () => 'fazer', value: () => (shut() ? `<i>nível ${level}</i>` : lacking(j, bill()) ? '<i>falta</i>' : `<b class="usa">dá para ${rounds(j, bill())}</b>`),
        about: () => `${CHARMS[id].about}\n${needs(j, bill())}${shut() ? `\nPede o nível ${level} do ofício.` : ''}`,
        go() { const c = carve(j, id); if (!c) return deny(); done(); told({ text: `${CHARMS[id].name}, feito.${up(l, c.up)}`, how: 'bom' }, true); },
      };
    }),
    ...own.map((id): Row => {
      const { id: base, tier } = charmOf(id), to = charmId(base, (tier + 1) as Tier), chance = RISE[(tier + 1) as 1 | 2 | 3], n = () => copies(j, id), worn = () => j.worn.includes(id);
      return {
        name: charmName(id), item: () => to, off: () => !n(), mid: () => (n() > 1 ? `tem ${n()}` : worn() ? 'usando' : ''), value: () => (asked(id) ? '<b class="cuidado">tentar mesmo?</b>' : `${TIERS[tier + 1]!} <b class="usa">${pct(chance)}</b>`),
        about: () => (asked(id) ? `Se falhar, ${charmName(id)} quebra e se perde.\nConfirme de novo para tentar.${worn() && n() < 2 ? ' É o que está no seu pescoço.' : ''}` : `Tenta fazer ${charmName(to)}. A chance é de ${pct(chance)}.\nSe falhar, o amuleto quebra e se perde. Nada muda essa chance.`),
        go() {
          if (!n()) return deny();
          if (!sure(id)) return;
          const r = raise(j, id, roll);
          if (!r) return deny();
          done();
          told(r.to ? { text: `Deu certo: ${charmName(r.to)}.${up(l, r.up)}`, how: 'bom' } : { text: `Quebrou. ${charmName(id)} virou caco.${up(l, r.up)}`, how: 'mau' }, true);
        },
      };
    }),
  ];
}

// ------------------------------------------------------------------------------------------------------ a árvore de maestria
const WHY: Readonly<Record<NonNullable<ReturnType<typeof stuck>>, string>> = { cheio: 'Todos os botões abertos: não há mais o que aprender aqui.', vazio: '', 'sem broto': 'Sem broto para abrir. Cada nível do ofício dá um.', 'falta o de baixo': 'O galho começa embaixo: abra antes um botão do anterior.', 'segura outro': 'Este segura o que vem depois dele.' };
export function sproutRows({ journey: j, done, deny }: Desk): (Row & { talent: Talent })[] {
  const l = j.life;
  return TALENT_IDS.map((t) => {
    const { name, about, top, each, after } = TALENTS[t], n = () => l.learned[t], by = (d: 1 | -1) => { if (graft(l, t, d)) done(); else deny(); };
    return {
      name, talent: t, about: () => `${n() ? about(has(l, t)) : 'Ainda fechado.'}${n() < top ? `\nCom mais um: ${about((n() + 1) * each)}` : ''}\n${stuck(l, t, 1) ? WHY[stuck(l, t, 1)!] : 'Confirme para abrir.'}${stuck(l, t, 1) === 'falta o de baixo' && after ? ` É ${TALENTS[after].name}.` : ''}`,
      off: () => !n() && !!stuck(l, t, 1), turn: by, go: () => by(1), value: () => `${n()} de ${top}`,
    };
  });
}

// --------------------------------------------------------------------------------------------------------------- o plantio
const minutes = (s: number) => (s % 60 ? `${Math.floor(s / 60)} min ${Math.round(s % 60)} s` : `${s / 60} min`);
/** O que dá para plantar no canteiro `at`, e nos outros vazios. `close` fecha a tela quando não sobra canteiro. */
export function plantRows({ journey: j, done, deny }: Desk, at: number, close: () => void): Row[] {
  const l = j.life, bed = l.beds[at], empties = () => l.beds.filter((b, i) => !b && i < bedsOf(l)).length, own = CROPS.filter((r) => l.raw[r] > 0);
  if (bed) return [{
    name: `Arrancar ${RAW[bed.crop].name.toLowerCase()}`, item: () => bed.crop, value: () => (ripe(j, at) < 1 ? `pronto em ${waits(j, at)}` : 'pronto'), about: () => `${RAW[bed.crop].about}\nCresce com o tempo de jogo, mesmo com você longe daqui.\nConfirme para arrancar: a muda volta para a bolsa, e o canteiro fica livre.`,
    go() { if (!uproot(j, at)) return deny(); done(); close(); },
  }];
  if (!own.length) return [{ name: 'Nenhuma muda', about: 'Uma muda é um pé do que você já colheu: sálvia, amora, hortelã e outros.\nTrigo, camomila, alho e abóbora se compram com a Firmina, no Refúgio.', value: () => '' }];
  return own.map((r): Row => {
    let want = Infinity;
    const most = () => Math.min(l.raw[r], empties()), n = () => Math.min(want, most());
    return {
      name: RAW[r].name, item: () => r, off: () => most() < 1, mid: () => `tem ${l.raw[r]}`, value: () => `<i>&lt; </i>${n()} ${n() > 1 ? 'canteiros' : 'canteiro'}<i> &gt;</i>`,
      turn: (d) => { const all = most(); if (all < 2) return deny(); want = ((n() - 1 + d + all) % all) + 1; done(true); },
      about: () => `${RAW[r].about}\nPronto em ${minutes(growth(l, r))} de jogo. Um pé vira ${2 + l.tools.enxada} ou mais.\nPara os lados, quantos canteiros. Confirme para plantar.`,
      go() {
        let put = 0;
        for (let k = n(), i: number | null = l.beds[at] ? emptyBed(j, at) : at; k > 0 && i !== null; k--, i = emptyBed(j, at)) { if (!plant(j, i, r)) break; put++; }
        if (!put) return deny();
        want = Infinity;
        done();
        if (!empties()) close();
      },
    };
  });
}

// ---------------------------------------------------------------------------------------------------------------- na loja
/** As ferramentas de ferro, que se compram uma vez. */
export function toolShopRows({ journey: j, done, deny }: Desk): Row[] {
  return TOOLS.map((t): Row => {
    const own = () => j.life.tools[t], price = toolBill({ ...j.life, tools: { ...j.life.tools, [t]: 0 } }, t)!.coins!;
    return {
      name: toolName(t, Math.max(1, own()) as 1 | 2 | 3), item: () => toolArt(t, own()), off: () => !own() && j.coins < price, value: () => (own() ? 'na bolsa' : coins(price)),
      about: () => `${TOOL[t].about}\n${own() ? 'Já é sua. Na bancada de casa, perto do Moinho Parado, ela melhora.' : `Com ela você ${TOOL[t].does}. ${j.coins < price ? `Falta: ${price - j.coins} moedas.` : 'Confirme para comprar.'}`}`,
      go() { if (own() || !forge(j, t)) return deny(); done(); },
    };
  });
}
/** As mudas do que só dá em roça. */
export const sprigRows = (desk: Desk): Row[] => SPRIGS.map((r) => bulkRow(desk, { name: `Muda de ${RAW[r].name.toLowerCase()}`, art: r, price: RAW[r].sprig!, steps: [1, 3, 6], have: () => desk.journey.life.raw[r], most: 999, buy: (n) => buySprig(desk.journey, r, n), about: `${RAW[r].about} Pronto em ${minutes(growth(desk.journey.life, r))}, na terra perto do Moinho Parado.` }));
/** O que ele colheu e os amuletos que leva, à venda. */
export function harvestSaleRows({ journey: j, done, deny }: Desk): Row[] {
  const l = j.life;
  return [
    ...RAWS.filter((r) => l.raw[r]).map((r): Row => ({
      name: RAW[r].name, off: () => !l.raw[r], mid: () => `${rawPrice(l, r)} cada`, value: () => (l.raw[r] ? `tem ${l.raw[r]}` : 'nenhum'), about: () => `${RAW[r].about}\n${wantedBy(j, r)}${uses(r)}`,
      go() { if (sellRaw(j, r, 1)) done(); else deny(); },
    })),
    ...CHARM_ITEMS.filter((id) => copies(j, id)).map((id): Row => {
      const spare = () => copies(j, id) - (j.worn.includes(id) ? 1 : 0);
      return { name: charmName(id), off: () => spare() < 1, mid: () => `${charmPrice(l, id)} cada`, value: () => (spare() > 0 ? `tem ${spare()}` : copies(j, id) ? 'usando' : 'nenhum'), about: () => `${giftText(itemOf(id))}.\n${charmOf(id).tier < 3 ? 'Na bancada de casa dá para tentar subi-lo de nível.' : 'O último nível.'}`, go() { if (sellCharm(j, id)) done(); else deny(); } };
    }),
  ];
}

// ----------------------------------------------------------------------------------------------------------------- na bolsa
/** Para que serve: o que se cozinha, se entalha e se melhora com isto. */
export function uses(r: Raw): string {
  const all = [...HOME_GOODS.filter((g: HomeGood) => RECIPES[g].raw[r]).map((g) => PANTRY[g].name), ...HOME_CHARMS.filter((c) => CHARM_BILLS[c].bill.raw?.[r]).map((c) => CHARMS[c].name)];
  return all.length ? `Serve para fazer ${list(all)}.` : 'Serve para melhorar ferramentas.';
}
/** As ferramentas, uma por espaço. */
export function toolBagRows({ journey: j }: Desk): Row[] {
  return TOOLS.map((t): Row => {
    const own = () => j.life.tools[t];
    return {
      name: TOOL[t].name, zone: 'ferramenta', item: () => toolArt(t, own()), off: () => !own(), count: () => own() && 1, badge: () => (own() > 1 ? TIERS[own()]! : ''), act: () => '',
      about: () => `${TOOL[t].about}\n${!own() ? 'Bastião vende no Refúgio.' : own() === 3 ? 'Dá conta de tudo o que há.' : `Dá conta do que há ${own() === 1 ? 'no Bosque e na Vila da Chuva' : 'até Montferraz'}.\nNa bancada de casa: ${needs(j, toolBill(j.life, t)!).split('\n').join('; ')}.`}`,
    };
  });
}
/** Tudo o que se colhe: quantos tem, onde nasce e para que serve. */
export function rawBagRows({ journey: j }: Desk): Row[] {
  return RAWS.map((r): Row => {
    const { grow, sprig } = RAW[r], at = grounds(r), tool = toolFor(r), hard = HARD[RAW[r].biome];
    return {
      name: RAW[r].name, zone: 'coleta', item: () => r, off: () => !j.life.raw[r], count: () => j.life.raw[r], badge: () => '', act: () => '',
      about: () => `${RAW[r].about}\n${at.length ? `Nasce em ${list(at)}, com ${toolName(tool, hard).toLowerCase()}.` : `Só dá em roça.${sprig ? ' A Firmina vende a muda.' : ''}`}${at.length && grow ? ' Também se planta.' : ''}\n${wantedBy(j, r)}${uses(r)}`,
    };
  });
}
/** Os amuletos que caem e os que se fazem, com os três níveis de cada um lado a lado: o que falta fica apagado, no lugar dele. */
export function charmBagRows({ journey: j, done, deny }: Desk): Row[] {
  const trial = (id: CharmItemId): Might => { const t: Journey = { ...j, worn: [...j.worn] }; wear(t, id); return might(t); };
  return CHARM_ITEMS.map((id): Row => {
    const { id: base, tier } = charmOf(id), n = () => copies(j, id), worn = () => j.worn.includes(id), { from } = CHARMS[base];
    return {
      name: charmName(id), zone: 'amuleto', item: () => id, off: () => !n(), count: n, badge: () => (worn() ? '*' : TIERS[tier]!), act: () => (!n() ? '' : worn() ? 'tirar' : 'vestir'), trial: () => (n() ? trial(id) : null),
      about: () => `${CHARMS[base].about}\n${tier ? `Vem de ${charmName(charmId(base, (tier - 1) as Tier))}, na bancada de casa, com ${pct(RISE[tier as 1 | 2 | 3])} de chance.` : from ? `Cai em: ${groundOf(from.round)}, ${chanceText(from.chance)} por caído.` : 'Se faz na bancada de casa.'}${worn() ? '\nÉ o que está no seu pescoço.' : ''}`,
      go() { if (!n()) return deny(); wear(j, id); done(); },
    };
  });
}
export const chanceText = (k: number): string => `${(k * 100).toFixed(k < 0.1 ? 1 : 0).replace('.', ',').replace(',0', '')}%`;
