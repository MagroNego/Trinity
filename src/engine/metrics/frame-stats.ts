/** Percentil pelo método do posto mais próximo: sempre devolve um valor que foi medido. */
export function percentile(values: readonly number[], p: number): number {
  if (values.length === 0) return NaN;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1))]!;
}

export interface Summary { count: number; mean: number; p50: number; p95: number; p99: number; max: number }

export function summarize(values: readonly number[]): Summary {
  return {
    count: values.length,
    mean: values.reduce((a, b) => a + b, 0) / (values.length || 1),
    p50: percentile(values, 50), p95: percentile(values, 95), p99: percentile(values, 99),
    max: values.length ? Math.max(...values) : NaN,
  };
}

/** Guarda as últimas `capacity` medidas em milissegundos. */
export class SampleRing {
  private values: number[] = [];
  private next = 0;
  constructor(private readonly capacity = 600) {}
  push(v: number): void {
    if (this.values.length < this.capacity) this.values.push(v);
    else { this.values[this.next] = v; this.next = (this.next + 1) % this.capacity; }
  }
  clear(): void { this.values = []; this.next = 0; }
  summary(): Summary { return summarize(this.values); }
  get all(): readonly number[] { return this.values; }
}

/** Tempo de GPU por quadro. Fica sem dados onde o navegador não expõe a extensão. */
export class GpuTimer {
  private ext: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null;
  private pending: WebGLQuery[] = [];
  private active: WebGLQuery | null = null;
  readonly samples = new SampleRing();
  /** Chamado a cada medida que chega, alguns quadros depois do quadro dela. */
  onSample: (ms: number) => void = () => {};

  constructor(private readonly gl: WebGL2RenderingContext) {
    this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  }
  /** @internal Depois de perder o contexto, a extensão e as consultas antigas não valem mais. */
  restore(): void {
    this.ext = this.gl.getExtension('EXT_disjoint_timer_query_webgl2');
    this.pending = [];
    this.active = null;
  }
  get supported(): boolean { return this.ext !== null; }

  begin(): void {
    if (!this.ext || this.pending.length > 8) return;
    this.active = this.gl.createQuery();
    this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, this.active);
  }
  end(): void {
    if (!this.ext) return;
    if (this.active) {
      this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);
      this.pending.push(this.active);
      this.active = null;
    }
    const disjoint = this.gl.getParameter(this.ext.GPU_DISJOINT_EXT) as boolean;
    while (this.pending.length && this.gl.getQueryParameter(this.pending[0]!, this.gl.QUERY_RESULT_AVAILABLE)) {
      const q = this.pending.shift()!;
      if (!disjoint) { const ms = (this.gl.getQueryParameter(q, this.gl.QUERY_RESULT) as number) / 1e6; this.samples.push(ms); this.onSample(ms); }
      this.gl.deleteQuery(q);
    }
  }
}

/** Medição por quadro: intervalo entre quadros, trabalho de CPU em render() e GPU. */
export class FrameStats {
  readonly interval = new SampleRing();
  readonly cpu = new SampleRing();
  readonly gpu: GpuTimer;
  private last = NaN;
  private started = 0;
  constructor(gl: WebGL2RenderingContext) { this.gpu = new GpuTimer(gl); }

  begin(): void {
    this.started = performance.now();
    if (!Number.isNaN(this.last)) this.interval.push(this.started - this.last);
    this.last = this.started;
    this.gpu.begin();
  }
  end(): void {
    this.gpu.end();
    this.cpu.push(performance.now() - this.started);
  }
  reset(): void { this.interval.clear(); this.cpu.clear(); this.gpu.samples.clear(); this.last = NaN; }
}
