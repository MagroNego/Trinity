import { readFileSync } from 'node:fs';
import { type Mesh, BufferGeometry, Float32BufferAttribute, Mesh as Body, Scene, Vector3, type WebGLRenderer } from 'three';
import { describe, expect, it } from 'vitest';
import { PointShadows } from '../../src/engine/scene/point-shadow';
import { advise } from '../../src/game/advice';
import { cellFor, crisp, PROFILES, type Quality } from '../../src/game/graphics';
import { restore } from '../../src/game/ui/settings';

const LADDER: readonly Quality[] = ['fraco', 'leve', 'equilibrado', 'cinema'];

describe('os modos de imagem', () => {
  it('em todos o mundo é de letra miúda, com sombra e brilho: um modo leve não pode parecer outro jogo', () => {
    for (const [name, g] of Object.entries(PROFILES)) {
      expect([g.fine, g.dense, g.keen, g.shadows, g.body], name).toEqual([true, true, true, true, 2]);
      expect(g.glow, name).toBeGreaterThan(0.5);
      // Uma letra do mundo na tela, em pontos dela: nunca o dobro da do Cinema.
      const wide = (q: typeof g) => cellFor(q, 1).width / 2 / q.scale;
      expect(wide(g), name).toBeLessThanOrEqual(1.6 * wide(PROFILES.cinema));
    }
  });
  it('cada degrau pede menos da placa que o de cima', () => {
    // Pontos da tela, e amostras: letras na tela vezes contas por letra.
    const work = LADDER.map((q) => { const g = PROFILES[q], cell = cellFor(g, 1), dots = g.scale ** 2; return dots * (g.lean ? 1 : 2) + (dots / (cell.width * cell.height)) * (g.lean ? 60 : 150) + 0.3 * (g.reflections + g.motion + (g.focus > 0 ? 1 : 0)) * dots; });
    for (let i = 1; i < work.length; i++) expect(work[i], LADDER[i]).toBeGreaterThan(work[i - 1]! * 1.15);
  });
  it('só se amplia em ponto duro quando um ponto vira um quadrado inteiro', () => { expect([crisp(PROFILES.fraco), crisp(PROFILES.leve), crisp(PROFILES.cinema), crisp({ tiny: true, scale: 0.75 })]).toEqual([true, false, false, false]); });
  it('quem fez a sua própria imagem numa versão antiga continua com ela', () => {
    const mine = { scale: 0.75, fine: false, dense: false, body: 0, glow: 0.7, reflections: 0, focus: 0, motion: 0, shafts: 0, mix: 0, keen: false, shadows: true, shake: 1, pace: 0 };
    expect(restore(JSON.stringify({ quality: 'sua', graphics: mine })).graphics).toEqual({ ...mine, tiny: false, lean: false });
  });
  it('o menu e a janela de entrada oferecem os mesmos modos', () => {
    const read = (f: string) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8'), all = Object.keys(PROFILES).sort();
    const listed = (text: string, from: RegExp) => [...from.exec(text)![1]!.matchAll(/'(\w+)'/g)].map((m) => m[1]).sort();
    expect(listed(read('src/game/ui/menu.ts'), /const QUALITIES[^=]*= \[([^\]]*)\]/)).toEqual(all);
    // A janela conhece também a imagem que se faz dentro do jogo, mas não a oferece.
    expect(listed(read('launcher/main.cjs'), /quality: \[([^\]]*)\]/)).toEqual([...all, 'sua'].sort());
    expect(listed(read('launcher/entrada.ts'), /quality: \[([^\]]*)\]/)).toEqual(all);
  });
});

describe('o conselho pela placa', () => {
  const angle = (n: string) => `ANGLE (X, ${n} (0x000073EF) Direct3D11 vs_5_0 ps_5_0, D3D11)`;
  it.each([
    ['AMD Radeon RX 6650 XT', 'cinema'], ['NVIDIA GeForce RTX 3060', 'cinema'], ['NVIDIA GeForce GTX 1070', 'cinema'], ['AMD Radeon RX 580 Series', 'cinema'], ['Intel(R) Arc(TM) A750 Graphics', 'cinema'],
    ['NVIDIA GeForce GTX 1050 Ti', 'equilibrado'], ['NVIDIA GeForce GTX 1650', 'equilibrado'], ['AMD Radeon RX 550', 'equilibrado'], ['AMD Radeon RX 6500 XT', 'equilibrado'],
    ['Intel(R) Iris(R) Xe Graphics', 'leve'], ['AMD Radeon(TM) Graphics', 'leve'], ['AMD Radeon(TM) Vega 8 Graphics', 'leve'], ['AMD Radeon 780M Graphics', 'leve'], ['NVIDIA GeForce MX150', 'leve'], ['NVIDIA GeForce GTX 750 Ti', 'leve'],
    ['Intel(R) UHD Graphics 620', 'fraco'], ['Intel(R) HD Graphics 4000', 'fraco'], ['NVIDIA GeForce GT 710', 'fraco'], ['AMD Radeon HD 7480D', 'fraco'], ['Microsoft Basic Render Driver', 'fraco'],
  ])('%s: %s', (card, mode) => { expect(advise(angle(card))).toBe(mode); });
  it('a tela conta: pequena, o Leve já cabe; grande, quem estava no limite desce um degrau', () => {
    const small = 1366 * 768, large = 2560 * 1440;
    expect([advise('Intel(R) UHD Graphics', small), advise('Intel(R) UHD Graphics', large), advise('GeForce GTX 1650', large), advise('AMD Radeon RX 6650 XT', large), advise('SwiftShader', small)]).toEqual(['leve', 'fraco', 'leve', 'cinema', 'fraco']);
  });
  it('placa que não diz quem é não ganha conselho', () => { expect([advise(''), advise('nenhuma, é só uma prévia')]).toEqual([null, null]); });
});

describe('a sombra dos lampiões em rodízio', () => {
  const setup = (budget: number) => {
    const shadows = new PointShadows(2, 8), renderer = { setRenderTarget() {}, clear() {}, render() {} } as unknown as WebGLRenderer, scene = new Scene(), geometry = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([0, 0, 0, 0.2, 0, 0, 0, 0.2, 0], 3));
    // Alguém se mexe perto de cada um dos quatro lampiões, de um lado só dele.
    const lamps = [0, 20, 40, 60].map((x) => ({ position: new Vector3(x, 1, 0), distance: 5 })), folk: Mesh[] = lamps.map((l) => { const m = new Body(geometry); m.position.set(l.position.x + 2, 1, 0); scene.add(m); return m; });
    shadows.budget = budget;
    const frame = () => { for (const m of folk) { m.position.z += 0.01; m.updateMatrixWorld(true); } shadows.render(renderer, [scene], lamps, folk); return [shadows.redrawn, shadows.redrawnFaces] as const; };
    return { shadows, lamps, frame };
  };
  it('sem limite, todos os que mudaram são refeitos em todo quadro', () => { const { frame } = setup(Infinity); expect(frame()).toEqual([4, 24]); expect([frame(), frame()]).toEqual([[4, 4], [4, 4]]); });
  it('com limite, cada quadro refaz alguns, e em poucos quadros passou por todos', () => {
    const { shadows, frame } = setup(1), seen = new Set<number>(), rows = (shadows as unknown as { drawn: unknown[] }).drawn;
    // Os que chegam agora não esperam: o mapa deles ainda não existe.
    expect(frame()).toEqual([4, 24]);
    for (let i = 0; i < 4; i++) { const was = [...rows]; expect(frame()).toEqual([1, 1]); rows.forEach((r, k) => { if (r !== was[k]) seen.add(k); }); }
    expect([...seen].sort()).toEqual([0, 1, 2, 3]);
  });
  it('lampião que muda de lugar é refeito na hora', () => { const { lamps, frame } = setup(1); frame(); lamps[3]!.position.x += 1; const [n] = frame(); expect(n).toBeGreaterThanOrEqual(1); lamps[2]!.position.x += 1; lamps[3]!.position.x += 1; expect(frame()[0]).toBeGreaterThanOrEqual(2); });
});
