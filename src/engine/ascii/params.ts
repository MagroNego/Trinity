/**
 * Constantes da escolha de glifo. São a única fonte tanto para o shader (select-pass.ts)
 * quanto para a referência em CPU usada nos testes (tests/select-reference.ts).
 */
export const SELECT = {
  /** Exposição aplicada à luminância antes do gama. */
  exposure: 2.4,
  /** Fração de amostras cobertas para a célula existir: ao entrar / para continuar. */
  coverIn: 0.2,
  coverOut: 0.12,
  /** Massa de borda, em múltiplos do menor lado da grade: ao entrar / para continuar. */
  contourIn: 0.6,
  contourOut: 0.42,
  /** Custo máximo aceito para um contorno; acima disso não há traço que combine. */
  contourMaxCost: 0.7,
  contourMaxCostKeep: 0.8,
  contourMargin: 0.12,
  /** Peso da forma da luz dentro da célula contra o peso da densidade (1). */
  shapeWeight: 0.16,
  /** Desvio-padrão da luminância em que a forma passa a valer por inteiro. */
  shapeFullContrast: 0.16,
  /** Peso do sorteio fixo no mundo, que alterna glifos de densidade parecida. */
  varietyWeight: 0.05,
  /** Falta de luz direta em que a letra começa a afinar / já afinou, nos materiais com `shade`, e quanto dela sobra na sombra cheia. */
  shadeFrom: 0.3,
  shadeTo: 0.85,
  shadeLeast: 0.5,
  /** Vantagem mínima para trocar o glifo do quadro anterior. */
  volumeMargin: 0.06,
  /** Vantagem de presença (fração das amostras) para a célula trocar de objeto. */
  ownerMargin: 0.12,
} as const;

export const MODE = { empty: 0, volume: 1, contour: 2 } as const;

/** Gera "#define" a partir de um objeto de números. */
export function toDefines(prefix: string, values: Record<string, number>, asInt = false): string {
  return Object.entries(values)
    .map(([k, v]) => `#define ${prefix}_${k} ${asInt ? v : Number.isInteger(v) ? v.toFixed(1) : v}`)
    .join('\n');
}
