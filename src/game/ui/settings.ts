/** O que o jogador escolheu e até onde foi. Fica no navegador dele; sem permissão para guardar, vale só nesta sessão. */
import { type Graphics, PROFILES, type Quality } from '../graphics';
import type { Build } from '../../models/cast';
import type { Volumes } from '../audio/sound';
import type { Chapter } from '../realms';

export type Action = 'cima' | 'baixo' | 'esquerda' | 'direita' | 'ataque' | 'investida' | 'combinar' | 'aparar' | 'colheita' | 'condensacao' | 'chute' | 'marca' | 'frasco' | 'rapida1' | 'rapida2' | 'falar' | 'coletar' | 'equipamento' | 'lanterna' | 'mapa' | 'diario' | 'skills' | 'arma' | 'capuz' | 'camera' | 'pausa';
export const DEFAULT_KEYS: Readonly<Record<Action, readonly string[]>> = {
  cima: ['KeyW', 'ArrowUp'], baixo: ['KeyS', 'ArrowDown'], esquerda: ['KeyA', 'ArrowLeft'], direita: ['KeyD', 'ArrowRight'],
  ataque: ['KeyJ', 'Mouse0'], investida: ['Space'], combinar: ['ShiftLeft', 'ShiftRight'], aparar: ['Mouse2', 'KeyV', 'Mouse1'],
  colheita: ['KeyQ'], condensacao: ['KeyE'], chute: ['KeyF'], marca: ['KeyR'], frasco: ['Digit1', 'KeyC'], rapida1: ['Digit2'], rapida2: ['Digit3'], falar: ['KeyT', 'Enter'], coletar: ['KeyG'], equipamento: ['KeyI', 'Tab'], lanterna: ['KeyL'], mapa: ['KeyM'], diario: ['KeyN'], skills: ['KeyK'], arma: ['KeyX'], capuz: ['KeyH'], camera: ['KeyZ'], pausa: ['Escape', 'KeyP'],
};
export interface Settings {
  quality: Quality | 'sua';
  graphics: Graphics;
  keys: Record<Action, string[]>;
  /** A lanterna bebe frascos sozinha? E a partir de que fração de lua? */
  lantern: { on: boolean; at: number };
  /** Mostra o tempo de quadro no canto. */
  stats: boolean;
  /** O contador de quadros por segundo, no canto da tela. */
  fps: boolean;
  /** Quadros gerados entre os de verdade (`engine.interpose`). */
  between: boolean;
  /** O corpo e a roupa do herói. O campo se chamava `figure`: de uma versão antiga, todos passam ao novo. */
  wears: Build;
  /** O capuz na cabeça. */
  hood: boolean;
  /** Volumes, de 0 a 1. */
  sound: Volumes;
  /** Quanto a câmera está mais perto (acima de 1) ou mais longe que o enquadramento do lugar. */
  zoom: number;
  /** O capítulo mais longe a que chegou. */
  reached: Chapter | null;
}
/** Entre que frações de lua se pode pôr o risco da lanterna, e de quanto em quanto. */
export const LANTERN = { least: 0.1, most: 0.9, step: 0.05 } as const;
/** Até onde o jogador pode afastar e aproximar a câmera, e quanto cada dente da roda anda. */
export const ZOOM = { far: 0.55, near: 1.7, step: 1.08 } as const;
/** O número muda quando uma tecla padrão muda de dono: guardada de antes, ela ficaria com duas ações. */
const PLACE = 'trinity.opcoes.3', BEFORE = 'trinity.opcoes.2';
const fresh = (): Settings => ({ quality: 'cinema', graphics: { ...PROFILES.cinema }, keys: Object.fromEntries(Object.entries(DEFAULT_KEYS).map(([k, v]) => [k, [...v]])) as Settings['keys'], lantern: { on: true, at: 0.5 }, stats: false, fps: false, between: false, wears: 'nobre', hood: false, sound: { efeitos: 0.8, musica: 0.6, ambiente: 0.6, voz: 0.8 }, zoom: 1, reached: null });

/** Junta o que foi guardado com o padrão, campo a campo: um valor estragado ou de outra versão não derruba o jogo. */
export function restore(text: string | null): Settings {
  const s = fresh();
  try {
    const old = JSON.parse(text ?? '{}') as Partial<Settings>;
    if (old.quality && (old.quality === 'sua' || old.quality in PROFILES)) s.quality = old.quality;
    if (s.quality !== 'sua') s.graphics = { ...PROFILES[s.quality] };
    else for (const k of Object.keys(s.graphics) as (keyof Graphics)[]) { const v = old.graphics?.[k]; if (typeof v === typeof s.graphics[k] && (typeof v !== 'number' || (k === 'pace' ? v >= 0 && v <= 240 : v >= 0 && v <= 2))) (s.graphics as unknown as Record<string, unknown>)[k] = v; }
    if (!(s.graphics.scale >= 0.5)) s.graphics.scale = 1;
    // Quem saiu do perfil de 144 Hz de antes ficou com o herói em letra maior, sem opção que a trocasse.
    if (s.quality === 'sua' && s.graphics.fine && s.graphics.body === 1) s.graphics.body = 2;
    for (const k of Object.keys(s.keys) as Action[]) { const v = old.keys?.[k]; if (Array.isArray(v) && v.length && v.every((c) => typeof c === 'string')) s.keys[k] = [...v]; }
    if (typeof old.lantern?.on === 'boolean') s.lantern.on = old.lantern.on;
    if (typeof old.lantern?.at === 'number' && old.lantern.at >= LANTERN.least && old.lantern.at <= LANTERN.most) s.lantern.at = old.lantern.at;
    for (const k of ['stats', 'fps', 'between'] as const) if (typeof old[k] === 'boolean') s[k] = old[k];
    for (const k of Object.keys(s.sound) as (keyof Volumes)[]) { const v = old.sound?.[k]; if (typeof v === 'number' && v >= 0 && v <= 1) s.sound[k] = v; }
    if (old.wears === 'atual' || old.wears === 'esbelto') s.wears = old.wears;
    if (typeof old.hood === 'boolean') s.hood = old.hood;
    if (typeof old.zoom === 'number' && old.zoom >= ZOOM.far && old.zoom <= ZOOM.near) s.zoom = old.zoom;
    if (['bosque', 'vila', 'passo', 'lua'].includes(old.reached as string)) s.reached = old.reached!;
  } catch { return fresh(); }
  return s;
}
/** De uma versão com outras teclas volta tudo, menos elas. */
export function withoutKeys(text: string | null): string | null { try { const { keys: _, ...rest } = JSON.parse(text ?? '{}') as Partial<Settings>; return JSON.stringify(rest); } catch { return null; } }
/** Já se guardou alguma escolha nesta máquina? */
export function remembered(): boolean { try { return localStorage.getItem(PLACE) !== null; } catch { return false; } }
export function load(): Settings { try { return restore(localStorage.getItem(PLACE) ?? withoutKeys(localStorage.getItem(BEFORE))); } catch { return fresh(); } }
export function save(s: Settings): void { try { localStorage.setItem(PLACE, JSON.stringify(s)); } catch { /* sem permissão: vale só agora */ } }

const NAMES: Record<string, string> = { Space: 'Espaço', Escape: 'Esc', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', ShiftLeft: 'Shift', ShiftRight: 'Shift dir.', ControlLeft: 'Ctrl', AltLeft: 'Alt', Enter: 'Enter', Tab: 'Tab', Backspace: 'Apagar', Mouse0: 'Botão esq.', Mouse1: 'Botão do meio', Mouse2: 'Botão dir.' };
export type Fighting = Exclude<Action, 'cima' | 'baixo' | 'esquerda' | 'direita' | 'pausa' | 'capuz' | 'diario' | 'skills' | 'arma' | Quick>;
/** As duas teclas rápidas da bolsa. No controle, são o direcional para os lados com RB. */
export type Quick = 'rapida1' | 'rapida2';
export const PAD_QUICK: Readonly<Record<Quick, string>> = { rapida1: 'RB + ←', rapida2: 'RB + →' };
export const PAD_HOOD = 'RB + ↓';
export const PAD_ARM = 'RB + ↑';
/** O controle padrão do navegador: o número do botão e o nome escrito nele. */
export const PAD: Readonly<Record<Fighting, readonly [button: number, name: string]>> = {
  ataque: [2, 'X'], investida: [0, 'A'], combinar: [5, 'RB'], aparar: [4, 'LB'], colheita: [3, 'Y'], condensacao: [1, 'B'], chute: [7, 'RT'], marca: [6, 'LT'], frasco: [12, 'Direcional ↑'], falar: [2, 'X'], coletar: [13, 'Direcional ↓'], equipamento: [8, 'Exibir'], lanterna: [11, 'Alavanca dir.'], mapa: [10, 'Alavanca esq.'], camera: [15, 'Direcional ← →'],
};
/** Nome curto de uma tecla, como está escrito nela. */
export const keyName = (code: string): string => NAMES[code] ?? code.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ');
/** Um mouse pequeno com o botão aceso. */
const mouse = (left: boolean) => `<svg class="rato" viewBox="0 0 16 22"><path class="cheio" d="${left ? 'M7.4 1.6C4 1.8 1.6 4.3 1.6 7.6V9.4H7.4z' : 'M8.6 1.6C12 1.8 14.4 4.3 14.4 7.6V9.4H8.6z'}"/><rect x="1" y="1" width="14" height="20" rx="7"/></svg>`;
/** A marca de uma ação na tela: o botão do mouse, se houver um; senão, a primeira tecla. */
export const keyMark = (codes: readonly string[]): string => { const m = codes.find((c) => c === 'Mouse0' || c === 'Mouse2'); return m ? mouse(m === 'Mouse0') : keyName(codes[0]!); };
/** Dá uma tecla a uma ação e a tira de quem a tinha. Quem ficaria sem nenhuma troca com a antiga. */
export function rebind(keys: Record<Action, string[]>, action: Action, code: string): void {
  const old = keys[action][0]!;
  if (old === code) return;
  for (const k of Object.keys(keys) as Action[]) {
    if (k === action) continue;
    if (keys[k].includes(code)) { keys[k] = keys[k].filter((c) => c !== code); if (!keys[k].length) keys[k] = [old]; }
  }
  keys[action] = [code, ...keys[action].slice(1).filter((c) => c !== code)];
}
