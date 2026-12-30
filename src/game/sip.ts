/**
 * O gesto de beber e de comer. O frasco de luar é da lanterna: sai do cinto, vira em cima da chama e ela o bebe. O resto é dele: vai à boca, e o corpo
 * acende na cor do que tomou. Nada disso segura o herói: a luta segue, e quem mostra um golpe continua mostrando.
 */
import { type Object3D, Vector3 } from 'three';
import type { AsciiEngine } from '../engine';
import { gear } from '../models/gear';
import type { Burst, Effects } from './effects';
import { byName } from './realms/common';
import { type Good, PANTRY } from './pantry';

export type Taken = Good | 'luar';
/** Segundos: do cinto ao lugar, o gole, e o sumiço. O da lanterna é curto, porque no meio da luta vem a toda hora. */
const TIMES = { luar: [0.16, 0.42, 0.1], dele: [0.24, 0.62, 0.14] } as const;
/** O tamanho da coisa na mão, sobre o modelo da vitrine, que tem quase um metro. */
const SMALL = { luar: 0.72, dele: 0.78 } as const;
/** A cor em que o corpo acende, o que sobe em volta dele, e o fio que cai do frasco. */
const LOOK: Readonly<Record<Good, readonly [color: string, burst: Burst, pour?: Burst]>> = {
  seiva: ['#ffc46a', 'sara', 'verte-ouro'], cinza: ['#dfe6f2', 'cinzas', 'verte-cinza'], corvo: ['#9a86ff', 'penas', 'verte-corvo'], pao: ['#ffd9a0', 'sacia'], caldo: ['#ff9a7a', 'sacia'], torta: ['#ffb3a0', 'sacia'], guisado: ['#ffb070', 'sacia'], peixe: ['#ffcf9a', 'sacia'], tonico: ['#bff4ea', 'cinzas', 'verte-lua'], assado: ['#ffb070', 'sacia'],
  elixir: ['#c88aff', 'sara', 'verte-corvo'], balsamo: ['#cfe6b8', 'sara', 'verte-lua'], xarope: ['#ffb84a', 'cinzas', 'verte-ouro'], gasosa: ['#a8f0c0', 'brio', 'verte-lua'], cha: ['#ffd9a0', 'cinzas', 'verte-ouro'], licor: ['#ff8a9a', 'brio', 'verte-ouro'], broa: ['#ffd9a0', 'sacia'], ensopado: ['#ffa860', 'sacia'], sopa: ['#9ab4ff', 'sacia'], geleia: ['#a8baff', 'sacia'], paoestrela: ['#ffe6b0', 'sacia'], banquete: ['#ffd08a', 'sacia'],
};
const ease = (k: number) => { const v = Math.min(1, Math.max(0, k)); return v * v * (3 - 2 * v); };

export class Sips {
  private readonly made = new Map<Taken, Object3D>();
  private now: { id: Taken; o: Object3D; t: number; done: boolean; wet: boolean; /** De quem é o gesto: da lanterna, que o faz sozinha a toda hora, é mais apagado. */ alone: boolean } | null = null;
  private readonly from = new Vector3();
  private readonly to = new Vector3();
  /** O brilho que fica no corpo depois do gole: a cor, e quanto ainda resta dele. */
  readonly glow = { color: '#ffffff', k: 0 };

  constructor(private readonly engine: AsciiEngine, private readonly effects: Effects) {}

  take(id: Taken, alone = false): void {
    // Um gesto dele não é interrompido pelo da lanterna, que volta logo.
    if (this.now && this.now.id !== 'luar' && id === 'luar') return;
    this.hide();
    let o = this.made.get(id);
    if (!o) { o = gear(id); o.scale.setScalar(id === 'luar' ? SMALL.luar : SMALL.dele); this.engine.add(o, { layer: 'character', material: byName, castShadow: false }); this.made.set(id, o); }
    o.visible = true;
    this.now = { id, o, t: 0, done: false, wet: false, alone };
  }
  hide(): void { if (this.now) this.now.o.visible = false; this.now = null; }
  /** Quanto o braço e a cabeça dele estão no gesto, de 0 a 1. */
  get reach(): number {
    const { now } = this;
    if (!now || now.id === 'luar') return 0;
    const [go, hold, end] = TIMES.dele;
    return now.t < go ? ease(now.t / go) : 1 - ease((now.t - go - hold) / end);
  }
  /** Uma vez por quadro, com o corpo já no lugar. `right` é a direita da tela, no chão. */
  update(dt: number, at: { mouth: Vector3; belt: Vector3; flame: Vector3 }, right: Vector3): void {
    this.glow.k = Math.max(0, this.glow.k - dt / 0.8);
    const { now } = this;
    if (!now) return;
    now.t += dt;
    const luar = now.id === 'luar', [go, hold, end] = TIMES[luar ? 'luar' : 'dele'], sip = Math.min(1, Math.max(0, (now.t - go) / hold)), out = (now.t - go - hold) / end;
    if (out >= 1) return this.hide();
    this.from.copy(at.belt);
    if (luar) this.to.copy(at.flame).addScaledVector(right, 0.3).setY(at.flame.y + 0.66); else this.to.copy(at.mouth).addScaledVector(right, 0.28).setY(at.mouth.y + 0.3);
    const k = ease(now.t / go);
    // Sobe em arco, para não atravessar o corpo.
    now.o.position.lerpVectors(this.from, this.to, k).addScaledVector(right, (luar ? 0.1 : -0.12) * Math.sin(Math.PI * k));
    const dish = !luar && PANTRY[now.id as Good].dish === 'comida';
    // O que se come desce em duas mordidas; o que se bebe vira devagar.
    if (dish) now.o.position.y += 0.045 * Math.abs(Math.sin(sip * Math.PI * 2)) - 0.03;
    // O gargalo vira para a esquerda da tela: para a chama, ou para a boca dele.
    const tilt = dish ? 0.4 * k : (luar ? 2.25 : 2.05) * ease(sip * 2.6);
    now.o.quaternion.setFromAxisAngle(this.across(right), -tilt);
    now.o.scale.setScalar((luar ? SMALL.luar : SMALL.dele) * (0.55 + 0.45 * k) * (dish ? 1 - 0.45 * sip : 1) * (1 - ease(out)));
    if (!now.wet && sip > 0.18 && !dish) {
      now.wet = true;
      const { x, y, z } = now.o.position, thread = luar ? 'verte-lua' : LOOK[now.id as Good][2];
      if (thread) this.effects.spark(thread, x - right.x * 0.28, y - 0.12, z - right.z * 0.28);
    }
    if (now.done || sip < 0.5) return;
    now.done = true;
    const { effects } = this;
    if (luar) { effects.spark('derrama', at.flame.x, at.flame.y + 0.12, at.flame.z, 0, now.alone ? 0.7 : 1); if (!now.alone) { effects.burst('sorve', at.flame.x, 0, at.flame.z, 0, 0.6); effects.flash('#c6d8ff', at.flame.x, 1.6, at.flame.z, 14, 0.35); } return; }
    const [color, burst] = LOOK[now.id as Good];
    Object.assign(this.glow, { color, k: 1 });
    effects.burst(burst, at.belt.x, 0, at.belt.z);
    effects.flash(color, at.mouth.x, at.mouth.y, at.mouth.z, 13, 0.6);
  }
  /** O eixo em que a coisa vira: para o fundo da cena, para se ver o que cai dela. */
  private readonly axis = new Vector3();
  private across(right: Vector3): Vector3 { return this.axis.set(-right.z, 0, right.x).normalize(); }
}
