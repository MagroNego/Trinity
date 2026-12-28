/** Teclado, mouse e controle. No jogo viram ações; num menu, passos. As teclas são as que o jogador escolheu. */
import type { Orders } from '../rules';
import { type Action, type Fighting, PAD, type Quick, type Settings } from './settings';

export type Step = 'cima' | 'baixo' | 'esquerda' | 'direita' | 'sim' | 'volta' | 'pausa';
const PAD_MENU: Record<number, Step> = { 0: 'sim', 1: 'volta', 9: 'pausa', 12: 'cima', 13: 'baixo', 14: 'esquerda', 15: 'direita' };
const DEAD = 0.28;

/** Tocada por menos de `tap` segundos, a tecla de combinar é investida; segurada andando, a investida sai em `hold`. */
const LEAN = { tap: 0.25, hold: 0.12 } as const;

export class Input {
  /** Um menu está aberto: as teclas viram passos. */
  menu = true;
  onStep: (step: Step) => void = () => {};
  onPause: () => void = () => {};
  onBag: () => void = () => {};
  /** Abre e fecha o painel da lanterna. */
  onLantern: () => void = () => {};
  /** Com um menu aberto, quem quiser vê a tecla, ou o botão do controle, antes: se a usar, ela não vira passo. */
  onRaw: (code: string) => boolean = () => false;
  onButton: (button: number) => boolean = () => false;
  /** Abre e fecha o mapa. */
  onMap: () => void = () => {};
  /** Abre e fecha o diário. */
  onDiary: () => void = () => {};
  onSkills: () => void = () => {};
  /** Põe e tira o capuz. */
  onHood: () => void = () => {};
  /** A roda do mouse com a tecla da câmera apertada, ou o direcional: dentes para perto (positivos) ou para longe. */
  onZoom: (notches: number) => void = () => {};
  /** Avisa qual foi o último aparelho usado, para as dicas de botão. */
  onDevice: (pad: boolean) => void = () => {};
  private readonly held = new Set<Action>();
  private readonly pressed = new Set<Action>();
  /** As que desceram com a tecla de combinar apertada: vale a hora do toque, mesmo que ela já tenha subido quando o quadro chega. */
  private readonly joined = new Set<Action>();
  /** A tecla de combinar, sozinha, é a investida. Há quanto tempo desceu, se já serviu para alguma coisa, e se um toque pede a investida. */
  private readonly lean = { t: 0, spent: true, tap: false };
  private capture: ((code: string | null) => void) | null = null;
  private buttons: boolean[] = [];
  private stick = { x: 0, y: 0, dir: '' as Step | '', wait: 0 };
  private pad = false;
  /** Onde o cursor está, de 0 a 1 na tela, e se é ele que mira: quem ataca pelo teclado mira para onde anda. */
  private readonly mouse = { x: 0.5, y: 0.5, aims: false };
  /** A alavanca direita do controle. */
  private readonly right = { x: 0, y: 0 };

  constructor(private readonly settings: Settings, target: EventTarget = window) {
    const on = (type: string, f: (e: never) => void) => target.addEventListener(type, f as EventListener);
    on('blur', () => { this.held.clear(); this.pressed.clear(); Object.assign(this.lean, { spent: true, tap: false }); });
    on('keydown', (e: KeyboardEvent) => {
      if (this.capture) { e.preventDefault(); if (!e.repeat) this.finish(e.code === 'Escape' ? null : e.code); return; }
      if (e.ctrlKey || e.metaKey) return;
      this.device(false);
      if (this.menu) {
        if (this.onRaw(e.code)) { e.preventDefault(); return; }
        if (this.actionOf(e.code) === 'equipamento') { e.preventDefault(); if (!e.repeat) this.onBag(); return; }
        if (this.actionOf(e.code) === 'lanterna') { e.preventDefault(); if (!e.repeat) this.onLantern(); return; }
        if (this.actionOf(e.code) === 'diario') { e.preventDefault(); if (!e.repeat) this.onDiary(); return; }
        if (this.actionOf(e.code) === 'skills') { e.preventDefault(); if (!e.repeat) this.onSkills(); return; }
        if (this.actionOf(e.code) === 'mapa') { e.preventDefault(); if (!e.repeat) this.onMap(); return; }
        const step = this.menuKey(e.code);
        if (step) { e.preventDefault(); if (!e.repeat || /^(cima|baixo|esquerda|direita)$/.test(step)) this.onStep(step); }
        return;
      }
      const a = this.actionOf(e.code);
      if (!a) return;
      e.preventDefault();
      if (a === 'ataque') this.mouse.aims = false;
      if (!e.repeat) this.down(a);
    });
    on('keyup', (e: KeyboardEvent) => { const a = this.actionOf(e.code); if (a) this.up(a); });
    on('mousemove', (e: MouseEvent) => {
      // O navegador também avisa quando a página muda sob um cursor parado; só conta se ele saiu do lugar.
      const x = e.clientX / innerWidth, y = e.clientY / innerHeight, moved = x !== this.mouse.x || y !== this.mouse.y;
      Object.assign(this.mouse, { x, y });
      if (moved) { this.mouse.aims = true; this.device(false); }
    });
    // O clique que fecha um menu é do menu: sem isto, escolher "Até logo" também atacaria, e ao lado de alguém atacar é puxar conversa.
    let menus = false;
    target.addEventListener('mousedown', () => { menus = this.menu; }, { capture: true });
    on('mousedown', (e: MouseEvent) => {
      if (menus && !this.menu) return;
      if (this.capture) { e.preventDefault(); e.stopPropagation(); this.finish(`Mouse${e.button}`); return; }
      // Num menu, o botão direito volta.
      if (this.menu) { if (e.button === 2) this.onStep('volta'); return; }
      // O botão do meio ligaria a rolagem automática do navegador.
      if (e.button === 1) e.preventDefault();
      const a = this.actionOf(`Mouse${e.button}`);
      Object.assign(this.mouse, { x: e.clientX / innerWidth, y: e.clientY / innerHeight, aims: true });
      if (a) this.down(a);
    });
    // Sem `passive: false` o navegador não deixaria impedir a rolagem da página.
    target.addEventListener('wheel', (event) => {
      const e = event as WheelEvent;
      if (this.menu || !this.held.has('camera')) return;
      e.preventDefault();
      // A roda anda em dentes de cem pixels, ou de três linhas; o touchpad, em pedaços bem menores.
      this.onZoom(Math.max(-3, Math.min(3, -e.deltaY / (e.deltaMode === 1 ? 3 : 100))));
    }, { passive: false });
    on('mouseup', (e: MouseEvent) => { const a = this.actionOf(`Mouse${e.button}`); if (a) this.up(a); });
    on('contextmenu', (e: Event) => e.preventDefault());
  }

  private actionOf(code: string): Action | undefined { return (Object.keys(this.settings.keys) as Action[]).find((a) => this.settings.keys[a].includes(code)); }
  private menuKey(code: string): Step | null {
    if (code === 'Enter' || code === 'Space' || code === 'NumpadEnter') return 'sim';
    if (code === 'Escape' || code === 'Backspace') return 'volta';
    const a = this.actionOf(code);
    return a === 'cima' || a === 'baixo' || a === 'esquerda' || a === 'direita' ? a : ({ ArrowUp: 'cima', ArrowDown: 'baixo', ArrowLeft: 'esquerda', ArrowRight: 'direita' } as Record<string, Step>)[code] ?? null;
  }
  private down(a: Action): void { if (a === 'pausa') this.onPause(); else if (a === 'equipamento') this.onBag(); else if (a === 'mapa') this.onMap(); else if (a === 'lanterna') this.onLantern(); else if (a === 'diario') this.onDiary(); else if (a === 'skills') this.onSkills(); else if (a === 'capuz') this.onHood(); else {
      if (a === 'combinar') Object.assign(this.lean, { t: 0, spent: false, tap: false }); else if (a in PAD) this.lean.spent = true;
      this.held.add(a); this.pressed.add(a); if (this.held.has('combinar')) this.joined.add(a); else this.joined.delete(a); } }
  private up(a: Action): void {
    this.held.delete(a);
    if (a === 'combinar' && !this.lean.spent && this.lean.t < LEAN.tap) this.lean.tap = true;
    if (a === 'combinar') this.lean.spent = true;
  }
  private device(pad: boolean): void { if (pad !== this.pad) { this.pad = pad; this.onDevice(pad); } }
  private finish(code: string | null): void { const f = this.capture!; this.capture = null; f(code); }

  /** Espera a próxima tecla ou botão do mouse. Esc desiste. */
  next(): Promise<string | null> { return new Promise((done) => { this.capture = done; }); }
  /** Solta tudo: ao abrir ou fechar um menu, nenhuma tecla continua valendo do outro lado. */
  release(): void { this.held.clear(); this.pressed.clear(); this.joined.clear(); this.stick.dir = ''; Object.assign(this.lean, { spent: true, tap: false }); }

  /** Uma vez por quadro: o controle não avisa, é preciso perguntar. */
  poll(dt: number): void {
    this.lean.t += dt;
    const pad = navigator.getGamepads?.().find((p) => p?.connected);
    if (!pad) { this.stick.x = this.stick.y = this.right.x = this.right.y = 0; this.buttons = []; return; }
    const now = pad.buttons.map((b) => b.pressed || b.value > 0.5), x = pad.axes[0] ?? 0, y = pad.axes[1] ?? 0, far = Math.hypot(x, y), k = far < DEAD ? 0 : Math.min(1, (far - DEAD) / (0.92 - DEAD)) / far;
    this.stick.x = x * k;
    this.stick.y = -y * k;
    const rx = pad.axes[2] ?? 0, ry = pad.axes[3] ?? 0, aims = Math.hypot(rx, ry) > 0.35;
    Object.assign(this.right, aims ? { x: rx, y: -ry } : { x: 0, y: 0 });
    if (k > 0 || aims || now.some(Boolean)) { this.device(true); this.mouse.aims = false; }
    now.forEach((on, i) => {
      if (!on || this.buttons[i] || this.capture) return;
      const step = PAD_MENU[i];
      if (this.menu) { if (!this.onButton(i) && step) this.onStep(step); return; }
      if (step === 'pausa') this.onPause();
      if (i === PAD.equipamento[0]) { this.onBag(); return; }
      if (i === PAD.mapa[0]) { this.onMap(); return; }
      if (i === PAD.lanterna[0]) { this.onLantern(); return; }
      if ((step === 'esquerda' || step === 'direita') && now[PAD.combinar[0]]) { this.pressed.add(step === 'esquerda' ? 'rapida1' : 'rapida2' satisfies Quick); this.lean.spent = true; return; }
      if (step === 'baixo' && now[PAD.combinar[0]]) { this.onHood(); this.lean.spent = true; return; }
      if (step === 'esquerda' || step === 'direita') { this.onZoom(step === 'direita' ? 1.5 : -1.5); return; }
      for (const a of Object.keys(PAD) as Fighting[]) if (PAD[a][0] === i) { this.pressed.add(a); if (now[PAD.combinar[0]]) this.joined.add(a); else this.joined.delete(a); }
    });
    this.buttons = now;
    if (!this.menu) return;
    // No menu a alavanca anda um passo e, segurada, repete.
    const dir: Step | '' = Math.abs(this.stick.y) > 0.6 ? (this.stick.y > 0 ? 'cima' : 'baixo') : Math.abs(this.stick.x) > 0.6 ? (this.stick.x > 0 ? 'direita' : 'esquerda') : '';
    this.stick.wait -= dt;
    if (dir && (dir !== this.stick.dir || this.stick.wait <= 0)) { this.stick.wait = dir === this.stick.dir ? 0.13 : 0.4; this.onStep(dir); }
    this.stick.dir = dir;
  }

  /** As ordens deste quadro. `ground` leva uma direção da tela para o chão; `under` diz o que está sob o cursor, a partir do herói. */
  orders(ground: (x: number, y: number) => { x: number; z: number }, under: (x: number, y: number) => { x: number; z: number }): Orders {
    const has = (a: Action) => (this.held.has(a) ? 1 : 0);
    let x = has('direita') - has('esquerda') + this.stick.x, y = has('cima') - has('baixo') + this.stick.y;
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    const d = ground(x, y), o: Orders = { x: d.x, z: d.z }, p = this.pressed;
    if (this.mouse.aims) o.look = under(this.mouse.x, this.mouse.y);
    else if (this.right.x || this.right.y) { const r = ground(this.right.x, this.right.y); o.look = { x: r.x * 6, z: r.z * 6 }; }
    // Com a tecla de combinar apertada, o ataque, o chute, a colheita e o aparo são outras skills.
    const both = (a: Action) => this.joined.has(a);
    o.guard = (this.held.has('aparar') || !!this.buttons[PAD.aparar[0]]) && !both('aparar');
    if (p.has('marca')) o.skill = 'marca';
    if (p.has('condensacao')) o.skill = 'condensacao';
    if (p.has('chute')) o.skill = both('chute') ? 'preamar' : 'chute';
    if (p.has('colheita')) o.skill = both('colheita') ? 'caca' : 'colheita';
    if (p.has('ataque')) { if (both('ataque')) o.skill = 'encalco'; else o.attack = true; }
    const { lean } = this;
    // Segurada enquanto ele anda, ela não espera mais por outra tecla.
    if (!lean.spent && lean.t >= LEAN.hold && l > 0) { lean.spent = true; lean.tap = true; }
    if (p.has('investida') || lean.tap) o.dash = true;
    lean.tap = false;
    o.brace = !lean.spent && lean.t < LEAN.tap;
    // Segurada, a tecla da investida corre: a de combinar também, porque é a que já está sob o dedo.
    o.run = this.held.has('combinar') || this.held.has('investida') || !!this.buttons[PAD.combinar[0]] || !!this.buttons[PAD.investida[0]];
    if (p.has('aparar')) { if (both('aparar')) o.skill = 'vazante'; else o.parry = true; }
    if (p.has('frasco')) o.drink = true;
    if (p.has('rapida1')) o.use = 0; else if (p.has('rapida2')) o.use = 1;
    if (p.has('falar')) o.talk = true;
    if (p.has('coletar')) o.gather = true;
    p.clear();
    return o;
  }
}
