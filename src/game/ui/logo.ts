/** O nome do jogo desenhado em letras, partido ao meio por um golpe de foice. É tela 2D própria: não passa pela engine. */
const FULL = '8@&#0%S$', THIN = "*+x=o", W = 7, H = 11;
const wild = (x: number, y: number, k = 0) => { const s = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };

export interface Logo { canvas: HTMLCanvasElement; draw(time: number): void }

/** `cut` abre o corte: 0 inteiro, 1 partido. `time` conta de quando o nome apareceu. */
export function createLogo(text: string, font: string): Logo {
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d')!, COLS = 132, ROWS = 27, S = 4;
  const scale = Math.max(1, Math.min(2, devicePixelRatio || 1));
  canvas.width = COLS * W * scale;
  canvas.height = ROWS * H * scale;
  let cover: Float32Array | null = null;
  const measure = () => {
    // Cada célula em 4x4 amostras: a cobertura escolhe a letra, e a diferença entre os lados escolhe o traço da borda.
    const sheet = document.createElement('canvas'), g = sheet.getContext('2d', { willReadFrequently: true })!;
    sheet.width = COLS * S; sheet.height = ROWS * S;
    let size = 200;
    g.font = `${size}px ${font}`;
    size *= (sheet.width * 0.93) / ((g.measureText(text).width * S) / S);
    g.setTransform(1, 0, -0.16, 1, sheet.height * 0.1, 0);
    // As amostras são mais altas que largas: o texto é espremido na mesma medida.
    g.scale(1, W / H);
    g.font = `${size * 0.98}px ${font}`;
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.fillText(text, sheet.width / 2, (sheet.height / 2) * (H / W) * 1.03);
    const { data } = g.getImageData(0, 0, sheet.width, sheet.height), out = new Float32Array(COLS * ROWS * 3);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      let sum = 0, right = 0, low = 0;
      for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const a = data[((y * S + j) * sheet.width + x * S + i) * 4 + 3]! / 255; sum += a; right += a * (i < S / 2 ? -1 : 1); low += a * (j < S / 2 ? -1 : 1); }
      out.set([sum / (S * S), right / (S * S), low / (S * S)], (y * COLS + x) * 3);
    }
    cover = out;
  };
  void document.fonts.load(`40px ${font}`).then(measure, measure);

  return {
    canvas,
    draw(time) {
      if (!cover) return;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, COLS * W, ROWS * H);
      ctx.font = `800 ${H * 1.02}px ui-monospace, "JetBrains Mono", "DejaVu Sans Mono", monospace`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      const hit = Math.max(0, time - 0.75), open = 1 - Math.exp(-hit * 9), flash = Math.exp(-hit * 5) * (hit > 0 ? 1 : 0), sweep = ((time * 0.34) % 2.6) * COLS - COLS * 0.4;
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const i = (y * COLS + x) * 3, c = cover[i]!, r = wild(x, y);
        if (c < 0.12 || time < 0.05 + 0.6 * (x / COLS) * 0.8 + r * 0.22) continue;
        // O corte sobe da esquerda para a direita; as duas metades escorregam ao longo dele.
        const side = y - (ROWS * 0.68 - (x / COLS) * ROWS * 0.4), up = side < 0;
        if (Math.abs(side) < 0.55 * open) continue;
        const dx = (up ? 5 : -5) * open, dy = (up ? -3 : 3) * open, edge = c < 0.86, tick = Math.floor(time * 3 + r * 40);
        const ch = edge ? (Math.abs(cover[i + 1]!) > Math.abs(cover[i + 2]!) * 1.6 ? '|' : c < 0.4 ? '-' : cover[i + 1]! * cover[i + 2]! > 0 ? '/' : '\\') : r > 0.965 ? THIN[tick % THIN.length]! : FULL[Math.floor(wild(x, y, r > 0.8 ? tick : 0) * FULL.length)]!;
        const shine = Math.exp(-(((x + (ROWS - y) * 0.8 - sweep) / 7) ** 2)), k = Math.min(1, 0.55 + 0.45 * (1 - y / ROWS) + shine + flash);
        ctx.fillStyle = up ? `rgb(${150 + 100 * k} ${178 + 74 * k} 255)` : `rgb(${74 + 120 * shine + 160 * flash} ${120 + 100 * shine + 110 * flash} ${232 + 23 * shine})`;
        // O tom da célula dá corpo à letra; o caractere vem por cima, mais claro.
        const px = x * W + dx, py = y * H + dy;
        ctx.globalAlpha = 0.6 * c * c;
        ctx.fillRect(px, py, W + 0.5, H + 0.5);
        ctx.globalAlpha = edge ? 0.5 + 0.5 * c : 1;
        ctx.fillText(ch, px + W / 2, py + H / 2);
      }
      ctx.globalAlpha = 1;
      if (hit <= 0) return;
      // O próprio fio do golpe: corre de ponta a ponta e fica fino e vermelho.
      const long = Math.min(1, hit * 7), y0 = ROWS * 0.68 * H, y1 = ROWS * 0.28 * H, w = COLS * W;
      ctx.beginPath();
      ctx.moveTo(0, y0);
      ctx.lineTo(w * long, y0 + (y1 - y0) * long);
      ctx.lineWidth = 1.5 + 9 * flash;
      ctx.strokeStyle = flash > 0.25 ? '#ffffff' : '#e8324a';
      ctx.stroke();
    },
  };
}
