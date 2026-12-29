/**
 * A gente de Montferraz: a jornaleira, o acendedor de lampiões, a mecânica e o homem que cuida da casa; e quem passa na rua, que anda, para e dá passagem.
 * Cartola, casaca, boina e saia armada: roupa de quem mora numa cidade onde faz calor de caldeira e frio de rio.
 */
import { type AnimationAction, AnimationMixer, Group, type Object3D } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { clipOf, type Model } from './cast';
import { ball, bare, beard, belt, type Body, both, box, CHEST, cloth, dome, face, gem, H, HIPS, stand, torus, tube, up, v } from './folkwear';
import { part } from './lamps';
import { dress, type Outfit, type Tailor } from './tailor';

export const CITY_CLOTHS: Record<string, AsciiMaterialDef> = {
  'gente-preto': cloth('#5a5f78'), 'gente-mostarda': cloth('#d0a043'), 'gente-cinza': cloth('#9aa0b0'), 'gente-rosa': cloth('#c67f93'), 'gente-verde': cloth('#5b9a80'), 'gente-terra': cloth('#9c7355'),
};
const hair = (t: Tailor, material = 'gente-cabelo') => t.rigid(H, material, dome(0, 1.73, -0.026, 0.124, [0.97, 1, 1], 0.46), ball(0, 1.68, -0.066, 0.106, 0.1, 0.066));
/** Cartola: copa alta, aba e fita. */
const topHat = (t: Tailor, material: string, band: string) => { t.rigid(H, material, tube(0.118, 0.11, 0.25, 16).translate(0, 1.95, -0.02), tube(0.185, 0.185, 0.018, 18).translate(0, 1.83, -0.012)); t.rigid(H, band, tube(0.115, 0.115, 0.045, 16).translate(0, 1.862, -0.02)); };
/** Boina de operário, com a pala na frente. */
const cap = (t: Tailor, material: string) => t.rigid(H, material, dome(0, 1.75, -0.02, 0.145, [1, 0.7, 1.08], 0.5), box(0, 1.775, 0.13, 0.15, 0.016, 0.09));
const moustache = (t: Tailor, material: string) => t.rigid(H, material, ...[-1, 1].map((s) => ball(s * 0.03, 1.652, 0.118, 0.036, 0.013, 0.016)));
/** Casaca: abas até o joelho, lapela e a corrente do relógio. */
const coat = (t: Tailor, material: string, vest: string, long = 0.95) => {
  t.skirt(material, 0.02, long, { gap: 0.26, flare: 0.9 });
  t.rigid(CHEST, vest, box(0, 1.24, 0.147, 0.13, 0.34, 0.03));
  t.rigid(CHEST, material, ...[-1, 1].map((s) => box(s * 0.09, 1.34, 0.152, 0.055, 0.24, 0.03).rotateZ(0)));
  t.rigid(CHEST, 'gente-linho', box(0, 1.46, 0.105, 0.1, 0.06, 0.05));
  t.rigid(CHEST, 'gente-ouro', ...[0, 1, 2].map((i) => ball(0, 1.16 + i * 0.08, 0.168, 0.012, 0.012, 0.01)));
};
/** Vestido de saia armada, com o volume atrás. */
const gown = (t: Tailor, material: string, trim: string) => {
  t.skirt(material, 0.02, 1.94, { gap: 0.015, flare: 1.12 });
  t.skirt(trim, 1.86, 1.96, { lift: 0.004, gap: 0.015, flare: 1.12 });
  t.rigid(HIPS, material, ball(0, 0.94, -0.17, 0.19, 0.15, 0.13));
  belt(t, trim, 1.05, 0.036);
  t.rigid(CHEST, trim, torus(0.082, 0.016).rotateX(1.3).translate(0, 1.47, 0.04));
};

type CityId = 'zulmira' | 'quim' | 'dalva' | 'caetano' | 'isaura' | 'benta';
export const CITY_BODIES: Readonly<Record<CityId, Body>> = {
  // Jornaleira: chapéu de palha de aba larga, xale mostarda e a edição do dia debaixo do braço.
  zulmira: {
    bulk: 1.08, size: 0.94, skin: 'gente-pele-escura', chest: 'gente-verde', arms: 'gente-verde', legs: 'gente-verde',
    wear(t) {
      face(t, 'gente-grisalho');
      hair(t, 'gente-grisalho');
      t.rigid(H, 'gente-mostarda', tube(0.115, 0.13, 0.1, 16).translate(0, 1.86, -0.02), tube(0.25, 0.25, 0.018, 20).translate(0, 1.81, -0.01));
      t.rigid(H, 'gente-vinho', tube(0.127, 0.129, 0.034, 16).translate(0, 1.835, -0.02), gem(0.11, 1.87, 0.05, 0.03));
      gown(t, 'gente-verde', 'gente-mostarda');
      t.rigid(CHEST, 'gente-mostarda', tube(0.13, 0.24, 0.15, 16, true).translate(0, 1.41, -0.012), ...[-1, 1].map((s) => box(s * 0.07, 1.27, 0.155, 0.07, 0.2, 0.022)));
      t.rigid(HIPS, 'gente-linho', box(0, 0.78, 0.225, 0.3, 0.46, 0.02));
    },
    pose: stand([-0.3, 1.24, 0.24], [0.1, 1, 0.15], [0.25, 1.02, 0.12]), act: { grip: [-0.3, 1.66, 0.2], look: [-0.3, 0.3, 0], bend: [-0.05, 0.12, 0] },
    holds: () => new Group().add(part(bare(box(0, 0.12, 0, 0.26, 0.34, 0.02)), 'gente-linho'), part(mergeGeometries([0.24, 0.18, 0.12, 0.06].map((y, i) => bare(box(0, y, 0.013, i ? 0.2 : 0.22, i ? 0.018 : 0.04, 0.006)))), 'gente-preto')),
  },
  // Acendedor: boina, cachecol, sobretudo comprido, bigode branco e a vara com o fogo na ponta.
  quim: {
    bulk: 0.96, size: 0.97, chest: 'gente-cinza', arms: 'gente-cinza', legs: 'gente-terra',
    wear(t) {
      face(t, 'gente-grisalho');
      hair(t, 'gente-grisalho');
      cap(t, 'gente-terra');
      moustache(t, 'gente-grisalho');
      t.skirt('gente-cinza', 0.02, 1.35, { gap: 0.1, flare: 0.86 });
      belt(t, 'gente-couro', 1.04, 0.05);
      t.rigid(CHEST, 'gente-mostarda', torus(0.1, 0.044, 18).rotateX(Math.PI / 2).scale(1, 0.9, 1).translate(0, 1.485, -0.004), box(0.07, 1.32, 0.155, 0.075, 0.28, 0.026));
      t.rigid(CHEST, 'gente-ouro', ...[0, 1, 2].flatMap((i) => [-1, 1].map((s) => ball(s * 0.05, 1.12 + i * 0.09, 0.165, 0.012, 0.012, 0.01))));
      t.rigid(HIPS, 'gente-couro', box(-0.2, 0.9, 0.05, 0.08, 0.16, 0.12));
    },
    pose: stand([-0.3, 1.16, 0.2], [0.02, 1, 0.05], [0.24, 0.98, 0.1]), act: { grip: [-0.22, 1.5, 0.26], way: [0.02, 1, 0.12], look: [-0.62, 0, 0], bend: [-0.1, 0, 0] },
    holds: () => new Group().add(part(bare(tube(0.014, 0.02, 2.3, 7).translate(0, 0.35, 0)), 'gente-couro'), part(bare(tube(0.03, 0.024, 0.12, 8).translate(0, 1.52, 0)), 'gente-ouro'), part(bare(ball(0, 1.62, 0, 0.035, 0.06, 0.035)), 'vidro-quente')),
  },
  // Mecânica: óculos na testa, avental de couro, mangas arregaçadas, luvas e uma chave que pesa.
  dalva: {
    bulk: 1.04, size: 0.96, skin: 'gente-pele-escura', chest: 'gente-linho', arms: 'gente-pele-escura', legs: 'gente-preto',
    wear(t) {
      face(t);
      hair(t);
      t.rigid(H, 'gente-cabelo', ball(0, 1.88, -0.06, 0.07, 0.06, 0.066));
      t.band({ material: 'gente-couro', center: v(0, 1.79, -0.004), normal: up, width: 0.026, lift: 0.028, reach: 0.22 });
      for (const s of [-1, 1]) { t.rigid(H, 'gente-ouro', torus(0.038, 0.012, 14).translate(s * 0.047, 1.8, 0.136)); t.rigid(H, 'vidro-quente', ball(s * 0.047, 1.8, 0.134, 0.028, 0.028, 0.012)); }
      t.rigid(CHEST, 'gente-couro', box(0, 1.27, 0.165, 0.27, 0.32, 0.03), ...[-1, 1].map((s) => box(s * 0.1, 1.45, 0.11, 0.038, 0.13, 0.05)));
      t.skirt('gente-couro', 0.03, 1.1, { gap: 0.4 });
      belt(t, 'gente-couro', 1.03, 0.07);
      for (const [i, a] of [-0.8, 0.8, 1.15].entries()) t.rigid(HIPS, i % 2 ? 'gente-ouro' : 'gente-ferro', box(Math.sin(a) * 0.22, 0.94, Math.cos(a) * 0.2, 0.03, 0.15, 0.03));
      both((_s, side) => { const a = t.joint(`DEF-forearm${side}`), b = t.joint(`DEF-hand${side}`); t.rigid(`DEF-forearm${side}`, 'gente-couro', tube(0.066, 0.056, a.distanceTo(b) * 0.4, 12).rotateZ(-Math.PI / 2).translate(a.x * 0.2 + b.x * 0.8, a.y, a.z)); });
    },
    pose: stand([-0.3, 1.02, 0.22], [-0.2, 0.9, 0.25], [0.28, 1.02, 0.1], { left: [0.13, 0, 0.04, 0.3], right: [-0.13, 0, -0.01, -0.32] }), act: { grip: [-0.22, 1.3, 0.3], way: [0.1, 0.9, 0.3], look: [-0.42, -0.2, 0], bend: [-0.02, -0.1, 0] },
    holds: () => new Group().add(part(mergeGeometries([bare(tube(0.02, 0.022, 0.56, 8).translate(0, 0.2, 0)), bare(torus(0.062, 0.024, 12).translate(0, 0.52, 0)), bare(box(0, -0.1, 0, 0.09, 0.07, 0.04))]), 'gente-ferro')),
  },
  // O sobrinho que responde pela casa: cartola, casaca escura, colete vinho, bigode aparado e uma bengala que ele não precisa.
  caetano: {
    bulk: 0.94, size: 1.02, chest: 'gente-preto', arms: 'gente-preto', legs: 'gente-cinza',
    wear(t) {
      face(t);
      hair(t);
      topHat(t, 'gente-preto', 'gente-vinho');
      moustache(t, 'gente-cabelo');
      coat(t, 'gente-preto', 'gente-vinho', 1.12);
      t.rigid(CHEST, 'gente-vinho', gem(0, 1.435, 0.14, 0.03));
      t.rigid(CHEST, 'gente-ouro', ...Array.from({ length: 5 }, (_, i) => ball(0.02 + i * 0.022, 1.18 - 0.02 * Math.sin((i / 4) * Math.PI), 0.172, 0.01, 0.01, 0.008)));
    },
    pose: stand([-0.2, 1.0, 0.27], [0.05, 1, -0.02], [-0.06, 1.05, 0.26], { look: [-0.22, 0, 0], left: [0.08, 0, 0.02, 0.15], right: [-0.08, 0, 0, -0.2] }), act: { free: [0.14, 1.2, 0.26], look: [-0.18, -0.3, 0], bend: [-0.02, -0.12, 0] },
    holds: () => new Group().add(part(bare(tube(0.014, 0.012, 1, 8).translate(0, -0.42, 0)), 'gente-couro'), part(bare(ball(0, 0.1, 0, 0.034, 0.034, 0.034)), 'gente-ouro')),
  },
  // Relojoeira: cabelo branco preso, lupa num olho, colete cheio de correntes e um relógio de bolso aberto na mão.
  isaura: {
    bulk: 0.88, size: 0.93, chest: 'gente-rosa', arms: 'gente-linho', legs: 'gente-cinza',
    wear(t) {
      face(t, 'gente-grisalho');
      hair(t, 'gente-grisalho');
      t.rigid(H, 'gente-grisalho', ball(0, 1.83, -0.1, 0.066, 0.064, 0.06));
      t.rigid(H, 'gente-ouro', torus(0.034, 0.011, 14).translate(0.047, 1.706, 0.128), tube(0.024, 0.034, 0.05, 10).rotateX(Math.PI / 2).translate(0.047, 1.706, 0.15));
      t.rigid(H, 'vidro-quente', ball(0.047, 1.706, 0.176, 0.022, 0.022, 0.008));
      gown(t, 'gente-cinza', 'gente-preto');
      t.rigid(CHEST, 'gente-ouro', ...[-1, 1].flatMap((s) => Array.from({ length: 5 }, (_, i) => ball(s * (0.03 + i * 0.022), 1.2 - 0.026 * Math.sin((i / 4) * Math.PI), 0.158, 0.01, 0.01, 0.008))), ...[0, 1, 2].map((i) => ball(0, 1.12 + i * 0.09, 0.16, 0.012, 0.012, 0.01)));
      t.rigid(CHEST, 'gente-linho', torus(0.088, 0.02).rotateX(1.35).translate(0, 1.475, 0.03));
    },
    pose: stand([-0.13, 1.22, 0.3], [0, 1, 0.1], [0.1, 1.14, 0.3], { look: [0.3, 0, 0], left: [0.08, 0, 0.02, 0.15], right: [-0.08, 0, 0, -0.2] }), act: { grip: [-0.12, 1.36, 0.3], look: [-0.05, 0.2, 0], bend: [0.04, 0.05, 0] },
    holds: () => new Group().add(part(mergeGeometries([bare(tube(0.062, 0.062, 0.022, 18).rotateX(Math.PI / 2).translate(0, 0.07, 0)), bare(torus(0.022, 0.007, 10).translate(0, 0.152, 0))]), 'gente-ouro'), part(bare(tube(0.05, 0.05, 0.006, 18).rotateX(Math.PI / 2).translate(0, 0.07, 0.014)), 'gente-linho')),
  },
  // Do café: lenço na cabeça, avental branco até o pé, manga dobrada, e o bule que nunca sai da mão.
  benta: {
    bulk: 1.24, size: 0.97, skin: 'gente-pele-escura', chest: 'gente-vinho', arms: 'gente-pele-escura', legs: 'gente-vinho',
    wear(t) {
      face(t);
      hair(t);
      t.rigid(H, 'gente-mostarda', dome(0, 1.745, -0.02, 0.136, [1, 1.02, 1.04], 0.5), ball(0.05, 1.7, -0.14, 0.05, 0.035, 0.03), ball(-0.03, 1.66, -0.14, 0.03, 0.06, 0.025));
      gown(t, 'gente-vinho', 'gente-terra');
      t.rigid(CHEST, 'gente-linho', box(0, 1.27, 0.17, 0.24, 0.3, 0.026), ...[-1, 1].map((s) => box(s * 0.095, 1.45, 0.115, 0.036, 0.13, 0.05)));
      t.rigid(HIPS, 'gente-linho', box(0, 0.68, 0.26, 0.36, 0.68, 0.024).rotateX(-0.06));
      belt(t, 'gente-linho', 1.04, 0.05);
    },
    pose: stand([-0.3, 1.06, 0.24], [0, 1, 0.1], [0.22, 1.0, 0.16]), act: { grip: [-0.26, 1.34, 0.32], way: [0.35, 0.9, 0.2], look: [-0.1, 0.2, 0], bend: [0.02, 0.1, 0] },
    holds: () => new Group().add(part(mergeGeometries([bare(tube(0.05, 0.1, 0.17, 14).translate(0.02, 0.0, 0.03)), bare(tube(0.012, 0.024, 0.16, 8).rotateZ(-0.7).translate(0.13, 0.04, 0.03)), bare(torus(0.055, 0.012, 12).translate(-0.085, 0.01, 0.03))]), 'gente-ouro'), part(bare(ball(0.02, 0.105, 0.03, 0.03, 0.026, 0.03)), 'gente-couro')),
  },
};

// --------------------------------------------------------------------------------------------------------------------------- quem passa na rua

export const PASSERS = ['senhor', 'senhora', 'operario'] as const;
/** E quem passa em Crowford: o aluno de capa, a moradora de xale e o guarda-noite com a lanterna de estrela no cinto. */
export const CROW_PASSERS = ['aluno', 'xale', 'vigia'] as const;
export type Passer = (typeof PASSERS)[number] | (typeof CROW_PASSERS)[number];
const WALKERS: Readonly<Record<Passer, Omit<Body, 'pose' | 'act'>>> = {
  aluno: {
    bulk: 0.9, size: 0.96, chest: 'gente-cinza', arms: 'gente-noite', legs: 'gente-preto',
    wear(t) { face(t); hair(t); t.rigid(CHEST, 'gente-noite', torus(0.1, 0.036).rotateX(Math.PI / 2 - 0.2).translate(0, 1.5, 0.01), box(-0.07, 1.34, 0.15, 0.075, 0.3, 0.026)); t.rigid(CHEST, 'gente-ouro', box(-0.07, 1.4, 0.166, 0.076, 0.018, 0.008), box(-0.07, 1.28, 0.166, 0.076, 0.018, 0.008)); t.skirt('gente-noite', 0.03, 1.36, { lift: 0.01, gap: 0.3, flare: 0.86 }); belt(t, 'gente-couro', 1.03, 0.045); },
  },
  xale: {
    bulk: 0.94, size: 0.93, chest: 'gente-ameixa', arms: 'gente-ameixa', legs: 'gente-ameixa',
    wear(t) { face(t); hair(t); t.rigid(H, 'gente-linho', dome(0, 1.735, -0.024, 0.138, [1, 1.02, 1.05], 0.56), box(0, 1.56, -0.13, 0.13, 0.16, 0.03)); t.skirt('gente-ameixa', 0.03, 1.84, { gap: 0.012, flare: 0.86 }); t.rigid(CHEST, 'gente-prata', torus(0.17, 0.05).scale(1.1, 1, 0.86).rotateX(Math.PI / 2 - 0.1).translate(0, 1.42, 0), box(0.03, 1.24, 0.17, 0.12, 0.3, 0.024)); belt(t, 'gente-ouro', 1.04, 0.035); },
  },
  vigia: {
    bulk: 1.08, size: 1.02, chest: 'gente-breu', arms: 'gente-breu', legs: 'gente-preto',
    wear(t) { face(t); hair(t); beard(t, 'gente-grisalho', 0.05); t.rigid(H, 'gente-preto', dome(0, 1.76, -0.012, 0.13, [1, 1, 1.02], 0.5), tube(0.2, 0.21, 0.016, 18).translate(0, 1.765, 0)); t.skirt('gente-breu', 0.02, 1.56, { gap: 0.1, flare: 0.82 }); t.rigid(CHEST, 'gente-prata', ...[1.4, 1.28, 1.16].map((y) => ball(0, y, 0.165, 0.014, 0.014, 0.01))); belt(t, 'gente-couro', 1.04, 0.06); t.rigid(HIPS, 'gente-signo', ball(0.2, 0.86, 0.08, 0.04, 0.055, 0.04)); t.rigid(HIPS, 'gente-ferro', box(0.2, 0.94, 0.08, 0.05, 0.03, 0.05)); },
  },
  senhor: { bulk: 1.06, chest: 'gente-terra', arms: 'gente-terra', legs: 'gente-cinza', wear(t) { face(t); hair(t); topHat(t, 'gente-terra', 'gente-preto'); beard(t, 'gente-cabelo', 0.1); coat(t, 'gente-terra', 'gente-mostarda', 1); } },
  senhora: {
    bulk: 0.9, size: 0.95, chest: 'gente-rosa', arms: 'gente-rosa', legs: 'gente-rosa',
    wear(t) { face(t); hair(t); t.rigid(H, 'gente-cabelo', ball(0, 1.72, -0.12, 0.07, 0.07, 0.05)); t.rigid(H, 'gente-vinho', dome(0, 1.8, -0.02, 0.12, [1, 0.6, 1], 0.5), tube(0.19, 0.19, 0.016, 18).rotateX(0.12).translate(0, 1.815, 0)); t.rigid(H, 'gente-linho', ball(0.1, 1.88, -0.04, 0.03, 0.08, 0.03)); gown(t, 'gente-rosa', 'gente-vinho'); },
  },
  operario: {
    bulk: 1.12, size: 0.98, skin: 'gente-pele-escura', chest: 'gente-linho', arms: 'gente-linho', legs: 'gente-preto',
    wear(t) { face(t); hair(t); cap(t, 'gente-cinza'); t.rigid(CHEST, 'gente-couro', box(0, 1.24, 0.15, 0.25, 0.34, 0.03)); for (const s of [-1, 1]) t.rigid(CHEST, 'gente-couro', box(s * 0.09, 1.42, 0.12, 0.034, 0.18, 0.05)); belt(t, 'gente-couro', 1.03, 0.06); t.rigid(CHEST, 'gente-vinho', torus(0.09, 0.03, 16).rotateX(Math.PI / 2).translate(0, 1.49, 0)); },
  },
};

export interface Stroller { root: Object3D; /** Anda `speed` metros por segundo no lugar: quem o leva é o caminho. */ step(dt: number, speed: number): void }
/** Uma fábrica de passantes de um tipo: a roupa é costurada uma vez, e cada chamada devolve mais uma pessoa. */
export function strollers(model: Model, kind: Passer, outfitOf: (b: Body) => Outfit): () => Stroller {
  const body = WALKERS[kind], pattern = clone(model.scene);
  dress(pattern, outfitOf(body as Body));
  pattern.scale.setScalar(body.size ?? 1);
  return () => {
    const root = clone(pattern), mixer = new AnimationMixer(root), play = (name: string): AnimationAction => { const a = mixer.clipAction(clipOf(model, name)); a.play(); return a; }, still = play('Idle_Loop'), walk = play('Walk_Loop');
    let pace = 0;
    return {
      root,
      step(dt, speed) {
        pace += (Math.min(1, speed / 0.9) - pace) * (1 - Math.exp(-6 * dt));
        still.setEffectiveWeight(1 - pace);
        walk.setEffectiveWeight(pace);
        // O clipe foi feito para 1,3 m/s: mais devagar, a perna anda mais devagar, e o pé não escorrega.
        walk.setEffectiveTimeScale(Math.max(0.35, speed / 1.3));
        mixer.update(dt);
      },
    };
  };
}
