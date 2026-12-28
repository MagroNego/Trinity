/** O contador de quadros: quantos chegaram à tela no último meio segundo e, se houver, quantos deles foram gerados. */
export class Meter {
  private readonly root = document.createElement('div');
  private real = 0;
  private made = 0;
  private since = 0;

  constructor(parent: HTMLElement) { this.root.className = 'fps'; this.root.hidden = true; parent.append(this.root); }
  show(on: boolean): void { this.root.hidden = !on; }
  /** Um quadro foi à tela em `now` milissegundos. */
  count(now: number, made = false): void {
    if (made) this.made++; else this.real++;
    const time = (now - this.since) / 1000;
    if (time < 0.5) return;
    const rate = (n: number) => Math.round(n / time);
    // Depois de uma aba parada a conta não vale nada: recomeça.
    if (time < 2 && !this.root.hidden) this.root.textContent = this.made ? `${rate(this.real + this.made)} FPS\n${rate(this.real)} + ${rate(this.made)} gerados` : `${rate(this.real)} FPS`;
    this.real = this.made = 0;
    this.since = now;
  }
}
