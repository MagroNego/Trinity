/**
 * O Ashband: um anel que domina cinzas. É a outra arma, ao lado da foice, com oito skills só dele. Tempos em segundos, distâncias em metros.
 *
 * O centro é uma sequência de três: o punhado deixa cinza no chão, as brasas ficam suspensas sobre ela, e o estalo junta as duas coisas numa explosão. O
 * resto segura o campo e mantém quem luta de pé: a roda puxa e cura, a rajada guarda a frente, a flecha recua, e o salto bate e volta para onde saiu.
 *
 * As teclas são as da foice. `KEYED` diz que skill do anel sai no lugar de cada uma dela: teclado, controle e treino não precisam saber que arma está na mão.
 */
import type { Spot } from './place';
import type { Boss, Foe, Hero, HeroAct, Orders, GameEvent } from './rules';
import type { Move } from './skills';

export const ASH = {
  /** Um arremesso que cai em `fly` segundos, bate uma vez e deixa a cinza no chão, com `field` de raio. Quem pisa nela fica `time` segundos levando `weak` vezes. A cinza só some com o estalo, com outro punhado, ou de quem se afasta. */
  punhado: { cost: 14, rest: 3.5, from: 0.16, next: 0.3, end: 0.46, reach: 9.5, blind: 4.5, fly: 0.24, radius: 1.9, field: 3, damage: 85, posture: 22, weak: 1.15, time: 4 },
  /** Só com a cinza no chão: ergue as brasas sobre ela. Enquanto brilham na mão dele, `crit` a mais de chance de crítico em tudo por `keen` segundos. */
  brasas: { cost: 12, rest: 3.5, from: 0.14, next: 0.26, end: 0.42, crit: 0.08, keen: 7 },
  /** Gira e estala os dedos em `snap`; a explosão vem em `from`, no meio da cinza. O instante entre os dois é de silêncio. Sem as brasas ela sai `bare` vezes mais fraca. Enquanto gira, a cinza puxa quem está em cima a `drag` metros por segundo. */
  estalo: { cost: 30, rest: 3.5, snap: 0.34, from: 0.48, next: 0.58, end: 0.8, reach: 18, radius: 4.6, damage: 310, posture: 55, bare: 0.45, drag: 3.2 },
  /** De mão erguida, uma cinza a cada `tick`, atravessando quem estiver na frente; a última bate `last`. O que vem da frente não o interrompe e fere `less` vezes. */
  rajada: { cost: 18, rest: 5, from: 0.14, tick: 0.09, hits: 9, next: 1.02, end: 1.14, reach: 7.5, half: 1, turn: 3, damage: 18, last: 95, posture: 5, heavy: 30, arc: 1.25, less: 0.5 },
  /** Uma roda de cinzas onde está a mira, até `reach`, ou a `ahead` metros, que gira por `time`, puxa e fere a cada `tick`. No fim, ou na mesma tecla de novo, ele estala os dedos e ela explode. Parte do que ela fere volta como vida, até `most` da vida dele. */
  roda: { cost: 20, rest: 7, from: 0.2, next: 0.34, end: 0.52, ahead: 3, reach: 5.5, radius: 3.1, time: 2.4, tick: 0.3, damage: 24, posture: 4, drag: 1.7, early: 0.35, late: 0.14, burst: 150, wide: 3.8, heavy: 40, leech: 0.05, most: 0.12 },
  /** Recua `back` metros sem ser acertado e mira enquanto a tecla estiver apertada, até `most`. A flecha explode no primeiro que pega: nele inteira, em volta `around`. */
  flecha: { cost: 18, rest: 5, dash: 0.2, back: 4.2, safe: 0.22, draw: 0.17, most: 1.6, after: 0.12, end: 0.3, speed: 34, life: 0.55, half: 0.55, radius: 3.2, damage: 155, around: 0.9, posture: 30 },
  /** Uma bolinha de cinzas o acompanha por `time` segundos. A cada golpe forte de uma skill ela atira `hits` vezes em quem o levou, `share` do dano cada; o tiro voa por `fly`. */
  esfera: { cost: 26, rest: 28, from: 0.28, next: 0.4, end: 0.62, time: 11, hits: 2, share: 0.16, first: 0.18, gap: 0.14, fly: 0.1 },
  /** Encolhe girando, salta em cima do alvo, explode e volta para onde estava. No ar nada o interrompe; na volta ninguém o acerta. */
  salto: { cost: 22, rest: 7, wind: 0.24, leap: 0.2, hold: 0.1, back: 0.26, reach: 9, blind: 5, stop: 0.9, next: 0.84, end: 0.96, radius: 3.2, damage: 200, posture: 60 },
} as const;
export type Ash = keyof typeof ASH;
/** O que se aprende na igreja: o toque, que é o ataque comum, e as oito. */
export type AshSkill = 'toque' | Ash;
export const ASH_NAMES = Object.keys(ASH) as readonly Ash[];
/** A skill do anel na tecla de cada uma da foice. */
export const KEYED: Readonly<Record<Exclude<Move, 'reversa'>, Ash>> = { encalco: 'punhado', chute: 'brasas', preamar: 'estalo', vazante: 'rajada', condensacao: 'roda', colheita: 'flecha', caca: 'esfera', marca: 'salto' };
/** A esquiva de quem está com o anel: uma só, mais longa. `haste` é quanto cada investida a mais dos itens encurta a espera. */
export const STEP = { time: 0.3, distance: 5.5, safe: 0.28, rest: 2, haste: 0.15 } as const;
/**
 * Ninguém luta plantado. `walk` é a parte do passo normal que ele anda durante a skill, para onde o jogador apontar, sem tirar a mira do inimigo. Sem direção
 * nenhuma, o golpe tem o passo dele: `step` metros para a frente, entre `start` e `stop`; negativo, é o tranco que o empurra para trás.
 */
export const GAIT: Readonly<Record<Ash, { readonly walk: number; readonly step: number; readonly start: number; readonly stop: number }>> = {
  punhado: { walk: 0.56, step: 0.8, start: 0.04, stop: 0.2 }, brasas: { walk: 0.52, step: 0.45, start: 0.02, stop: 0.2 }, estalo: { walk: 0.4, step: 1.3, start: 0.05, stop: 0.34 },
  rajada: { walk: 0.4, step: -1.1, start: 0.14, stop: 0.95 }, roda: { walk: 0.48, step: 0.7, start: 0.05, stop: 0.22 }, flecha: { walk: 0.36, step: 0, start: 0, stop: 1 }, esfera: { walk: 0.68, step: 0.5, start: 0.1, stop: 0.34 }, salto: { walk: 0, step: 0, start: 0, stop: 1 },
};
/** O mesmo, nos golpes de mão. */
export const JAB = 0.36;
/** Com o anel, outro frasco desce mais cedo: ele bebe muito mais, e o que o limita são os frascos que leva. */
export const SIP = 1.6;
/** Quem se afasta mais do que isto da cinza no chão a perde. */
const FORGET = 26;
/** Quanto tempo um pedido espera pela vez. */
const QUEUE = 0.5;

export type AshAct = { kind: 'cinza'; ash: Ash; t: number; /** Quantas cinzas da rajada já saíram. */ n: number; /** De onde ele saiu, e aonde vai o salto ou o punhado. */ from: Spot; to: Spot; target: Foe | Boss | null; /** A hora em que a flecha saiu; menos de zero, ainda não. */ shot: number };
export interface AshField extends Spot { id: number; t: number; radius: number }
export interface AshWheel extends Spot { id: number; t: number; n: number; /** Quanto falta para explodir, depois do estalo. */ fuse: number; healed: number }
export interface AshArrow { id: number; x: number; z: number; heading: number; t: number }
export type AshEvent =
  /** Uma skill começou; o golpe dela saiu (`n` diz qual). */
  | { type: 'cinza'; ash: Ash; x: number; z: number; heading: number } | { type: 'cinza-sai'; ash: Ash; n: number; x: number; z: number; heading: number }
  /** O punhado voa; caiu; as brasas subiram; os dedos estalaram; e a explosão, com o que ela juntou. */
  | { type: 'punhado'; from: Spot; to: Spot; time: number } | { type: 'cinzas-caem'; x: number; z: number; radius: number } | { type: 'brasas'; x: number; z: number; radius: number }
  | { type: 'estala'; ash: Ash; x: number; z: number; /** As brasas estavam no ar. */ full: boolean } | { type: 'explode'; ash: Ash; x: number; z: number; radius: number; /** De 0 a 1: quanto ela pesa. */ force: number }
  | { type: 'roda'; wheel: AshWheel } | { type: 'flecha'; arrow: AshArrow } | { type: 'esfera'; on: boolean }
  /** A bolinha atirou em alguém: o tiro chega em `time` segundos. */
  | { type: 'esfera-atira'; x: number; z: number; time: number }
  /** Falta a cinza no chão, tempo ou lua. */
  | { type: 'cinza-falta'; ash: Ash; why: Lack };
export type Lack = 'tempo' | 'lua' | 'cinza';

/** O que o anel pede à luta. */
export interface Ground {
  readonly hero: () => Hero;
  readonly targets: () => readonly (Foe | Boss)[];
  readonly radius: (t: Foe | Boss) => number;
  readonly emit: (e: GameEvent) => void;
  /** Fere, bate na postura e devolve quanto tirou. */
  readonly strike: (t: Foe | Boss, damage: number, posture: number, heading: number, heavy: boolean) => number;
  /** O que passou cortando, para o que se ceifa e não é inimigo. */
  readonly sweep: (at: Spot, heading: number, reach: number, arc: number) => void;
  readonly seek: (o: Orders, reach: number) => Foe | Boss | null;
  readonly aim: (o: Orders, reach: number) => number;
  readonly spot: (o: Orders, far: number) => Spot | null;
  /** A que velocidade ele andaria agora: a água, o frio e a raiz contam. */
  readonly pace: () => number;
  /** Arrasta um inimigo até `far` metros na direção de um ponto. Quem é pesado vem menos; chefe não vem. */
  readonly pull: (t: Foe | Boss, to: Spot, far: number) => void;
  /** Vida e lua cheias, o que cada skill ganhou na igreja, e a parte das recargas que a comida tira. */
  readonly might: () => { readonly life: number; readonly tank: number; readonly ash: Readonly<Record<Ash, number>>; readonly haste: number };
}

const TAU = Math.PI * 2;
const wrap = (a: number) => a - TAU * Math.round(a / TAU);
const away = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
const toward = (a: Spot, b: Spot) => Math.atan2(b.x - a.x, b.z - a.z);
const turn = (from: number, to: number, most: number) => { const d = wrap(to - from); return from + Math.max(-most, Math.min(most, d)); };
const idle = (): Record<Ash, number> => Object.fromEntries(ASH_NAMES.map((a) => [a, 0])) as Record<Ash, number>;

export class Ashes {
  /** Quanto falta para cada uma voltar. */
  rests = idle();
  field: AshField | null = null;
  /** Há quanto tempo as brasas estão no ar; nulo, não estão. */
  embers: number | null = null;
  wheel: AshWheel | null = null;
  arrows: AshArrow[] = [];
  /** Por mais quanto tempo a bolinha o acompanha. */
  orb = 0;
  /** O punhado no ar. */
  private flying: { to: Spot; left: number } | null = null;
  /** Neste passo ele andou enquanto atacava: as pernas são da caminhada, e o resto, do golpe. */
  stroll = false;
  private echoes: { t: Foe | Boss; damage: number; left: number; heading: number }[] = [];
  private wish: { ash: Ash | null; t: number } = { ash: null, t: 9 };
  private ids = 0;

  constructor(private readonly on: Ground) {}

  /** Outro lugar, outra vida ou a foice na mão: nada disto fica para trás. */
  clear(): void { Object.assign(this, { field: null, embers: null, wheel: null, arrows: [], orb: 0, flying: null, echoes: [], wish: { ash: null, t: 9 } }); }
  refill(): void { this.rests = idle(); }
  /** A maré segura o que já estava voltando. */
  delay(time: number): void { for (const a of ASH_NAMES) if (this.rests[a] > 0) this.rests[a] = Math.min(ASH[a].rest, this.rests[a] + time); }

  lacking(ash: Ash): Lack | null {
    if (this.rests[ash] > 0) return 'tempo';
    if ((ash === 'brasas' || ash === 'estalo') && !this.within()) return 'cinza';
    return this.on.hero().moon < ASH[ash].cost ? 'lua' : null;
  }
  /** Há cinza no chão ao alcance de um estalo. */
  private within(): boolean { return !!this.field && away(this.field, this.on.hero()) < ASH.estalo.reach; }

  /** Guarda um pedido. O que não vai sair a tempo avisa na hora. */
  ask(ash: Ash): void {
    // A mesma tecla de novo, com a roda girando, é o estalo dela.
    if (ash === 'roda' && this.wheel) { if (this.wheel.fuse < 0 && this.wheel.t > ASH.roda.early) this.click(this.wheel); return; }
    const why = this.lacking(ash), { act } = this.on.hero(), coming = why === 'cinza' && (!!this.flying || (act?.kind === 'cinza' && act.ash === 'punhado'));
    if (why && !coming && (why !== 'tempo' || this.rests[ash] > QUEUE)) { this.on.emit({ type: 'cinza-falta', ash, why }); return; }
    this.wish = { ash, t: 0 };
  }
  /** O pedido que ainda espera a vez. */
  get wanted(): Ash | null { return this.wish.t < QUEUE ? this.wish.ash : null; }

  /** `act` deixa outra skill sair agora? */
  static loose(act: AshAct): boolean {
    const { ash, t } = act;
    return ash === 'flecha' ? act.shot >= 0 && t >= act.shot + ASH.flecha.after : t >= ASH[ash].next;
  }
  /** No meio do que não se larga: a esquiva e o aparo esperam. */
  static busy(act: AshAct): boolean {
    const { ash, t } = act;
    if (ash === 'salto') return t < ASH.salto.next;
    if (ash === 'flecha') return t < ASH.flecha.dash;
    if (ash === 'rajada') return t < ASH.rajada.from;
    return t < ASH[ash].from + 0.04;
  }
  /** Fora do chão, ou deslizando: um vão embaixo dele não o derruba. */
  static aloft(act: HeroAct | null): boolean { return act?.kind === 'cinza' && ((act.ash === 'salto' && act.t > ASH.salto.wind) || (act.ash === 'flecha' && act.t < ASH.flecha.dash)); }
  /** Leva um golpe sem parar o que faz: quanto ele fere, ou nulo se o interrompe. */
  static stands(act: HeroAct | null, facing: number | null): number | null {
    if (act?.kind !== 'cinza') return null;
    if (act.ash === 'salto' && act.t < ASH.salto.wind + ASH.salto.leap + ASH.salto.hold) return 1;
    return act.ash === 'rajada' && act.t < ASH.rajada.next && facing !== null && Math.abs(facing) < ASH.rajada.arc ? ASH.rajada.less : null;
  }

  /** Começa a skill pedida, se der. */
  cast(orders: Orders): boolean {
    const h = this.on.hero(), ash = this.wanted;
    if (!ash || this.lacking(ash)) return false;
    const s = ASH[ash], from = { x: h.x, z: h.z };
    h.moon -= s.cost;
    this.rests[ash] = s.rest * (1 - this.on.might().haste);
    this.wish = { ash: null, t: 9 };
    let target: Foe | Boss | null = null, to: Spot = from;
    if (ash === 'punhado') {
      // Com a mira, ele cai onde ela está; sem ela, em quem está na frente.
      const at = this.on.spot(orders, ASH.punhado.reach);
      target = at ? null : this.on.seek(orders, ASH.punhado.reach);
      h.heading = at ? toward(h, at) : target ? toward(h, target) : this.on.aim(orders, 4);
      to = at ?? (target ? { x: target.x, z: target.z } : { x: h.x + Math.sin(h.heading) * ASH.punhado.blind, z: h.z + Math.cos(h.heading) * ASH.punhado.blind });
    } else if (ash === 'salto') { target = this.on.seek(orders, ASH.salto.reach); h.heading = target ? toward(h, target) : this.on.aim(orders, 3); to = this.landing(target); }
    else if ((ash === 'brasas' || ash === 'estalo') && this.field) { if (away(this.field, h) > 0.6) h.heading = toward(h, this.field); }
    else h.heading = this.on.aim(orders, ash === 'flecha' ? 14 : ash === 'rajada' ? ASH.rajada.reach : 6);
    if (ash === 'roda') { const at = this.on.spot(orders, ASH.roda.reach), far = Math.max(1.6, at ? away(h, at) : ASH.roda.ahead); to = { x: h.x + Math.sin(h.heading) * far, z: h.z + Math.cos(h.heading) * far }; }
    if (ash === 'flecha') h.safe = Math.max(h.safe, ASH.flecha.safe);
    h.act = { kind: 'cinza', ash, t: 0, n: 0, from, to, target, shot: -1 };
    this.on.emit({ type: 'cinza', ash, x: h.x, z: h.z, heading: h.heading });
    return true;
  }
  /** Onde o salto cai: ao lado do alvo, do lado de onde ele vem. */
  private landing(t: Foe | Boss | null): Spot {
    const h = this.on.hero(), s = ASH.salto;
    if (!t || t.life <= 0) return { x: h.x + Math.sin(h.heading) * s.blind, z: h.z + Math.cos(h.heading) * s.blind };
    const d = away(h, t), far = Math.max(0, d - this.on.radius(t) - s.stop), a = toward(h, t);
    return { x: h.x + Math.sin(a) * far, z: h.z + Math.cos(a) * far };
  }

  private hit(t: Foe | Boss, ash: Ash, damage: number, posture: number, heading: number, heavy: boolean): number {
    const lost = this.on.strike(t, damage * this.on.might().ash[ash], posture, heading, heavy), s = ASH.esfera;
    if (heavy && this.orb > 0) for (let i = 0; i < s.hits; i++) this.echoes.push({ t, damage: damage * this.on.might().ash[ash] * s.share * this.on.might().ash.esfera, left: s.first + i * s.gap, heading });
    return lost;
  }
  /** Quem está a menos de `radius` de um ponto, do mais perto ao mais longe. */
  private around(at: Spot, radius: number): (Foe | Boss)[] {
    this.on.sweep(at, 0, radius, Math.PI);
    return this.on.targets().map((t) => ({ t, d: away(at, t) - this.on.radius(t) })).filter((o) => o.d < radius).sort((a, b) => a.d - b.d).map((o) => o.t);
  }
  private blast(ash: Ash, at: Spot, radius: number, damage: number, posture: number, force: number, first: Foe | Boss | null = null, around = 1): void {
    this.on.emit({ type: 'explode', ash, x: at.x, z: at.z, radius, force });
    for (const t of this.around(at, radius)) this.hit(t, ash, damage * (first && t !== first ? around : 1), posture, away(at, t) > 0.05 ? toward(at, t) : this.on.hero().heading, true);
  }
  private click(w: AshWheel): void { w.fuse = ASH.roda.late; this.on.emit({ type: 'estala', ash: 'roda', x: w.x, z: w.z, full: true }); }

  /** Um passo da skill que está saindo. Devolve quanto ele anda. */
  perform(act: AshAct, was: number, dt: number, orders: Orders): Spot {
    const h = this.on.hero(), { ash } = act, crossed = (at: number) => was < at && act.t >= at, out = (n = 0) => this.on.emit({ type: 'cinza-sai', ash, n, x: h.x, z: h.z, heading: h.heading }), stay = { x: 0, z: 0 };
    let go = stay, end: number = ASH[ash].end;
    if (ash === 'punhado') {
      const s = ASH.punhado;
      if (crossed(s.from)) { out(); this.flying = { to: act.to, left: s.fly }; this.on.emit({ type: 'punhado', from: { x: h.x, z: h.z }, to: act.to, time: s.fly }); }
    } else if (ash === 'brasas') {
      if (crossed(ASH.brasas.from) && this.field) { out(); this.embers = 0; h.keen = ASH.brasas.keen; this.on.emit({ type: 'brasas', x: this.field.x, z: this.field.z, radius: this.field.radius }); }
    } else if (ash === 'estalo') {
      const s = ASH.estalo, { field } = this;
      if (field && act.t < s.snap) for (const t of this.on.targets()) if (away(t, field) < field.radius + this.on.radius(t) + 0.6) this.on.pull(t, field, s.drag * dt);
      if (crossed(s.snap) && field) this.on.emit({ type: 'estala', ash, x: field.x, z: field.z, full: this.embers !== null });
      if (crossed(s.from) && field) {
        const full = this.embers !== null;
        out();
        this.field = this.embers = null;
        this.blast(ash, field, s.radius * (full ? 1 : 0.8), s.damage * (full ? 1 : s.bare), s.posture * (full ? 1 : s.bare), full ? 1 : 0.5);
      }
    } else if (ash === 'rajada') {
      const s = ASH.rajada;
      if (h.look !== null) h.heading = turn(h.heading, h.look, s.turn * dt);
      for (; act.n < s.hits && act.t >= s.from + act.n * s.tick; act.n++) {
        const last = act.n === s.hits - 1, sin = Math.sin(h.heading), cos = Math.cos(h.heading);
        out(act.n);
        this.on.sweep(h, h.heading, s.reach, 0.2);
        for (const t of this.on.targets()) {
          const dx = t.x - h.x, dz = t.z - h.z, ahead = dx * sin + dz * cos, r = this.on.radius(t);
          if (ahead < -0.2 || ahead > s.reach + r || Math.abs(dx * cos - dz * sin) > s.half + r) continue;
          this.hit(t, ash, last ? s.last : s.damage, last ? s.heavy : s.posture, h.heading, last);
        }
      }
    } else if (ash === 'roda') {
      const s = ASH.roda;
      if (crossed(s.from)) {
        out();
        this.wheel = { id: ++this.ids, x: act.to.x, z: act.to.z, t: 0, n: 0, fuse: -1, healed: 0 };
        this.on.emit({ type: 'roda', wheel: this.wheel });
      }
    } else if (ash === 'flecha') {
      const s = ASH.flecha;
      if (act.t < s.dash + 0.02 || was < s.dash) {
        const part = (t: number) => 1 - (1 - Math.min(1, t / s.dash)) ** 1.6, k = (part(act.t) - part(was)) * s.back;
        go = { x: -Math.sin(h.heading) * k, z: -Math.cos(h.heading) * k };
      } else if (act.shot < 0) {
        const wish = h.look ?? (orders.x || orders.z ? Math.atan2(orders.x, orders.z) : h.heading);
        h.heading = turn(h.heading, wish, 14 * dt);
        if (act.t >= s.dash + s.draw && (!orders.aiming || act.t >= s.dash + s.most)) {
          act.shot = act.t;
          h.heading = this.on.aim(orders, 14);
          const arrow: AshArrow = { id: ++this.ids, x: h.x + Math.sin(h.heading) * 0.9, z: h.z + Math.cos(h.heading) * 0.9, heading: h.heading, t: 0 };
          this.arrows.push(arrow);
          out();
          this.on.emit({ type: 'flecha', arrow });
        }
      }
      end = act.shot < 0 ? Infinity : act.shot + s.end;
    } else if (ash === 'esfera') {
      if (crossed(ASH.esfera.from)) { out(); this.orb = ASH.esfera.time; this.on.emit({ type: 'esfera', on: true }); }
    } else {
      const s = ASH.salto, fall = s.wind + s.leap, back = fall + s.hold;
      if (act.t < s.wind) { act.to = this.landing(act.target); if (act.target && act.target.life > 0) h.heading = toward(h, act.target); }
      else if (was < fall) { const left = Math.max(dt, fall - was), k = Math.min(1, dt / left); go = { x: (act.to.x - h.x) * k, z: (act.to.z - h.z) * k }; }
      else if (act.t >= back && was < back + s.back) { const left = Math.max(dt, back + s.back - was), k = Math.min(1, dt / left); h.safe = Math.max(h.safe, 0.06); go = { x: (act.from.x - h.x) * k, z: (act.from.z - h.z) * k }; }
      if (crossed(fall)) { out(); const at = { x: h.x + go.x + Math.sin(h.heading) * 0.7, z: h.z + go.z + Math.cos(h.heading) * 0.7 }; this.blast(ash, at, s.radius, s.damage, s.posture, 0.7); }
    }
    go = this.roam(act, was, dt, orders, go);
    if (act.t >= end) h.act = null;
    return go;
  }

  /** O passo dele no meio da skill. */
  private roam(act: AshAct, was: number, dt: number, orders: Orders, go: Spot): Spot {
    const h = this.on.hero(), g = GAIT[act.ash], loose = act.ash !== 'flecha' || (act.t >= ASH.flecha.dash && act.shot < 0);
    if (g.walk && loose && (orders.x || orders.z)) {
      const v = this.on.pace() * g.walk * dt;
      this.stroll = true;
      return { x: go.x + orders.x * v, z: go.z + orders.z * v };
    }
    if (!g.step || act.t < g.start || was > g.stop) return go;
    const part = (t: number) => { const k = Math.min(1, Math.max(0, (t - g.start) / (g.stop - g.start))); return k * k * (3 - 2 * k); }, far = (part(act.t) - part(was)) * g.step, way = far < 0 ? h.heading + Math.PI : h.heading;
    // Não entra em cima de quem está na frente, nem passa do meio da cinza que vai explodir.
    if (this.on.targets().some((t) => away(h, t) < this.on.radius(t) + 0.95 && Math.abs(wrap(toward(h, t) - way)) < 1.2)) return go;
    if (act.ash === 'estalo' && this.field && away(this.field, h) < 1.4) return go;
    return { x: go.x + Math.sin(h.heading) * far, z: go.z + Math.cos(h.heading) * far };
  }

  /** O que anda sozinho: recargas, cinza no chão, roda, flechas e a bolinha. */
  update(dt: number, rest: number): void {
    const h = this.on.hero();
    this.stroll = false;
    for (const a of ASH_NAMES) this.rests[a] = Math.max(0, this.rests[a] - rest);
    this.wish.t += rest;
    if (h.life <= 0) { this.clear(); return; }
    if (this.flying && (this.flying.left -= dt) <= 0) {
      const { to } = this.flying, s = ASH.punhado;
      this.flying = null;
      this.field = { id: ++this.ids, x: to.x, z: to.z, t: 0, radius: s.field };
      this.on.emit({ type: 'cinzas-caem', x: to.x, z: to.z, radius: s.field });
      for (const t of this.around(to, s.radius)) this.hit(t, 'punhado', s.damage, s.posture, away(to, t) > 0.05 ? toward(to, t) : h.heading, true);
    }
    const { field, wheel } = this;
    if (field) {
      field.t += dt;
      if (this.embers !== null) this.embers += dt;
      for (const t of this.on.targets()) if (away(t, field) < field.radius + this.on.radius(t) * 0.5) t.ashen = ASH.punhado.time;
      if (away(field, h) > FORGET) this.field = this.embers = null;
    }
    if (wheel) {
      const s = ASH.roda;
      wheel.t += dt;
      if (wheel.fuse < 0) {
        for (const t of this.on.targets()) if (away(t, wheel) < s.radius + this.on.radius(t)) this.on.pull(t, wheel, s.drag * dt);
        for (; wheel.n < Math.floor(s.time / s.tick + 1e-6) && wheel.t >= (wheel.n + 1) * s.tick; wheel.n++) for (const t of this.around(wheel, s.radius)) this.heal(wheel, this.hit(t, 'roda', s.damage, s.posture, toward(t, wheel), false));
        if (wheel.t >= s.time) this.click(wheel);
      } else if ((wheel.fuse -= dt) <= 0) {
        this.wheel = null;
        this.on.emit({ type: 'explode', ash: 'roda', x: wheel.x, z: wheel.z, radius: s.wide, force: 0.6 });
        for (const t of this.around(wheel, s.wide)) this.heal(wheel, this.hit(t, 'roda', s.burst, s.heavy, away(wheel, t) > 0.05 ? toward(wheel, t) : h.heading, true));
      }
    }
    for (const a of this.arrows) {
      const s = ASH.flecha;
      a.t += dt;
      a.x += Math.sin(a.heading) * s.speed * dt;
      a.z += Math.cos(a.heading) * s.speed * dt;
      const t = this.on.targets().find((o) => away(o, a) < s.half + this.on.radius(o) + s.speed * dt * 0.5) ?? null;
      if (!t && a.t < s.life) continue;
      a.t = 99;
      this.blast('flecha', t ?? a, s.radius, s.damage, s.posture, 0.55, t, s.around);
    }
    this.arrows = this.arrows.filter((a) => a.t < 90);
    if (this.orb > 0 && (this.orb = Math.max(0, this.orb - dt)) === 0) this.on.emit({ type: 'esfera', on: false });
    for (const e of this.echoes) {
      const { fly } = ASH.esfera, was = e.left;
      if (e.t.life <= 0) continue;
      e.left -= dt;
      if (was > fly && e.left <= fly) this.on.emit({ type: 'esfera-atira', x: e.t.x, z: e.t.z, time: fly });
      if (e.left <= 0) this.on.strike(e.t, e.damage, 3, e.heading, false);
    }
    this.echoes = this.echoes.filter((e) => e.left > 0 && e.t.life > 0);
  }
  /** Parte do que a roda tirou volta como vida, até o teto dela. */
  private heal(w: AshWheel, lost: number): void {
    const h = this.on.hero(), { life } = this.on.might(), back = Math.min(lost * ASH.roda.leech, life * ASH.roda.most - w.healed, life - h.life);
    if (back <= 0 || h.life <= 0) return;
    w.healed += back;
    h.life += back;
  }
}
