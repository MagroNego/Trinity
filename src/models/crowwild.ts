/**
 * Em volta de Crowford: a rua onde só sobraram as portas, a entrada da montanha com os fornos dos anões, e a Casa Treze. Por código, de frente para +z, com a
 * origem no chão. As medidas estão em metros.
 */
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, type Mesh, PointLight, RingGeometry, Shape, SphereGeometry, TorusGeometry } from 'three';
import type { AsciiMaterialDef } from 'glifo3d';
import { type Sign, SIGNS } from '../world/crowford';
import { add, ball, bare, drift, figure, lancet, slab, spark, surround, tube, v, wild } from './crowford';
import { Kit } from './kit';
import { fire, flutter, type LightSource } from './lamps';

const BLOCK = '.:=+oxs8%#';
export const WILD_MATERIALS: Record<string, AsciiMaterialDef> = {
  // A pedra da rua vazia é a mesma da cidade, lavada pela neve: mais clara, para se ler contra a noite.
  'pedra-rua': { glyphs: BLOCK, color: '#b9c2e4', ink: [0.12, 0.94], gamma: 1.25, fill: 0.54, shade: 1, variety: 0.25, contour: 0.75, crease: 0.4, glow: 0.1, pattern: { kind: 'cells', size: [0.5, 0.26], strength: 0.7, relief: 0.6, grain: 0.3, tint: '#7f8aba' } },
  'tijolo-lar': { glyphs: BLOCK, color: '#cf8a6a', ink: [0.12, 0.94], gamma: 1.25, fill: 0.5, shade: 1, variety: 0.3, contour: 0.7, crease: 0.4, glow: 0.1, pattern: { kind: 'cells', size: [0.32, 0.16], strength: 0.8, relief: 0.6, grain: 0.3, tint: '#8a5546' } },
  'rocha-noite': { glyphs: '.:;=+cox8%#', color: '#66709c', ink: [0.06, 0.94], gamma: 1.4, fill: 0.5, shade: 1, variety: 0.55, contour: 0.8, crease: 0.6, pattern: { kind: 'cells', size: [0.8, 0.62], strength: 0.8, relief: 0.8, grain: 0.5, tint: '#444c78' } },
  'porta-forja': { glyphs: BLOCK, color: '#a07a5a', core: '#e8c08a', ink: [0.14, 0.96], gamma: 1.2, fill: 0.46, shade: 1, variety: 0.2, contour: 0.8, crease: 0.45 },
  'carvao-monte': { glyphs: '.:=oxs8%#', color: '#4c4a60', ink: [0.1, 0.96], gamma: 1.3, fill: 0.42, shade: 1, variety: 0.7, contour: 0.7, crease: 0.6 },
  'brasa-monte': { glyphs: '*+ox', color: '#ff8a3c', core: '#ffe09a', ink: [0.5, 1], fill: 0.5, variety: 0.4, contour: 0, crease: 0, glow: 1.3 },
  'cuba-vidro': { glyphs: ".:'~=", color: '#7f9be0', core: '#dfe9ff', ink: [0.1, 0.72], fill: 0.4, variety: 0.3, contour: 0.8, crease: 0.2, glow: 0.35 },
  'pagina-acesa': { glyphs: '.:=+x', color: '#ffe3a6', core: '#ffffff', ink: [0.3, 1], fill: 0.72, variety: 0.1, contour: 0.2, crease: 0, glow: 0.9 },
};

/** Uma porta de casa sem a casa: o batente, a escada, um pedaço da parede de cada lado, e o papel que alguém deixou pregado. */
export function oldDoor(seed: number, open: boolean, paper: boolean): Group {
  const g = new Group(), k = new Kit(), sign = SIGNS[seed % 12] as Sign, tall = 2.5 + 0.18 * wild(seed * 3), half = 0.62;
  k.box('friso-frio', -1.05, 0, -0.42, 1.05, 0.16, 0.86); k.box('friso-frio', -0.86, 0.16, -0.36, 0.86, 0.3, 0.5);
  for (const s of [-1, 1]) {
    const a = s * half, b = s * (half + 0.26); k.box('pedra-rua', Math.min(a, b), 0.3, -0.24, Math.max(a, b), tall, 0.24);
    // A parede acaba em degraus, cada lado de um jeito.
    let x = half + 0.26, h = 0.7 + 1.5 * wild(seed * 5 + s); for (let i = 0; i < 3 && h > 0.25; i++) { const w = 0.34 + 0.3 * wild(seed * 7 + i + s * 3); k.box('pedra-rua', Math.min(s * x, s * (x + w)), 0, -0.17, Math.max(s * x, s * (x + w)), h, 0.17); drift(k, Math.min(s * x, s * (x + w)), Math.max(s * x, s * (x + w)), h, -0.17, 0.17, 0.07); x += w; h -= 0.35 + 0.5 * wild(seed * 11 + i + s); }
  }
  k.box('friso-frio', -half - 0.36, tall, -0.3, half + 0.36, tall + 0.24, 0.32); drift(k, -half - 0.34, half + 0.34, tall + 0.24, -0.28, 0.3, 0.13);
  k.box('vidro-escuro', -half, 0.3, -0.2, half, 0.32, 0.1);
  const leaf = new Group(), l = new Kit(); l.box('porta-noite', 0, 0.32, -0.04, half * 2, tall - 0.02, 0.04); for (const y of [0.72, 1.5, 2.2]) l.box('ferro-frio', 0.02, y, 0.04, half * 1.3, y + 0.07, 0.062); leaf.add(...l.build()); add(leaf, 'fio-signo', ball(half * 1.76, 1.3, 0.08, 0.05));
  const f = figure(sign, 0.62, 0.03, 0.07); add(leaf, 'fio-signo', bare(f.lines.translate(half, 1.86, 0.075))); add(leaf, 'estrela-signo', bare(f.stars.translate(half, 1.86, 0.08)));
  if (paper) add(leaf, 'carta', bare(new BoxGeometry(0.24, 0.32, 0.012).rotateZ(0.16 * (wild(seed) - 0.5)).translate(half * 0.94, 1.16, 0.075)));
  leaf.position.set(-half, 0, -0.06); leaf.rotation.y = open ? -1.15 - 0.4 * wild(seed * 13) : 0; g.add(leaf);
  add(g, 'neve-beiral', bare(new SphereGeometry(0.7, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.3, 0.34, 0.6).translate(-1.3, 0, 0.36)), bare(new SphereGeometry(0.5, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.5, 0.3, 0.7).translate(1.35, 0, 0.3)));
  g.add(...k.build()); return g;
}
/** A lareira que ficou de pé sozinha, com a mesa ainda posta na frente dela. */
export function oldHearth(seed: number): Group {
  const g = new Group(), k = new Kit(), h = 3.3 + 0.7 * wild(seed);
  k.box('tijolo-lar', -0.95, 0, -0.42, -0.5, 1.2, 0.36); k.box('tijolo-lar', 0.5, 0, -0.42, 0.95, 1.2, 0.36); k.box('tijolo-lar', -0.5, 0, -0.42, 0.5, 1.2, -0.24); k.box('friso-frio', -1.06, 1.2, -0.46, 1.06, 1.36, 0.46); k.box('tijolo-lar', -0.62, 1.36, -0.4, 0.62, h, 0.2); drift(k, -0.62, 0.62, h, -0.4, 0.2, 0.12); drift(k, -1.04, -0.64, 1.36, -0.4, 0.42, 0.08);
  add(g, 'carvao-monte', ...[-0.22, 0, 0.2].map((x, i) => bare(new CylinderGeometry(0.06, 0.07, 0.62, 6).rotateZ(Math.PI / 2 + 0.2 * (i - 1)).rotateY(0.4 * (i - 1)).translate(x, 0.1 + 0.04 * i, 0)))); add(g, 'fio-signo', ball(-0.6, 1.46, 0.2, 0.07, 1.4), ball(0.66, 1.44, 0.2, 0.06, 1.2));
  k.box('porta-noite', -0.72, 0.66, 1.1, 0.72, 0.73, 1.86); for (const [x, z] of [[-0.62, 1.2], [0.62, 1.2], [-0.62, 1.76], [0.62, 1.76]] as const) k.box('porta-noite', x - 0.04, 0, z - 0.04, x + 0.04, 0.66, z + 0.04);
  add(g, 'friso-frio', ...[-0.4, 0.4].map((x) => tube(x, 0.745, 1.48, 0.15, 0.11, 0.03, 14)), tube(0, 0.82, 1.4, 0.07, 0.05, 0.16, 10)); drift(k, -0.7, 0.3, 0.73, 1.12, 1.3, 0.05);
  g.add(...k.build()); return g;
}

/** A vela em cima da mesa posta. Alguém passa e acende. */
export function tableCandle(): LightSource {
  const object = new Group(), light = new PointLight('#ffb866', 5.4, 6, 1.3), wax = add(object, 'carta', tube(0, 0.85, 0, 0.035, 0.04, 0.22, 8)), flame = add(object, 'pagina-acesa', bare(new ConeGeometry(0.04, 0.16, 6).translate(0, 1.04, 0)));
  light.position.set(0, 1.25, 0.1); object.add(light); wax.name = 'carta';
  return { object, light, set(on) { flame.visible = on; light.intensity = on ? 5.4 : 0; }, burn(time) { light.intensity = 5.4 + 0.6 * flutter(time, object.id); } };
}

/** O paredão com o portão que os anões fecharam por dentro: duas folhas de metal batido, e a luz da forja que escapa pela fresta. */
export function mountainGate(): { object: Group; light: PointLight; burn(time: number): void } {
  const g = new Group(), k = new Kit(), light = new PointLight('#ff9a4a', 9, 9, 1.3);
  // O paredão são pedras altas encostadas, mais altas no meio, cada uma inclinada para um lado.
  for (let i = 0; i < 11; i++) { const s = i % 2 ? 1 : -1, n = Math.ceil(i / 2), x = s * (n * 1.28 + (n ? 1.5 : 0)), h = 7.4 - 0.62 * n + 1.5 * wild(i * 3 + 1), w = 1.15 + 0.5 * wild(i * 5), back = -1.5 - 0.7 * wild(i * 7), a = 0.22 * (wild(i * 11) - 0.5), front = i ? -0.35 + 0.55 * wild(i * 13) : -1.0; k.prism('rocha-noite', [v(x - w, 0, front), v(x + w, 0, front), v(x + w * 0.9, 0, back), v(x - w * 0.9, 0, back)], [v(x - w * 0.55 + a * h, h, front - 0.5), v(x + w * 0.5 + a * h, h - 0.5, front - 0.6), v(x + w * 0.4 + a * h, h - 0.2, back), v(x - w * 0.5 + a * h, h + 0.2, back)]); add(g, 'neve-beiral', bare(new SphereGeometry(w * 0.6, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.32, 0.9).translate(x + a * h, h - 0.18, (front - 0.55 + back) / 2))); }
  const arch = (half: number, spring: number) => new Shape().moveTo(-half, 0).lineTo(half, 0).lineTo(half, spring).absarc(0, spring, half, 0, Math.PI, false).lineTo(-half, 0), frame = arch(2.05, 2.5); frame.holes.push(arch(1.62, 2.5));
  add(g, 'friso-frio', slab(frame, -0.7, 0.9)); add(g, 'brasa-monte', slab(arch(1.6, 2.5), -0.42, 0.04));
  for (const s of [-1, 1] as const) {
    const leaf = new Shape(); leaf.moveTo(s * 0.05, 0).lineTo(s * 1.6, 0).lineTo(s * 1.6, 2.5).absarc(0, 2.5, 1.6, s > 0 ? 0 : Math.PI, Math.PI / 2 - s * 0.03, s < 0).lineTo(s * 0.05, 0); add(g, 'porta-forja', slab(leaf, -0.3, 0.16));
    for (const y of [0.42, 1.3, 2.18, 3.05]) k.box('ferro-frio', Math.min(s * 0.12, s * (y > 3 ? 1.35 : 1.55)), y, -0.14, Math.max(s * 0.12, s * (y > 3 ? 1.35 : 1.55)), y + 0.15, -0.05);
    add(g, 'ferro-frio', ...[0.5, 1.37, 2.25].flatMap((y) => [0.35, 0.85, 1.35].map((x) => ball(s * x, y, -0.04, 0.06))));
    // Um malho esculpido em cada ombreira.
    add(g, 'friso-frio', tube(s * 2.55, 1.2, 0.2, 0.1, 0.13, 2.4, 8), bare(new BoxGeometry(0.95, 0.52, 0.5).translate(s * 2.55, 2.6, 0.2)));
  }
  // A trave que fecha as duas folhas.
  k.box('porta-noite', -1.75, 1.62, 0.02, 1.75, 1.98, 0.24); for (const x of [-1.2, 1.2]) k.box('ferro-frio', x - 0.14, 1.5, 0, x + 0.14, 2.1, 0.3);
  light.position.set(0, 1.5, 1.2); g.add(light, ...k.build());
  return { object: g, light, burn(time) { light.intensity = 9 + 2.2 * flutter(time, 11); } };
}
/** Um forno de carvão: a cúpula de tijolo, a chaminé e a boca acesa. */
export function kiln(seed: number): LightSource {
  const object = new Group(), k = new Kit(), flame = fire(seed, 0.22, 0.42, 3), light = new PointLight('#ff9d52', 6.5, 7, 1.3), tall = 1.0 + 0.16 * wild(seed);
  add(object, 'tijolo-forno', tube(0, 0.42, -0.1, 1.18, 1.26, 0.84, 18), bare(new SphereGeometry(1.18, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, tall, 1).translate(0, 0.84, -0.1)), tube(0.1, 2.3, -0.5, 0.2, 0.27, 1.2, 9)); add(object, 'ferro-frio', bare(new TorusGeometry(1.22, 0.05, 5, 30).rotateX(Math.PI / 2).translate(0, 0.86, -0.1)), tube(0.1, 2.92, -0.5, 0.27, 0.27, 0.1, 9));
  add(object, 'friso-frio', bare(new TorusGeometry(0.42, 0.1, 6, 16, Math.PI).translate(0, 0.6, 1.02)), bare(new BoxGeometry(0.18, 0.6, 0.22).translate(-0.42, 0.3, 1.02)), bare(new BoxGeometry(0.18, 0.6, 0.22).translate(0.42, 0.3, 1.02)));
  const mouth = add(object, 'brasa-monte', slab(new Shape().moveTo(-0.34, 0.02).lineTo(0.34, 0.02).lineTo(0.34, 0.6).absarc(0, 0.6, 0.34, 0, Math.PI, false), 1.0, 0.03)); add(object, 'neve-beiral', bare(new SphereGeometry(1.2, 16, 4, Math.PI * 0.9, Math.PI * 1.2, 0.2, 0.6).scale(1, tall, 1).translate(0, 0.86, -0.1)));
  k.box('ferro-frio', -0.7, 0, 1.2, 0.7, 0.07, 1.9); object.add(...k.build()); flame.object.position.set(0, 0.08, 1.22); flame.object.scale.setScalar(0.8); object.add(flame.object); light.position.set(0, 0.9, 1.9); object.add(light);
  return { object, light, set(on) { mouth.visible = flame.object.visible = on; light.intensity = on ? 6.5 : 0; }, burn(time) { flame.burn(time); light.intensity = 6.5 + 1.2 * flutter(time, seed); } };
}
/** Um monte de carvão. Lá no meio ainda queima. */
export function coalHeap(r: number, seed: number): Group {
  const g = new Group(), n = Math.round(34 * r); const lump = (i: number, k: number, size: number) => { const a = i * 2.399 + seed, d = r * Math.sqrt(k) * 0.94, h = 0.62 * r * (1 - k) + 0.05; return bare(new IcosahedronGeometry(size, 0).rotateX(i).rotateY(i * 1.7).translate(Math.cos(a) * d, h, Math.sin(a) * d)); };
  add(g, 'carvao-monte', bare(new ConeGeometry(r * 0.94, r * 0.62, 11).translate(0, r * 0.31, 0)), ...Array.from({ length: n }, (_, i) => lump(i, (i + 0.5) / n, 0.13 + 0.13 * wild(i * 3 + seed)))); add(g, 'brasa-monte', ...Array.from({ length: Math.round(7 * r) }, (_, i) => lump(i * 5 + 3, 0.12 + 0.75 * wild(i + seed), 0.07 + 0.04 * wild(i * 7))));
  add(g, 'ferro-frio', bare(new BoxGeometry(0.34, 0.42, 0.04).rotateX(-0.5).translate(r * 0.5, 0.42 * r, r * 0.52))); add(g, 'porta-noite', bare(new CylinderGeometry(0.03, 0.03, 1.2, 6).rotateX(-0.5).translate(r * 0.5, 0.42 * r + 0.66, r * 0.52 - 0.4)));
  return g;
}
/** Um trecho de trilho, com os dormentes. */
export function track(length: number): Group {
  const g = new Group(), k = new Kit(), n = Math.max(2, Math.round(length / 0.72)); for (const s of [-1, 1]) k.box('ferro-frio', s * 0.42 - 0.045, 0.08, -length / 2, s * 0.42 + 0.045, 0.17, length / 2); for (let i = 0; i < n; i++) { const z = -length / 2 + (length * (i + 0.5)) / n; k.box('porta-noite', -0.66, 0, z - 0.09, 0.66, 0.08, z + 0.09); } g.add(...k.build()); return g;
}
/** A vagoneta cheia de carvão. */
export function mineCart(): Group {
  const g = new Group(), k = new Kit(); k.prism('porta-forja', [v(-0.4, 0.36, 0.52), v(0.4, 0.36, 0.52), v(0.4, 0.36, -0.52), v(-0.4, 0.36, -0.52)], [v(-0.58, 1.02, 0.74), v(0.58, 1.02, 0.74), v(0.58, 1.02, -0.74), v(-0.58, 1.02, -0.74)]); for (const z of [-0.76, 0.7]) k.box('ferro-frio', -0.62, 0.98, z, 0.62, 1.06, z + 0.06);
  add(g, 'ferro-frio', ...[-1, 1].flatMap((s) => [-0.36, 0.36].map((z) => bare(new CylinderGeometry(0.2, 0.2, 0.08, 12).rotateZ(Math.PI / 2).translate(s * 0.44, 0.36, z))))); add(g, 'carvao-monte', ...Array.from({ length: 16 }, (_, i) => bare(new IcosahedronGeometry(0.15 + 0.06 * wild(i), 0).rotateX(i).translate(-0.36 + 0.24 * (i % 4), 1.04 + 0.14 * wild(i * 3), -0.45 + 0.3 * Math.floor(i / 4))))); add(g, 'brasa-monte', ball(0.1, 1.22, 0.1, 0.07), ball(-0.24, 1.18, -0.3, 0.06)); g.add(...k.build()); return g;
}

/** O fundo da Casa Treze: a parede com o vitral quebrado, e os 41 papéis das tentativas. Os onze acesos são os de quem voltou por um minuto. */
export function thirteenWall(): Group {
  const g = new Group(), k = new Kit(), H = 5.4, W = 11;
  // A parede sobe no meio e desce em degraus para os lados.
  for (let i = 0; i < 9; i++) { const x = -W + (i * 2 * W) / 9, w = (2 * W) / 9, m = Math.abs(i - 4), h = H + 1.3 - m * 0.75 - 0.5 * wild(i * 3 + 2), dark = i % 2 ? 'pedra-noite' : 'pedra-noite-clara'; if (i === 4) { k.box(dark, x, 0, -0.55, x + w, 1.2, 0.55); k.box(dark, x, 5.7, -0.55, x + w, h + 0.4, 0.55); drift(k, x, x + w, h + 0.4, -0.55, 0.55, 0.14); } else { k.box(dark, x, 0, -0.55, x + w, h, 0.55); drift(k, x, x + w, h, -0.55, 0.55, 0.14); } }
  k.box('friso-frio', -W, 0, 0.55, W, 0.36, 0.78);
  add(g, 'friso-frio', slab(surround(0, 1.2, 3.9, 1.1, 0.24), -0.6, 1.24)); add(g, 'painel-ceu', slab(lancet(0, 1.2, 3.9, 1.08), -0.1, 0.05));
  const snake = figure('serpentario', 1.0, 0.07, 0.15); add(g, 'fio-signo', bare(snake.lines.translate(0, 3.1, 0.02))); add(g, 'estrela-signo', bare(snake.stars.translate(0, 3.1, 0.04)));
  const lit = new Set([2, 5, 9, 13, 16, 20, 24, 27, 31, 35, 39]), page = (i: number) => { const s = i % 2 ? 1 : -1, n = Math.floor(i / 2); return bare(new BoxGeometry(0.4, 0.54, 0.02).rotateZ(0.2 * (wild(i * 5) - 0.5)).translate(s * (1.9 + (n % 7) * 0.72), 1.15 + Math.floor(n / 7) * 0.86 + 0.12 * wild(i), 0.6)); };
  add(g, 'carta', ...Array.from({ length: 41 }, (_, i) => i).filter((i) => !lit.has(i)).map(page)); add(g, 'pagina-acesa', ...[...lit].map(page));
  g.add(...k.build()); return g;
}
/** Um pilar partido da Casa Treze, com o aro de metal que segurava os fios das estrelas. */
export function thirteenPillar(seed: number): Group {
  const g = new Group(), k = new Kit(), h = 2.7 + 1.8 * wild(seed * 3 + 1); k.box('friso-frio', -0.56, 0, -0.56, 0.56, 0.34, 0.56); add(g, 'pedra-noite-clara', tube(0, h / 2 + 0.3, 0, 0.36, 0.42, h, 10)); add(g, 'friso-frio', bare(new IcosahedronGeometry(0.36, 0).scale(1, 0.7, 1).rotateX(seed).translate(0.04, h + 0.28, 0)));
  add(g, 'fio-signo', bare(new TorusGeometry(0.5, 0.032, 5, 22).rotateX(Math.PI / 2 + 0.14).translate(0, h * 0.72, 0))); add(g, 'estrela-signo', slab(spark(0, 0, 0.16), -0.01, 0.02).translate(0, h * 0.72 + 0.02, 0.52)); add(g, 'neve-beiral', bare(new SphereGeometry(0.34, 9, 5).scale(1, 0.4, 1).translate(0, h + 0.44, 0))); g.add(...k.build()); return g;
}
/** Uma cuba de vidro onde alguém esperou. A maior parte está rachada por dentro. */
export function tank(seed: number, broken: boolean): LightSource {
  const object = new Group(), k = new Kit(), light = new PointLight('#8fb0ff', 3.6, 5.4, 1.4); k.box('friso-frio', -0.66, 0, -0.66, 0.66, 0.26, 0.66); add(object, 'ferro-frio', tube(0, 0.36, 0, 0.6, 0.62, 0.2, 18), ...(broken ? [] : [tube(0, 2.62, 0, 0.6, 0.6, 0.2, 18), tube(0, 2.82, 0, 0.2, 0.42, 0.2, 12)]), ...[0.8, 2.9, 5].map((a) => tube(Math.cos(a) * 0.58, broken ? 0.95 : 1.5, Math.sin(a) * 0.58, 0.035, 0.035, broken ? 1.0 : 2.1, 6)));
  // Inteira, o vidro sobe até a tampa. Rachada, sobram pontas em volta, e o vidro está no chão do lado de fora.
  const glass: Mesh[] = []; if (broken) { glass.push(add(object, 'cuba-vidro', ...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2, h = 0.4 + 0.9 * wild(i * 3 + seed); return bare(new ConeGeometry(0.2, h, 3).scale(1, 1, 0.16).translate(0, 0.45 + h / 2, 0.55).rotateY(a)); }), ...Array.from({ length: 7 }, (_, i) => bare(new ConeGeometry(0.1, 0.26, 3).scale(1, 1, 0.2).rotateX(1.5).rotateY(i * 2.1).translate((wild(i + seed) - 0.5) * 1.9, 0.04, 0.8 + 0.6 * wild(i * 5 + seed)))))); }
  else { glass.push(add(object, 'cuba-vidro', bare(new CylinderGeometry(0.55, 0.55, 2.1, 20, 1, true).translate(0, 1.5, 0)))); add(object, 'estrela-signo', ...Array.from({ length: 6 }, (_, i) => ball(0.3 * Math.cos(i * 2.4 + seed), 0.8 + 0.27 * i, 0.3 * Math.sin(i * 2.4 + seed), 0.035))); }
  add(object, 'carta', bare(new BoxGeometry(0.26, 0.36, 0.014).rotateX(-0.3).translate(0, 0.5, 0.68))); light.position.set(0, 1.2, 0.8); object.add(...k.build(), light);
  return { object, light, set(on) { for (const m of glass) m.visible = true; light.intensity = on ? 3.6 : 0; }, burn(time) { const t = time * 1.3 + seed * 3.1, blink = broken && wild(Math.floor(t * 4) + seed) < 0.24; light.intensity = blink ? 0.4 : 3.6; } };
}
/** O chão da Casa Treze: o décimo terceiro signo, dentro de dois aros. */
export function thirteenFloor(r: number): { rings: Mesh[]; lines: Mesh; stars: Mesh; object: Group } {
  const object = new Group(), f = figure('serpentario', r * 0.8, 0.11, 0.42), ring = (a: number, b: number) => add(object, 'fio-signo', bare(new RingGeometry(a, b, 72, 1).rotateX(-Math.PI / 2))); const rings = [ring(r - 0.16, r), ring(r - 1.0, r - 0.92)];
  return { object, rings, lines: add(object, 'fio-signo', bare(f.lines.rotateX(-Math.PI / 2).translate(0, 0.006, 0))), stars: add(object, 'estrela-signo', bare(f.stars.rotateX(-Math.PI / 2).translate(0, 0.012, 0))) };
}
