/**
 * Construções montadas com módulos: parede com vãos, telhado, porta, janela, chaminé e enxaimel. Tudo por
 * código, sem modelo de terceiros. As medidas estão em metros; o personagem tem cerca de 1,75.
 */
import { BufferAttribute, BufferGeometry, Group, Mesh, MeshBasicMaterial, PointLight, Vector3 } from 'three';
import type { AsciiMaterialDef } from 'glifo3d';

/** Materiais usados pelas malhas deste arquivo; o nome da malha é o nome do material. */
export const BUILDING_MATERIALS: Record<string, AsciiMaterialDef> = {
  alvenaria: { glyphs: '8%&#0S$963oxs=+:;.', color: '#9b9a94', ink: [0.24, 0.95], gamma: 1.2, variety: 1, contour: 1.1, crease: 0.5, pattern: { kind: 'stones', size: [0.42, 0.24], strength: 0.95, relief: 0.7, tint: '#8b7b68' } },
  reboco: { glyphs: '.,:;~=+cosaS$', color: '#d6c5a2', ink: [0.28, 0.95], gamma: 1.25, variety: 0.7, contour: 1.1, crease: 0, detail: { size: [0.7, 0.45, 0.7], strength: 0.3 } },
  chamine: { glyphs: '8%&#0S$963oxs=+:;.', color: '#a39c92', ink: [0.24, 0.95], gamma: 1.2, variety: 1, contour: 1.1, crease: 0.9, pattern: { kind: 'stones', size: [0.36, 0.22], strength: 0.95, relief: 0.7, tint: '#8b6f5c' } },
  viga: { glyphs: 'HMWN#I][!i:', color: '#74492c', ink: [0.3, 0.8], variety: 0.5, contour: 0, crease: 0, detail: { size: [0.16, 0.16, 0.16], strength: 0.4 } },
  tabua: { glyphs: 'HMN#%8I][}{!i:;', color: '#8f6540', ink: [0.24, 0.9], gamma: 1.15, variety: 1, contour: 0, crease: 0, pattern: { kind: 'planks', size: [0.2, 1.7], strength: 0.95, relief: 0.4, tint: '#6d5846' } },
  telha: { glyphs: '#%&8UuOo0nmC=+:;.', color: '#a5553c', ink: [0.24, 0.95], gamma: 1.2, variety: 1, contour: 1.2, crease: 0.9, pattern: { kind: 'tiles', size: [0.3, 0.27], strength: 0.95, relief: 0.6, tint: '#7c4f48' } },
  ferragem: { glyphs: '#%8X=+:', color: '#6f7580', ink: [0.35, 1], variety: 0.3, contour: 0 },
  // De noite a janela acende; de dia o vidro só reflete o céu.
  'janela-acesa': { glyphs: '@#8%&0', color: '#ffbf5e', core: '#ffefb4', ink: [0.85, 1], variety: 0.4, contour: 0, crease: 0, glow: 2.4 },
  'janela-apagada': { glyphs: '.:;=+x', color: '#5f7f96', ink: [0.25, 0.75], variety: 0.4, contour: 0, crease: 0 },
  escuro: { glyphs: ' .:', color: '#2b2420', ink: [0.1, 0.4], contour: 0, crease: 0 },
};

/** Junta faces planas por material. Cada face tem a sua normal, então as quinas viram dobras limpas. */
class Kit {
  private readonly faces = new Map<string, { position: number[]; normal: number[] }>();

  /** Polígono convexo, visto de fora no sentido anti-horário. */
  face(material: string, points: readonly Vector3[]): void {
    let f = this.faces.get(material);
    if (!f) this.faces.set(material, (f = { position: [], normal: [] }));
    const n = points[1]!.clone().sub(points[0]!).cross(points[2]!.clone().sub(points[0]!)).normalize();
    for (let i = 1; i + 1 < points.length; i++) for (const p of [points[0]!, points[i]!, points[i + 1]!]) {
      f.position.push(p.x, p.y, p.z);
      f.normal.push(n.x, n.y, n.z);
    }
  }

  /** Sólido entre dois polígonos de mesmos lados: `from` e `to`, este no sentido anti-horário visto de fora. */
  prism(material: string, from: readonly Vector3[], to: readonly Vector3[]): void {
    this.face(material, to);
    this.face(material, [...from].reverse());
    from.forEach((a, i) => {
      const j = (i + 1) % from.length;
      this.face(material, [a, from[j]!, to[j]!, to[i]!]);
    });
  }

  box(material: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
    const at = (z: number) => [new Vector3(x0, y0, z), new Vector3(x1, y0, z), new Vector3(x1, y1, z), new Vector3(x0, y1, z)];
    this.prism(material, at(z0), at(z1));
  }

  /** Viga de seção `wide` x `deep` entre dois pontos do plano `z`, saliente dele em `deep`. */
  beam(material: string, ax: number, ay: number, bx: number, by: number, z: number, wide = 0.15, deep = 0.06): void {
    const l = Math.hypot(bx - ax, by - ay), px = (-(by - ay) / l) * wide / 2, py = ((bx - ax) / l) * wide / 2;
    const at = (w: number) => [new Vector3(ax - px, ay - py, w), new Vector3(bx - px, by - py, w), new Vector3(bx + px, by + py, w), new Vector3(ax + px, ay + py, w)];
    this.prism(material, at(z), at(z + deep));
  }

  /** Gira em volta do eixo y e desloca tudo que `draw` desenhar. */
  within(turn: number, x: number, z: number, draw: (k: Kit) => void): void {
    const part = new Kit(), c = Math.cos(turn), s = Math.sin(turn);
    draw(part);
    for (const [material, f] of part.faces) {
      let mine = this.faces.get(material);
      if (!mine) this.faces.set(material, (mine = { position: [], normal: [] }));
      for (let i = 0; i < f.position.length; i += 3) {
        const [px, py, pz] = f.position.slice(i, i + 3) as [number, number, number], [nx, ny, nz] = f.normal.slice(i, i + 3) as [number, number, number];
        mine.position.push(px * c + pz * s + x, py, -px * s + pz * c + z);
        mine.normal.push(nx * c + nz * s, ny, -nx * s + nz * c);
      }
    }
  }

  build(): Mesh[] {
    return [...this.faces].map(([name, f]) => {
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(f.position), 3));
      g.setAttribute('normal', new BufferAttribute(new Float32Array(f.normal), 3));
      return new Mesh(g, Object.assign(new MeshBasicMaterial(), { name }));
    });
  }
}

export interface Opening { kind: 'door' | 'window'; /** Centro, ao longo da parede. */ x: number; width: number; bottom: number; height: number }

/** Quanto as paredes têm de espessura: é a profundidade que se vê nos vãos. */
const THICK = 0.22;

/**
 * Parede de frente para +z, com a face de fora em z = 0 e o pé em y = 0. `top` dá a altura em cada x, então
 * serve para parede reta e para empena.
 */
function wall(k: Kit, material: string, x0: number, x1: number, y0: number, top: readonly (readonly [number, number])[], openings: readonly Opening[]): void {
  const height = (x: number) => {
    const i = Math.max(1, top.findIndex(([tx]) => tx >= x - 1e-9)), [ax, ay] = top[i - 1]!, [bx, by] = top[i]!;
    return ay + ((by - ay) * (x - ax)) / (bx - ax);
  };
  const cuts = [...new Set([x0, x1, ...top.map(([x]) => x), ...openings.flatMap((o) => [o.x - o.width / 2, o.x + o.width / 2])])].filter((x) => x >= x0 && x <= x1).sort((a, b) => a - b);
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i]!, b = cuts[i + 1]!, mid = (a + b) / 2, hole = openings.find((o) => Math.abs(o.x - mid) < o.width / 2);
    const slab = (low: number, ha: number, hb: number) => {
      if (Math.max(ha, hb) - low > 1e-4) k.face(material, [new Vector3(a, low, 0), new Vector3(b, low, 0), new Vector3(b, hb, 0), new Vector3(a, ha, 0)]);
    };
    if (!hole) slab(y0, height(a), height(b));
    else {
      if (hole.bottom > y0) slab(y0, hole.bottom, hole.bottom);
      slab(hole.bottom + hole.height, height(a), height(b));
    }
  }
  // O lado de dentro de cada vão: é ele que dá profundidade.
  for (const o of openings) {
    const l = o.x - o.width / 2, r = o.x + o.width / 2, low = Math.max(o.bottom, y0), high = o.bottom + o.height, z = -THICK;
    const v = (x: number, y: number, d: number) => new Vector3(x, y, d);
    k.face(material, [v(l, low, 0), v(l, low, z), v(l, high, z), v(l, high, 0)].reverse());
    k.face(material, [v(r, low, 0), v(r, low, z), v(r, high, z), v(r, high, 0)]);
    k.face(material, [v(l, high, 0), v(l, high, z), v(r, high, z), v(r, high, 0)].reverse());
    k.face(material, [v(l, low, 0), v(l, low, z), v(r, low, z), v(r, low, 0)]);
  }
}

/** Porta de tábuas recuada no vão, com batente, ferragens e soleira de pedra. */
function door(k: Kit, o: Opening): void {
  const l = o.x - o.width / 2, r = o.x + o.width / 2, top = o.bottom + o.height, back = -THICK * 0.8;
  k.box('tabua', l, o.bottom, back - 0.05, r, top, back);
  for (const y of [0.24, 0.76]) k.box('ferragem', l + 0.04, o.bottom + o.height * y - 0.035, back, l + o.width * 0.68, o.bottom + o.height * y + 0.035, back + 0.03);
  k.box('ferragem', r - 0.18, o.bottom + o.height * 0.46, back, r - 0.09, o.bottom + o.height * 0.46 + 0.09, back + 0.06);
  k.box('viga', l - 0.13, o.bottom, -0.02, l, top + 0.02, 0.07);
  k.box('viga', r, o.bottom, -0.02, r + 0.13, top + 0.02, 0.07);
  k.box('viga', l - 0.2, top, -0.02, r + 0.2, top + 0.17, 0.1);
  k.box('alvenaria', l - 0.22, 0, 0, r + 0.22, o.bottom, 0.34);
}

/** Janela recuada, com cruzeta, peitoril e, com `shutters`, folhas abertas para fora. */
function window_(k: Kit, o: Opening, shutters: boolean): void {
  const l = o.x - o.width / 2, r = o.x + o.width / 2, top = o.bottom + o.height, back = -THICK * 0.62;
  // As duas versões do vidro ficam no mesmo lugar; o jogo mostra uma.
  k.face('janela-acesa', [new Vector3(l, o.bottom, back), new Vector3(r, o.bottom, back), new Vector3(r, top, back), new Vector3(l, top, back)]);
  k.face('janela-apagada', [new Vector3(l, o.bottom, back), new Vector3(r, o.bottom, back), new Vector3(r, top, back), new Vector3(l, top, back)]);
  k.box('viga', o.x - 0.035, o.bottom, back, o.x + 0.035, top, back + 0.05);
  k.box('viga', l, o.bottom + o.height * 0.5 - 0.035, back, r, o.bottom + o.height * 0.5 + 0.035, back + 0.05);
  k.box('viga', l - 0.1, o.bottom - 0.11, -0.02, r + 0.1, o.bottom, 0.13);
  k.box('viga', l - 0.09, top, -0.02, r + 0.09, top + 0.11, 0.08);
  if (!shutters) return;
  const w = o.width / 2;
  k.box('tabua', l - w - 0.02, o.bottom, 0.02, l - 0.02, top, 0.075);
  k.box('tabua', r + 0.02, o.bottom, 0.02, r + w + 0.02, top, 0.075);
}

export interface HouseOptions {
  /** Frente (x) e fundo (z). */
  width?: number;
  length?: number;
  /** Altura da parede e do telhado acima dela. */
  walls?: number;
  roof?: number;
  /** Altura da base de pedra. */
  base?: number;
  /** Parede acima da base: `reboco` com enxaimel ou `tabua`. */
  skin?: 'reboco' | 'tabua';
  /** Vãos da empena da frente e do lado direito. */
  front?: readonly Opening[];
  side?: readonly Opening[];
  chimney?: boolean;
  shutters?: boolean;
}

export interface House {
  object: Group;
  /** Luz de dentro, que sai pela porta e pelas janelas. */
  light: PointLight;
  /** Acende ou apaga janelas e luz. */
  set(on: boolean): void;
}

/** Casa de duas águas, com a empena de frente para +z. A origem é o meio da frente, no chão. */
export function house(options: HouseOptions = {}): House {
  const {
    width = 3.3, length = 3.4, walls = 2.4, roof = 1.6, base = 0.55, skin = 'reboco', chimney = true, shutters = true,
    front = [{ kind: 'door', x: -0.55, width: 0.86, bottom: 0.14, height: 1.78 }, { kind: 'window', x: 0.86, width: 0.62, bottom: 0.98, height: 0.74 }],
    side = [{ kind: 'window', x: 0.75, width: 0.7, bottom: 0.98, height: 0.74 }, { kind: 'window', x: -0.8, width: 0.7, bottom: 0.98, height: 0.74 }],
  } = options;
  const k = new Kit(), w = width / 2, ridge = walls + roof, framed = skin === 'reboco';
  const fill = (kit: Kit, openings: readonly Opening[]) => { for (const o of openings) if (o.kind === 'door') door(kit, o); else window_(kit, o, shutters); };
  const cutLow = (openings: readonly Opening[]) => openings.filter((o) => o.bottom < base).map((o) => ({ ...o, height: base - o.bottom }));
  const cutHigh = (openings: readonly Opening[]) => openings.map((o) => (o.bottom < base ? { ...o, height: o.height - (base - o.bottom), bottom: base } : o));

  // Empena da frente: base de pedra saliente, parede e enxaimel por cima.
  const gable = [[-w, walls], [0, ridge], [w, walls]] as const;
  wall(k, skin, -w, w, base, gable, cutHigh(front));
  k.within(0, 0, 0.07, (b) => wall(b, 'alvenaria', -w - 0.07, w + 0.07, 0, [[-w - 0.07, base], [w + 0.07, base]], cutLow(front)));
  fill(k, front);
  if (framed) {
    for (const s of [-1, 1]) {
      k.beam('viga', s * (w - 0.07), base, s * (w - 0.07), walls + 0.05, 0, 0.14);
      // Mãos-francesas: o triângulo que dá a cara do enxaimel.
      k.beam('viga', s * w * 0.55, walls + 0.04, s * 0.02, walls + roof * 0.56, 0, 0.11);
    }
    k.beam('viga', -w, walls, w, walls, 0, 0.17, 0.09);
    k.beam('viga', 0, walls, 0, ridge - 0.1, 0, 0.13);
  } else for (const s of [-1, 1]) k.beam('viga', s * (w - 0.06), base, s * (w - 0.06), walls, 0, 0.13);

  // Lateral direita, a que a câmera vê. Girada: o x dela corre para o fundo da casa.
  k.within(Math.PI / 2, w, -length / 2, (b) => {
    const l = length / 2;
    wall(b, skin, -l, l, base, [[-l, walls], [l, walls]], cutHigh(side));
    b.within(0, 0, 0.07, (f) => wall(f, 'alvenaria', -l - 0.07, l, 0, [[-l - 0.07, base], [l, base]], cutLow(side)));
    fill(b, side);
    if (framed) for (const x of [-l + 0.07, 0, l - 0.07]) b.beam('viga', x, base, x, walls, 0, 0.13);
  });
  // Os lados que a câmera nunca vê ainda precisam tapar a luz.
  const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
  k.face(skin, [v(-w, 0, -length), v(-w, 0, 0), v(-w, walls, 0), v(-w, walls, -length)]);
  k.face(skin, [v(w, 0, -length), v(-w, 0, -length), v(-w, walls, -length), v(0, ridge, -length), v(w, walls, -length)]);
  // Um miolo escuro: sem ele, dava para ver o chão por trás da porta e das janelas.
  k.box('escuro', -w + THICK * 1.6, 0.02, -length + 0.1, w - THICK * 1.6, walls, -THICK * 1.6);

  // Telhado: duas águas grossas, com beiral na frente, atrás e dos lados.
  const over = 0.27, eave = 0.34, thick = 0.12, drop = (roof / w) * over;
  for (const s of [-1, 1]) {
    const slope = (y: number) => {
      const a = [v(0, ridge + y, eave), v(s * (w + over), walls - drop + y, eave), v(s * (w + over), walls - drop + y, -length - eave), v(0, ridge + y, -length - eave)];
      return s > 0 ? a : a.reverse();
    };
    k.prism('telha', slope(0.02), slope(0.02 + thick * 1.25));
    // Testeira: a tábua que fecha a borda da frente do telhado.
    k.beam('viga', s * (w + over + 0.02), walls - drop + 0.05, 0, ridge + 0.07, eave, 0.2, 0.05);
  }
  k.box('telha', -0.13, ridge + 0.08, -length - eave - 0.02, 0.13, ridge + 0.24, eave + 0.03);
  // Pontas dos caibros, na sombra do beiral.
  for (let z = -0.25; z > -length; z -= 0.55) k.box('viga', w, walls - drop - 0.04, z - 0.05, w + over - 0.04, walls - drop + 0.09, z + 0.05);

  if (chimney) {
    const x = w * 0.42, z = -length * 0.68, r = 0.25, foot = walls + roof * 0.4;
    k.box('chamine', x - r, foot, z - r, x + r, ridge + 0.42, z + r);
    k.box('chamine', x - r - 0.07, ridge + 0.42, z - r - 0.07, x + r + 0.07, ridge + 0.56, z + r + 0.07);
    k.box('escuro', x - r * 0.6, ridge + 0.56, z - r * 0.6, x + r * 0.6, ridge + 0.58, z + r * 0.6);
  }

  const object = new Group().add(...k.build()), panes = (name: string) => object.children.filter((m) => ((m as Mesh).material as MeshBasicMaterial).name === name);
  const lit = panes('janela-acesa'), dark = panes('janela-apagada');
  const light = new PointLight('#ffa552', 1.5, 4.6, 1.1);
  // Do lado de fora, na altura da janela: o miolo da casa é fechado.
  const first = front.find((o) => o.kind === 'window') ?? front[0];
  light.position.set(first?.x ?? 0, first ? first.bottom + first.height * 0.6 : 1.2, 0.75);
  object.add(light);
  const set = (on: boolean) => {
    light.visible = on;
    for (const m of lit) m.visible = on;
    for (const m of dark) m.visible = !on;
  };
  set(true);
  return { object, light, set };
}

/** Cerca de estacas e duas travessas ao longo de pontos do chão (x, z). As estacas variam de altura e de prumo. */
export function fence(points: readonly (readonly [number, number])[], height = 0.72): Group {
  const k = new Kit();
  let n = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    const [ax, az] = points[i]!, [bx, bz] = points[i + 1]!, long = Math.hypot(bx - ax, bz - az), count = Math.max(1, Math.round(long / 0.85));
    k.within(-Math.atan2(bz - az, bx - ax), ax, az, (f) => {
      const step = long / count, tall = (j: number) => height * (0.92 + 0.16 * (((n + j) * 0.618) % 1));
      for (let j = 0; j <= count; j++) {
        if (j === count && i + 2 < points.length) break; // a próxima parte começa com esta estaca
        const lean = (((n + j) * 0.377) % 1) * 0.08 - 0.04;
        f.prism('viga', [[-0.055, -0.055], [0.055, -0.055], [0.055, 0.055], [-0.055, 0.055]].map(([x, z]) => new Vector3(j * step + x!, 0, -z!)),
          [[-0.05, -0.05], [0.05, -0.05], [0.05, 0.05], [-0.05, 0.05]].map(([x, z]) => new Vector3(j * step + x! + lean, tall(j), -z!)));
      }
      for (const y of [0.4, 0.78]) for (let j = 0; j < count; j++) f.beam('viga', j * step, height * y * (0.97 + 0.06 * (((n + j) * 0.71) % 1)), (j + 1) * step, height * y * (0.97 + 0.06 * (((n + j + 1) * 0.71) % 1)), 0.03, 0.085, 0.05);
      n += count;
    });
  }
  return new Group().add(...k.build());
}

const nameOf = (mesh: Mesh, source: { name: string } = mesh.material as MeshBasicMaterial) => source.name;
/**
 * Paredes e o que há nelas vão para a grade fina; na do cenário, uma viga teria só uma célula e meia de
 * largura. Telhado e chaminé, grandes e lisos, ficam na do cenário.
 */
const LARGE = new Set(['telha', 'chamine', 'escuro']);
export const buildingLayer = (mesh: Mesh, source: { name: string }) => (LARGE.has(nameOf(mesh, source)) ? 'scenery' : 'detail');
/** Vidro aceso não faz sombra. */
export const buildingCastsShadow = (mesh: Mesh) => !nameOf(mesh).startsWith('janela');
