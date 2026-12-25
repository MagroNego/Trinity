/** Página controlada por tools/capture.mjs: desenha um quadro por vez, sem relógio real. */
import { CELL_OPTIONS, createStage1, type Stage1 } from './stage1';

declare global { interface Window { compare: () => string; capture: (o: { size: string; t?: number; hidden?: boolean }) => string; stage: Stage1; ready: boolean } }

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const params = new URLSearchParams(location.search);
const stage = await createStage1(canvas, Number(params.get('w') ?? 1920), Number(params.get('h') ?? 1080), CELL_OPTIONS[1]!.cell);
let current = 'm';
window.stage = stage;
window.capture = ({ size, t = 0, hidden = false }) => {
  if (size !== current) { stage.engine.setCell(CELL_OPTIONS.find((o) => o.key === size)!.cell); current = size; }
  stage.hideBehindTree(hidden);
  stage.walkCamera(t);
  stage.engine.render();
  return canvas.toDataURL('image/png');
};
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
