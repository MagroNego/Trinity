/** Painel mínimo, em texto: vida, lua, o que está pronto para usar, a vida da valquíria e o recado da hora. */
import { BOSS, type Fight, HERO, type Spell, SPELLS, WAVES } from './rules';

const bar = (share: number, size: number, full: string) => { const n = share <= 0 ? 0 : Math.max(1, Math.round(share * size)); return `[${full.repeat(n)}<span class="dim">${'.'.repeat(size - n)}</span>]`; };
const NAMES: Record<Spell, readonly [key: string, name: string]> = { crescente: ['Q', 'crescente'], constelacao: ['E', 'constelação'], lua: ['R', 'lua cheia'] };

export interface Hud { update: (fight: Fight, stats: string) => void }

export function createHud(root: Document = document): Hud {
  const get = (id: string) => root.getElementById(id)!, hero = get('hero'), boss = get('boss'), note = get('note'), stats = get('stats'), last = new Map<HTMLElement, string>();
  // Só mexe na página quando o texto muda.
  const write = (el: HTMLElement, html: string) => { if (last.get(el) !== html) { last.set(el, html); el.innerHTML = html; } };
  return {
    update(fight, text) {
      const h = fight.hero, ready = (ok: boolean, s: string) => `<span class="${ok ? 'moon' : 'dim'}">${s}</span>`;
      write(hero, `<span class="life">vida ${bar(h.life / HERO.life, 28, '#')}</span>\n<span class="moon">lua  ${bar(h.moon / HERO.moon, 28, '*')}</span>\n`
        + [ready(h.dash <= 0, 'ESPAÇO investida'), ...(Object.keys(NAMES) as Spell[]).map((s) => ready(h.rest[s] <= 0 && h.moon >= SPELLS[s].cost, `${NAMES[s][0]} ${NAMES[s][1]}`))].join('   '));
      const b = fight.boss;
      boss.classList.toggle('on', !!b && b.state !== 'vencida');
      if (b) write(boss, `<span class="ice">VALQUÍRIA DO INVERNO\n${bar(b.life / BOSS.life, 60, '#')}</span>`);
      const say = message(fight);
      note.classList.toggle('on', !!say);
      if (say) write(note, `<span>${say}</span>`);
      write(stats, text);
    },
  };
}

function message(f: Fight): string {
  switch (f.stage) {
    case 'caminho': return !f.ambushed ? '&lt;&lt; siga o caminho para a esquerda, pelas pedras da lua\n<span class="dim">WASD anda   clique ou J ataca   ESPAÇO investe</span>' : '';
    case 'onda': return f.since < 2 ? `onda ${f.wave + 1} de ${WAVES.length}` : '';
    case 'descida': return f.since > 1.1 ? '<span class="ice">a valquíria desce</span>' : '';
    case 'chefe': return f.boss?.state === 'joelhos' ? '<span class="moon">ela caiu de joelhos: agora</span>' : '';
    case 'derrota': return f.since > 1.4 ? 'você caiu\n<span class="dim">ENTER volta à entrada da arena</span>' : '';
    case 'vitoria': return f.since > 3 ? '<span class="moon">a lua venceu o inverno</span>\n<span class="dim">ENTER luta outra vez</span>' : '';
    default: return '';
  }
}
