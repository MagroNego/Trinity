import { Matrix4, OrthographicCamera, Vector3 } from 'three';

/**
 * Alinhamento de um eixo. Tudo em pixels inteiros, então vale sempre, sem erro de float:
 *
 *   cell * cellPx + offset === round(centerPx) - floor(viewportPx / 2)
 *
 * A cena é desenhada em `cell` (múltiplo exato da célula) e a imagem final é deslocada por
 * `offset`. Para um objeto parado, as amostras caem sempre no mesmo lugar da sua célula.
 */
export interface AxisAlignment {
  /** Coordenada, na grade fixa no mundo, da primeira célula da tela. */
  cell: number;
  /** Sobra em pixels, 0 <= offset < cellPx. */
  offset: number;
  /** Células a desenhar; uma a mais que o visível, para cobrir a sobra. */
  count: number;
}

export function alignAxis(centerPx: number, viewportPx: number, cellPx: number): AxisAlignment {
  const origin = Math.round(centerPx) - Math.floor(viewportPx / 2);
  const cell = Math.floor(origin / cellPx);
  return { cell, offset: origin - cell * cellPx, count: Math.ceil(viewportPx / cellPx) + 1 };
}

export interface GridFrame {
  x: AxisAlignment;
  y: AxisAlignment;
}

/** Inclinação da isometria verdadeira: os três eixos aparecem com o mesmo comprimento. */
export const ISOMETRIC_PITCH = Math.atan(Math.SQRT1_2);

const DISTANCE = 200;
/** A posição ao longo do olhar também anda em passos, só para manter a profundidade pequena. */
const DEPTH_STEP = 16;

export class GridCamera {
  /** Ponto do mundo no centro da tela. */
  readonly target = new Vector3();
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

  /** @internal */
  align(viewportW: number, viewportH: number, cellW: number, cellH: number): GridFrame {
    const { right, up, back, target, object, pixelsPerUnit: ppu } = this;
    back.set(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
    right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    up.crossVectors(back, right);

    const x = alignAxis(target.dot(right) * ppu, viewportW, cellW);
    const y = alignAxis(target.dot(up) * ppu, viewportH, cellH);

    const width = (x.count * cellW) / ppu, height = (y.count * cellH) / ppu;
    const depth = Math.round(target.dot(back) / DEPTH_STEP) * DEPTH_STEP + DISTANCE;
    let left = x.cell * cellW, bottom = y.cell * cellH;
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
