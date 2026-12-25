/** Página controlada por tools/: desenha um quadro por vez, sem relógio real. */
import { CELL_OPTIONS, createDemoScene, type DemoScene, parseMood } from './scene';
import { goToView } from './views';

export interface Shot {
  size?: string;
  t?: number;
  /** `camera`: personagem parado, câmera andando (Etapa 1). `route`: personagem andando (Etapa 2). */
  mode?: 'camera' | 'route';
  hidden?: boolean;
  /** Encaixa a câmera no personagem em vez de seguir com atraso. */
  snap?: boolean;
  /** `limpo` (padrão, a cena das Etapas 1 e 2), `tudo` ou uma lista como `night,fog`. */
  mood?: string;
}
declare global { interface Window { view: (name: string, mood: string, warm?: number) => string; compare: () => string; draw: (o: Shot) => void; capture: (o: Shot) => string; demo: DemoScene; ready: boolean } }

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const params = new URLSearchParams(location.search);
const demo = await createDemoScene(canvas, Number(params.get('w') ?? 1920), Number(params.get('h') ?? 1080));
let current = 'm';
window.demo = demo;
demo.setMood(parseMood(params.get('mood') ?? 'limpo'));
window.draw = ({ size = 'm', t = 0, mode = 'camera', hidden = false, snap = false, mood = params.get('mood') ?? 'limpo' }) => {
  demo.setMood(parseMood(mood));
  if (size !== current) { demo.engine.setCell(CELL_OPTIONS.find((o) => o.key === size)!.cell); current = size; }
  if (mode === 'route') {
    demo.playRoute(t);
    demo.follow(t > 0 && !snap ? 1 / 60 : Infinity);
  } else {
    demo.hideBehindRock(hidden);
    demo.walkCamera(t);
  }
  demo.engine.render();
};
/**
 * Uma das câmeras fixas. Alguns quadros antes, para o histórico estar como no jogo; mas ele começa vazio,
 * para a imagem não depender do que esta página desenhou antes.
 */
window.view = (name, mood, warm = 3) => {
  demo.setMood(parseMood(mood));
  goToView(demo, name);
  for (const l of Object.values(demo.engine.layers)) l.invalidateHistory();
  for (let i = 0; i <= warm; i++) demo.engine.render();
  return canvas.toDataURL('image/png');
};
window.capture = (o) => { window.draw(o); return canvas.toDataURL('image/png'); };
/** Três faixas da mesma câmera, uma por tamanho, em pixels reais (sem ampliar nem reduzir). */
window.compare = () => {
  const out = document.createElement('canvas');
  out.width = 1920;
  out.height = 1080;
  const g = out.getContext('2d')!;
  CELL_OPTIONS.forEach((o, i) => {
    window.capture({ size: o.key });
    g.drawImage(canvas, 590, 0, 636, 1080, i * 642, 0, 636, 1080);
    g.fillStyle = '#e8dcc6';
    g.fillRect(i * 642, 1040, 636, 40);
    g.fillStyle = '#07080b';
    g.font = 'bold 20px monospace';
    g.fillText(`${o.label}  cenário ${o.cell.width}x${o.cell.height}  personagem ${o.cell.width / 2}x${o.cell.height / 2}`, i * 642 + 14, 1067);
  });
  return out.toDataURL('image/png');
};
window.ready = true;
