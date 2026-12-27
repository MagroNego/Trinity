/**
 * O ritmo: segura o quadro dentro do tempo que a tela dá para ele. Mede o que a placa gasta e, se não couber, tira um enfeite por vez, do que menos
 * faz falta para o que mais faz. As letras do mundo nunca entram na conta: são o jogo. Sobrando tempo, devolve; se a devolução não couber, espera
 * cada vez mais para tentar de novo, para a imagem não ficar indo e vindo.
 */
import type { Graphics } from './graphics';

const CUTS: readonly { readonly name: string; readonly cut: (g: Graphics) => Partial<Graphics> }[] = [
  { name: 'sem feixes de luz', cut: () => ({ shafts: 0 }) },
  { name: 'corpo em letra maior', cut: (g) => ({ body: Math.min(g.body, 1) }) },
  { name: 'sem foco raso', cut: () => ({ focus: 0, motion: 0 }) },
  { name: 'sem reflexos', cut: () => ({ reflections: 0 }) },
  { name: 'corpo na letra do mundo', cut: () => ({ body: 0 }) },
  { name: 'imagem a 85%', cut: (g) => ({ scale: g.scale * 0.85 }) },
  { name: 'imagem a 70%', cut: (g) => ({ scale: g.scale * 0.7 }) },
];
/** Quantas medidas por conta, e que parte do tempo do quadro a placa pode usar: o resto é da CPU e da folga. */
const COUNT = 48, FULL = 0.88, SPARE = 0.56, REST = 1.2, WAIT = 12;

export class Pace {
  /** Quantos enfeites estão fora. */
  level = 0;
  private readonly costs: number[] = [];
  private rest = REST;
  private calm = 0;
  private wait = WAIT;
  /** Há quanto tempo o último enfeite voltou. */
  private since = Infinity;

  /** `rate`: quadros por segundo; 0 é sem meta. */
  constructor(public rate = 0) {}

  /** O que a placa gastou num quadro, em milissegundos. Revezando, um quadro pesa mais que o outro: conta a média de dois. */
  feed(ms: number): void { this.costs.push(ms); if (this.costs.length > COUNT) this.costs.shift(); }
  /** Sem cronômetro da placa, só se sabe o intervalo entre os quadros, que a tela arredonda para cima: diz quando não coube, nunca quanto sobrou. */
  guess(ms: number): void { const room = 1000 / this.rate; if (this.rate) this.feed(ms > room * 1.25 ? ms : room * 0.7); }

  /** Uma vez por quadro. Devolve `true` quando mudou de nível. */
  update(dt: number): boolean {
    this.since += dt;
    if (!this.rate) { const had = this.level > 0; this.level = 0; return had; }
    this.rest -= dt;
    if (this.rest > 0 || this.costs.length < COUNT) return false;
    const pairs = this.costs.slice(1).map((c, i) => (c + this.costs[i]!) / 2).sort((a, b) => a - b), high = pairs[Math.floor(pairs.length * 0.85)]!, room = 1000 / this.rate;
    if (high > room * FULL) {
      this.calm = 0;
      if (this.level === CUTS.length) return false;
      // O que acabou de voltar não coube: demora o dobro para tentar outra vez.
      this.wait = this.since < 8 ? Math.min(240, this.wait * 2) : this.wait;
      return this.turn(1);
    }
    this.calm = high < room * SPARE ? this.calm + dt : 0;
    if (!this.level || this.calm < this.wait) return false;
    this.since = 0;
    return this.turn(-1);
  }
  private turn(d: 1 | -1): boolean { this.level += d; this.calm = 0; this.rest = REST; this.costs.length = 0; return true; }

  /** As opções do jogador, menos o que não coube. */
  fit(g: Graphics): Graphics { return CUTS.slice(0, this.level).reduce((now, c) => ({ ...now, ...c.cut(now) }), g); }
  /** O último enfeite tirado. */
  get cut(): string { return this.level ? CUTS[this.level - 1]!.name : ''; }
}
