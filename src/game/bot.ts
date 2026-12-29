/** Um jogador de mentira, para as prévias e os testes: segue o caminho, bate, desvia na hora do golpe e usa as magias. */
import { ARTS } from './arts';
import { type Ash, ASH, KEYED } from './ashes';
import { type Move, MOVES } from './skills';
import { fromCenter, type Spot } from './place';
import { blowOf, BOSS, DASH, type Fight, GATHER, isFoe, isSinger, lastCut, lineAway, type Orders, radiusOf, SIGN, SLASHES, SPELLS, starsOf } from './rules';
import { STARS } from '../world/crowford';

const distance = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);

/** As sequências que ele repete, uma atrás da outra: `L` leve, `P` pesado. Passam por todos os golpes, e pelo ar. */
const SCORE = 'LLLLLPLLPLPPLLLPLLP';

/** `wise` é saber quem segura quem: vai no druida antes das árvores, mesmo com elas mais perto. */
export function createBot(wise = true): (fight: Fight) => Orders {
  let leg = 0, hold = false, here = '', blow = 0, played: object | null = null;
  return (fight) => {
    const { arena: ARENA, path: PATH, throne, id } = fight.place;
    if (id !== here) { here = id; leg = 0; }
    const { hero: h } = fight, go = (to: Spot, most = 1): Orders => { const d = distance(h, to); return d < 0.05 ? { x: 0, z: 0 } : { x: ((to.x - h.x) / d) * most, z: ((to.z - h.z) / d) * most }; };
    if (h.life <= 0) return { x: 0, z: 0 };
    // Uma tecla de ação por vez, solta no passo seguinte.
    const press = (o: Orders): Orders => { if (hold) { hold = false; return { x: o.x, z: o.z }; } hold = true; return o; };
    if (fight.fighting && fight.target.length) {
      // Com o anel, sem esquiva na mão, o recuo da flecha faz as vezes dela.
      const recoil = fight.weapon === 'anel' && h.dash > 0 && !fight.ashes.lacking('flecha'), quick = h.dash <= 0 || recoil, leave = (o: Orders, from: Spot): Orders => press(recoil ? { x: 0, z: 0, look: { x: from.x - h.x, z: from.z - h.z }, skill: 'colheita' } : { ...o, dash: true });
      const far = (t: (typeof fight.target)[number]) => distance(h, t) - radiusOf(t) - (wise && isFoe(t) && (isSinger(t.kind) || t.kind === 'mareante') ? 9 : 0), near = [...fight.target].sort((a, b) => far(a) - far(b))[0]!, away = distance(h, near) - radiusOf(near);
      const flee = (from: Spot): Orders => {
        // Para longe do golpe, sem encostar no muro.
        const d = distance(h, from) || 1, side = Math.sin(h.x * 3 + h.z) > 0 ? 1 : -1; let x = (h.x - from.x) / d, z = (h.z - from.z) / d;
        if (fromCenter(h.x + x * DASH.distance, h.z + z * DASH.distance, fight.place) > ARENA.r - 0.6) [x, z] = [z * side, -x * side];
        return leave({ x, z }, from);
      };
      // Constelação a fechar: sai de cima do fio, para o lado mais perto.
      for (const s of fight.signs) {
        if (s.done || s.t < s.fuse * 0.5 || h.dash > 0) continue;
        const at = starsOf(s), free = (p: Spot) => Math.min(...STARS[s.sign].lines.map(([a, b]) => lineAway(p, at[a]!, at[b]!)));
        if (free(h) > SIGN.wide + 0.25) continue;
        const best = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2, d = { x: Math.sin(a), z: Math.cos(a) }; return { d, room: Math.min(2, free({ x: h.x + d.x * 1.5, z: h.z + d.z * 1.5 })) }; }).sort((a, b) => b.room - a.room)[0]!;
        return press({ ...best.d, dash: s.t > s.fuse - 0.3 });
      }
      // Uma parte dos golpes ele apara, em vez de sair da frente; e quem abriu a guarda leva o troco.
      if (h.opening) return press({ ...go(h.opening.target), attack: true });
      const lone = fight.foes.filter((f) => f.state === 'golpe').length === 1 && !fight.hazards.length;
      for (const f of fight.foes) { const k = blowOf(f); if (lone && f.id % 2 && h.act?.kind !== 'aparo' && f.state === 'golpe' && !f.struck && f.t > k.from - 0.07 && f.t < k.from && distance(h, f) < k.reach + 0.4) return press({ x: 0, z: 0, parry: true }); }
      for (const f of fight.foes) { const k = blowOf(f); if (f.state === 'golpe' && !f.struck && h.act?.kind !== 'aparo' && f.t > k.from - (lone && f.id % 2 ? 0.02 : 0.13) && f.t < k.to && distance(h, f) < k.reach + 0.7 && quick) return flee(f); }
      for (const f of fight.foes) {
        const k = blowOf(f);
        if (f.state !== 'golpe' || !k.shape || !quick || f.t < k.from - 0.17 || f.t > k.to) continue;
        // Do corpo que vem correndo se sai de lado; do que cai no chão, para longe.
        if (k.shape === 'carga' && !f.struck && distance(h, f) < k.run! + 1 && Math.abs(Math.atan2(Math.sin(Math.atan2(h.x - f.x, h.z - f.z) - f.heading), Math.cos(Math.atan2(h.x - f.x, h.z - f.z) - f.heading))) < 0.5) return leave({ x: Math.cos(f.heading), z: -Math.sin(f.heading) }, f);
        if ((k.shape === 'baque' || k.shape === 'raiz') && f.spot && f.t < k.from && distance(h, f.spot) < k.radius! + 0.5) return flee(f.spot);
      }
      // Da flecha se sai de lado; o que gira em volta se deixa para trás.
      for (const d of fight.darts) { const ahead = (h.x - d.x) * Math.sin(d.heading) + (h.z - d.z) * Math.cos(d.heading); if (!d.struck && ahead > 0 && ahead < d.fast * 0.16 && Math.abs((h.x - d.x) * Math.cos(d.heading) - (h.z - d.z) * Math.sin(d.heading)) < 0.7 && h.dash <= 0) return press({ x: Math.cos(d.heading), z: -Math.sin(d.heading), dash: true }); }
      const b = fight.boss;
      if (b && h.act?.kind !== 'aparo' && b.state === 'varrida' && Math.floor(b.life) % 2 && !b.struck && b.t > BOSS.varrida.from - 0.08 && b.t < BOSS.varrida.from && distance(h, b) < BOSS.varrida.reach + 1) return press({ x: 0, z: 0, parry: true });
      if (b && quick && h.act?.kind !== 'aparo') {
        if ((b.state === 'varrida' || b.state === 'reves') && !b.struck && b.t > BOSS[b.state].from - 0.1 && b.t < BOSS[b.state].to && distance(h, b) < BOSS[b.state].reach + 1) return leave({ x: Math.sin(b.heading + Math.PI), z: Math.cos(b.heading + Math.PI) }, b);
        if (b.state === 'talho' && b.t > BOSS.talho.from - 0.14 && b.t < BOSS.talho.to) return leave({ x: Math.cos(b.heading), z: -Math.sin(b.heading) }, b);
        if (b.state === 'salto' && b.t > BOSS.salto.from - 0.13 && b.t < BOSS.salto.to) return flee({ x: b.x + Math.sin(b.heading) * BOSS.salto.ahead, z: b.z + Math.cos(b.heading) * BOSS.salto.ahead });
      }
      for (const d of fight.hazards) if (d.fuse - d.t < 0.16 && distance(h, d) < d.radius + 0.4 && quick) return flee(d);
      const to = go(near);
      if (fight.weapon === 'anel') {
        // A volta do anel: a bolinha abre, o punhado marca o chão, as brasas sobem e o estalo fecha; a roda segura quem chega, a rajada e a flecha cobrem a espera, o salto entra e sai.
        const at = { x: near.x - h.x, z: near.z - h.z }, act = h.act, { ashes } = fight, key = (a: Ash) => (Object.keys(KEYED) as (keyof typeof KEYED)[]).find((m) => KEYED[m] === a)!, can = (a: Ash) => !ashes.lacking(a), crowd = fight.target.filter((t) => distance(t, near) < 4), heart = { x: crowd.reduce((n, t) => n + t.x, 0) / crowd.length - h.x, z: crowd.reduce((n, t) => n + t.z, 0) / crowd.length - h.z }, use = (a: Ash): Orders => press({ x: 0, z: 0, look: a === 'punhado' || a === 'roda' ? heart : at, skill: key(a) });
        if (hold) return press({ ...to, look: at });
        // Atacando, ele rodeia; com alguém colado, abre distância enquanto isso.
        if (act?.kind === 'cinza') { const d = Math.hypot(at.x, at.z) || 1, out = away < 2.4 ? 0.8 : away > 6 ? -0.5 : 0, side = Math.sqrt(1 - out * out); return { x: (-at.z / d) * side - (at.x / d) * out, z: (at.x / d) * side - (at.z / d) * out, look: at }; }
        const calm = !b || b.state === 'anda' || b.state === 'joelhos' || b.state === 'aparada', inside = !!ashes.field && fight.target.some((t) => distance(t, ashes.field!) < ASH.estalo.radius - 0.6), solid = near.life > 200 || fight.target.length > 2;
        if (!calm) return away < 2.1 ? press({ ...to, look: at, attack: true }) : { ...to, look: at };
        if (solid && away < 8 && can('esfera')) return use('esfera');
        if (ashes.embers !== null && inside && can('estalo')) return use('estalo');
        if (inside && ashes.embers === null && can('brasas') && ashes.rests.estalo < 1) return use('brasas');
        if (!ashes.field && away < ASH.punhado.reach && can('punhado')) return use('punhado');
        if (away < ASH.roda.reach + 1 && can('roda') && !ashes.wheel) return use('roda');
        if (away < ASH.rajada.reach - 1 && can('rajada')) return use('rajada');
        if (solid && away < ASH.salto.reach && can('salto')) return use('salto');
        if (away < 12 && can('flecha')) return use('flecha');
        if (away < 2.1) return press({ ...to, look: at, attack: true });
        return { ...to, look: at };
      }
      if (fight.kit === 'nove') {
        // A rotação: a marca abre, o encalço chega, a preamar ergue, a condensação esmaga, a colheita vai e volta, a caça fecha; no meio, cortes e chute.
        const look = { x: near.x - h.x, z: near.z - h.z }, act = h.act, close = fight.target.filter((t) => distance(h, t) - radiusOf(t) < 2.6), can = (m: Move) => !fight.lacking(m), use = (skill: Move): Orders => press({ x: 0, z: 0, look, skill });
        if (hold) return press({ ...to, look });
        if (act?.kind === 'skill') {
          if (act.move === 'colheita' && act.t > 0.88 && h.moon >= MOVES.reversa.cost) return press({ x: 0, z: 0, look, parry: true });
          if (act.move !== 'preamar') return { ...to, look };
        }
        const arming = fight.foes.find((f) => f.state === 'golpe' && !f.struck && f.t < blowOf(f).from - 0.1 && distance(h, f) < 2);
        if (arming && can('chute')) return press({ x: 0, z: 0, look: { x: arming.x - h.x, z: arming.z - h.z }, skill: 'chute' });
        // Com o chefe armando um golpe, nada que prenda: só cortes, e a perna pronta.
        const calm = !b || b.state === 'anda' || b.state === 'joelhos' || b.state === 'aparada';
        if (!calm) return away < 2.1 ? press({ ...to, look, attack: true }) : { ...to, look };
        // A mão firme do chute não deixa cair: um chute a cada seis segundos, sem se meter entre a preamar e o esmagamento.
        if (wise && away < 1.6 && h.keen < 0.4 && h.moves.preamar < 2 && can('chute')) return use('chute');
        if (away < 13 && near.life > 150 && can('marca')) return use('marca');
        if (away > 2.2 && away < MOVES.encalco.reach && can('encalco')) return use('encalco');
        const flying = fight.foes.some((f) => f.y > 0.4 && distance(h, f) < 3.4);
        if ((flying || h.moves.preamar > 2.5) && close.length && can('condensacao')) return use('condensacao');
        if (close.length && can('preamar') && h.moon > 30) return use('preamar');
        if (close.length > 1 && can('vazante') && h.moon > 30) return use('vazante');
        if (close.length && can('colheita')) return use('colheita');
        // Um segundo e meio parado: só com o chefe caído, ou com ninguém armando nada por perto.
        if (close.length && can('caca') && !fight.foes.some((f) => f.state === 'golpe') && (!b || b.state === 'joelhos' || b.state === 'aparada')) return use('caca');
        if (away < 2.1) { if (act?.kind === 'golpe' && act.t > 0.2 && can('chute')) return use('chute'); return press({ ...to, look, attack: true }); }
        if (!act && away > 6 && h.dash <= 0) return press({ ...to, dash: true });
        return { ...to, look };
      }
      // Os comandos: a direção é a do inimigo, para a frente ou para trás, e a mira fica nele.
      if (h.act?.kind === 'arte' && h.act.art === 'redemoinho' && !h.act.out) return { ...to, look: { x: near.x - h.x, z: near.z - h.z }, keep: h.act.t < 1.1 };
      const past = !h.act || (h.act.kind === 'golpe' && !h.act.held && h.act.t >= lastCut(SLASHES[h.act.index]!)), can = (art: keyof typeof ARTS) => past && !hold && h.arts[art] <= 0 && h.moon >= ARTS[art].cost, look = { x: near.x - h.x, z: near.z - h.z }, back = { x: -to.x, z: -to.z };
      const close = fight.target.filter((t) => distance(h, t) - radiusOf(t) < 2.8).length;
      if (close > 2 && can('redemoinho')) return press({ ...back, look, attack: true, keep: true });
      if (close > 1 && h.moon > 45 && can('noite')) return press({ x: 0, z: 0, look, attack: true, hard: true });
      if (away < 1.7 && near.mark <= 0 && can('eco')) return press({ ...back, look, hard: true });
      if (away < 4 && (near.mark > 0 || away > 2.2) && can('arrebenta')) return press({ ...to, look, hard: true });
      if (!h.act) {
        if (h.moon >= SPELLS.lua.cost && fight.target.length && (b || fight.target.length > 2)) return press({ ...to, lua: true });
        const pack = fight.foes.filter((f) => f.state !== 'morto' && f.state !== 'nasce' && distance(h, f) < 7).length;
        // O que se encontra: crescente dentro do eclipse, lua por cima dele, constelação em quem está marcado.
        const well = fight.wells[0];
        if (well && well.fed < 2 && h.moon >= SPELLS.crescente.cost && h.rest.crescente <= 0) return press({ ...go(well), look: { x: well.x - h.x, z: well.z - h.z }, crescente: true });
        if (near.mark > 0 && h.moon >= SPELLS.constelacao.cost && h.rest.constelacao <= 0) return press({ ...to, constelacao: true });
        if (!b && pack > 2 && h.moon >= SPELLS.eclipse.cost && h.rest.eclipse <= 0) return press({ ...to, eclipse: true });
        if (b && away < 4 && h.moon >= SPELLS.encanto.cost && h.rest.encanto <= 0) return press({ ...to, encanto: true });
        if (h.moon >= SPELLS.constelacao.cost + 20 && h.rest.constelacao <= 0 && (b ? b.life > 0 && h.moon < 80 : fight.target.length > 3)) return press({ ...to, constelacao: true });
        if (away > 3 && away < 9 && h.moon >= 45 && h.rest.crescente <= 0 && !b) return press({ ...to, crescente: true });
        if (away > 4.6 && h.dash <= 0) return press({ ...to, dash: true });
      }
      // De passagem, abre a lâmina.
      if (h.act?.kind === 'investida' && away < 1.6) return press({ ...to, attack: true });
      // Dois leves e um pesado, um leve e um pesado: passa por todos os ramos.
      if (away < (isFoe(near) ? 2.1 : 2)) {
        if (hold) return press(to);
        const act = h.act;
        // Um toque por golpe, na hora em que a lâmina acaba de passar.
        if (act?.kind === 'golpe' && (act === played || act.t < lastCut(SLASHES[act.index]!))) return to;
        // No meio da sequência, uma crescente marca quem a finalização vai estourar.
        if (act?.kind === 'golpe' && near.mark <= 0 && h.moon >= 30 && h.rest.crescente <= 0) return press({ ...to, crescente: true });
        played = act;
        return press(SCORE[blow++ % SCORE.length] === 'P' ? { ...to, hard: true } : { ...to, attack: true });
      }
      return to;
    }
    // Sem ninguém por perto, colhe o que ficou no chão antes de seguir.
    const left = fight.drops[0];
    if (left && fight.stage !== 'travessia') return h.act ? { x: 0, z: 0 } : fight.within(GATHER.reach - 0.5).length ? press({ x: 0, z: 0, gather: true }) : go(left);
    if (fight.stage === 'passagem') return go(throne);
    if (fight.closed) return distance(h, ARENA) > 2 ? go(ARENA) : { x: 0, z: 0 };
    while (leg < PATH.length && distance(h, { x: PATH[leg]![0], z: PATH[leg]![1] }) < 0.7) leg++;
    return go(leg < PATH.length ? { x: PATH[leg]![0], z: PATH[leg]![1] } : ARENA);
  };
}
