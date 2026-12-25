/** Controle de movimento do demo. É código de jogo, não da engine: decide para onde o corpo vai. */
export interface Direction { x: number; z: number }

const TAU = Math.PI * 2;
const wrapAngle = (a: number) => a - TAU * Math.round(a / TAU);
const approach = (from: number, to: number, step: number) => (from < to ? Math.min(to, from + step) : Math.max(to, from - step));

export class Walker {
  x = 0;
  z = 0;
  heading = 0;
  speed = 0;
  private spin = 0;

  constructor(readonly maxSpeed: number) {}

  place(x: number, z: number, heading: number): void {
    this.x = x;
    this.z = z;
    this.heading = heading;
    this.speed = this.spin = 0;
  }

  /**
   * `want` aponta para onde ir (null = parar). Anda sempre para a frente, nunca de lado.
   * Com `walk` falso, só gira no lugar até olhar para `want`.
   */
  update(dt: number, want: Direction | null, walk = true): void {
    const error = want ? wrapAngle(Math.atan2(want.x, want.z) - this.heading) : 0;
    // Freia o giro antes de chegar, para não passar do ponto.
    const top = Math.min(walk ? 3.4 : 2.8, Math.sqrt(2 * 16 * Math.abs(error)) * 0.8);
    this.spin = approach(this.spin, Math.sign(error) * top, 26 * dt);
    if (Math.abs(error) < 0.004 && Math.abs(this.spin) < 0.4) this.spin = 0;
    const turn = this.spin * dt;
    this.heading = wrapAngle(this.heading + (Math.abs(turn) > Math.abs(error) && want ? error : turn));
    // Virado para outro lado, primeiro gira quase no lugar; só depois embala.
    const go = want && walk ? this.maxSpeed * Math.max(0, Math.cos(Math.min(Math.PI / 2, Math.abs(error) * 1.4))) : 0;
    this.speed = approach(this.speed, go, (go > this.speed ? 3.2 : 4) * dt);
    this.x += Math.sin(this.heading) * this.speed * dt;
    this.z += Math.cos(this.heading) * this.speed * dt;
  }
}

export interface RouteStep { seconds: number; want: Direction | null; walk?: boolean }

/** Percurso de demonstração: arranca, faz curva, para, gira no lugar e passa por trás da pedra. */
export const ROUTE: readonly RouteStep[] = [
  { seconds: 0.8, want: null },
  { seconds: 1.6, want: { x: 0, z: 1 } },
  { seconds: 2.2, want: { x: 1, z: 0 } },
  { seconds: 1.2, want: null },
  { seconds: 1.3, want: { x: -1, z: -0.3 }, walk: false },
  { seconds: 1.2, want: { x: 0.3, z: -1 }, walk: false },
  { seconds: 2.6, want: { x: 0.5, z: -1 } },
  { seconds: 2.4, want: { x: -1, z: -0.35 } },
  { seconds: 1.2, want: null },
];
export const ROUTE_SECONDS = ROUTE.reduce((sum, s) => sum + s.seconds, 0);

export function routeAt(t: number): RouteStep {
  for (const s of ROUTE) { if (t < s.seconds) return s; t -= s.seconds; }
  return ROUTE[ROUTE.length - 1]!;
}
