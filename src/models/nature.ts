/**
 * Árvores, pedras e arbustos feitos por código: sem arquivo e sem licença de terceiros.
 * A mesma semente dá sempre a mesma forma. Os detalhes têm pelo menos o tamanho de uma célula no
 * zoom do demo; menores que isso, sumiriam na escolha do glifo.
 */
import {
  BufferAttribute, BufferGeometry, CatmullRomCurve3, CircleGeometry, CylinderGeometry, Group, IcosahedronGeometry, MathUtils, Mesh, MeshBasicMaterial, Quaternion, Vector3,
} from 'three';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';

/** Materiais usados pelas malhas deste arquivo; o nome da malha é o nome do material. */
export const NATURE_MATERIALS: Record<string, AsciiMaterialDef> = {
  // Letra só onde a luz bate; na sombra fica o tom. Sem traço: quem dá a forma é a passagem do claro ao escuro.
  pedra: { glyphs: '.:~=+*oxs0%#8@', color: '#9ea3b0', ink: [0, 1.05], gamma: 1.15, variety: 1.2, fill: 0.3, shade: 1, contour: 0, crease: 0, pattern: { kind: 'cells', size: [0.3, 0.22], strength: 0.55, relief: 0.9, grain: 0.8, tint: '#83878f' } },
  tronco: { glyphs: '8%&#HMWN$E3IJ!][}{i:;', color: '#7d6a5b', ink: [0.26, 0.9], variety: 0.9, pattern: { kind: 'planks', size: [0.13, 0.55], strength: 0.9, relief: 0.5, tint: '#665c53' } },
  folha: { glyphs: '@&%8#S$oxc*v"~+^:;', color: '#7d9471', ink: [0.2, 0.92], variety: 1, crease: 0, inner: 0, pattern: { kind: 'cells', size: [0.36, 0.3], strength: 0.75, relief: 0.8, grain: 0.5, tint: '#969f75' } },
  pinheiro: { glyphs: '&%@8#$AMWXYVvy*+^:;', color: '#647e6f', ink: [0.2, 0.9], variety: 1, crease: 0, contour: 0.75, inner: 0, pattern: { kind: 'planks', size: [0.2, 0.42], strength: 0.42, relief: 0.4, grain: 0.35, tint: '#597470' } },
  arbusto: { glyphs: '@&%8#S$oxc*v"~+^:;', color: '#939e74', ink: [0.2, 0.92], variety: 1, crease: 0, inner: 0, pattern: { kind: 'cells', size: [0.2, 0.17], strength: 0.75, relief: 0.8, grain: 0.5, tint: '#a8a078' } },
  capim: { glyphs: 'WYVvy*+^:;,', color: '#a4aa82', ink: [0.3, 0.9], variety: 0.6, crease: 0 },
  junco: { glyphs: 'WYVvy*+^:;,', color: '#8ba07a', ink: [0.3, 0.9], variety: 0.6, crease: 0 },
  taboa: { glyphs: '#8%MH', color: '#8d705b', ink: [0.5, 0.95], variety: 0.4, contour: 0 },
  ninfeia: { glyphs: 'oOQCUucn', color: '#75926c', ink: [0.4, 0.9], fill: 0.55, variety: 0.8, contour: 0, crease: 0 },
  'flor-branca': { glyphs: '+*', color: '#e5e2e9', ink: [0.32, 0.95], variety: 1, contour: 0, crease: 0 },
  'flor-dagua': { glyphs: '+*', color: '#e5e2e9', ink: [0.5, 0.95], fill: 0.4, variety: 1, contour: 0, crease: 0 },
  'flor-amarela': { glyphs: '+*', color: '#dac691', ink: [0.32, 0.95], variety: 1, contour: 0, crease: 0 },
  'flor-roxa': { glyphs: '+*', color: '#a790c0', ink: [0.32, 0.95], variety: 1, contour: 0, crease: 0 },
  seixo: { glyphs: '.,:;coO0', color: '#a29b93', ink: [0.3, 0.95], variety: 1, contour: 0, crease: 0 },
  fruta: { glyphs: '@0o*', color: '#bc7a6e', ink: [0.7, 1], variety: 0, contour: 0 },
};

const UP = new Vector3(0, 1, 0);
const noise = new ImprovedNoise();

function random(seed: number) {
  let a = Math.imul(seed + 1, 0x9e3779b9);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** Junta triângulos soltos, com uma normal por vértice. */
class Builder {
  private readonly position: number[] = [];
  private readonly normal: number[] = [];
  push(p: Vector3, n: Vector3): void {
    this.position.push(p.x, p.y, p.z);
    this.normal.push(n.x, n.y, n.z);
  }
  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.position), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.normal), 3));
    return g;
  }
}

/** Vértices iguais viram um só: a GPU calcula cada um uma vez, e não uma por triângulo. */
const mesh = (material: string, parts: BufferGeometry[]) =>
  Object.assign(new Mesh(mergeVertices(mergeGeometries(parts)!), Object.assign(new MeshBasicMaterial(), { name: material })), { name: material });

/** Tubo que afina ao longo de uma curva: tronco, galhos e raízes. */
function limb(points: Vector3[], radii: number[], sides = 9, rings = 12): BufferGeometry {
  const curve = new CatmullRomCurve3(points), out = new Builder();
  const turn = new Quaternion(), tangent = new Vector3();
  const ring = Array.from({ length: rings + 1 }, (_, i) => {
    const t = i / rings, at = curve.getPoint(t), k = t * (radii.length - 1), j = Math.min(radii.length - 2, Math.floor(k));
    const r = radii[j]! + (radii[j + 1]! - radii[j]!) * (k - j);
    turn.setFromUnitVectors(UP, curve.getTangent(t, tangent));
    return Array.from({ length: sides + 1 }, (_, s) => {
      const a = (s / sides) * Math.PI * 2, n = new Vector3(Math.cos(a), 0, Math.sin(a)).applyQuaternion(turn);
      return { p: at.clone().addScaledVector(n, r), n };
    });
  });
  for (let i = 0; i < rings; i++) for (let s = 0; s < sides; s++) {
    const a = ring[i]![s]!, b = ring[i]![s + 1]!, c = ring[i + 1]![s]!, d = ring[i + 1]![s + 1]!;
    for (const v of [a, c, b, b, c, d]) out.push(v.p, v.n);
  }
  return out.build();
}

/** Tufo de folhas: bola amassada, com pontas do tamanho de uma ou duas células. */
function clump(at: Vector3, size: Vector3, heart: Vector3, seed: number, rough = 1, detail = 6): BufferGeometry {
  const g = new IcosahedronGeometry(1, detail);
  const p = g.getAttribute('position'), normal = g.getAttribute('normal');
  const d = new Vector3(), v = new Vector3(), n = new Vector3(), s = seed * 7.31;
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    const lump = noise.noise(d.x * 1.5 + s, d.y * 1.5, d.z * 1.5), tip = noise.noise(d.x * 4.3, d.y * 4.3 + s, d.z * 4.3);
    v.copy(d).multiply(size).multiplyScalar(1 + rough * (0.3 * lump + 0.28 * tip));
    // A luz mistura o tufo com a copa inteira: cada tufo aparece, e a árvore ainda lê como um volume só.
    n.copy(d).divide(size).normalize().addScaledVector(v.clone().add(at).sub(heart).normalize(), 0.55);
    n.x += 1.1 * noise.noise(d.x * 5 + s, d.y * 5, d.z * 5);
    n.y += 1.1 * noise.noise(d.x * 5, d.y * 5 + s, d.z * 5);
    n.normalize();
    p.setXYZ(i, v.x + at.x, v.y + at.y, v.z + at.z);
    normal.setXYZ(i, n.x, n.y, n.z);
  }
  g.deleteAttribute('uv');
  return g;
}

/** Árvore de copa larga. Malhas `tronco` e `folha`. `detail` menor serve para as que só aparecem de longe. */
export function tree(seed: number, height = 3.2, detail = 4): Group {
  const r = random(seed), h = height, wood: BufferGeometry[] = [], leaves: BufferGeometry[] = [];
  const lean = new Vector3((r() - 0.5) * 0.16 * h, 0, (r() - 0.5) * 0.16 * h);
  const fork = lean.clone().multiplyScalar(0.6).setY(h * 0.42), top = lean.clone().setY(h * 0.74);
  wood.push(limb([new Vector3(0, -0.05, 0), new Vector3(lean.x * 0.1, h * 0.16, lean.z * 0.1), fork, top], [0.062 * h, 0.042 * h, 0.034 * h, 0.014 * h]));
  const turn = r() * Math.PI * 2;
  for (let i = 0; i < 4; i++) {
    const a = turn + (i / 4) * Math.PI * 2 + r() * 0.6, out = new Vector3(Math.cos(a), 0, Math.sin(a));
    wood.push(limb([out.clone().multiplyScalar(0.02 * h).setY(h * 0.09), out.clone().multiplyScalar(0.07 * h).setY(h * 0.025), out.clone().multiplyScalar(0.13 * h).setY(-0.03)], [0.03 * h, 0.022 * h, 0.008 * h], 6, 6));
  }
  const heart = lean.clone().setY(h * 0.66);
  const add = (at: Vector3, size: number, flat = 0.78) => leaves.push(clump(at, new Vector3(size, size * flat, size), heart, seed + leaves.length * 3.7, 1, detail));
  add(top.clone().setY(h * 0.8), h * 0.2);
  for (let i = 0; i < 6; i++) {
    const a = turn + (i / 6) * Math.PI * 2 + (r() - 0.5) * 0.5, far = h * (0.2 + r() * 0.07);
    const at = heart.clone().add(new Vector3(Math.cos(a) * far, h * ((i % 2 ? 0.05 : -0.06) + (r() - 0.5) * 0.04), Math.sin(a) * far));
    add(at, h * (0.135 + r() * 0.04));
    if (i % 2 === 0) wood.push(limb([fork.clone().setY(h * 0.36), fork.clone().lerp(at, 0.5).setY(h * 0.47), at], [0.026 * h, 0.018 * h, 0.01 * h], 6, 8));
  }
  return new Group().add(mesh('tronco', wood), mesh('folha', leaves));
}

/** Pinheiro: saias de galhos, cada uma com a barra recortada. Malhas `tronco` e `pinheiro`. */
export function pine(seed: number, height = 3.6): Group {
  const r = random(seed), h = height, out = new Builder(), LAYERS = 4, SIDES = 36, RINGS = 5;
  const wood = limb([new Vector3(0, -0.05, 0), new Vector3(0, h * 0.3, 0), new Vector3(0, h * 0.8, 0)], [0.045 * h, 0.034 * h, 0.01 * h]);
  for (let k = 0; k < LAYERS; k++) {
    const t = k / (LAYERS - 1), rim = h * (0.28 - 0.17 * t), low = h * (0.2 + 0.56 * t), high = low + h * (0.3 - 0.08 * t);
    const teeth = 9 - k, twist = r() * Math.PI * 2, shift = new Vector3((r() - 0.5) * 0.02 * h, 0, (r() - 0.5) * 0.02 * h);
    const point = (u: number, s: number) => {
      const a = (s / SIDES) * Math.PI * 2, wave = Math.abs(((((a + twist) * teeth) / (Math.PI * 2)) % 1) * 2 - 1);
      const wild = noise.noise(Math.cos(a) * 1.4 + seed, k * 3.1, Math.sin(a) * 1.4);
      // Côncavo como um galho que cai pelo peso, e pouco recortado só perto da barra: de longe, um dente ou um
      // degrau maior ocupa uma ou duas células, e o contorno vira traços soltos.
      const reach = rim * (0.05 + 0.95 * u ** 1.25) * (1 + u * u * (0.14 * wave - 0.07 + 0.08 * wild));
      const p = new Vector3(Math.cos(a) * reach, high + (low - high) * u - u * u * 0.05 * h * wave, Math.sin(a) * reach).add(shift);
      // De cima só se vê a metade de baixo de cada saia. Nela, a barra olha para o céu e o resto, sob a
      // saia de cima, para o chão: a luz desenha as camadas sem precisar de traço.
      const n = new Vector3(Math.cos(a), -1.6 + 3.6 * MathUtils.smoothstep(u, 0.62, 0.95), Math.sin(a));
      n.x += 0.9 * noise.noise(a * 5 + seed, u * 4, k);
      n.y += 0.7 * noise.noise(a * 5, u * 4 + seed, k);
      return { p, n: n.normalize() };
    };
    for (let i = 0; i < RINGS; i++) for (let s = 0; s < SIDES; s++) {
      const a = point(i / RINGS, s), b = point(i / RINGS, (s + 1) % SIDES), c = point((i + 1) / RINGS, s), d = point((i + 1) / RINGS, (s + 1) % SIDES);
      for (const v of [a, b, c, b, d, c]) out.push(v.p, v.n);
    }
  }
  return new Group().add(mesh('tronco', [wood]), mesh('pinheiro', [out.build()]));
}

/**
 * Pedra lascada: um bloco cortado por planos, com laterais quase em pé, chanfros e um topo. Cada
 * face é um polígono exato, então as quinas são retas e viram dobras limpas.
 */
export function boulder(at: Vector3, size: Vector3, seed: number): BufferGeometry {
  const r = random(seed), out = new Builder(), turn = r() * Math.PI * 2;
  // Face menor que umas cinco células vira só um emaranhado de traços: pedra pequena tem menos faces.
  const big = size.x > 0.45, sides = big ? 6 : 5, bevels = big ? 3 : 1;
  const plane = (a: number, y: number, h: number) => ({ n: new Vector3(Math.cos(a), y, Math.sin(a)).normalize(), h });
  const planes = [
    ...Array.from({ length: sides }, (_, i) => plane(turn + ((i + r() * 0.5) / sides) * Math.PI * 2, 0.08 + r() * 0.42, 0.72 + r() * 0.24)),
    ...Array.from({ length: bevels }, (_, i) => plane(turn + ((i + r() * 0.6) / bevels) * Math.PI * 2, 1 + r() * 0.7, 0.74 + r() * 0.12)),
    plane(r() * 7, 5 + r() * 4, 0.76 + r() * 0.14),
    plane(0, -50, 0.6),
  ];
  const u = new Vector3(), w = new Vector3();
  for (const me of planes) {
    u.crossVectors(Math.abs(me.n.y) < 0.9 ? UP : new Vector3(1, 0, 0), me.n).normalize();
    w.crossVectors(me.n, u);
    let face = [[-9, -9], [9, -9], [9, 9], [-9, 9]].map(([x, y]) => me.n.clone().multiplyScalar(me.h).addScaledVector(u, x!).addScaledVector(w, y!));
    for (const other of planes) {
      if (other === me) continue;
      const side = (p: Vector3) => p.dot(other.n) - other.h;
      face = face.flatMap((p, i) => {
        const q = face[(i + 1) % face.length]!, a = side(p), b = side(q);
        const cut = a > 0 !== b > 0 ? [p.clone().lerp(q, a / (a - b))] : [];
        return a > 0 ? cut : [p, ...cut];
      });
    }
    const n = me.n.clone().divide(size).normalize();
    const place = (p: Vector3) => p.clone().multiply(size).add(at);
    for (let i = 1; i + 1 < face.length; i++) for (const p of [face[0]!, face[i]!, face[i + 1]!]) out.push(place(p), n);
  }
  return out.build();
}

/**
 * Uma pedra grande com outras menores encostadas. `size` é o raio da maior. Metade fica enterrada:
 * assentada pela parte mais larga, ela pesa; pousada inteira, pareceria flutuar. Malha `pedra`.
 */
export function rocks(seed: number, size = 0.8, extra = 2): Group {
  const r = random(seed), parts = [boulder(new Vector3(0, size * 0.08, 0), new Vector3(size * 1.15, size * 1.15, size * 0.95), seed)];
  const turn = r() * Math.PI * 2;
  for (let i = 0; i < extra; i++) {
    const a = turn + (i / extra) * Math.PI * 2 + r() * 0.9, s = Math.max(0.16, size * (0.26 + r() * 0.2)), far = size * 0.9 + s * 0.45;
    parts.push(boulder(new Vector3(Math.cos(a) * far, s * 0.1, Math.sin(a) * far), new Vector3(s * 1.1, s * (0.9 + r() * 0.4), s), seed + 17 * (i + 1)));
  }
  return new Group().add(mesh('pedra', parts));
}

/** Arbusto: tufos juntos, rentes ao chão. Com `fruit`, malha `fruta` além de `arbusto`. */
export function bush(seed: number, size = 0.42, fruit = false): Group {
  const r = random(seed), heart = new Vector3(0, size * 0.25, 0), leaves: BufferGeometry[] = [], berries: BufferGeometry[] = [];
  const add = (at: Vector3, s: number) => {
    leaves.push(clump(at, new Vector3(s, s * 0.85, s), heart, seed + leaves.length * 5.3, 1.15, 3));
    if (!fruit) return;
    for (let i = 0; i < 5; i++) {
      const a = r() * Math.PI * 2, d = new Vector3(Math.cos(a), 0.5 + r() * 0.9, Math.sin(a)).normalize();
      berries.push(new IcosahedronGeometry(0.055, 1).deleteAttribute('uv').translate(at.x + d.x * s * 1.02, at.y + d.y * s * 0.9, at.z + d.z * s * 1.02));
    }
  };
  add(new Vector3(0, size * 0.55, 0), size * 0.62);
  const turn = r() * Math.PI * 2;
  for (let i = 0; i < 4; i++) {
    const a = turn + (i / 4) * Math.PI * 2 + (r() - 0.5) * 0.7, far = size * (0.68 + r() * 0.3), s = size * (0.4 + r() * 0.24);
    add(new Vector3(Math.cos(a) * far, s * 0.7, Math.sin(a) * far), s);
  }
  const group = new Group().add(mesh('arbusto', leaves));
  if (fruit) group.add(mesh('fruta', berries));
  return group;
}

/** Touceira de capim: lâminas que abrem para fora e pendem na ponta. Malha `capim`. */
export function grass(seed: number, size = 0.34, blades = 9, material = 'capim'): Group {
  const r = random(seed), out = new Builder(), STEPS = 5;
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2 + r() * 0.5, side = new Vector3(-Math.sin(a), 0, Math.cos(a));
    const away = new Vector3(Math.cos(a), 0, Math.sin(a)), tall = size * (0.75 + r() * 0.5), open = size * (0.25 + r() * 0.5);
    const at = (t: number, s: number) => away.clone().multiplyScalar(0.03 + open * t * t).setY(tall * (t - 0.28 * t * t * t))
      .addScaledVector(side, s * 0.035 * (1 - t));
    const n = away.clone().multiplyScalar(0.5).setY(1).normalize();
    for (let k = 0; k < STEPS; k++) {
      const p = at(k / STEPS, -1), q = at(k / STEPS, 1), u = at((k + 1) / STEPS, -1), v = at((k + 1) / STEPS, 1);
      for (const c of [p, q, u, q, v, u]) out.push(c, n);
    }
  }
  return new Group().add(mesh(material, [out.build()]));
}

/** Copas, moitas, troncos e pedras em letras pequenas: quatro por célula da grande, e a forma aparece. Vale para o que for posto na cena depois. */
export const forest = { dense: false };
/** Lâminas finas vão sempre para a grade fina, onde cabem duas ou três por célula da grande. */
export const natureLayer = (_mesh: Mesh, source: { name: string }) => ((forest.dense ? /^(capim.*|junco|taboa|ninfeia|flor-dagua|folha.*|arbusto|tronco|pedra)$/ : /^(capim|junco|taboa|ninfeia|flor-dagua)$/).test(source.name) ? 'detail' : 'scenery');

/** Moita de flores baixas: `count` flores espalhadas num raio, todas da mesma cor (`branca`, `amarela` ou `roxa`). */
export function flowers(seed: number, kind: 'branca' | 'amarela' | 'roxa', count = 9, radius = 0.7): Group {
  const r = random(seed), out: BufferGeometry[] = [];
  for (let i = 0; i < count; i++) {
    const a = i * 2.4 + r() * 0.8, far = radius * Math.sqrt((i + 0.4) / count), size = 0.085 + r() * 0.025;
    out.push(new IcosahedronGeometry(size, 1).deleteAttribute('uv').translate(Math.cos(a) * far, 0.09 + r() * 0.08, Math.sin(a) * far));
  }
  return new Group().add(mesh(`flor-${kind}`, out));
}

/** Pedrinhas soltas no chão, achatadas e baixas: dá para pisar nelas. */
export function pebbles(seed: number, count = 9, radius = 0.7): Group {
  const r = random(seed), out: BufferGeometry[] = [];
  for (let i = 0; i < count; i++) {
    const a = i * 2.4 + r(), far = radius * Math.sqrt((i + 0.4) / count), size = 0.03 + r() * r() * 0.05;
    out.push(new IcosahedronGeometry(size, 0).deleteAttribute('uv').scale(1.2, 0.6, 0.9).rotateY(r() * 6).translate(Math.cos(a) * far, size * 0.3, Math.sin(a) * far));
  }
  return new Group().add(mesh('seixo', out));
}

/** Touceira de taboas para a beira d'água: juncos altos e espigas marrons. */
export function reeds(seed: number, size = 0.62, heads = 3): Group {
  const r = random(seed), turn = r() * 6, tops: BufferGeometry[] = [], stems: BufferGeometry[] = [];
  for (let i = 0; i < heads; i++) {
    const a = turn + (i / heads) * Math.PI * 2 + r() * 0.5, far = 0.2 + r() * 0.1, tall = size * (1.05 + ((i * 0.618) % 1) * 0.5), x = Math.cos(a) * far, z = Math.sin(a) * far;
    tops.push(new CylinderGeometry(0.03, 0.036, 0.17, 7).deleteAttribute('uv').translate(x, tall, z));
    stems.push(new CylinderGeometry(0.01, 0.014, tall, 5).deleteAttribute('uv').translate(x, tall / 2, z));
  }
  return grass(seed, size, 11, 'junco').add(mesh('junco', stems), mesh('taboa', tops));
}

/** Folhas redondas boiando; o ponto mais baixo fica em y = 0, na linha d'água. Uma delas tem flor. */
export function lilies(seed: number, count = 4, radius = 0.42): Group {
  const r = random(seed), pads: BufferGeometry[] = [];
  let flower: BufferGeometry[] = [];
  for (let i = 0; i < count; i++) {
    const a = i * 2.4 + r() * 0.5, far = radius * Math.sqrt((i + 0.3) / count), size = 0.13 + r() * 0.07, x = Math.cos(a) * far, z = Math.sin(a) * far;
    // Um corte de fatia, como na planta de verdade.
    pads.push(new CircleGeometry(size, 14, r() * 6, 5.6).deleteAttribute('uv').rotateX(-Math.PI / 2).translate(x, 0.012 + i * 0.002, z));
    if (i === 0) flower = [new IcosahedronGeometry(0.075, 1).deleteAttribute('uv').translate(x, 0.06, z)];
  }
  return new Group().add(mesh('ninfeia', pads), mesh('flor-dagua', flower));
}
