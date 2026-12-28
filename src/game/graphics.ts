/** Opções gráficas do jogador: quatro perfis prontos e cada efeito em separado. Quem multiplica pelo clima é o jogo. */
import { type AsciiEngine, type CellSize, DEFAULT_CELL } from '../engine';
import { EMBROIDERY, embroidery } from '../models/noble/noble';
import type { Air } from './realms/common';

export interface Graphics {
  /** Resolução em relação à tela. Abaixo de 1 as letras ficam maiores, e o quadro, mais barato. */
  scale: number;
  /** Células menores no quadro inteiro: 10 x 16 no cenário e 5 x 8 nos personagens. São 44% de células a mais. */
  fine: boolean;
  /** Mata e pedra na grade fina. Só vale quando o jogo é montado. */
  dense: boolean;
  /** Letra própria no corpo de quem anda pelo mundo: 0 é a da grade fina, 1 é menor que ela, 2 encolhe mais um tamanho com ele longe. */
  body: number;
  glow: number;
  reflections: number;
  focus: number;
  motion: number;
  shafts: number;
  /** Quanto o fundo troca a grade M por letras maiores. */
  mix: number;
  /** A letra encolhe quando a câmera se afasta: a cena cabe mais na tela sem perder a forma. */
  keen: boolean;
  shadows: boolean;
  shake: number;
  /** Meta de quadros por segundo: 0 não segura nada. Acima de 100, o mundo e a luz se revezam (`engine.relay`), e o que não couber sai (`Pace`). */
  pace: number;
}
export type Quality = 'leve' | 'equilibrado' | 'cinema' | 'fluido';
/** As metas que se pode escolher. */
export const PACES = [0, 60, 120, 144] as const;
export const PROFILES: Readonly<Record<Quality, Graphics>> = {
  leve: { scale: 0.75, fine: false, dense: false, body: 0, glow: 0.7, reflections: 0, focus: 0, motion: 0, shafts: 0, mix: 0, keen: false, shadows: true, shake: 1, pace: 0 },
  equilibrado: { scale: 1, fine: false, dense: false, body: 1, glow: 0.8, reflections: 1, focus: 0.15, motion: 0.7, shafts: 0, mix: 0, keen: true, shadows: true, shake: 1, pace: 0 },
  cinema: { scale: 1, fine: true, dense: true, body: 2, glow: 0.8, reflections: 1, focus: 0.2, motion: 1, shafts: 1, mix: 0, keen: true, shadows: true, shake: 1, pace: 0 },
  /** O cinema para tela de 144 Hz: as mesmas letras, sem o rastro de movimento, que a essa taxa o olho já faz sozinho. */
  fluido: { scale: 1, fine: true, dense: true, body: 1, glow: 0.8, reflections: 1, focus: 0.2, motion: 0, shafts: 1, mix: 0, keen: true, shadows: true, shake: 1, pace: 144 },
};

/** Do maior para o menor. O último põe 4 x 6 pixels na letra do personagem: menos que isso ela deixa de se ler e vira textura. */
const CELLS = [DEFAULT_CELL, { width: 10, height: 16 }, { width: 8, height: 12 }] as const;
/** O menor deles, que é o do mapa. */
export const FINEST = CELLS[2];
/** Com a câmera a menos disto da distância normal, a letra desce um tamanho; e outro, no segundo. `hold` é a folga para voltar: sem ela, ficaria trocando na divisa. */
const FARTHER = { at: [0.88, 0.66], hold: 0.04 } as const;
/** Que célula usar com a câmera a `zoom` (1 é a distância normal; menos, mais longe). `now` é a largura da que está em uso. */
export function cellFor(g: Pick<Graphics, 'fine' | 'keen'>, zoom: number, now = 0): (typeof CELLS)[number] {
  const base = g.fine ? 1 : 0, pick = (z: number) => CELLS[Math.min(CELLS.length - 1, base + (g.keen ? FARTHER.at.filter((a) => z < a).length : 0))]!;
  const down = pick(zoom), up = pick(zoom - FARTHER.hold);
  // Entre as duas contas, fica a que já está.
  return up !== down && up.width === now ? up : down;
}

/** As duas letras do corpo. A menor não se lê: vira ponto de bordado, que é o que se quer dele de longe. */
const BODY = [{ width: 4, height: 6 }, { width: 3, height: 5 }] as const;
export function bodyCell(g: Pick<Graphics, 'body'>, pixelsPerUnit: number, now = 0): CellSize | null {
  if (g.body < 1) return null;
  // A folga é a mesma ideia de `cellFor`: na divisa, fica a que já está.
  const at = EMBROIDERY[0] * (now === BODY[1].width ? 1.05 : 0.97);
  return BODY[g.body > 1 && pixelsPerUnit < at ? 1 : 0];
}
/** As letras do mundo e do corpo, e o bordado do casaco, conforme a distância da câmera. Chame a cada quadro: só faz alguma coisa quando muda. */
export function fitLetters(engine: AsciiEngine, g: Graphics, zoom: number): void {
  const { scenery, character } = engine.layers, ppu = engine.camera.pixelsPerUnit, cell = cellFor(g, zoom, scenery.options.cellWidth), body = bodyCell(g, ppu, character.options.cellWidth);
  if (scenery.options.cellWidth !== cell.width || character.options.cellWidth !== (body?.width ?? cell.width / 2)) engine.setCell(cell, body);
  const level = EMBROIDERY.filter((p) => ppu >= p).length as 0 | 1 | 2;
  if (stitched.get(engine) !== level) { stitched.set(engine, level); engine.materials.retune('nb-bordado', embroidery(level)); }
}
/** Monta já as letras de todos os tamanhos a que a câmera e o mapa levam: sem isso, a primeira troca de cada um trava a tela. */
export function prepareLetters(engine: AsciiEngine, g: Graphics): void {
  const cells = g.keen ? CELLS.slice(g.fine ? 1 : 0) : [CELLS[g.fine ? 1 : 0]!, FINEST], bodies = g.body < 1 ? [null] : g.body > 1 ? BODY : [BODY[0]];
  for (const cell of cells) for (const body of bodies) engine.prepareCell(cell, body);
}
const stitched = new WeakMap<AsciiEngine, number>();

/** `lens` abre mais o foco raso: é o do menu. */
export function applyGraphics(engine: AsciiEngine, g: Graphics, air: Pick<Air, 'shafts' | 'halos'>, lens = 0, zoom = 1): void {
  fitLetters(engine, g, zoom);
  engine.relay = g.pace > 100;
  Object.assign(engine.optics, {
    glow: g.glow, reflections: g.reflections, blur: Math.min(1, g.focus * (g.keen ? Math.min(1, zoom) ** 2 : 1) + lens * (g.focus > 0 ? 0.3 : 0)), sharp: 0.35 - 0.15 * lens, motion: g.motion,
    shafts: g.shafts * air.shafts, halos: Math.min(1, g.glow) * air.halos, mix: g.mix,
  });
}
