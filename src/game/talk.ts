/**
 * A conversa, só em regras: como um roteiro é escrito, o que vem depois de cada fala, e qual cena cabe a cada pessoa agora. Sem tela.
 *
 * O roteiro se escreve como peça de teatro, uma fala por linha:
 *
 *     Tobias: Fecha o portão, que o vento entra.
 *     ...
 *     ? Quem é você?
 *       Tobias: O porteiro.
 *     > Está fechado.
 *       Tobias: Agora está.
 *     + portao-fechado
 *
 * Numa fala da Lua, o que vem depois de ` | ` é ela em inglês, para a gravação. `...` é um silêncio. `>` é uma resposta dele, e o que vem recuado embaixo dela
 * só acontece se for a escolhida; depois a cena segue igual. `?` é uma pergunta: respondida, as outras voltam, até ele escolher uma resposta. Assim quem quer
 * entender pergunta tudo, e quem quer jogar passa. `+` guarda um nome na jornada, para outra cena saber.
 */
import { closePage, early, isMain, openPage, openPages, pageOf, PAGES, ready, untold } from './diary';
import { FOLK, type NeighborId } from './folk';
import type { Journey } from './journey';

/** Quem fala sem morar em lugar nenhum: gente da campanha, que não tem cartaz nem loja. */
export const GUESTS = { berta: 'Berta', lazaro: 'Lázaro', simao: 'Simão', lidia: 'Lídia', abel: 'Abel' } as const;
export type Speaker = NeighborId | 'ele' | keyof typeof GUESTS;
/** O que ele pode dizer. `again` é uma pergunta: depois da resposta dela, as outras voltam. */
export interface Reply { readonly text: string; readonly then: readonly Beat[]; readonly again?: boolean }
export type Beat = { readonly who: Speaker; readonly text: string; /** A mesma fala como é gravada, em inglês. Só a Lua tem voz. */ readonly voice?: string } | { readonly hush: true } | { readonly mark: string } | { readonly ask: readonly Reply[] };
/** Uma cena. `opens` é a página do diário que ela faz abrir; `closes`, a que ela entrega. As outras são a história de cada um, e acontecem uma vez só. */
export interface Scene {
  readonly id: string;
  readonly who: NeighborId;
  readonly opens?: string;
  readonly closes?: string;
  /** O que tem de ter acontecido. As que abrem e fecham páginas já esperam por elas. */
  readonly when?: (j: Journey) => boolean;
  readonly beats: readonly Beat[];
}

const NAMES: ReadonlyMap<string, Speaker> = new Map<string, Speaker>([['Ele', 'ele'], ['Lua', 'lua'], ...(Object.entries(GUESTS) as [keyof typeof GUESTS, string][]).map(([id, name]): [string, Speaker] => [name, id]), ...(Object.entries(FOLK) as [NeighborId, { name: string }][]).filter(([id]) => id !== 'lua').map(([id, f]) => [f.name.replace(/^Irmã /, ''), id] as const)]);

/** Lê um roteiro. Erro de escrita é erro na hora, com a linha: fala sem dono não chega à tela. */
export function script(text: string): Beat[] {
  const rows = text.split('\n').map((l) => ({ deep: l.length - l.trimStart().length, say: l.trim() })).filter((l) => l.say), root = Math.min(...rows.map((r) => r.deep));
  let at = 0;
  const read = (deep: number): Beat[] => {
    const out: Beat[] = [];
    for (let row = rows[at]; row && row.deep >= deep; row = rows[at]) {
      const { say } = row;
      if (row.deep > deep) throw new Error(`roteiro: recuo sem resposta em cima: "${say}"`);
      if (/^[>?]/.test(say)) {
        const ask: Reply[] = [];
        for (let r = rows[at]; r && r.deep === deep && /^[>?]/.test(r.say); r = rows[at]) { at++; const next = rows[at], again = r.say.startsWith('?'); ask.push({ text: r.say.slice(1).trim(), then: next && next.deep > deep ? read(next.deep) : [], ...(again && { again }) }); }
        if (ask.length < 2) throw new Error(`roteiro: uma resposta só não é escolha: "${say}"`);
        if (ask.every((a) => a.again)) throw new Error(`roteiro: só perguntas, e nenhuma saída: "${say}"`);
        out.push({ ask });
        continue;
      }
      at++;
      if (say === '...') { out.push({ hush: true }); continue; }
      if (say.startsWith('+')) { out.push({ mark: say.slice(1).trim() }); continue; }
      const cut = say.indexOf(': '), who = NAMES.get(say.slice(0, cut));
      if (cut < 0 || !who) throw new Error(`roteiro: quem diz isto? "${say}"`);
      const [text = '', voice] = say.slice(cut + 2).split(' | ');
      out.push({ who, text, ...(voice && { voice }) });
    }
    return out;
  };
  const beats = read(root);
  if (at < rows.length) throw new Error(`roteiro: recuo torto em "${rows[at]!.say}"`);
  return beats;
}

/** Tudo o que se diz numa cena, para quem confere os textos. */
export function* spoken(beats: readonly Beat[]): Generator<{ who: Speaker; text: string; voice?: string }> { for (const b of beats) { if ('who' in b) yield b; else if ('ask' in b) for (const a of b.ask) { yield { who: 'ele', text: a.text }; yield* spoken(a.then); } } }

/** Uma conversa em curso: a fala de agora, as respostas de agora, e o que fazer com a próxima tecla. */
export class Talk {
  private readonly queue: Beat[];
  line: { readonly who: Speaker; readonly text: string; readonly voice?: string } | null = null;
  /** As respostas à vista. A fala que as provocou continua na tela. */
  replies: readonly Reply[] | null = null;
  /** Um silêncio antes da próxima fala, em segundos. */
  pause = 0;
  over = false;
  constructor(beats: readonly Beat[], private readonly mark: (name: string) => void = () => {}) { this.queue = [...beats]; this.step(); }
  private step(): void {
    for (;;) {
      const b = this.queue.shift();
      if (!b) { this.line = null; this.over = true; return; }
      if ('hush' in b) { this.pause = HUSH; continue; }
      if ('mark' in b) { this.mark(b.mark); continue; }
      if ('ask' in b) { this.replies = b.ask; return; }
      this.line = b;
      // Se depois da fala vem uma escolha, as respostas já aparecem com ela.
      const next = this.queue[0];
      if (next && 'ask' in next) { this.queue.shift(); this.replies = next.ask; }
      return;
    }
  }
  /** Passa à fala seguinte. Com respostas à vista, é preciso escolher. */
  next(): void { if (!this.replies && !this.over) { this.pause = 0; this.step(); } }
  /** Responde. A resposta escolhida vira fala dele, e o que ela provoca vem depois. */
  choose(k: number): void {
    const r = this.replies?.[k];
    if (!r) return;
    const rest = r.again ? this.replies!.filter((o) => o !== r) : [];
    this.replies = null;
    this.pause = 0;
    this.queue.unshift(...r.then, ...(rest.length ? [{ ask: rest }] : []));
    this.line = { who: 'ele', text: r.text };
    const next = this.queue[0];
    if (next && 'ask' in next) { this.queue.shift(); this.replies = next.ask; }
  }
  /** Corta para o fim: o que a cena marcaria fica marcado, e das respostas vale a primeira que não é pergunta. Uma escolha que fica guardada, só ele faz: o corte para nela. */
  skip(): void {
    for (let n = 0; !this.over && n < 999; n++) {
      if (!this.replies) { this.next(); continue; }
      if (this.replies.some((r) => !r.again && r.then.some((b) => 'mark' in b))) return;
      this.choose(this.replies.findIndex((r) => !r.again));
    }
  }
}
/** Quanto dura um silêncio escrito com `...`. */
export const HUSH = 0.9;

type At = { readonly x: number; readonly z: number };
/** Os lugares de quem conversa, vistos da tela: para o lado e para cima, em metros. Do lado é melhor; na diagonal da frente ainda se veem os dois. */
const SEATS = [[-1.6, -0.4], [1.6, -0.4], [-1.65, 0.15], [1.65, 0.15], [-1.3, -1], [1.3, -1]] as const;
/** De que distância já se conversa sem dar um passo, em metros. */
const TALKS = { near: 0.85, far: 2.5 } as const;
/**
 * Onde ele para para falar com `who`. Se já está bem, fica onde está; se está em cima da pessoa, longe, ou entre ela e a câmera, vai para o lugar mais
 * à mão que não obrigue a passar por cima dela nem fique dentro de uma barraca.
 */
export function beside(who: At, hero: At, ground: (x: number, y: number) => At, stand: (p: At) => At): At {
  const right = ground(1, 0), up = ground(0, 1), dx = hero.x - who.x, dz = hero.z - who.z, away = Math.hypot(dx, dz);
  const side = (dx * right.x + dz * right.z) / Math.hypot(right.x, right.z), high = (dx * up.x + dz * up.z) / Math.hypot(up.x, up.z);
  if (away >= TALKS.near && away <= TALKS.far && !(high < 0 && Math.abs(side) < 0.75)) return hero;
  let best: At = hero, least = Infinity;
  SEATS.forEach(([x, y], i) => {
    const d = ground(x, y), k = Math.hypot(x, y) / (Math.hypot(d.x, d.z) || 1), want = { x: who.x + d.x * k, z: who.z + d.z * k }, at = stand(want), wx = at.x - hero.x, wz = at.z - hero.z, long = Math.hypot(wx, wz);
    // A que distância da pessoa passa o caminho até lá.
    const t = long ? Math.max(0, Math.min(1, ((who.x - hero.x) * wx + (who.z - hero.z) * wz) / (long * long))) : 0, miss = Math.hypot(hero.x + wx * t - who.x, hero.z + wz * t - who.z);
    const cost = long + 5 * Math.hypot(at.x - want.x, at.z - want.z) + (miss < 0.85 && away > miss + 0.05 ? 4 : 0) + 0.18 * i;
    if (cost < least) { least = cost; best = at; }
  });
  return best;
}

const turnOf = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
/**
 * Os poucos passos até a pessoa. Ele anda para onde olha e vira aos poucos: atrás de um ponto exato, ou de um que não alcança, ficaria rodando em volta
 * dele. Então primeiro se vira, depois anda, e para assim que deixa de chegar mais perto. No fim, olha para quem vai falar.
 */
export class Approach {
  private least = Infinity;
  private stalled = 0;
  private t = 0;
  private there = false;
  constructor(readonly who: At, readonly at: At) {}
  /** Para onde andar neste quadro, ou nulo quando já se pode falar. Vira o herói ela mesma quando ele está parado. */
  step(hero: { x: number; z: number; heading: number }, dt: number, turn: number): At | null {
    const face = (x: number, z: number) => { const off = turnOf(hero.heading, Math.atan2(x - hero.x, z - hero.z)); hero.heading += Math.sign(off) * Math.min(Math.abs(off), turn * dt); return Math.abs(off); }, still = { x: 0, z: 0 };
    this.t += dt;
    if (!this.there) {
      const dx = this.at.x - hero.x, dz = this.at.z - hero.z, d = Math.hypot(dx, dz);
      this.stalled = d < this.least - 0.004 ? 0 : this.stalled + dt;
      if (d < 0.2 || this.t > 1.6 || (this.least < Infinity && (d > this.least + 0.04 || this.stalled > 0.12))) this.there = true;
      else {
        if (this.least === Infinity && face(this.at.x, this.at.z) > 0.35) { this.stalled = 0; return still; }
        this.least = Math.min(this.least, d);
        const k = Math.min(1, 0.25 + d);
        return { x: (dx / d) * k, z: (dz / d) * k };
      }
    }
    return face(this.who.x, this.who.z) > 0.2 && this.t < 2.4 ? still : null;
  }
}

const KEY = 'cena:';
export const seen = (j: Journey, id: string): boolean => j.heard.includes(KEY + id);
export const remember = (j: Journey, id: string): void => { if (!seen(j, id)) j.heard.push(KEY + id); };

/**
 * A cena que alguém tem para agora, ou nada. Primeiro o que ele está esperando receber, depois a história dele, e só então um pedido novo: quem chega com a
 * encomenda não ouve outro pedido antes de entregá-la. `scenes` vem na ordem em que se conta.
 */
export function cue(j: Journey, who: NeighborId, scenes: readonly Scene[]): Scene | null {
  const mine = scenes.filter((s) => s.who === who), waiting = openPages(j).filter((p) => p.by === who && ready(j, p));
  return mine.find((s) => s.closes && waiting.some((p) => p.id === s.closes))
    ?? mine.find((s) => !s.opens && !s.closes && !seen(j, s.id) && (s.when?.(j) ?? true))
    ?? mine.find((s) => s.opens && untold(j, s.opens) && (s.when?.(j) ?? true))
    ?? null;
}
/** Faz valer o que uma cena traz: abre a página que ela pede, entrega a que ela recebe. Devolve o que mudou no diário. */
export function settle(j: Journey, s: Scene): { page: string; how: 'abre' | 'fecha' } | null {
  if (s.closes) { const p = closePage(j, s.closes); return p && { page: p.id, how: 'fecha' }; }
  if (s.opens) return openPage(j, s.opens) ? { page: s.opens, how: 'abre' } : null;
  remember(j, s.id);
  return null;
}
/** O sinal em cima de alguém: espera o que ele já tem (`entrega`), é passo da campanha, tem um pedido novo, ou teria, se ele já tivesse nível (`cedo`). */
export function badge(j: Journey, who: NeighborId, scenes: readonly Scene[]): { readonly mark: 'campanha' | 'pedido' | 'entrega' | 'cedo'; readonly level?: number } | null {
  const mine = scenes.filter((s) => s.who === who), open = openPages(j), next = mine.filter((s) => !s.opens && !s.closes && !seen(j, s.id) && (s.when?.(j) ?? true));
  const step = open.find((p) => next.some((s) => p.via?.includes(s.id) || ('learned' in p.goal && p.goal.learned === s.id)));
  if (step && isMain(step)) return { mark: 'campanha' };
  if (open.some((p) => p.by === who && !isMain(p) && ready(j, p))) return { mark: 'entrega' };
  const asks = mine.filter((s) => s.opens && (s.when?.(j) ?? true));
  if (step || asks.some((s) => untold(j, s.opens!))) return { mark: 'pedido' };
  const levels = asks.flatMap((s) => early(j, s.opens!) ?? []);
  return levels.length ? { mark: 'cedo', level: Math.min(...levels) } : null;
}
/** Alguém tem algo novo a dizer? É o que acende o sinal em cima dele. */
export const eager = (j: Journey, who: NeighborId, scenes: readonly Scene[]): boolean => cue(j, who, scenes) !== null;
/** As páginas de quem pede sem cena escrita: servem de rede para o que ainda não virou conversa. */
export const mute = (scenes: readonly Scene[]): string[] => PAGES.filter((p) => p.by !== 'lua' && !(scenes.some((s) => s.opens === p.id) && scenes.some((s) => s.closes === p.id))).map((p) => pageOf(p.id)!.id);
/** O nome da gravação de uma fala: sai do texto em inglês, com o jeito de dizer junto. Mudou a fala, a gravação antiga já não vale. */
export function voiceKey(voice: string): string { let h = 0x811c9dc5; for (const c of voice) { h ^= c.codePointAt(0)!; h = Math.imul(h, 0x01000193); } return `v${(h >>> 0).toString(36)}`; }
