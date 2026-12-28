import { Matrix4, OrthographicCamera, Vector3 } from 'three';

/**
 * Alinhamento de um eixo. Tudo em pixels inteiros, então vale sempre, sem erro de float:
 *
 *   anchorPx + cell * cellPx + offset === round(centerPx) - floor(viewportPx / 2)
 *
 * A cena é desenhada em `cell` (múltiplo exato da célula) e a imagem final é deslocada por
 * `offset`. Para um objeto parado, as amostras caem sempre no mesmo lugar da sua célula.
 * `anchorPx` (inteiro) é onde a grade começa: 0 a prende no mundo; a posição do personagem a
 * prende nele, e então quem não troca de célula é o corpo em movimento.
 */
export interface AxisAlignment {
  /** Coordenada, na grade fixa no mundo, da primeira célula da tela. */
  cell: number;
  /** Sobra em pixels: 0 <= offset < cellPx, mais as células de folga. */
  offset: number;
  /** Células a desenhar; uma a mais que o visível, para cobrir a sobra, e a folga dos dois lados. */
  count: number;
}

export function alignAxis(centerPx: number, viewportPx: number, cellPx: number, anchorPx = 0, spare = 0): AxisAlignment {
  const origin = Math.round(centerPx) - Math.floor(viewportPx / 2) - anchorPx;
  const cell = Math.floor(origin / cellPx) - spare;
  return { cell, offset: origin - cell * cellPx, count: Math.ceil(viewportPx / cellPx) + 1 + 2 * spare };
}

export interface GridFrame {
  x: AxisAlignment;
  y: AxisAlignment;
}

/** Inclinação da isometria verdadeira: os três eixos aparecem com o mesmo comprimento. */
export const ISOMETRIC_PITCH = Math.atan(Math.SQRT1_2);

const DISTANCE = 200;
/** A posição ao longo do olhar também anda em passos, só para manter a profundidade pequena. */
export const DEPTH_STEP = 16;

export class GridCamera {
  /** Ponto do mundo no centro da tela. */
  readonly target = new Vector3();
  /** Quanto de `target` é tremor, e não caminho: um quadro gerado segue o caminho, e não o tremor. */
  readonly sway = new Vector3();
  /** Zoom: pixels de tela por unidade de mundo. */
  pixelsPerUnit = 110;
  yaw = Math.PI / 4;
  pitch = ISOMETRIC_PITCH;

  /** @internal Desligado só na medição de estabilidade, para ter a linha de base sem alinhamento. */
  snap = true;
  /** @internal Câmera do Three.js já alinhada à grade. */
  readonly object = new OrthographicCamera();

  private readonly right = new Vector3();
  private readonly up = new Vector3();
  private readonly back = new Vector3();
  private readonly basis = new Matrix4();

  /**
   * Direção no chão que, na tela, aponta para (x, y): (1, 0) é direita e (0, 1) é para cima. Tem
   * comprimento 1, ou 0 se x e y forem 0. Serve para ligar teclas ou direcional ao movimento.
   */
  groundDirection(x: number, y: number, target = new Vector3()): Vector3 {
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    return target.set(x * cos - y * sin, 0, -x * sin - y * cos).normalize();
  }

  /** @internal O que aparece na tela, sem o encaixe na grade. */
  view(viewportW: number, viewportH: number) {
    const { right, up, back, target, pixelsPerUnit: ppu } = this;
    back.set(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
    right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    up.crossVectors(back, right);
    return { center: target, right, up, back, width: viewportW / ppu, height: viewportH / ppu };
  }

  /** @internal Calcula a grade e posiciona `object` nela. `anchor`: ponto do mundo que carrega a grade; `spare`: células além da tela, de cada lado. */
  align(viewportW: number, viewportH: number, cellW: number, cellH: number, anchor: Vector3 | null = null, spare = 0): GridFrame {
    const { target, object, pixelsPerUnit: ppu } = this, { right, up, back } = this.view(viewportW, viewportH);

    const cx = target.dot(right) * ppu, cy = target.dot(up) * ppu;
    const ax = anchor ? anchor.dot(right) * ppu : 0, ay = anchor ? anchor.dot(up) * ppu : 0;
    // Arredondar a distância até a câmera, e não a posição, evita que o personagem trema 1 px
    // quando os dois andam juntos.
    const x = alignAxis(cx, viewportW, cellW, anchor ? Math.round(cx) + Math.round(ax - cx) : 0, spare);
    const y = alignAxis(cy, viewportH, cellH, anchor ? Math.round(cy) + Math.round(ay - cy) : 0, spare);

    const width = (x.count * cellW) / ppu, height = (y.count * cellH) / ppu;
    const depth = Math.round(target.dot(back) / DEPTH_STEP) * DEPTH_STEP + DISTANCE;
    // Aqui entra a posição exata, não a arredondada: as amostras não tremem com a fração de pixel.
    let left = ax + x.cell * cellW, bottom = ay + y.cell * cellH;
    if (!this.snap) {
      left += x.offset;
      bottom += y.offset;
      x.offset = y.offset = 0;
    }
    object.position.set(0, 0, 0)
      .addScaledVector(right, left / ppu + width / 2)
      .addScaledVector(up, bottom / ppu + height / 2)
      .addScaledVector(back, depth);
    object.quaternion.setFromRotationMatrix(this.basis.makeBasis(right, up, back));
    object.left = -width / 2;
    object.right = width / 2;
    object.bottom = -height / 2;
    object.top = height / 2;
    object.near = 1;
    object.far = DISTANCE * 2;
    object.updateProjectionMatrix();
    object.updateMatrixWorld(true);
    return { x, y };
  }
}
