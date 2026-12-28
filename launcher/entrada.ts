/** A janela de entrada do programa: o nome do jogo na mesma letra de células, a chama do luar e as poucas escolhas de antes de jogar. */
import mono from '../assets/fonts/jetbrains-mono-latin-500.woff2?inline';
import gothic from '../assets/fonts/pirata-one-latin-400.woff2?inline';
import type { AsciiEngine } from '../src/engine';
import { GlyphAtlas } from '../src/engine/atlas/glyph-atlas';
import { MOONLIGHT, PALE, wild } from '../src/game/ui/cells';
import { blade, flame, letters, LOOKS, star } from '../src/game/ui/paint';
import { FACE, Skin } from '../src/game/ui/skin';
import { advise } from '../src/game/advice';

interface Choice { quality: string; screen: string }
interface Bridge { estado(): Promise<Choice & { version: string; /** Nunca se escolheu nada aqui. */ first?: boolean }>; placa(): Promise<{ name: string; software: boolean }>; jogar(c: Choice & { turned: boolean }): Promise<void>; sair(): Promise<void> }
/** Aberta num navegador, para desenhar esta página, não há programa por trás. */
const bridge: Bridge = (window as unknown as { trinity?: Bridge }).trinity ?? { estado: async () => ({ quality: 'cinema', screen: 'cheia', version: '0' }), placa: async () => ({ name: 'nenhuma, é só uma prévia', software: false }), jogar: async () => {}, sair: async () => {} };
const CSS = `
@font-face { font-family: "Pirata One"; src: url(${gothic}) format("woff2"); } @font-face { font-family: "Letra do mundo"; src: url(${mono}) format("woff2"); }
:root { font-size: min(1.4815vh, .8333vw); } html, body { margin: 0; height: 100%; background: #060915; color: #b7c4ea; overflow: hidden; user-select: none; }
body { font: 500 1.75rem/1.5 "Letra do mundo", monospace; } #ui { position: fixed; inset: 0; } .folha { position: absolute; left: 0; top: 0; }
nav { position: absolute; left: 8rem; top: 30rem; } button { display: grid; grid-template-columns: 21rem auto; align-items: baseline; border: 0; padding: 0; margin: 0 0 1rem; background: none; color: #b7c4ea; font: inherit; text-align: left; cursor: pointer; white-space: pre; outline: none; }
button b { font: 400 4.2rem/1.15 "Pirata One", serif; } button:focus { color: #fff; } button i { font-style: normal; color: #6f7ba4; } button span { color: #7ea6ff; } button:focus span { color: #fff; } button:first-child b { font-size: 6rem; }
.placa { position: absolute; left: 8rem; right: 4rem; bottom: 1.6rem; margin: 0; font-size: 1.45rem; color: #6f7ba4; white-space: pre-line; } .placa.ruim { color: #ff9a86; }`;

const style = document.createElement('style');
style.textContent = CSS;
document.head.append(style);
const NAMES: Readonly<Record<string, string>> = { fraco: 'PC fraco', cinema: 'cinema', fluido: '144 Hz', equilibrado: 'equilibrado', leve: 'leve', sua: 'a sua, feita no jogo', cheia: 'tela cheia', janela: 'janela' };
const SETS: { quality: string[]; screen: string[] } = { quality: ['cinema', 'fluido', 'equilibrado', 'leve', 'fraco'], screen: ['cheia', 'janela'] };

void Promise.all([bridge.estado(), document.fonts.load(`40px ${FACE}`), document.fonts.load('16px "Letra do mundo"')]).then(([state]) => {
  const chosen: Choice = { quality: state.quality, screen: state.screen }, nav = document.querySelector('nav')!, card = document.querySelector('.placa')!;
  const atlas = (w: number, h: number) => new GlyphAtlas({ cellWidth: w, cellHeight: h, samplesX: 5, samplesY: 8, weight: 'heavy' });
  // A folha só pede à engine o tamanho das letras.
  const skin = new Skin({ layers: { scenery: { atlas: atlas(8, 13) }, detail: { atlas: atlas(4, 7) } } } as unknown as AsciiEngine, document.querySelector<HTMLElement>('#ui')!), look = LOOKS.lua;
  const row = (name: string, value: () => string, go: (d: 1 | -1) => void) => {
    const b = document.createElement('button'), write = () => { b.innerHTML = `<b>${name}</b><span>${value()}</span>`; };
    b.onclick = () => { go(1); write(); };
    b.onkeydown = (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { go(e.key === 'ArrowRight' ? 1 : -1); write(); } };
    b.onpointerenter = () => b.focus();
    write();
    nav.append(b);
    return b;
  };
  const turn = (k: keyof Choice) => (d: 1 | -1) => { const all: readonly string[] = SETS[k]; chosen[k] = all[(all.indexOf(chosen[k]) + d + all.length) % all.length]!; };
  const pick = (k: keyof Choice) => () => `<i>&lt; </i>${NAMES[chosen[k]]}<i> &gt;</i>`;
  let leaving = 0, touched = false;
  const first = row('Jogar', () => '', () => { if (!leaving) { leaving = 0.001; void bridge.jogar({ ...chosen, turned: chosen.quality !== state.quality || !!state.first }); } });
  if (state.quality === 'sua') SETS.quality.push('sua');
  const image = row('Imagem', pick('quality'), (d) => { touched = true; turn('quality')(d); });
  row('Tela', pick('screen'), turn('screen'));
  row('Sair', () => '', () => void bridge.sair());
  first.focus();
  addEventListener('keydown', (e) => {
    const all = [...nav.children] as HTMLButtonElement[], at = all.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); all[(at + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length]!.focus(); }
    else if (e.key === 'Escape') void bridge.sair();
  });
  void bridge.placa().then(({ name, software }) => {
    const plain = name.replace(/\((R|TM)\)/gi, ''), clean = /ANGLE \([^,]*, ([^,(]*)/.exec(plain)?.[1]?.trim() || plain;
    card.classList.toggle('ruim', software);
    // Na primeira vez a escolha já vem na que cabe na placa, à vista de quem vai jogar. Depois, a dele nunca muda: só se diz qual seria.
    const best = advise(name, screen.width * screen.height * (devicePixelRatio || 1) ** 2);
    if (best && state.first && !touched) { chosen.quality = best; image.querySelector('span')!.innerHTML = pick('quality')(); }
    card.textContent = software ? 'Placa de vídeo não encontrada: o jogo vai rodar pelo processador, bem lento.\nAtualize o driver dela e abra de novo.' : [clean || 'placa de vídeo pronta', ...(best ? [`imagem que cabe nela: ${NAMES[best]}`] : []), `versão ${state.version}`, 'F11 troca entre janela e tela cheia'].join('  ·  ');
  });
  let last = performance.now(), born = last;
  const draw = (now: number) => {
    requestAnimationFrame(draw);
    if (now - last < 1000 / 31) return;
    const dt = (now - last) / 1000, t = (now - born) / 1000, { fine, veil, u, width, height } = skin;
    last = now;
    skin.time += dt;
    if (leaving) leaving += dt;
    for (const c of [veil, fine]) c.clear();
    // Poeira de estrela no fundo, presa no lugar, cada uma no seu tempo.
    for (let i = 0; i < 90; i++) { const x = wild(i, 1) * width, y = wild(i, 2) * height, k = 0.5 + 0.5 * Math.sin(skin.time * (0.4 + wild(i, 3)) + i * 7); fine.ink(Math.floor(x / fine.w), Math.floor(y / fine.h), ".'+*"[i % 4]!, MOONLIGHT, 0.12 + 0.4 * k * wild(i, 4)); }
    letters(fine, skin.text('Trinity', 22), 7 * u, 1.6 * u, t, PALE, look.accent, Math.max(0, t - 0.7));
    // Ao sair para o jogo a chama sobe e toma a janela.
    const grow = 1 + leaving * 2.4;
    flame(fine, width * 0.79, height * 0.86, 44 * u * grow, 10.5 * u * grow, Math.min(1, 0.72 + 0.1 * Math.sin(skin.time * 0.7) + leaving), skin.time);
    const on = document.activeElement;
    if (on instanceof HTMLButtonElement) { const b = skin.box(on.querySelector('b')!); star(fine, b.x - 3 * u, b.y + b.height * 0.55, 1.1, look.accent, skin.time); blade(fine, b.x - 0.5 * u, b.y + b.height, b.width + 9 * u, 0.7 * u, 1, PALE, look.accent, skin.time); }
    for (const c of [veil, fine]) c.flush();
  };
  requestAnimationFrame(draw);
  addEventListener('resize', () => skin.resize());
});
