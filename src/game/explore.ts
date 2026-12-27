/** O que acontece por andar numa terra aberta: o que se descobre, o que a Lua comenta e para onde o mapa aponta. Sem tela. */
import { CHUNK, Land, type Mark } from '../world/land';
import { Router, Trip } from '../world/route';
import { GIFTS, type Journey } from './journey';
import { isLine, type MoonLine, MOON_SAYS } from './moon';
import type { Fight } from './rules';

/** De quanto em quanto tempo se olha em volta, e quanto o lugar onde ele parou espera para ser guardado. */
const LOOK = 0.2, KEEP = 3;
export interface Heading { name: string; /** Direção na tela, em radianos: 0 é a direita, e cresce para baixo. */ angle: number; away: number }

export class Explorer {
  private wait = 0;
  private hold = KEEP;
  constructor(private readonly journey: Journey, private readonly speak: (lines: readonly string[]) => void, private readonly keep: () => void) {}

  known(m: Mark): boolean { return !m.secret || this.journey.found.includes(m.id); }
  /** Diz uma fala, se ela ainda não foi dita. `again` repete. */
  say(id: MoonLine, again = false): boolean {
    const { heard } = this.journey;
    if (heard.includes(id) && !again) return false;
    if (!heard.includes(id)) heard.push(id);
    this.speak(MOON_SAYS[id]);
    return true;
  }
  /** Uma fogueira acabou de acender no mapa. */
  onFire: (m: Mark) => void = () => {};
  /** Chegou a um dos pontos que marcou; `left` é quantos faltam. */
  onPoint: (left: number) => void = () => {};
  /** Sentou-se numa fogueira. */
  sit(fight: Fight): void {
    const { land } = fight.place, fire = land instanceof Land ? land.marks.find((m) => m.kind === 'pouso' && Math.hypot(m.x - fight.hero.x, m.z - fight.hero.z) < 5) : undefined;
    if (fire) this.kindle(fire);
    this.say(this.journey.found.filter((f) => f.startsWith('fogo:')).length > 1 ? 'fogueiras' : 'pouso');
  }
  private kindle(m: Mark): boolean {
    const { found } = this.journey, key = `fogo:${m.id}`;
    if (found.includes(key)) return false;
    found.push(key);
    this.keep();
    return true;
  }
  /** A fogueira acesa mais perto de um ponto: é nela que ele acorda, mesmo depois de fechar o jogo. */
  hearth(land: Land, x: number, z: number): Mark | null {
    let best: Mark | null = null, far = Infinity;
    for (const m of land.marks) { const d = Math.hypot(m.x - x, m.z - z); if (m.kind === 'pouso' && this.rested(m) && d < far) { far = d; best = m; } }
    return best;
  }
  /** Uma fogueira acende quando ele passa perto, sem precisar sentar. As de onde ele já andou antes disso contam também, e a do lago está sempre acesa. */
  rested(m: Mark): boolean { return m.id === 'pouso-lago' || this.journey.found.includes(`fogo:${m.id}`) || this.journey.seen.includes(`bosque:${Math.floor(m.x / CHUNK)},${Math.floor(m.z / CHUNK)}`); }
  /** Os dons que a lanterna já carrega e o que cada um dá. */
  gifts(): string { return this.journey.gifts.filter((g) => GIFTS[g]).map((g) => `${GIFTS[g]!.name}: ${GIFTS[g]!.about}`).join('\n'); }
  /** O que há para fazer agora, em uma frase. */
  task(): string {
    const { gifts, found } = this.journey;
    if (gifts.includes('neve') && gifts.includes('bosque') && gifts.includes('chuva')) return 'Três dons na lanterna. Falta a Torre de Babel, no Refúgio: siga a estrada do oeste.';
    if (gifts.includes('bosque') && gifts.includes('chuva')) return 'O outono e a chuva terminaram. Pela Praça do Portal se sobe ao Passo: ache o único ponto onde a neve derrete.';
    if (gifts.includes('bosque')) return 'O outono terminou. Siga a estrada do sul até a Vila da Chuva e ache o único lugar que não molha.';
    if (found.includes('arvore')) return 'Vá até a árvore sem folhas, no sul da mata, e colha o outono.';
    return 'Ache a única árvore sem folhas do Bosque. Os mineiros chegaram perto: a mina fica a leste.';
  }
  /** Marca no mapa um lugar escondido, e passa a apontar para ele. */
  reveal(id: string): void { if (!this.journey.found.includes(id)) this.journey.found.push(id); this.journey.goal = id; this.keep(); }

  /** Do alto se vê tudo: a terra inteira passa a conhecida. */
  survey(land: Land): void {
    const { bounds: b } = land.def, { journey } = this, all = new Set(journey.seen);
    for (let u = b.u0; u <= b.u1; u += CHUNK / 3) for (let v = b.v0; v <= b.v1; v += CHUNK / 3) { const p = land.at(u, v); all.add(`${land.id}:${Math.floor(p.x / CHUNK)},${Math.floor(p.z / CHUNK)}`); }
    journey.seen = [...all];
    this.keep();
  }
  update(dt: number, fight: Fight): void {
    const { land } = fight.place, { hero } = fight, { journey } = this;
    if (!(land instanceof Land)) return;
    this.hold -= dt;
    if ((this.wait -= dt) > 0) return;
    this.wait = LOOK;
    // O que está à vista fica aceso no mapa: o pedaço onde ele está e os que a tela alcança.
    let fresh = false;
    for (const [dx, dz] of [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]] as const) { const key = `${land.id}:${Math.floor((hero.x + dx) / CHUNK)},${Math.floor((hero.z + dz) / CHUNK)}`; if (!journey.seen.includes(key)) { journey.seen.push(key); fresh = true; } }
    if (fight.fighting) { this.say('grupo'); return; }
    const near = (x: number, z: number, r: number) => Math.hypot(x - hero.x, z - hero.z) < r;
    for (const m of land.marks) if (m.kind === 'pouso' && near(m.x, m.z, 8) && this.kindle(m) && m.id !== 'pouso-lago') { this.onFire(m); fresh = true; }
    for (const m of land.marks) {
      if (!near(m.x, m.z, m.clear + (m.secret ? 3 : 5.5))) continue;
      if (m.secret && !journey.found.includes(m.id)) { journey.found.push(m.id); fresh = true; }
      const line = `marco:${m.id}`;
      if (isLine(line)) this.say(line);
    }
    for (const b of land.bridges) { const line = `marco:${b.id}`; if (near(b.x, b.z, 7) && isLine(line)) this.say(line); }
    for (const f of land.def.fords) { const p = land.at(...f.at), line = `marco:${f.id}`; if (near(p.x, p.z, 6) && isLine(line)) this.say(line); }
    const { pins } = journey, goal = this.goal(fight);
    if (pins.length && near(pins[0]!.x, pins[0]!.z, 2.4)) { pins.shift(); this.trip = null; this.onPoint(pins.length); fresh = true; }
    else if (!pins.length && goal && near(goal.x, goal.z, Math.max(3.5, goal.clear))) { journey.goal = null; this.trip = null; this.onPoint(0); fresh = true; }
    if (fresh || this.hold <= 0) { this.hold = KEEP; journey.spot = { id: land.id, x: hero.x, z: hero.z, heading: hero.heading }; this.keep(); }
  }

  private goal(fight: Fight): Mark | null { const { land } = fight.place; return land instanceof Land ? land.marks.find((m) => m.id === this.journey.goal) ?? null : null; }

  // -------------------------------------------------------------------------------------------------------- o caminho
  private router: Router | null = null;
  private trip: Trip | null = null;
  private toward = '';
  /** Para onde ele vai: o primeiro dos pontos que marcou, ou o lugar escolhido no mapa. */
  target(fight: Fight): { name: string; x: number; z: number } | null {
    const { pins } = this.journey, [pin] = pins, goal = this.goal(fight);
    if (!(fight.place.land instanceof Land)) return null;
    return pin ? { name: pins.length > 1 ? `ponto 1 de ${pins.length}` : 'ponto', ...pin } : goal ? { name: goal.name, x: goal.x, z: goal.z } : null;
  }
  /** O caminho a pé entre dois pontos do Bosque, pelas estradas. */
  path(land: Land, from: { x: number; z: number }, to: { x: number; z: number }): { x: number; z: number }[] { return (this.router ??= new Router(land)).find(from, to); }
  /** O caminho até o destino, refeito quando ele muda ou quando se sai muito dele. */
  route(fight: Fight): Trip | null {
    const to = this.target(fight), { land } = fight.place, { hero } = fight;
    if (!to || !(land instanceof Land)) { this.trip = null; this.toward = ''; return null; }
    const key = `${to.x.toFixed(1)},${to.z.toFixed(1)}`;
    if (key !== this.toward || !this.trip || this.trip.follow(hero) > 9) { this.toward = key; const path = this.path(land, hero, to); this.trip = path.length > 1 ? new Trip(path) : null; this.trip?.follow(hero); }
    return this.trip;
  }
  /** Para onde a tela aponta agora: a próxima curva do caminho, e quanto falta por ele; nada, sem destino ou em luta. */
  heading(fight: Fight): Heading | null {
    const to = this.target(fight), { land } = fight.place;
    if (!to || !(land instanceof Land) || fight.fighting) return null;
    const trip = this.route(fight), next = trip?.ahead(9) ?? to, me = land.from(fight.hero.x, fight.hero.z), p = land.from(next.x, next.z);
    // Na tela, o que está ao fundo aparece mais curto: a seta aponta como se vê, e a distância é a de verdade.
    return { name: to.name, angle: Math.atan2((p.v - me.v) * 0.577, p.u - me.u), away: trip?.left ?? Math.hypot(to.x - fight.hero.x, to.z - fight.hero.z) };
  }
  /** O passo de quem se deixa levar até o destino; nulo, se não há para onde. */
  stroll(fight: Fight): { x: number; z: number } | null {
    const trip = this.route(fight), { hero } = fight;
    if (!trip) return null;
    const p = trip.left < 2.2 ? trip.path.at(-1)! : trip.ahead(2.2), d = Math.hypot(p.x - hero.x, p.z - hero.z);
    return d < 0.05 ? null : { x: (p.x - hero.x) / d, z: (p.z - hero.z) / d };
  }
}
