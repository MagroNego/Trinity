/**
 * Os mestres de arma da Torre: gente do tamanho do herói, de rosto à mostra, cada um com a sua roupa, a sua arma e os seus golpes. Vestem os mesmos nove materiais dos guardiões, porque nunca há
 * dois em cena; quem entra os pinta com a sua paleta (`masterPaint`).
 */
import { STARS } from '../world/crowford';
import { type AnimationClip, BoxGeometry, type BufferGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, Group, type Object3D, PointLight, Quaternion, TorusGeometry, TubeGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import type { MasterKind } from '../game/duelists';
import { CROWFOE_MATERIALS } from './crowfoes';
import { OBSCURE_MATERIALS, shard } from './obscuros';
import { bare, type Body, both, bracers, cape, collar, eyes, gem, greaves, hair, outfitOf, paintOf, pauldrons, plate, torus, tube, v } from './guardians';
import { part } from './lamps';
import { choreographer, type Stance } from './moves';
import { chop, type Strike } from './scythe';
import { ball, box, dome, feather, type Outfit, rim } from './tailor';
import type { Weapon } from './cast';

const H = 'DEF-head', CHEST = 'DEF-spine003', BELLY = 'DEF-spine001', up = new Vector3(0, 1, 0), out = new Vector3(0, 0, 1);
/** O rosto: sobrancelha, nariz e boca, para ler gente de perto. Barba, quando há, vem por cima. */
const face = (t: Parameters<Body['wear']>[0]) => {
  eyes(t, 1.705, 0.112, 0.032, 0.018);
  t.rigid(H, 'guarda-cabelo', box(-0.045, 1.734, 0.115, 0.052, 0.012, 0.02), box(0.045, 1.734, 0.115, 0.052, 0.012, 0.02));
  t.rigid(H, 'guarda-pele', box(0, 1.678, 0.124, 0.024, 0.05, 0.026));
};
/** Tira de pano ou de couro que cruza o peito, do ombro `s` até o quadril do outro lado. */
const strap = (s: number, z: number, thick = 0.032) => bare(new CylinderGeometry(thick, thick, 0.58, 5).scale(1, 1, 0.45).rotateZ(-s * 0.62).translate(0, 1.27, z));
/** Uma lasca pontuda: a lâmina de uma faca, com o fio em +x. */
const knife = (long: number, wide: number, bend: number) => bare(plate([[0, 0], [wide, 0.02], [wide * 1.1 + bend * 0.4, long * 0.55], [bend, long], [bend * 0.35, long * 0.6]], 0.014));

type Look = Omit<Body, 'weapon' | 'carry'>;
const LOOKS: Readonly<Record<MasterKind, Look>> = {
  // Soldado de viagem: chapéu de aba larga empurrado para trás, meia capa num ombro só, polaina enrolada até o joelho.
  'mestre-lanca': {
    bulk: 0.98, chest: 'guarda-pano', arms: 'guarda-pano', glow: 0.1, cape: cape(0.92, 0.95, 0.08, 0.07),
    paint: { 'guarda-pele': '#d2a37c', 'guarda-pano': '#a8553a', 'guarda-barra': '#efd3a0', 'guarda-malha': '#6b4a3c', 'guarda-placa': '#b9b4ae', 'guarda-friso': '#ffe3ae', 'guarda-cabelo': '#4a3026', 'guarda-olho': '#fff1cf', 'guarda-cabo': '#8f6a48' },
    wear(t) {
      face(t);
      // Empurrado para trás, para o rosto aparecer de cima: a aba sobe na testa.
      const back = (g: BufferGeometry) => g.translate(0, -1.76, 0).rotateX(-0.62).translate(0, 1.79, -0.05) as BufferGeometry;
      t.rigid(H, 'guarda-malha', back(dome(0, 1.765, 0, 0.118, [1, 0.86, 1.04], 0.5)), back(new ConeGeometry(0.212, 0.06, 22, 1, true).deleteAttribute('uv').translate(0, 1.775, 0) as BufferGeometry));
      t.rigid(H, 'guarda-friso', back(torus(0.21, 0.013, 26).rotateX(Math.PI / 2).translate(0, 1.747, 0)));
      t.rigid(H, 'guarda-cabelo', ball(0, 1.745, -0.02, 0.118, 0.07, 0.116));
      t.rigid(H, 'guarda-cabelo', ball(0, 1.62, 0.088, 0.062, 0.05, 0.04), box(0, 1.652, 0.12, 0.07, 0.014, 0.02));
      t.skirt('guarda-pano', 0.03, 0.62, { lift: 0, gap: 0.12, flare: 1 });
      t.skirt('guarda-barra', 0.6, 0.67, { lift: 0.004, gap: 0.12, flare: 1 });
      t.band({ material: 'guarda-friso', center: v(0, 1.03, 0), normal: up, width: 0.05, lift: 0.026, reach: 0.34 });
      t.rigid(CHEST, 'guarda-barra', strap(1, 0.158));
      const at = t.joint('DEF-upper_armR');
      t.rigid('DEF-upper_armR', 'guarda-placa', dome(at.x - 0.03, at.y - 0.004, at.z, 0.12), dome(at.x - 0.07, at.y - 0.05, at.z, 0.1));
      t.rigid('DEF-upper_armR', 'guarda-friso', rim(at.x - 0.03, at.y - 0.004, at.z, 0.12, [1, 1, 1]));
      bracers(t);
      // Polainas: três voltas de pano claro em cada canela.
      both((_s, side) => { const shin = t.joint(`DEF-shin${side}`), foot = t.joint(`DEF-foot${side}`); for (const k of [0.25, 0.5, 0.75]) t.band({ material: 'guarda-barra', center: shin.clone().lerp(foot, k), normal: up, width: 0.04, lift: 0.014, reach: 0.13 }); });
    },
  },
  // Magra e enfaixada: lenço comprido que voa atrás, cabelo preso, bainhas de faca na coxa e no peito.
  'mestre-facas': {
    bulk: 0.82, chest: 'guarda-pano', arms: 'guarda-pele', glow: 0.12, cape: cape(1.18, 0.34, 0.12, 0.1), plume: hair(0.5, 0.052, 0.7),
    paint: { 'guarda-pele': '#b98461', 'guarda-pano': '#2f6d70', 'guarda-barra': '#f0a24e', 'guarda-malha': '#2c4148', 'guarda-placa': '#d4dade', 'guarda-friso': '#ffc983', 'guarda-cabelo': '#2a2230', 'guarda-olho': '#d6fff6', 'guarda-cabo': '#54464a' },
    wear(t) {
      face(t);
      // O lenço enrolado no pescoço, até o queixo, e a faixa da testa.
      t.rigid(CHEST, 'guarda-barra', torus(0.1, 0.034, 18).rotateX(Math.PI / 2 + 0.16).translate(0, 1.505, 0), torus(0.112, 0.03, 18).rotateX(Math.PI / 2 - 0.1).translate(0, 1.462, 0));
      t.rigid(H, 'guarda-barra', torus(0.116, 0.014, 22).scale(0.94, 1, 1).rotateX(Math.PI / 2 - 0.12).translate(0, 1.768, -0.008));
      t.rigid(H, 'guarda-cabelo', ball(0, 1.79, -0.118, 0.05, 0.046, 0.05));
      t.skirt('guarda-malha', 0.03, 0.34, { lift: 0.002, gap: 0.5, flare: 1.1 });
      t.band({ material: 'guarda-barra', center: v(0, 1.05, 0), normal: up, width: 0.075, lift: 0.022, reach: 0.34 });
      t.rigid(CHEST, 'guarda-cabo', strap(-1, 0.138, 0.024));
      t.rigid(CHEST, 'guarda-placa', ...[-0.11, 0, 0.11].map((k) => knife(0.12, 0.022, 0.004).rotateZ(0.95).translate(-k * 0.7, 1.27 + k, 0.158) as BufferGeometry));
      both((s, side) => {
        const thigh = t.joint(`DEF-thigh${side}`), a = t.joint(`DEF-forearm${side}`), b = t.joint(`DEF-hand${side}`), along = b.clone().sub(a).normalize();
        t.rigid(`DEF-thigh${side}`, 'guarda-cabo', box(thigh.x + s * 0.085, thigh.y - 0.2, thigh.z + 0.02, 0.03, 0.19, 0.06));
        t.rigid(`DEF-thigh${side}`, 'guarda-friso', box(thigh.x + s * 0.09, thigh.y - 0.09, thigh.z + 0.02, 0.028, 0.05, 0.03));
        for (const k of [0.3, 0.48, 0.66, 0.84]) t.band({ material: 'guarda-barra', center: a.clone().lerp(b, k), normal: along, width: 0.03, lift: 0.011, reach: 0.12 });
      });
    },
  },
  // Manto curto de lã por cima dos ombros, trança comprida, aljava cheia nas costas.
  'mestre-arco': {
    bulk: 0.86, chest: 'guarda-malha', arms: 'guarda-malha', glow: 0.1, plume: hair(0.86, 0.04, 0.62),
    paint: { 'guarda-pele': '#8f5f47', 'guarda-pano': '#e2d3ae', 'guarda-barra': '#b8472f', 'guarda-malha': '#5d6a43', 'guarda-placa': '#c9b184', 'guarda-friso': '#fff0c4', 'guarda-cabelo': '#e9e4da', 'guarda-olho': '#eaffc8', 'guarda-cabo': '#7a5236' },
    wear(t) {
      face(t);
      collar(t, 'guarda-pano', 0.1, 0.31, 1.4, 0.24);
      t.rigid(CHEST, 'guarda-barra', torus(0.306, 0.013, 28).scale(1, 1, 1).rotateX(Math.PI / 2).translate(0, 1.29, -0.012), torus(0.24, 0.011, 28).rotateX(Math.PI / 2).translate(0, 1.36, -0.012));
      collar(t, 'guarda-pano', 0.112, 0.1, 1.53, 0.06);
      t.skirt('guarda-malha', 0.03, 0.78, { lift: 0, gap: 0.22, flare: 0.92 });
      t.skirt('guarda-barra', 0.76, 0.82, { lift: 0.003, gap: 0.22, flare: 0.92 });
      t.band({ material: 'guarda-cabo', center: v(0, 1.03, 0), normal: up, width: 0.055, lift: 0.024, reach: 0.34 });
      // Duas penas presas acima da orelha.
      t.rigid(H, 'guarda-barra', feather(v(-0.1, 1.77, -0.03), v(-0.4, 1, -0.7), out, 0.24, 0.05, 0.012), feather(v(-0.1, 1.75, -0.05), v(-0.6, 0.7, -0.9), out, 0.18, 0.045, 0.012));
      // A aljava, atravessada nas costas, com as pontas de pena para fora do ombro esquerdo.
      const lean = (g: BufferGeometry) => g.rotateZ(-0.42).translate(0.05, 1.3, -0.235) as BufferGeometry;
      t.rigid(CHEST, 'guarda-cabo', lean(tube(0.07, 0.055, 0.5, 10)));
      t.rigid(CHEST, 'guarda-friso', lean(torus(0.07, 0.011, 16).rotateX(Math.PI / 2).translate(0, 0.24, 0)));
      t.rigid(CHEST, 'guarda-barra', ...[[-0.03, 0.02], [0.025, 0.028], [0, -0.03], [0.035, -0.012], [-0.036, -0.02]].map(([x, z], i) => lean(box(x!, 0.33 + 0.02 * (i % 3), z!, 0.03, 0.13, 0.008))));
      bracers(t);
      greaves(t);
    },
  },
  // Largo, de braço nu e barba trançada, com a corrente dando a volta no peito e um colar de ferro de sineiro.
  'mestre-mangual': {
    bulk: 1.3, chest: 'guarda-malha', arms: 'guarda-pele', glow: 0.06,
    paint: { 'guarda-pele': '#a9745a', 'guarda-pano': '#574a7c', 'guarda-barra': '#c3b2ee', 'guarda-malha': '#433b58', 'guarda-placa': '#aeb3c4', 'guarda-friso': '#e6e2ff', 'guarda-cabelo': '#8a3f2a', 'guarda-olho': '#efe6ff', 'guarda-cabo': '#6a5560' },
    wear(t) {
      face(t);
      // Careca, de barba em três tranças.
      t.rigid(H, 'guarda-cabelo', ball(0, 1.612, 0.078, 0.086, 0.062, 0.056), box(0, 1.65, 0.124, 0.09, 0.02, 0.022), ...[-0.042, 0, 0.042].flatMap((x) => [0, 1, 2].map((i) => ball(x * (1 - 0.1 * i), 1.555 - 0.05 * i, 0.115 + 0.008 * i, 0.021 - 0.003 * i, 0.03, 0.02))));
      t.rigid(CHEST, 'guarda-placa', torus(0.135, 0.03, 20).scale(1.12, 1, 1).rotateX(Math.PI / 2 - 0.14).translate(0, 1.485, 0));
      t.rigid(CHEST, 'guarda-friso', gem(0, 1.42, 0.165, 0.034, 1.3));
      // A corrente do sino: elos deitados e em pé, um depois do outro, do ombro ao quadril.
      t.rigid(CHEST, 'guarda-placa', ...Array.from({ length: 8 }, (_, i) => (new TorusGeometry(0.03, 0.01, 4, 10).deleteAttribute('uv') as BufferGeometry).scale(0.75, 1.15, 1).rotateY(i % 2 ? 1.2 : 0.1).rotateZ(0.66).translate(0.17 - i * 0.048, 1.45 - i * 0.052, 0.19 + 0.012 * Math.sin(i * 0.45)) as BufferGeometry));
      t.skirt('guarda-pano', 0.03, 0.92, { lift: 0, gap: 0.3, flare: 1 });
      t.skirt('guarda-barra', 0.9, 0.98, { lift: 0.004, gap: 0.3, flare: 1 });
      t.band({ material: 'guarda-cabo', center: v(0, 1.05, 0), normal: up, width: 0.12, lift: 0.03, reach: 0.4 });
      t.rigid(BELLY, 'guarda-placa', ball(0, 1.05, 0.2, 0.06, 0.055, 0.02));
      both((_s, side) => {
        const a = t.joint(`DEF-forearm${side}`), b = t.joint(`DEF-hand${side}`), along = b.clone().sub(a).normalize();
        for (const k of [0.42, 0.56, 0.7, 0.84]) t.band({ material: 'guarda-malha', center: a.clone().lerp(b, k), normal: along, width: 0.034, lift: 0.016, reach: 0.14 });
      });
      greaves(t);
    },
  },
  // Velho e alto: cabelo e barba brancos, casaco azul gasto, ombreira de um lado e capa rasgada.
  'mestre-montante': {
    bulk: 1.12, chest: 'guarda-pano', arms: 'guarda-pano', glow: 0.1, cape: cape(1.36, 1.2, 0.2, 0.08), plume: hair(0.62, 0.05, 1.15),
    paint: { 'guarda-pele': '#d6b094', 'guarda-pano': '#3b4f7c', 'guarda-barra': '#dcc48e', 'guarda-malha': '#3a3f52', 'guarda-placa': '#c3c8d2', 'guarda-friso': '#fff0c8', 'guarda-cabelo': '#e8e6ea', 'guarda-olho': '#fff6da', 'guarda-cabo': '#5e4a3c' },
    wear(t) {
      face(t);
      t.rigid(H, 'guarda-cabelo', ball(0, 1.602, 0.08, 0.074, 0.074, 0.05), new ConeGeometry(0.058, 0.17, 8).deleteAttribute('uv').rotateX(Math.PI).translate(0, 1.51, 0.098) as BufferGeometry, box(0, 1.652, 0.124, 0.086, 0.018, 0.022));
      collar(t, 'guarda-pano', 0.098, 0.15, 1.495, 0.12);
      t.rigid(CHEST, 'guarda-placa', bare(plate([[-0.15, 0.13], [0.15, 0.13], [0.13, -0.05], [0, -0.17], [-0.13, -0.05]], 0.03)).translate(0, 1.33, 0.162) as BufferGeometry);
      t.rigid(CHEST, 'guarda-friso', box(0, 1.33, 0.182, 0.018, 0.27, 0.012), box(0, 1.39, 0.182, 0.24, 0.016, 0.012));
      t.skirt('guarda-pano', 0.03, 1.05, { lift: 0, gap: 0.26, flare: 0.94 });
      t.skirt('guarda-barra', 1.03, 1.1, { lift: 0.004, gap: 0.26, flare: 0.94 });
      t.band({ material: 'guarda-cabo', center: v(0, 1.03, 0), normal: up, width: 0.065, lift: 0.026, reach: 0.36 });
      t.rigid(BELLY, 'guarda-friso', box(0, 1.03, 0.186, 0.07, 0.055, 0.016));
      const at = t.joint('DEF-upper_armL');
      for (const [k, r] of [[0, 0.152], [1, 0.132], [2, 0.112]] as const) { t.rigid('DEF-upper_armL', 'guarda-placa', dome(at.x + 0.03 + 0.05 * k, at.y - 0.036 * k, at.z, r)); t.rigid('DEF-upper_armL', 'guarda-friso', rim(at.x + 0.03 + 0.05 * k, at.y - 0.036 * k, at.z, r, [1, 1, 1])); }
      pauldrons(t, 0.1, 0.03);
      bracers(t);
      greaves(t);
    },
  },
  // O cientista: jaleco comprido, óculos de proteção na testa, frascos no cinto. O lado direito já não é dele: lascas pretas no ombro, no braço e na perna.
  cientista: {
    bulk: 0.96, chest: 'guarda-pano', arms: 'guarda-pano', glow: 0.2, plume: hair(0.3, 0.05, 1),
    paint: { 'guarda-pele': '#d9b79c', 'guarda-pano': '#eef1f6', 'guarda-barra': '#6f95d2', 'guarda-malha': '#39435a', 'guarda-placa': '#9fb0cc', 'guarda-friso': '#a9dcff', 'guarda-cabelo': '#d3d6e0', 'guarda-olho': '#9fe0ff', 'guarda-cabo': '#b08a4e' },
    wear(t) {
      // Um olho de gente, e o outro vermelho.
      t.rigid(H, 'guarda-olho', box(0.045, 1.705, 0.112, 0.03, 0.018, 0.024));
      t.rigid(H, 'obscuro-falha', box(-0.045, 1.71, 0.114, 0.05, 0.026, 0.026), box(-0.062, 1.62, 0.1, 0.014, 0.09, 0.02));
      t.rigid(H, 'guarda-cabelo', box(0.045, 1.736, 0.115, 0.05, 0.013, 0.02), ball(0.03, 1.612, 0.09, 0.045, 0.038, 0.032));
      t.rigid(H, 'guarda-pele', box(0.004, 1.678, 0.124, 0.022, 0.048, 0.026));
      t.rigid(H, 'guarda-cabo', torus(0.036, 0.012, 14).translate(0.05, 1.79, 0.112), torus(0.036, 0.012, 14).translate(-0.05, 1.79, 0.112), torus(0.121, 0.01, 22).scale(0.94, 1, 1).rotateX(Math.PI / 2 - 0.12).translate(0, 1.79, -0.006));
      t.rigid(H, 'guarda-friso', ball(0.05, 1.79, 0.114, 0.028, 0.028, 0.012));
      collar(t, 'guarda-pano', 0.1, 0.15, 1.49, 0.1);
      t.skirt('guarda-pano', 0.03, 1.02, { lift: 0, gap: 0.34, flare: 0.96 });
      t.skirt('guarda-barra', 1, 1.06, { lift: 0.004, gap: 0.34, flare: 0.96 });
      t.band({ material: 'guarda-cabo', center: v(0, 1.03, 0), normal: up, width: 0.05, lift: 0.026, reach: 0.34 });
      t.rigid(BELLY, 'guarda-olho', ...[0.05, 0.1, 0.145].map((x, i) => ball(x, 0.955 - 0.01 * i, 0.172 - 0.012 * i, 0.016, 0.034, 0.016)));
      // A chama no peito: um caco de fogo azul cravado, e o jaleco rasgado em volta dele.
      const lick = (x: number, y: number, r: number, h: number, lean: number) => bare(new ConeGeometry(r, h, 6).translate(0, h / 2, 0).rotateZ(lean).rotateX(0.32).translate(x, y, 0.15));
      t.rigid(CHEST, 'obscuro', ball(0.03, 1.35, 0.085, 0.175, 0.205, 0.085));
      t.rigid(CHEST, 'guarda-olho', gem(0.02, 1.33, 0.185, 0.085, 1.45), lick(0.02, 1.36, 0.075, 0.27, -0.1), lick(0.09, 1.34, 0.05, 0.19, -0.5), lick(-0.05, 1.34, 0.045, 0.17, 0.45), gem(0.1, 1.24, 0.16, 0.03, 1.8));
      t.rigid(CHEST, 'obscuro-falha', ...[0.5, 1.7, 2.9, 4.1, 5.3].map((a, i) => box(0, 0.145, 0, 0.018, 0.08 + 0.03 * (i % 2), 0.012).rotateZ(a).translate(0.03, 1.345, 0.162)));
      // As lascas do outro lado.
      const s = t.joint('DEF-upper_armR'), e = t.joint('DEF-forearmR'), hand = t.joint('DEF-handR'), knee = t.joint('DEF-shinR');
      t.rigid('DEF-upper_armR', 'obscuro', shard(0.5, 0.1, 0.09, 3, 0.1).rotateZ(0.75).translate(s.x + 0.02, s.y + 0.02, s.z), shard(0.38, 0.08, 0.08, 5, 0.1).rotateZ(1.25).translate(s.x - 0.02, s.y - 0.01, s.z - 0.05), shard(0.3, 0.07, 0.07, 8, 0.1).rotateZ(0.25).rotateX(-0.4).translate(s.x + 0.06, s.y + 0.03, s.z - 0.04));
      t.rigid('DEF-forearmR', 'obscuro', ...[0.1, 0.45, 0.8].map((k, i) => shard(0.26 - 0.03 * i, 0.055, 0.05, i * 3 + 11, 0.12).rotateX(-0.9).translate(e.x + (hand.x - e.x) * k, e.y + 0.03, e.z - 0.03)));
      t.rigid('DEF-forearmR', 'obscuro-falha', ball(e.x + (hand.x - e.x) * 0.3, e.y, e.z + 0.05, 0.1, 0.012, 0.012), ball(e.x + (hand.x - e.x) * 0.7, e.y + 0.01, e.z + 0.05, 0.07, 0.01, 0.012));
      t.rigid(CHEST, 'obscuro', shard(0.46, 0.09, 0.08, 21, 0.1).rotateX(-1.0).rotateZ(0.3).translate(-0.1, 1.42, -0.1), shard(0.36, 0.08, 0.07, 23, 0.1).rotateX(-1.25).rotateZ(0.5).translate(-0.12, 1.28, -0.1));
      t.rigid('DEF-shinR', 'obscuro', shard(0.24, 0.05, 0.05, 31, 0.1).rotateX(0.9).translate(knee.x, knee.y, knee.z + 0.04));
      bracers(t);
    },
  },
  // O décimo terceiro: casaca de professor, cabelo grisalho penteado, e o peito aberto numa constelação. As serpentes de estrela sobem pelos braços até os ombros.
  serpentario: {
    bulk: 0.98, chest: 'guarda-pano', arms: 'guarda-pano', glow: 0.2, plume: hair(0.22, 0.04, 1),
    paint: { 'guarda-pele': '#dcc0ae', 'guarda-pano': '#4a4488', 'guarda-barra': '#d9b968', 'guarda-malha': '#2f2b56', 'guarda-placa': '#c9cfe6', 'guarda-friso': '#cfdcff', 'guarda-cabelo': '#c4c8d8', 'guarda-olho': '#cfe0ff', 'guarda-cabo': '#8a6a4a' },
    wear(t) {
      t.rigid(H, 'guarda-olho', box(0.044, 1.706, 0.113, 0.032, 0.02, 0.024), box(-0.044, 1.706, 0.113, 0.032, 0.02, 0.024)); t.rigid(H, 'guarda-cabelo', box(0.045, 1.738, 0.114, 0.05, 0.013, 0.02), box(-0.045, 1.738, 0.114, 0.05, 0.013, 0.02), ball(0, 1.606, 0.092, 0.052, 0.042, 0.034)); t.rigid(H, 'guarda-pele', box(0, 1.678, 0.125, 0.022, 0.048, 0.026));
      collar(t, 'guarda-pano', 0.1, 0.17, 1.49, 0.11); t.skirt('guarda-pano', 0.03, 1.5, { lift: 0, gap: 0.3, flare: 0.92 }); t.skirt('guarda-barra', 1.46, 1.52, { lift: 0.004, gap: 0.3, flare: 0.92 });
      t.band({ material: 'guarda-barra', center: v(0, 1.05, 0), normal: up, width: 0.045, lift: 0.026, reach: 0.34 }); t.rigid(CHEST, 'guarda-barra', ...[-1, 1].map((s) => box(s * 0.085, 1.3, 0.15, 0.014, 0.42, 0.014)));
      // O peito é um pedaço de céu: o escuro, as nove estrelas dele, e os fios.
      t.rigid(CHEST, 'homunculo', ball(0, 1.32, 0.09, 0.135, 0.2, 0.085));
      const at = STARS.serpentario.at.map(([a, b]) => v(a * 0.12, 1.32 - b * 0.17, 0.178 - 0.03 * Math.abs(a))); t.rigid(CHEST, 'homunculo-estrela', ...at.map((p, i) => ball(p.x, p.y, p.z, 0.013 + 0.005 * (i % 2), 0.013 + 0.005 * (i % 2), 0.01)));
      t.rigid(CHEST, 'homunculo-fio', ...STARS.serpentario.lines.map(([a, b]) => { const p = at[a]!, q = at[b]!; return box(0, 0, 0, Math.hypot(q.x - p.x, q.y - p.y), 0.007, 0.007).rotateZ(Math.atan2(q.y - p.y, q.x - p.x)).translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2); }));
      // As duas serpentes: dão três voltas no braço, passam pelo ombro e olham por cima dele.
      for (const side of ['L', 'R'] as const) {
        const s = side === 'L' ? 1 : -1, a = t.joint(`DEF-upper_arm${side}`), e = t.joint(`DEF-forearm${side}`), w = t.joint(`DEF-hand${side}`), wind = (from: typeof a, to: typeof a, turns: number, r: number) => Array.from({ length: turns * 7 }, (_, i) => { const k = i / (turns * 7), q = k * turns * Math.PI * 2; return ball(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k + Math.sin(q) * r, from.z + (to.z - from.z) * k + Math.cos(q) * r, 0.019, 0.019, 0.019); });
        t.rigid(`DEF-forearm${side}`, 'homunculo-fio', ...wind(e, w, 2, 0.068)); t.rigid(`DEF-upper_arm${side}`, 'homunculo-fio', ...wind(a, e, 2, 0.088));
        t.rigid(CHEST, 'homunculo-fio', ...[0, 1, 2, 3, 4].map((i) => ball(s * (0.17 + 0.02 * Math.sin(i * 1.4)), 1.5 + 0.07 * i, 0.02 + 0.03 * Math.sin(i * 0.9), 0.024 - 0.002 * i, 0.03, 0.024))); t.rigid(CHEST, 'homunculo-estrela', ball(s * 0.165, 1.85, 0.07, 0.034, 0.024, 0.052), ball(s * 0.165 + 0.018, 1.862, 0.1, 0.008, 0.008, 0.008));
      }
    },
  },
  // O herdeiro do outono: camisa de colheita sem manga, capa de palha em três voltas, e trigo que ficou preso no cabelo. A palha é a silhueta dele.
  'herdeiro-outono': {
    bulk: 0.95, chest: 'guarda-pano', arms: 'guarda-pele', glow: 0.1, plume: hair(0.26, 0.05, 1.1),
    paint: { 'guarda-pele': '#b87a52', 'guarda-pano': '#a3492c', 'guarda-barra': '#f0c25a', 'guarda-malha': '#5a3a2a', 'guarda-placa': '#d8a248', 'guarda-friso': '#ffe08a', 'guarda-cabelo': '#7c3a22', 'guarda-olho': '#ffd98a', 'guarda-cabo': '#6d4b30' },
    wear(t) {
      face(t);
      // A capa de palha: feixes que caem em volta dos ombros, cada volta mais aberta que a de cima.
      const straw = (r: number, y: number, long: number, out: number, n: number, from: number) => Array.from({ length: n }, (_, i) => {
        const a = from + (i / n) * Math.PI * 2, k = 0.86 + 0.28 * ((i * 7) % 5) / 5;
        return bare(new ConeGeometry(0.026, long * k, 4).translate(0, -long * k * 0.5, 0)).rotateZ(out).rotateY(-a).translate(Math.cos(a) * r * 1.18, y, Math.sin(a) * r);
      });
      t.rigid(CHEST, 'guarda-placa', ...straw(0.12, 1.5, 0.3, 0.62, 15, 0.1), ...straw(0.17, 1.44, 0.34, 0.42, 17, 0.3));
      t.rigid(CHEST, 'guarda-barra', ...straw(0.13, 1.47, 0.36, 0.5, 16, 0.26));
      t.rigid(CHEST, 'guarda-cabo', torus(0.115, 0.022, 18).rotateX(Math.PI / 2 + 0.12).translate(0, 1.5, 0));
      // Espigas no cabelo, e o lenço de quem trabalha no sol.
      t.rigid(H, 'guarda-friso', ...[[-0.09, 0.5], [0.02, -0.2], [0.1, -0.6]].map(([x, z]) => bare(new ConeGeometry(0.016, 0.2, 4).translate(0, 0.1, 0)).rotateZ(z! * 1.2).rotateX(-0.7).translate(x!, 1.8, -0.05)));
      t.rigid(H, 'guarda-malha', torus(0.119, 0.017, 22).scale(0.94, 1, 1).rotateX(Math.PI / 2 - 0.1).translate(0, 1.765, -0.006));
      t.skirt('guarda-malha', 0.02, 0.3, { lift: 0, gap: 0.3, flare: 1.05 });
      t.band({ material: 'guarda-barra', center: v(0, 1.04, 0), normal: up, width: 0.08, lift: 0.024, reach: 0.34 });
      t.rigid(BELLY, 'guarda-placa', ...[-0.2, -0.16, 0.18, 0.21].map((x, i) => bare(new ConeGeometry(0.018, 0.26, 4).rotateZ(Math.PI + (x < 0 ? -0.2 : 0.2)).translate(x, 0.92 - 0.02 * i, 0.06 - 0.05 * (i % 2)))));
      both((_s, side) => { const a = t.joint(`DEF-forearm${side}`), b = t.joint(`DEF-hand${side}`), along = b.clone().sub(a).normalize(), shin = t.joint(`DEF-shin${side}`), foot = t.joint(`DEF-foot${side}`); for (const k of [0.55, 0.72, 0.9]) t.band({ material: 'guarda-malha', center: a.clone().lerp(b, k), normal: along, width: 0.04, lift: 0.012, reach: 0.12 }); for (const k of [0.4, 0.62, 0.84]) t.band({ material: 'guarda-cabo', center: shin.clone().lerp(foot, k), normal: up, width: 0.05, lift: 0.014, reach: 0.13 }); });
    },
  },
  // A herdeira da chuva: vestido claro e comprido, de barra molhada, a capa de chuva da mãe caída num ombro, e o cabelo preto e pesado de água até a cintura.
  'herdeira-chuva': {
    bulk: 0.82, chest: 'guarda-pano', arms: 'guarda-pano', glow: 0.14, plume: hair(0.92, 0.062, 1.05), cape: cape(1.12, 0.42, 0.04, 0.1),
    paint: { 'guarda-pele': '#d8b49e', 'guarda-pano': '#dfeaf6', 'guarda-barra': '#2f86b8', 'guarda-malha': '#4d7391', 'guarda-placa': '#a9c6da', 'guarda-friso': '#9fe4ff', 'guarda-cabelo': '#1d2c44', 'guarda-olho': '#9feaff', 'guarda-cabo': '#3f5d78' },
    wear(t) {
      face(t);
      collar(t, 'guarda-barra', 0.095, 0.14, 1.49, 0.07);
      // A saia vai até o tornozelo, e escurece onde a água bate.
      t.skirt('guarda-pano', 0.03, 1.16, { lift: 0, gap: 0.05, flare: 1.18 });
      t.skirt('guarda-malha', 1.02, 1.2, { lift: 0.004, gap: 0.05, flare: 1.2 });
      t.skirt('guarda-barra', 1.18, 1.24, { lift: 0.007, gap: 0.05, flare: 1.21 });
      t.band({ material: 'guarda-barra', center: v(0, 1.06, 0), normal: up, width: 0.11, lift: 0.02, reach: 0.34 });
      t.rigid(BELLY, 'guarda-barra', box(0.1, 0.9, 0.17, 0.05, 0.34, 0.012), box(0.16, 0.86, 0.155, 0.04, 0.42, 0.012));
      // Gotas paradas em volta dela, como contas.
      t.rigid(H, 'guarda-friso', gem(-0.12, 1.69, 0.02, 0.02, 1.7), gem(0.12, 1.69, 0.02, 0.02, 1.7), gem(0, 1.8, 0.112, 0.018, 1.6));
      t.rigid(CHEST, 'guarda-friso', ...[-0.1, -0.05, 0, 0.05, 0.1].map((x, i) => gem(x, 1.41 - 0.05 * Math.cos(x * 14), 0.15 - 0.03 * Math.abs(i - 2) * 0.4, 0.016, 1.6)));
      both((_s, side) => { const a = t.joint(`DEF-forearm${side}`), b = t.joint(`DEF-hand${side}`), along = b.clone().sub(a).normalize(); for (const k of [0.72, 0.9]) t.band({ material: 'guarda-barra', center: a.clone().lerp(b, k), normal: along, width: 0.035, lift: 0.016, reach: 0.13 }); });
    },
  },
  // O herdeiro da neve: grande, de cabeça raspada e barba com gelo, vestido com os cobertores de quem pagou. O calor de todos está nas mãos e no peito dele, em brasa.
  'herdeiro-neve': {
    bulk: 1.22, chest: 'guarda-pano', arms: 'guarda-malha', glow: 0.08,
    paint: { 'guarda-pele': '#a9b4c8', 'guarda-pano': '#7b3c3a', 'guarda-barra': '#e9dfc9', 'guarda-malha': '#47506a', 'guarda-placa': '#c9d6e8', 'guarda-friso': '#ff9a48', 'guarda-cabelo': '#eef3fb', 'guarda-olho': '#ffb45c', 'guarda-cabo': '#574238' },
    wear(t) {
      face(t);
      // Barba curta, com pontas de gelo.
      t.rigid(H, 'guarda-cabelo', ball(0, 1.625, 0.07, 0.085, 0.066, 0.06), ...[-0.06, -0.02, 0.025, 0.065].map((x, i) => bare(new ConeGeometry(0.02, 0.12 + 0.03 * (i % 2), 4).rotateZ(Math.PI).translate(x, 1.545, 0.09 - Math.abs(x) * 0.3))));
      // Os cobertores: um atravessado no peito, outro nos ombros, cada um de um pano, com listra.
      t.rigid(CHEST, 'guarda-barra', torus(0.14, 0.062, 18).scale(1.32, 1, 1).rotateX(Math.PI / 2 + 0.1).translate(0, 1.475, -0.012));
      t.rigid(CHEST, 'guarda-placa', torus(0.165, 0.045, 18).scale(1.42, 1, 1).rotateX(Math.PI / 2 - 0.08).translate(0, 1.405, -0.014));
      both((s, side) => { const at = t.joint(`DEF-upper_arm${side}`); t.rigid(`DEF-upper_arm${side}`, s > 0 ? 'guarda-pano' : 'guarda-malha', dome(at.x + s * 0.035, at.y + 0.01, at.z, 0.15)); t.rigid(`DEF-upper_arm${side}`, 'guarda-barra', rim(at.x + s * 0.035, at.y + 0.01, at.z, 0.15, [1, 1, 1])); });
      t.rigid(CHEST, 'guarda-malha', strap(1, 0.17, 0.05));
      t.skirt('guarda-pano', 0.02, 0.8, { lift: 0, gap: 0.22, flare: 1.12 });
      t.skirt('guarda-barra', 0.3, 0.36, { lift: 0.004, gap: 0.22, flare: 1.12 });
      t.skirt('guarda-malha', 0.54, 0.6, { lift: 0.004, gap: 0.22, flare: 1.12 });
      t.skirt('guarda-barra', 0.78, 0.84, { lift: 0.005, gap: 0.22, flare: 1.13 });
      t.band({ material: 'guarda-cabo', center: v(0, 1.04, 0), normal: up, width: 0.1, lift: 0.03, reach: 0.36 });
      // A brasa: no meio do peito, e nas juntas das mãos.
      t.rigid(CHEST, 'guarda-olho', gem(0, 1.29, 0.165, 0.045, 1.4));
      t.rigid(CHEST, 'guarda-friso', ...[-0.9, 0.2, 1.3, 2.6, 3.9].map((a, i) => box(0, 0.075, 0, 0.012, 0.06 + 0.02 * (i % 2), 0.01).rotateZ(a).translate(0, 1.29, 0.158)));
      both((_s, side) => { const a = t.joint(`DEF-forearm${side}`), b = t.joint(`DEF-hand${side}`), along = b.clone().sub(a).normalize(); for (const k of [0.36, 0.52, 0.68, 0.84, 0.98]) t.band({ material: 'guarda-barra', center: a.clone().lerp(b, k), normal: along, width: 0.036, lift: 0.014, reach: 0.13 }); });
    },
  },
};
/** Do lado direito dele, tudo é obscuro. A divisa não é reta: a metade de lá vai comendo a de cá. */
const lost = (x: number, y: number, z: number): boolean => x < -0.012 + 0.03 * Math.sin(y * 31) + 0.02 * Math.sin(y * 73 + z * 40);
/** O tom do corpo vai por baixo das letras, como no herói: sem ele, de longe, um vestido claro ou um cobertor viram só contorno. */
const SOLID = 0.55;
export const masterPaint = (kind: MasterKind): Record<string, AsciiMaterialDef> => (kind === 'cientista' || kind === 'serpentario' ? paintOf(LOOKS[kind]) : Object.fromEntries(Object.entries(paintOf(LOOKS[kind])).map(([name, def]) => [name, { ...def, body: SOLID }])));
export function masterOutfit(kind: MasterKind): Outfit {
  const plain = outfitOf(LOOKS[kind]);
  if (kind === 'serpentario') return { ...plain, materials: { ...plain.materials, ...CROWFOE_MATERIALS } };
  if (kind !== 'cientista') return plain;
  return { ...plain, materials: { ...plain.materials, ...OBSCURE_MATERIALS }, garment: (bone, x, y, z) => (lost(x, y, z) ? 'obscuro' : plain.garment(bone, x, y, z)) };
}

const stick = (r: number, from: number, to: number, sides = 8) => bare(new CylinderGeometry(r, r, to - from, sides).translate(0, (from + to) / 2, 0));
const wrap = (...at: readonly (readonly [y: number, r: number])[]) => at.map(([y, r]) => bare(new CylinderGeometry(r, r, 0.05, 9).translate(0, y, 0)));
/** O desenho de cada carta do Heitor, pelo número do golpe: a serpente, o xis das estrelas no chão, a torre, a lua, a estrela e a roda. */
const ARCANA: Readonly<Record<number, () => BufferGeometry[]>> = {
  2: () => { const p = Array.from({ length: 9 }, (_, i) => v(0.13 * Math.sin((i / 8) * Math.PI * 2.4), 0.3 - i * 0.075, 0)); return p.slice(1).map((q, i) => { const o = p[i]!; return box(0, 0, 0, Math.hypot(q.x - o.x, q.y - o.y) + 0.05, 0.075, 0.02).rotateZ(Math.atan2(q.y - o.y, q.x - o.x)).translate((o.x + q.x) / 2, (o.y + q.y) / 2, 0); }); },
  3: () => [box(0, 0, 0, 0.66, 0.085, 0.02).rotateZ(0.98), box(0, 0, 0, 0.66, 0.085, 0.02).rotateZ(-0.98)],
  5: () => [box(0, -0.08, 0, 0.22, 0.46, 0.02), box(0, 0.2, 0, 0.34, 0.12, 0.02), ...[-0.13, 0, 0.13].map((x) => box(x, 0.3, 0, 0.08, 0.1, 0.02))],
  6: () => [plate(Array.from({ length: 22 }, (_, i) => { const a = i < 11 ? -1.25 + (i / 10) * 2.5 : 1.0 - ((i - 11) / 10) * 2.0; return i < 11 ? [0.1 - Math.cos(a) * 0.25, Math.sin(a) * 0.29] as const : [0.23 - Math.cos(a) * 0.24, Math.sin(a) * 0.27] as const; }), 0.02)],
  8: () => [plate(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.1 : 0.27; return [Math.cos(a) * r, Math.sin(a) * r] as const; }), 0.02)],
  9: () => [torus(0.21, 0.04, 20), ...[0, 1.05, 2.09].map((a) => box(0, 0, 0, 0.4, 0.045, 0.02).rotateZ(a))],
};
/** A carta que o Heitor tira antes de um golpe, grande e acima da cabeça dele, virada para quem olha. Some na hora em que o golpe sai. */
export function tarot(): { object: Group; show(blow: number, left: number, x: number, y: number, z: number): void } {
  const object = new Group(), faces = Object.entries(ARCANA).map(([n, draw]) => { const g = new Group().add(part(bare(box(0, 0, 0, 0.62, 0.94, 0.03)), 'homunculo-carta'), part(mergeGeometries(draw().map((q) => bare(q).translate(0, 0, 0.03))), 'homunculo')); g.name = n; object.add(g); return g; });
  object.rotation.order = 'YXZ'; object.rotation.set(-0.5, Math.PI / 4, 0); object.visible = false;
  return { object, show(blow, left, x, y, z) {
    object.visible = left > 0 && blow in ARCANA; if (!object.visible) return;
    for (const f of faces) f.visible = f.name === `${blow}`;
    // Vira de lado para aparecer, e treme no fim.
    object.position.set(x, y, z); object.scale.set(Math.min(1, 0.15 + (1 - left) * 5), 1, 1); object.rotation.z = left < 0.3 ? 0.09 * Math.sin(left * 90) : 0;
  } };
}

/** O nome do pedaço do mangual que se solta do cabo: a corrente e o peso. */
export const CHAIN = 'corrente';
/** O nome da flecha no arco: só aparece enquanto ele puxa a corda. */
export const NOCKED = 'flecha';

/** A arma de cada um. Origem na mão direita; +y vai para a ponta e +x é o lado do fio. As facas são duas: a segunda vai na mão esquerda. */
export function masterWeapon(kind: MasterKind, color: string): Weapon & { second?: Object3D } {
  const light = new PointLight(color, 5, 7, 1.4), object = new Group(), made = (heel: readonly [number, number], tip: readonly [number, number], second?: Object3D): Weapon & { second?: Object3D } => {
    light.position.set(tip[0] * 0.6, tip[1] * 0.9, 0);
    light.castShadow = false;
    object.add(light);
    return { object, light, heel: v(heel[0], heel[1], 0), tip: v(tip[0], tip[1], 0), ...(second && { second }) };
  };
  if (kind === 'mestre-lanca') {
    // Folha comprida, com duas abas na base e uma borla de pano logo abaixo.
    const leaf = bare(plate([[0, 0], [0.075, 0.12], [0.06, 0.34], [0, 0.62], [-0.06, 0.34], [-0.075, 0.12]], 0.03)).translate(0, 1.24, 0), core = bare(box(0, 1.5, 0, 0.022, 0.44, 0.045)), wings = [1, -1].map((s) => bare(new ConeGeometry(0.035, 0.17, 4).rotateZ(-s * 1.25).translate(s * 0.1, 1.24, 0)));
    object.add(part(leaf, 'fio-gelo'), part(mergeGeometries([core, ...wings]), 'guarda-placa'), part(stick(0.021, -0.95, 1.24), 'guarda-cabo'), part(mergeGeometries([...wrap([1.18, 0.034], [-0.9, 0.032], [0.02, 0.028]), bare(new ConeGeometry(0.06, 0.2, 9).translate(0, 1.06, 0))]), 'guarda-barra'));
    return made([0, 1.36], [0, 1.84]);
  }
  if (kind === 'mestre-facas') {
    const one = () => new Group().add(part(knife(0.5, 0.05, -0.05).translate(-0.02, 0.09, 0), 'fio-gelo'), part(mergeGeometries([stick(0.019, -0.09, 0.08), bare(torus(0.036, 0.011, 12).translate(0, -0.12, 0))]), 'guarda-cabo'), part(bare(box(0.004, 0.085, 0, 0.1, 0.02, 0.04)), 'guarda-friso'));
    object.add(one());
    return made([0.02, 0.1], [-0.05, 0.6], one());
  }
  if (kind === 'mestre-arco') {
    // A frente do arco é +x; a corda fica do lado do corpo.
    const limb = (s: 1 | -1) => bare(new TubeGeometry(new CatmullRomCurve3([v(0, 0, 0), v(0.05, s * 0.26, 0), v(-0.05, s * 0.6, 0), v(-0.2, s * 0.82, 0), v(-0.13, s * 0.96, 0)]), 14, 0.021, 6));
    const arrow = new Group().add(part(bare(new CylinderGeometry(0.009, 0.009, 0.92, 5).rotateZ(Math.PI / 2).translate(-0.18, 0.04, 0)), 'guarda-cabo'), part(bare(new ConeGeometry(0.03, 0.12, 4).rotateZ(-Math.PI / 2).translate(0.33, 0.04, 0)), 'fio-gelo'));
    arrow.name = NOCKED;
    object.add(part(mergeGeometries([limb(1), limb(-1)]), 'guarda-cabo'), part(mergeGeometries(wrap([0, 0.034], [0.3, 0.03], [-0.3, 0.03])), 'guarda-barra'), part(bare(new CylinderGeometry(0.005, 0.005, 1.78, 4).translate(-0.17, 0, 0)), 'guarda-friso'), part(mergeGeometries([ball(-0.13, 0.96, 0, 0.026, 0.026, 0.026), ball(-0.13, -0.96, 0, 0.026, 0.026, 0.026)].map(bare)), 'guarda-placa'), arrow);
    return made([0, -0.8], [0, 0.8]);
  }
  if (kind === 'mestre-mangual') {
    // O cabo; e, presa na ponta dele, a corrente com um badalo de sino no fim. O badalo é um nó à parte: a corrente estica, e ele não.
    const links = Array.from({ length: 9 }, (_, i) => bare(new TorusGeometry(0.036, 0.012, 4, 9).scale(0.72, 1.25, 1).rotateY(i % 2 ? Math.PI / 2 : 0).translate(0, 0.05 + i * 0.07, 0))), end = 0.78;
    const bob = new Group().add(part(mergeGeometries([bare(ball(0, 0, 0, 0.135, 0.15, 0.135)), bare(new CylinderGeometry(0.05, 0.09, 0.12, 10).translate(0, -0.15, 0))]), 'guarda-placa'), part(mergeGeometries([0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * Math.PI * 2; return bare(new ConeGeometry(0.032, 0.11, 4).rotateZ(-Math.PI / 2).rotateY(a).translate(Math.cos(a) * 0.165, 0, -Math.sin(a) * 0.165)); })), 'fio-gelo')), chain = new Group().add(bob, part(mergeGeometries(links), 'guarda-friso'));
    bob.position.y = end;
    chain.name = CHAIN;
    chain.position.y = 0.66;
    object.add(part(stick(0.027, -0.34, 0.66), 'guarda-cabo'), part(mergeGeometries(wrap([0.62, 0.042], [0.36, 0.036], [-0.32, 0.04], [0.02, 0.034])), 'guarda-placa'), chain);
    return made([0, 1.3], [0, 1.75]);
  }
  if (kind === 'cientista') {
    // A garra: quatro lascas compridas que saem da mão perdida. Na outra mão, uma chama azul solta em cima da palma.
    const claws = [-0.13, -0.045, 0.045, 0.13].map((x, i) => shard(0.62 - 0.06 * Math.abs(i - 1.5), 0.05, 0.036, i * 7 + 2, 0.06).rotateZ(-x * 1.5).rotateX(0.1).translate(x * 0.6, 0.02, 0.02)), slits = claws.map((_, i) => bare(box(-0.078 + 0.052 * i, 0.3, 0.05, 0.008, 0.34, 0.01)));
    object.add(part(mergeGeometries(claws.map(bare)), 'obscuro'), part(mergeGeometries(slits), 'obscuro-falha'));
    const palm = new Group(), lick = (h: number, r: number, x: number, z: number) => bare(new ConeGeometry(r, h, 6).translate(x, h / 2, z));
    palm.add(part(mergeGeometries([lick(0.3, 0.075, 0, 0), lick(0.2, 0.05, 0.05, 0.03), lick(0.17, 0.045, -0.05, -0.02), bare(ball(0, 0.03, 0, 0.075, 0.06, 0.075))]), 'guarda-olho'));
    palm.position.set(0, 0.05, 0.02);
    palm.rotation.x = -Math.PI / 2;
    const w = made([0, 0.3], [0, 0.64], new Group().add(palm));
    light.color.set('#5fb2ff');
    light.intensity = 9;
    light.position.set(0, 0.25, 0.1);
    palm.add(light);
    return w;
  }
  if (kind === 'serpentario') {
    // Um leque de cartas numa mão, e na outra a que ele acabou de tirar, solta em cima dos dedos.
    const card = (x: number, tilt: number) => bare(box(0, 0.12, 0, 0.13, 0.2, 0.008)).rotateZ(tilt).translate(x, 0, 0), spot = (x: number, tilt: number) => bare(box(0, 0.12, 0.007, 0.04, 0.04, 0.004)).rotateZ(tilt).translate(x, 0, 0), fan = [-0.6, -0.3, 0, 0.3, 0.6];
    object.add(part(mergeGeometries(fan.map((a) => card(-a * 0.05, -a))), 'homunculo-carta'), part(mergeGeometries(fan.map((a) => spot(-a * 0.05, -a))), 'homunculo'));
    const drawn = new Group(), lone = new Group().add(part(bare(box(0, 0.2, 0, 0.17, 0.27, 0.01)), 'homunculo-carta'), part(mergeGeometries([bare(box(0, 0.2, 0.008, 0.02, 0.13, 0.006)), bare(box(0, 0.2, 0.008, 0.1, 0.02, 0.006))]), 'homunculo'));
    lone.rotation.x = -Math.PI / 2; drawn.add(lone);
    const w = made([0, 0.1], [0, 0.5], drawn); light.color.set('#a9bcff'); light.intensity = 8; light.position.set(0, 0.2, 0.1);
    return w;
  }
  if (kind === 'herdeiro-outono') {
    // Uma foice curta em cada mão: a lua de aço nasce do cabo e se fecha para a frente.
    const moon = (() => { const at = (r: number, cx: number, a: number): readonly [number, number] => [cx + Math.sin(a) * r, 0.36 - Math.cos(a) * r], out = Array.from({ length: 13 }, (_, i) => at(0.25, 0.1, -0.35 + (i / 12) * 3.5)), low = Array.from({ length: 13 }, (_, i) => at(0.19, 0.075, 3.15 - (i / 12) * 3.2)); return plate([...out, ...low], 0.02); })();
    const one = () => new Group().add(part(bare(moon.clone()), 'fio-gelo'), part(mergeGeometries([stick(0.021, -0.12, 0.16), bare(ball(0, -0.13, 0, 0.03, 0.03, 0.03))]), 'guarda-cabo'), part(mergeGeometries(wrap([0.12, 0.034], [0.02, 0.028])), 'guarda-barra'));
    object.add(one());
    return made([0.16, 0.2], [0.28, 0.6], one());
  }
  if (kind === 'herdeira-chuva') {
    // Fina como um fio de água, com uma gota na guarda.
    object.add(part(bare(plate([[-0.016, 0.1], [-0.013, 0.8], [0, 1.24], [0.013, 0.8], [0.016, 0.1]], 0.014)), 'fio-gelo'), part(mergeGeometries([bare(new TorusGeometry(0.07, 0.01, 6, 18).rotateX(Math.PI / 2).scale(1, 1, 0.6).translate(0, 0.09, 0)), bare(gem(0, 0.09, 0.05, 0.022, 1.6)), bare(gem(0, -0.14, 0, 0.024, 1.6))]), 'guarda-friso'), part(stick(0.016, -0.12, 0.08), 'guarda-cabo'));
    return made([0, 0.5], [0, 1.24]);
  }
  if (kind === 'herdeiro-neve') {
    // Mãos vazias: só a faixa, e a brasa que aparece entre os dedos.
    const one = () => new Group().add(part(mergeGeometries([bare(box(0, 0.01, 0.02, 0.1, 0.075, 0.09)), bare(torus(0.05, 0.014, 12).translate(0, -0.05, 0))]), 'guarda-barra'), part(mergeGeometries([-0.034, -0.011, 0.012, 0.035].map((x) => bare(gem(x, 0.03, 0.07, 0.014, 1.1)))), 'guarda-olho'));
    object.add(one());
    const w = made([0, -0.08], [0, 0.2], one());
    light.color.set('#ff9a4a');
    light.intensity = 5;
    return w;
  }
  // O montante: lâmina larga, duas orelhas acima da guarda, dentes no fio de tanto uso.
  const blade = bare(plate([[-0.062, 0.24], [-0.058, 1.2], [-0.034, 1.62], [0, 1.78], [0.034, 1.62], [0.056, 1.26], [0.042, 1.22], [0.058, 1.17], [0.06, 0.86], [0.044, 0.82], [0.061, 0.77], [0.062, 0.24]], 0.03)), ears = [1, -1].map((s) => bare(new ConeGeometry(0.03, 0.13, 4).rotateZ(-s * 1.1).translate(s * 0.095, 0.37, 0)));
  object.add(part(blade, 'fio-gelo'), part(mergeGeometries([bare(box(0, 0.86, 0, 0.03, 1.2, 0.042)), ...ears]), 'guarda-placa'), part(mergeGeometries([bare(new TubeGeometry(new CatmullRomCurve3([v(-0.27, 0.2, 0), v(-0.13, 0.155, 0), v(0.13, 0.155, 0), v(0.27, 0.2, 0)]), 10, 0.021, 6)), bare(ball(0, -0.5, 0, 0.046, 0.05, 0.046)), bare(ball(0.28, 0.21, 0, 0.032, 0.032, 0.032)), bare(ball(-0.28, 0.21, 0, 0.032, 0.032, 0.032))]), 'guarda-friso'), part(new BoxGeometry(0.036, 0.62, 0.036).translate(0, -0.17, 0), 'guarda-cabo'));
  return made([0, 1.22], [0, 1.76]);
}

/** O que voa: serve à flecha e à faca. A origem é o meio, e a ponta vai para +z. */
export const dart = (): Group => new Group().add(part(bare(new CylinderGeometry(0.012, 0.012, 0.7, 5).rotateX(Math.PI / 2)), 'guarda-friso'), part(bare(new ConeGeometry(0.045, 0.22, 4).rotateX(Math.PI / 2).translate(0, 0, 0.44)), 'fio-gelo'), part(mergeGeometries([bare(box(0, 0, -0.3, 0.11, 0.008, 0.14)), bare(box(0, 0, -0.3, 0.008, 0.11, 0.14))]), 'guarda-barra'));

/** Os golpes de cada um, na ordem de `duelists.ts`: o primeiro é `blow`, os outros `more`. */
export interface MasterMoves { carry: AnimationClip; blow: Strike; more: readonly Strike[] }
type Keys = readonly (readonly [time: number, pose: Stance])[];

export function masterMoves(kind: MasterKind, humanoid: Object3D, idle: AnimationClip, fist: AnimationClip): MasterMoves {
  const clip = choreographer(humanoid, idle, fist), cut = (name: string, keys: Keys, from: number, to: number): Strike => ({ clip: clip(`${kind} ${name}`, keys.map(([t, p]) => [t, p]), 30), from, to });
  const pack = (carry: Stance, blow: Strike, ...more: Strike[]): MasterMoves => ({ carry: clip(`${kind} guarda`, [[0, carry]]), blow, more });
  if (kind === 'mestre-lanca') {
    const aim: Stance = { grip: [-0.3, 1.06, -0.12], way: [0.14, 0.12, 1], edge: [1, 0, 0], low: -0.46, hips: [0, -0.12, -0.04], turn: [0, -0.4, 0], bend: [0.05, -0.35, 0], left: [0.14, 0, 0.34, 0.1], right: [-0.2, 0, -0.28, -0.9] };
    const back: Stance = { ...aim, grip: [-0.34, 1.16, -0.38], hips: [0, -0.16, -0.18], turn: [0, -0.65, 0] }, thrust: Stance = { ...aim, grip: [-0.1, 1.16, 0.46], way: [0.02, -0.04, 1], low: 0.42, hips: [0, -0.26, 0.24], turn: [0.12, 0.14, 0], bend: [0.16, 0.34, 0], left: [0.14, 0, 0.62, 0.05], right: [-0.2, 0.08, -0.44, -0.4] };
    const draw: Stance = { ...thrust, grip: [-0.26, 1.14, 0.08], low: 0.1, hips: [0, -0.2, 0.1], turn: [0.06, -0.2, 0], bend: [0.1, -0.1, 0] };
    const cock: Stance = { grip: [-0.42, 1.14, -0.06], way: [-0.95, 0.12, -0.34], edge: [0, 0, 1], low: 0.44, hips: [0, -0.14, -0.06], turn: [0, -0.8, 0], bend: [0.06, -0.5, 0], left: [0.18, 0, 0.28, 0.1], right: [-0.22, 0, -0.26, -0.7] };
    const across: Stance = { ...cock, grip: [0, 0.96, 0.5], way: [0.12, -0.12, 1], hips: [0, -0.22, 0.1], turn: [0.1, 0.1, 0], bend: [0.14, 0.1, 0] }, past: Stance = { ...cock, grip: [0.36, 1.02, 0.24], way: [0.97, 0.04, 0.2], hips: [0.04, -0.18, 0.06], turn: [0.06, 0.8, 0], bend: [0.06, 0.55, 0] };
    const crouch: Stance = { ...aim, hips: [0, -0.4, -0.02], bend: [0.3, -0.2, 0] }, air: Stance = { grip: [-0.12, 1.72, 0.12], way: [0.06, -0.5, 0.86], edge: [1, 0, 0], low: -0.4, hips: [0, 0.06, 0], turn: [0, -0.2, 0], bend: [-0.3, -0.1, 0], left: [0.2, 0.42, 0.24, 0.1], right: [-0.2, 0.2, -0.36, -0.4] }, stab: Stance = { ...air, grip: [-0.08, 1.0, 0.36], way: [0.04, -0.72, 0.7], hips: [0, -0.38, 0.12], bend: [0.42, 0, 0], left: [0.2, 0, 0.5, 0.1], right: [-0.22, 0.06, -0.36, -0.4] };
    const hop: Stance = { ...aim, hips: [0, -0.24, -0.16], bend: [0.24, -0.3, 0], left: [0.14, 0.08, 0.36, 0.1], right: [-0.2, 0.05, -0.4, -0.9] };
    return pack(aim, cut('estocada', [[0, aim], [0.36, back], [0.47, back], [0.56, thrust], [0.74, thrust], [1.15, aim]], 0.52, 0.62),
      cut('de novo', [[0, thrust], [0.2, draw], [0.27, draw], [0.35, thrust], [0.52, thrust], [0.95, aim]], 0.3, 0.39), cut('varrida', [[0, aim], [0.44, cock], [0.6, cock], [0.71, across], [0.83, past], [1.02, past], [1.4, aim]], 0.64, 0.8),
      cut('salto', [[0, aim], [0.38, crouch], [0.6, air], [0.88, air], [0.97, stab], [1.3, stab], [1.75, aim]], 0.95, 1), cut('arremetida', [[0, aim], [0.46, back], [0.7, back], [0.8, thrust], [1.16, thrust], [1.75, aim]], 0.72, 1.14), cut('recuo', [[0, aim], [0.1, hop], [0.26, hop], [0.36, aim]], 0.03, 0.27));
  }
  if (kind === 'mestre-facas') {
    const low: Stance = { grip: [-0.26, 1.08, 0.34], way: [0.3, 0.42, 0.85], edge: [0, -0.9, 0.44], free: [0.24, 1.2, 0.36], hips: [0, -0.16, 0], turn: [0.08, -0.2, 0], bend: [0.2, -0.16, 0], left: [0.2, 0, 0.3, 0.1], right: [-0.22, 0, -0.24, -0.6] };
    const wide: Stance = { ...low, grip: [-0.56, 1.34, 0.02], way: [-0.62, 0.5, 0.5], edge: [0.7, 0, 0.7], free: [0.12, 1.12, 0.38], turn: [0, -0.7, 0], bend: [0.1, -0.5, 0] }, done: Stance = { ...low, grip: [0.3, 1.04, 0.36], way: [0.9, -0.1, 0.36], edge: [0.36, 0, -0.9], free: [0.36, 1.16, -0.06], hips: [0, -0.2, 0.1], turn: [0.1, 0.6, 0], bend: [0.18, 0.5, 0], left: [0.2, 0, 0.44, 0.1] };
    const other: Stance = { ...low, grip: [-0.12, 1.12, 0.36], free: [0.56, 1.34, 0.04], turn: [0, 0.7, 0], bend: [0.1, 0.5, 0] }, after: Stance = { ...low, grip: [-0.4, 1.14, -0.08], free: [-0.24, 1.04, 0.42], hips: [0, -0.2, 0.1], turn: [0.1, -0.6, 0], bend: [0.18, -0.5, 0], right: [-0.2, 0, 0.1, -0.3], left: [0.2, 0, -0.1, 0.3] };
    const open: Stance = { ...low, grip: [-0.6, 1.56, -0.06], way: [-0.5, 0.86, -0.1], edge: [0, 0.1, 1], free: [0.6, 1.56, -0.06], hips: [0, 0, -0.06], turn: [0, 0, 0], bend: [-0.26, 0, 0] }, cross: Stance = { ...low, grip: [0.16, 0.98, 0.46], way: [0.72, -0.3, 0.6], edge: [0.3, -0.9, 0.2], free: [-0.16, 1.06, 0.5], hips: [0, -0.3, 0.2], turn: [0.3, 0, 0], bend: [0.36, 0, 0], left: [0.18, 0, 0.56, 0.1], right: [-0.2, 0.06, -0.34, -0.4] };
    const reel = (spin: number): Stance => ({ ...low, grip: [-0.5, 1.12, 0.2], way: [-0.9, 0.1, 0.4], free: [0.5, 1.12, 0.2], hips: [0, -0.3, 0], bend: [0.3, 0, 0], spin }), tuck: Stance = { ...low, grip: [0.28, 1.3, 0.24], way: [0.5, 0.8, -0.2], free: [-0.18, 1.18, 0.34], turn: [0, 0.6, 0], bend: [0.1, 0.5, 0] }, fling: Stance = { ...low, grip: [-0.5, 1.24, 0.44], way: [-0.7, 0.1, 0.7], free: [0.4, 1.1, 0.0], hips: [0, -0.2, 0.12], turn: [0.1, -0.4, 0], bend: [0.1, -0.3, 0], left: [0.2, 0, 0.46, 0.1] };
    const hop: Stance = { ...low, hips: [0, -0.26, -0.18], bend: [0.3, -0.2, 0], left: [0.2, 0.12, 0.4, 0.1], right: [-0.22, 0.06, -0.34, -0.6] };
    return pack(low, cut('direita', [[0, low], [0.28, wide], [0.37, wide], [0.47, done], [0.58, done], [0.9, low]], 0.4, 0.48),
      cut('esquerda', [[0, done], [0.16, other], [0.21, other], [0.3, after], [0.42, after], [0.8, low]], 0.22, 0.3), cut('cruz', [[0, low], [0.3, open], [0.45, open], [0.56, cross], [0.86, cross], [1.3, low]], 0.48, 0.58),
      cut('volta', [[0, reel(0)], [0.2, reel(Math.PI)], [0.38, reel(Math.PI * 2)], [0.44, { ...low, spin: Math.PI * 2 }]], 0.04, 0.36), cut('leque', [[0, low], [0.34, tuck], [0.54, tuck], [0.65, fling], [0.85, fling], [1.2, low]], 0.6, 0.65), cut('recuo', [[0, low], [0.1, hop], [0.3, hop], [0.4, low]], 0.03, 0.3));
  }
  if (kind === 'mestre-arco') {
    const rest: Stance = { grip: [-0.26, 1.08, 0.36], way: [0.3, 0.94, 0.06], edge: [0, -0.06, 1], free: [0.12, 1.06, 0.3], hips: [0, -0.08, 0], turn: [0, 0.3, 0], bend: [0.04, 0.16, 0], left: [0.2, 0, -0.16, 0.8], right: [-0.14, 0, 0.24, -0.1] };
    const nock: Stance = { ...rest, grip: [-0.18, 1.3, 0.5], way: [0.06, 1, 0], edge: [0, 0, 1], free: [0.02, 1.32, 0.34] }, draw: Stance = { ...nock, grip: [-0.12, 1.46, 0.6], free: [0.2, 1.5, -0.04], hips: [0, -0.12, 0.02], turn: [0, 0.62, 0], bend: [-0.04, 0.4, 0], left: [0.22, 0, -0.3, 0.9], right: [-0.12, 0, 0.36, -0.1] }, loose: Stance = { ...draw, grip: [-0.12, 1.43, 0.64], free: [0.46, 1.46, -0.2], bend: [0, 0.5, 0] };
    const flat = (s: Stance): Stance => ({ ...s, way: [-0.86, 0.5, 0], grip: [s.grip[0], s.grip[1] - 0.12, s.grip[2]], free: [s.free![0], s.free![1] - 0.12, s.free![2]] }), sky = (s: Stance): Stance => ({ ...s, way: [0.05, 0.42, -0.9], edge: [0, 0.9, 0.42], grip: [-0.14, 1.72, 0.42], free: s === loose ? [0.4, 1.3, -0.24] : [0.16, 1.44, 0.02], bend: [-0.34, 0.3, 0], look: [-0.4, 0, 0] });
    const kick: Stance = { ...rest, right: [-0.08, 0.86, 0.72, 0], left: [0.14, 0, -0.06, 0.4], hips: [0, -0.02, -0.06], turn: [-0.3, 0.1, 0], bend: [-0.16, 0, 0], grip: [-0.44, 1.2, 0.1], free: [0.42, 1.16, 0.12] }, lift: Stance = { ...kick, right: [-0.1, 0.5, 0.2, 0], turn: [0, 0.1, 0] };
    const leap: Stance = { ...rest, hips: [0, -0.02, -0.16], turn: [-0.12, 0.4, 0], bend: [0.2, 0.2, 0], left: [0.18, 0.3, 0.1, 0.4], right: [-0.16, 0.34, 0.46, 0] }, hop: Stance = { ...nock, hips: [0, -0.26, 0], bend: [0.2, 0.2, 0], left: [0.3, 0.06, -0.24, 0.8], right: [-0.24, 0.08, 0.26, -0.1] };
    return pack(rest, cut('chute', [[0, rest], [0.3, lift], [0.38, lift], [0.46, kick], [0.6, kick], [1, rest]], 0.42, 0.52),
      cut('flecha', [[0, nock], [0.36, draw], [0.77, draw], [0.82, loose], [1, loose], [1.25, rest]], 0.78, 0.83), cut('leque', [[0, flat(nock)], [0.42, flat(draw)], [0.89, flat(draw)], [0.95, flat(loose)], [1.12, flat(loose)], [1.4, rest]], 0.9, 0.95), cut('chuva', [[0, nock], [0.42, sky(draw)], [0.84, sky(draw)], [0.9, sky(loose)], [1.24, sky(loose)], [1.7, rest]], 0.85, 0.9),
      cut('salto', [[0, rest], [0.1, leap], [0.34, leap], [0.5, nock]], 0.04, 0.38), cut('rápida', [[0, nock], [0.2, draw], [0.41, draw], [0.46, loose], [0.6, loose], [1, rest]], 0.42, 0.47), cut('lado', [[0, rest], [0.1, hop], [0.28, hop], [0.4, nock]], 0.03, 0.3));
  }
  if (kind === 'mestre-mangual') {
    const rest: Stance = { grip: [-0.36, 1.12, 0.26], way: [-0.24, 0.9, 0.3], edge: [1, 0, 0], free: [0.3, 1.08, 0.32], hips: [0, -0.1, 0], turn: [0.04, -0.16, 0], bend: [0.08, -0.1, 0], left: [0.24, 0, 0.24, 0.1], right: [-0.26, 0, -0.18, -0.6] };
    const cock: Stance = { ...rest, grip: [-0.54, 1.44, -0.1], way: [-0.74, 0.44, -0.5], free: [0.34, 1.16, 0.34], turn: [0, -0.8, 0], bend: [0, -0.5, 0] }, across: Stance = { ...rest, grip: [-0.04, 1.2, 0.54], way: [0.16, 0.02, 1], free: [0.44, 1.1, 0.06], hips: [0, -0.18, 0.12], turn: [0.1, 0.1, 0], bend: [0.12, 0.12, 0] }, past: Stance = { ...rest, grip: [0.36, 1.1, 0.26], way: [0.98, -0.02, 0.14], free: [0.46, 1.06, -0.16], hips: [0.04, -0.16, 0.06], turn: [0.06, 0.8, 0], bend: [0.06, 0.5, 0] };
    const whirl = (spin: number): Stance => ({ ...rest, grip: [-0.6, 1.24, 0.18], way: [-0.98, 0.08, 0.16], free: [0.5, 1.16, 0.12], hips: [0, -0.2, 0], bend: [0.1, 0, 0.1], spin });
    const lift: Stance = { ...rest, grip: [-0.24, 1.78, 0.02], ...chop(-0.8, -0.1), free: [0.36, 1.3, 0.3], hips: [0, 0.02, -0.12], turn: [-0.14, -0.3, 0], bend: [-0.34, -0.2, 0] }, slam: Stance = { ...rest, grip: [-0.1, 0.94, 0.56], ...chop(1.8), free: [0.4, 0.9, 0.16], hips: [0, -0.36, 0.2], turn: [0.44, 0.1, 0], bend: [0.46, 0.1, 0], left: [0.24, 0, 0.54, 0.1], right: [-0.26, 0.06, -0.38, -0.3] };
    const cast: Stance = { ...rest, grip: [-0.12, 1.3, 0.62], way: [0.02, 0.02, 1], free: [0.42, 1.2, -0.02], hips: [0, -0.18, 0.16], turn: [0.1, 0.24, 0], bend: [0.12, 0.24, 0], left: [0.24, 0, 0.5, 0.1] }, tug: Stance = { ...rest, grip: [-0.34, 1.16, -0.06], way: [0.06, 0.1, 1], free: [0.02, 1.14, 0.3], hips: [0, -0.26, -0.2], turn: [-0.14, -0.5, 0], bend: [-0.1, -0.3, 0], left: [0.24, 0, 0.42, 0.1] };
    const hop: Stance = { ...rest, hips: [0, -0.24, 0], bend: [0.2, -0.1, 0], left: [0.34, 0.08, 0.2, 0.1], right: [-0.34, 0.06, -0.16, -0.5] };
    return pack(rest, cut('giro', [[0, rest], [0.44, cock], [0.63, cock], [0.75, across], [0.86, past], [1.02, past], [1.45, rest]], 0.68, 0.84),
      cut('volta inteira', [[0, rest], [0.4, whirl(-0.7)], [0.8, whirl(-0.9)], [1.0, whirl(Math.PI)], [1.2, whirl(Math.PI * 2)], [1.45, whirl(Math.PI * 2 + 0.2)], [1.8, { ...rest, spin: Math.PI * 2 }]], 0.85, 1.2), cut('marretada', [[0, rest], [0.5, lift], [0.9, { ...lift, bend: [-0.42, -0.2, 0] }], [1.03, slam], [1.4, slam], [1.85, rest]], 0.98, 1.04),
      cut('gancho', [[0, rest], [0.42, lift], [0.76, lift], [0.88, cast], [1.04, cast], [1.2, tug], [1.36, tug], [1.6, rest]], 0.82, 1), cut('lado', [[0, rest], [0.1, hop], [0.3, hop], [0.42, rest]], 0.04, 0.32));
  }
  if (kind === 'herdeiro-outono') {
    // Baixo e aberto, com as duas foices apontadas para o herói: quem ceifa olha antes de cortar.
    const watch: Stance = { grip: [-0.34, 1.12, 0.34], way: [-0.1, 0.62, 0.78], edge: [0.5, -0.66, 0.56], free: [0.32, 1.18, 0.32], hips: [0, -0.2, 0], turn: [0.06, -0.24, 0], bend: [0.18, -0.14, 0], left: [0.24, 0, 0.3, 0.2], right: [-0.26, 0, -0.26, -0.7] };
    const wide: Stance = { ...watch, grip: [-0.62, 1.42, -0.08], way: [-0.7, 0.6, 0.1], edge: [0.3, 0.1, 0.95], free: [0.2, 1.08, 0.4], turn: [0, -0.85, 0], bend: [0.08, -0.6, 0] }, reaped: Stance = { ...watch, grip: [0.34, 0.92, 0.32], way: [0.86, -0.34, 0.36], edge: [0.2, -0.4, -0.9], free: [0.42, 1.2, -0.12], hips: [0, -0.28, 0.12], turn: [0.14, 0.75, 0], bend: [0.22, 0.6, 0], left: [0.2, 0, 0.5, 0.1] };
    const lift: Stance = { ...watch, grip: [-0.06, 1.0, 0.4], free: [0.62, 1.4, 0], turn: [0, 0.8, 0], bend: [0.08, 0.6, 0] }, low: Stance = { ...watch, grip: [-0.44, 1.24, -0.12], free: [-0.28, 0.9, 0.4], hips: [0, -0.28, 0.1], turn: [0.14, -0.7, 0], bend: [0.22, -0.55, 0], left: [0.2, 0, -0.1, 0.3], right: [-0.2, 0, 0.16, -0.3] };
    const open: Stance = { ...watch, grip: [-0.66, 1.6, -0.02], way: [-0.6, 0.8, 0], edge: [0.8, 0.6, 0], free: [0.66, 1.6, -0.02], hips: [0, -0.02, -0.08], turn: [0, 0, 0], bend: [-0.28, 0, 0] }, shut: Stance = { ...watch, grip: [0.2, 0.98, 0.52], way: [0.76, -0.1, 0.64], edge: [0.3, -0.9, 0.3], free: [-0.2, 1.02, 0.54], hips: [0, -0.34, 0.24], turn: [0.32, 0, 0], bend: [0.38, 0, 0], left: [0.18, 0, 0.6, 0.1], right: [-0.2, 0.06, -0.36, -0.4] };
    // A guarda que segura tudo: as duas foices cruzadas na frente do rosto. Dela sai o revide.
    const wall: Stance = { ...watch, grip: [0.08, 1.44, 0.4], way: [0.6, 0.78, 0.1], edge: [0, -0.1, 1], free: [-0.08, 1.44, 0.44], hips: [0, -0.16, -0.08], turn: [0, 0, 0], bend: [0.04, 0, 0], look: [0.1, 0, 0] };
    const reel = (spin: number): Stance => ({ ...watch, grip: [-0.62, 1.06, 0.12], way: [-0.96, 0.08, 0.2], edge: [0, 0.1, -1], free: [0.62, 1.06, 0.12], hips: [0, -0.36, 0], bend: [0.26, 0, 0], spin }), sprint: Stance = { ...watch, grip: [-0.5, 0.96, -0.36], way: [-0.4, 0.2, -0.88], free: [0.5, 0.96, -0.36], hips: [0, -0.3, 0.26], turn: [0.36, 0, 0], bend: [0.3, 0, 0], left: [0.16, 0, 0.62, 0.05], right: [-0.18, 0.1, -0.46, -0.3] };
    const up_: Stance = { ...watch, grip: [-0.3, 1.86, 0], way: [0, 0.8, -0.6], edge: [0, 0.6, 0.8], free: [0.3, 1.86, 0], hips: [0, 0.06, -0.08], turn: [-0.14, 0, 0], bend: [-0.36, 0, 0] }, dig: Stance = { ...watch, grip: [-0.16, 0.62, 0.6], way: [0, -0.5, 0.86], edge: [0, -0.86, -0.5], free: [0.16, 0.62, 0.6], hips: [0, -0.46, 0.18], turn: [0.46, 0, 0], bend: [0.5, 0, 0], left: [0.24, 0, 0.5, 0.2], right: [-0.24, 0.04, -0.36, -0.4] };
    const coil: Stance = { ...watch, grip: [0.3, 1.34, 0.12], way: [0.5, 0.86, 0], free: [-0.24, 1.2, 0.3], turn: [0, 0.7, 0], bend: [0.06, 0.6, 0] }, toss: Stance = { ...watch, grip: [-0.52, 1.3, 0.46], way: [-0.6, 0.2, 0.78], free: [0.5, 1.26, 0.4], hips: [0, -0.2, 0.14], turn: [0.1, -0.5, 0], bend: [0.12, -0.4, 0], left: [0.2, 0, 0.5, 0.1] }, hop: Stance = { ...watch, hips: [0, -0.28, -0.18], bend: [0.28, -0.1, 0], left: [0.22, 0.12, 0.38, 0.1], right: [-0.24, 0.06, -0.34, -0.6] };
    const knee: Stance = { ...watch, grip: [-0.34, 0.5, 0.36], way: [-0.2, -0.3, 0.93], edge: [0, -0.95, -0.3], free: [0.3, 0.46, 0.34], hips: [0, -0.56, 0], turn: [0.2, 0, 0], bend: [0.44, 0, 0], look: [0.4, 0, 0], left: [0.2, 0, 0.36, 0.1], right: [-0.2, 0.02, -0.34, -0.2] };
    return pack(watch, cut('ceifa', [[0, watch], [0.28, wide], [0.36, wide], [0.47, reaped], [0.6, reaped], [0.95, watch]], 0.4, 0.48), cut('ceifa de volta', [[0, reaped], [0.16, lift], [0.22, lift], [0.31, low], [0.44, low], [0.85, watch]], 0.23, 0.31), cut('tesoura', [[0, watch], [0.32, open], [0.49, open], [0.6, shut], [0.9, shut], [1.35, watch]], 0.52, 0.62),
      cut('volta', [[0, reel(0)], [0.18, reel(Math.PI)], [0.36, reel(Math.PI * 2)], [0.42, { ...watch, spin: Math.PI * 2 }]], 0.04, 0.34), cut('revide', [[0, wall], [0.18, wall], [0.27, open], [0.36, shut], [0.6, shut], [1.05, watch]], 0.26, 0.36), cut('colheita', [[0, watch], [0.4, { ...reel(0), bend: [0.36, -0.4, 0] }], [0.66, { ...reel(-0.5), bend: [0.36, -0.4, 0] }], [0.82, reel(Math.PI)], [0.98, reel(Math.PI * 2.4)], [1.2, reel(Math.PI * 2.4)], [1.55, { ...watch, spin: Math.PI * 2.4 }]], 0.7, 0.98),
      cut('encalço', [[0, watch], [0.34, { ...hop, hips: [0, -0.4, -0.12] }], [0.54, { ...hop, hips: [0, -0.4, -0.12] }], [0.62, sprint], [0.88, sprint], [0.98, shut], [1.45, watch]], 0.56, 0.9), cut('preamar', [[0, watch], [0.3, { ...dig, grip: [-0.3, 0.8, 0.3], free: [0.3, 0.8, 0.3] }], [0.56, up_], [0.88, up_], [0.98, dig], [1.3, dig], [1.75, watch]], 0.92, 0.98), cut('arremesso', [[0, watch], [0.32, coil], [0.56, coil], [0.67, toss], [0.86, toss], [1.25, watch]], 0.62, 0.67),
      cut('recuo', [[0, watch], [0.1, hop], [0.28, hop], [0.36, watch]], 0.03, 0.28), cut('vazante', [[0, watch], [0.42, up_], [0.84, up_], [0.96, dig], [1.34, dig], [1.8, watch]], 0.9, 0.96), cut('joelho', [[0, watch], [0.5, knee], [9, knee]], 0, 0.1));
  }
  if (kind === 'herdeira-chuva') {
    // De lado, a espada estendida como um fio, e a outra mão atrás das costas.
    const guard: Stance = { grip: [-0.24, 1.2, 0.46], way: [0.1, 0.12, 0.98], edge: [0, -0.98, 0.12], free: [0.24, 1.08, -0.26], hips: [0, -0.1, 0], turn: [0, -0.62, 0], bend: [0, -0.3, 0], look: [0, 0.5, 0], left: [0.12, 0, -0.3, 0.9], right: [-0.12, 0, 0.3, -0.1] };
    const back: Stance = { ...guard, grip: [-0.36, 1.3, -0.02], way: [0.16, 0.1, 0.98], free: [0.32, 1.2, 0.1], hips: [0, -0.16, -0.1], turn: [0, -0.9, 0], bend: [0, -0.45, 0] }, thrust: Stance = { ...guard, grip: [-0.04, 1.34, 0.78], way: [0.02, 0.02, 1], free: [0.4, 1.3, -0.5], hips: [0, -0.24, 0.26], turn: [0.08, -0.4, 0], bend: [0.06, -0.2, 0], left: [0.14, 0.04, -0.5, 0.9], right: [-0.1, 0, 0.66, 0] };
    const wind: Stance = { ...guard, grip: [0.24, 1.4, 0.16], way: [0.86, 0.44, -0.2], edge: [-0.2, 0, -0.98], free: [-0.1, 1.2, 0.3], turn: [0, 0.5, 0], bend: [0, 0.5, 0], look: [0, -0.4, 0] }, sweep: Stance = { ...guard, grip: [-0.52, 1.16, 0.36], way: [-0.84, -0.06, 0.52], edge: [-0.5, 0, -0.86], free: [0.42, 1.2, -0.2], hips: [0, -0.2, 0.1], turn: [0.06, -0.9, 0], bend: [0.06, -0.6, 0], left: [0.18, 0, -0.34, 0.8], right: [-0.18, 0, 0.42, -0.2] };
    const dash: Stance = { ...thrust, grip: [-0.02, 1.28, 0.74], hips: [0, -0.32, 0.3], turn: [0.2, -0.3, 0], left: [0.12, 0.14, -0.6, 0.9] };
    // Para a chuva: a espada em pé, na frente do rosto, e a mão aberta para o céu.
    const hush: Stance = { ...guard, grip: [-0.08, 1.36, 0.34], way: [0, 1, 0.04], edge: [1, 0, 0], free: [0.3, 1.86, 0.16], hips: [0, 0.02, 0], turn: [0, 0, 0], bend: [-0.14, 0, 0], look: [-0.3, 0, 0], left: [0.1, 0, 0.02, 0.2], right: [-0.1, 0, 0.02, -0.2] }, order: Stance = { ...guard, grip: [-0.12, 1.4, 0.72], way: [0, 0.06, 1], free: [0.42, 1.1, -0.12], hips: [0, -0.08, 0.1], turn: [0, -0.2, 0], bend: [0.1, 0, 0], look: [0.05, 0.1, 0] };
    const ring = (spin: number): Stance => ({ ...guard, grip: [-0.6, 1.08, 0.12], way: [-0.98, -0.1, 0.1], edge: [0, 0, -1], free: [0.56, 1.3, 0], hips: [0, -0.22, 0], turn: [0, 0, 0], bend: [0.1, 0, 0], look: [0, 0, 0], spin }), hop: Stance = { ...guard, hips: [0, -0.18, -0.2], left: [0.12, 0.1, -0.5, 0.9], right: [-0.12, 0.08, 0.1, -0.1] }, side: Stance = { ...guard, hips: [0.06, -0.2, 0], bend: [0, -0.3, 0.2], left: [0.36, 0.08, -0.2, 0.7], right: [-0.02, 0, 0.3, -0.1] };
    const knee: Stance = { ...guard, grip: [-0.22, 0.72, 0.36], way: [0, -0.98, 0.16], edge: [1, 0, 0], free: [-0.1, 0.78, 0.38], hips: [0, -0.56, 0], turn: [0.1, 0, 0], bend: [0.36, 0, 0], look: [0.44, 0, 0], left: [0.16, 0, 0.34, 0.1], right: [-0.18, 0.02, -0.34, -0.2] };
    return pack(guard, cut('estocada', [[0, guard], [0.3, back], [0.4, back], [0.48, thrust], [0.62, thrust], [1, guard]], 0.44, 0.52), cut('estocada curta', [[0, thrust], [0.16, back], [0.21, back], [0.27, thrust], [0.4, thrust], [0.8, guard]], 0.22, 0.3), cut('corte largo', [[0, guard], [0.36, wind], [0.53, wind], [0.67, sweep], [0.9, sweep], [1.3, guard]], 0.56, 0.68),
      cut('fio de água', [[0, guard], [0.3, back], [0.48, back], [0.55, dash], [0.82, dash], [1.35, guard]], 0.5, 0.8), cut('gotas', [[0, guard], [0.42, hush], [1.4, hush], [1.56, order], [1.84, order], [2.1, guard]], 0.95, 1), cut('roda', [[0, guard], [0.5, ring(-0.6)], [0.8, ring(-0.6)], [0.94, ring(Math.PI)], [1.06, ring(Math.PI * 2)], [1.3, ring(Math.PI * 2)], [1.7, { ...guard, spin: Math.PI * 2 }]], 0.82, 1.05),
      cut('recuo', [[0, guard], [0.1, hop], [0.27, hop], [0.36, guard]], 0.03, 0.27), cut('de lado', [[0, guard], [0.1, side], [0.24, side], [0.33, guard]], 0.03, 0.25), cut('joelho', [[0, guard], [0.6, knee], [9, knee]], 0, 0.1));
  }
  if (kind === 'herdeiro-neve') {
    // Punhos altos, peso atrás: a guarda de quem já brigou muito em porta de casa.
    const box_: Stance = { grip: [-0.2, 1.4, 0.36], way: [0.2, 0.7, 0.68], edge: [0, -0.7, 0.7], free: [0.18, 1.36, 0.46], hips: [0, -0.16, -0.04], turn: [0, -0.3, 0], bend: [0.12, -0.16, 0], left: [0.2, 0, 0.28, 0.2], right: [-0.22, 0, -0.26, -0.6] };
    const load: Stance = { ...box_, grip: [-0.34, 1.34, 0.02], turn: [0, -0.7, 0], bend: [0.08, -0.4, 0] }, jab: Stance = { ...box_, grip: [0.0, 1.42, 0.82], way: [0, 0.2, 0.98], free: [0.26, 1.34, 0.18], hips: [0, -0.2, 0.16], turn: [0.06, 0.5, 0], bend: [0.1, 0.4, 0], left: [0.2, 0, 0.44, 0.1] }, other: Stance = { ...box_, grip: [-0.24, 1.34, 0.16], free: [-0.02, 1.42, 0.82], hips: [0, -0.2, 0.18], turn: [0.06, -0.66, 0], bend: [0.1, -0.46, 0], left: [0.2, 0, 0.5, 0.1] };
    const both_: Stance = { ...box_, grip: [-0.3, 1.2, -0.06], free: [0.3, 1.2, -0.06], hips: [0, -0.26, -0.1], turn: [0, 0, 0], bend: [0.2, 0, 0] }, shove: Stance = { ...box_, grip: [-0.12, 1.3, 0.76], way: [0, 0.7, 0.7], free: [0.12, 1.3, 0.76], hips: [0, -0.24, 0.26], turn: [0.16, 0, 0], bend: [0.14, 0, 0], left: [0.2, 0, 0.62, 0.1], right: [-0.2, 0.06, -0.38, -0.4] };
    const reach: Stance = { ...box_, grip: [-0.44, 1.5, 0.1], way: [-0.2, 0.6, 0.77], free: [0.1, 1.2, 0.3], turn: [0, -0.7, 0], bend: [0, -0.4, 0] }, grab: Stance = { ...box_, grip: [-0.02, 1.26, 0.86], way: [0, 0, 1], free: [0.24, 1.24, 0.24], hips: [0, -0.26, 0.26], turn: [0.14, 0.36, 0], bend: [0.12, 0.2, 0], left: [0.2, 0, 0.6, 0.1] }, pull: Stance = { ...box_, grip: [-0.3, 1.1, 0.24], free: [0.18, 1.16, 0.36], hips: [0, -0.24, -0.16], turn: [-0.08, -0.4, 0], bend: [0, -0.2, 0] };
    const high: Stance = { ...box_, grip: [-0.12, 1.92, 0.02], way: [0, 0.9, -0.4], free: [0.12, 1.92, 0.02], hips: [0, 0.04, -0.1], turn: [-0.14, 0, 0], bend: [-0.36, 0, 0] }, pound: Stance = { ...box_, grip: [-0.12, 0.5, 0.56], way: [0, -0.9, 0.4], free: [0.12, 0.5, 0.56], hips: [0, -0.52, 0.16], turn: [0.5, 0, 0], bend: [0.54, 0, 0], left: [0.26, 0, 0.5, 0.2], right: [-0.26, 0.04, -0.36, -0.4] };
    const curl: Stance = { ...box_, grip: [0.14, 1.24, 0.24], free: [-0.14, 1.2, 0.24], hips: [0, -0.36, 0], turn: [0.24, 0, 0], bend: [0.46, 0, 0], look: [0.3, 0, 0] }, burst: Stance = { ...box_, grip: [-0.7, 1.36, 0.16], way: [-0.96, 0.2, 0.2], free: [0.7, 1.36, 0.16], hips: [0, -0.04, 0], turn: [-0.1, 0, 0], bend: [-0.3, 0, 0], look: [-0.2, 0, 0] }, ram: Stance = { ...box_, grip: [-0.3, 1.0, 0.1], free: [0.16, 1.16, 0.2], hips: [0, -0.34, 0.28], turn: [0.4, 0.6, 0], bend: [0.3, 0.3, 0], left: [0.16, 0, 0.62, 0.05], right: [-0.2, 0.1, -0.46, -0.3] }, hop: Stance = { ...box_, hips: [0, -0.28, -0.18], left: [0.2, 0.1, 0.36, 0.1], right: [-0.22, 0.06, -0.34, -0.6] };
    // De mãos no fogo: agachado, com os braços estendidos.
    const warm: Stance = { ...box_, grip: [-0.16, 0.74, 0.66], way: [0, 0.2, 0.98], free: [0.16, 0.74, 0.66], hips: [0, -0.5, -0.06], turn: [0.24, 0, 0], bend: [0.3, 0, 0], look: [0.2, 0, 0], left: [0.24, 0, 0.3, 0.3], right: [-0.24, 0, -0.16, -0.5] }, knee: Stance = { ...box_, grip: [-0.24, 0.6, 0.34], free: [0.24, 0.62, 0.34], hips: [0, -0.56, 0], turn: [0.06, 0, 0], bend: [0.2, 0, 0], look: [0.1, 0, 0], left: [0.2, 0, 0.36, 0.1], right: [-0.22, 0.02, -0.34, -0.2] };
    return pack(box_, cut('direto', [[0, box_], [0.22, load], [0.3, load], [0.38, jab], [0.5, jab], [0.9, box_]], 0.34, 0.42), cut('esquerda', [[0, jab], [0.14, { ...load, turn: [0, 0.5, 0], bend: [0.08, 0.3, 0] }], [0.2, { ...load, turn: [0, 0.5, 0], bend: [0.08, 0.3, 0] }], [0.27, other], [0.4, other], [0.85, box_]], 0.22, 0.3), cut('empurrão', [[0, box_], [0.34, both_], [0.5, both_], [0.6, shove], [0.9, shove], [1.4, box_]], 0.54, 0.64),
      cut('agarra', [[0, box_], [0.46, reach], [0.66, reach], [0.76, grab], [0.88, grab], [1.05, pull], [1.5, box_]], 0.7, 0.86), cut('chão', [[0, box_], [0.46, high], [0.88, high], [1.01, pound], [1.4, pound], [1.85, box_]], 0.95, 1.01), cut('sopro', [[0, box_], [0.4, curl], [0.82, curl], [0.94, burst], [1.3, burst], [1.75, box_]], 0.86, 1.1), cut('ombro', [[0, box_], [0.36, both_], [0.6, both_], [0.7, ram], [1.02, ram], [1.55, box_]], 0.62, 1),
      cut('recuo', [[0, box_], [0.1, hop], [0.28, hop], [0.36, box_]], 0.03, 0.28), cut('aquece', [[0, box_], [0.5, warm], [2.2, { ...warm, bend: [0.36, 0, 0] }], [4.2, warm], [4.6, box_]], 0.6, 4.2), cut('joelho', [[0, box_], [0.6, knee], [9, knee]], 0, 0.1));
  }
  if (kind === 'serpentario') {
    // Ereto e calmo, como quem dá aula. Quem se mexe são as mãos: uma tira a carta, a outra manda as serpentes.
    const rest: Stance = { grip: [-0.22, 1.18, 0.3], way: [0.1, 0.94, 0.3], edge: [0, -0.3, 0.95], free: [0.26, 1.28, 0.32], hips: [0, -0.05, 0], turn: [0, -0.1, 0], bend: [-0.02, -0.05, 0], left: [0.15, 0, 0.18, 0.1], right: [-0.18, 0, -0.16, -0.5] };
    const draw: Stance = { ...rest, free: [0.1, 1.52, 0.36], look: [-0.14, 0.1, 0], turn: [0, 0.2, 0] };
    const cock: Stance = { ...rest, grip: [-0.46, 1.36, -0.08], way: [-0.6, 0.7, -0.3], turn: [0, -0.7, 0], bend: [0, -0.45, 0], free: [0.3, 1.2, 0.3] }, sweep: Stance = { ...rest, grip: [0.02, 1.2, 0.62], way: [0.4, 0.1, 0.9], turn: [0.08, 0.35, 0], bend: [0.1, 0.35, 0], hips: [0, -0.16, 0.14], left: [0.16, 0, 0.42, 0.1], right: [-0.2, 0.02, -0.36, -0.5] }, past: Stance = { ...sweep, grip: [0.42, 1.1, 0.28], way: [0.9, 0, 0.3], turn: [0.06, 0.7, 0] };
    const load: Stance = { ...rest, free: [0.5, 1.4, -0.06], grip: [-0.24, 1.1, 0.2], turn: [0, 0.6, 0], bend: [0, 0.35, 0] }, lash: Stance = { ...rest, free: [0.04, 1.24, 0.72], grip: [-0.44, 1.04, -0.06], turn: [0.08, -0.35, 0], bend: [0.08, -0.3, 0], hips: [0, -0.16, 0.16], left: [0.16, 0, 0.46, 0.1], right: [-0.2, 0.02, -0.34, -0.5] }, reel: Stance = { ...load, hips: [0, -0.12, -0.1] };
    const up_: Stance = { ...rest, grip: [-0.34, 1.86, 0.12], way: [-0.1, 0.98, 0.1], free: [0.36, 1.84, 0.12], hips: [0, 0.04, -0.06], turn: [-0.1, 0, 0], bend: [-0.28, 0, 0], look: [-0.3, 0, 0] }, down: Stance = { ...rest, grip: [-0.3, 0.8, 0.52], way: [0, -0.6, 0.8], free: [0.3, 0.82, 0.52], hips: [0, -0.34, 0.12], turn: [0.34, 0, 0], bend: [0.4, 0, 0], left: [0.24, 0, 0.42, 0.2], right: [-0.24, 0.04, -0.34, -0.4] }, part_: Stance = { ...rest, grip: [-0.62, 1.42, 0.16], way: [-0.7, 0.6, 0.3], free: [0.62, 1.42, 0.16], turn: [-0.06, 0, 0], bend: [-0.16, 0, 0], look: [-0.16, 0, 0] };
    const curl: Stance = { ...rest, grip: [0.08, 1.24, 0.28], free: [-0.08, 1.2, 0.28], hips: [0, -0.2, 0], bend: [0.34, 0, 0], look: [0.24, 0, 0] }, hop: Stance = { ...rest, hips: [0, -0.18, -0.16], bend: [0.16, 0, 0], left: [0.16, 0.1, 0.32, 0.1], right: [-0.2, 0.06, -0.3, -0.5] };
    return pack(rest, cut('leque', [[0, rest], [0.32, cock], [0.44, cock], [0.53, sweep], [0.64, past], [0.78, past], [1.15, rest]], 0.48, 0.58), cut('leque de volta', [[0, past], [0.2, { ...past, hips: [0, -0.12, 0] }], [0.26, past], [0.33, sweep], [0.42, cock], [0.56, cock], [1, rest]], 0.28, 0.38),
      cut('serpente', [[0, rest], [0.18, draw], [0.44, load], [0.68, load], [0.77, lash], [0.92, lash], [1.12, reel], [1.5, rest]], 0.72, 0.84), cut('treze', [[0, rest], [0.24, draw], [0.52, up_], [0.62, up_], [0.7, part_], [1.05, part_], [1.4, rest]], 0.62, 0.72), cut('baralho', [[0, rest], [0.3, cock], [0.56, cock], [0.63, past], [0.84, past], [1.2, rest]], 0.6, 0.66),
      cut('torre', [[0, rest], [0.24, draw], [0.56, up_], [0.92, up_], [1.02, down], [1.46, down], [1.95, rest]], 0.98, 1.04), cut('lua', [[0, rest], [0.24, draw], [0.36, curl], [0.66, cock], [0.78, cock], [0.85, sweep], [0.98, past], [1.5, rest]], 0.78, 0.9), cut('recuo', [[0, rest], [0.1, hop], [0.28, hop], [0.38, rest]], 0.03, 0.29),
      cut('estrela', [[0, rest], [0.24, draw], [0.5, up_], [0.86, { ...up_, look: [-0.5, 0, 0] }], [0.95, part_], [1.25, part_], [1.7, rest]], 0.84, 0.9), cut('roda', [[0, rest], [0.36, curl], [0.82, curl], [0.92, part_], [1.2, part_], [1.8, rest]], 0.86, 1.06));
  }
  if (kind === 'cientista') {
    const rest: Stance = { grip: [-0.4, 1.0, 0.16], way: [-0.14, -0.62, 0.76], edge: [0, 0.76, 0.62], free: [0.3, 1.2, 0.38], hips: [0, -0.1, 0], turn: [0.04, -0.14, 0], bend: [0.1, -0.06, 0], left: [0.18, 0, 0.26, 0.1], right: [-0.22, 0, -0.2, -0.6] };
    const cock: Stance = { ...rest, grip: [-0.5, 1.5, -0.12], way: [-0.5, 0.86, -0.1], edge: [0.5, 0, 0.86], free: [0.32, 1.18, 0.34], turn: [0, -0.75, 0], bend: [0, -0.5, 0] }, rake: Stance = { ...rest, grip: [0.04, 1.14, 0.56], way: [0.5, -0.16, 0.85], edge: [0.85, 0, -0.5], free: [0.42, 1.1, 0], hips: [0, -0.18, 0.12], turn: [0.12, 0.14, 0], bend: [0.14, 0.12, 0], left: [0.18, 0, 0.48, 0.1] }, past: Stance = { ...rake, grip: [0.36, 0.96, 0.26], way: [0.92, -0.36, 0.14], edge: [0.14, 0, -0.99], free: [0.44, 1.06, -0.2], turn: [0.1, 0.75, 0], bend: [0.12, 0.5, 0] };
    const wind: Stance = { ...past, grip: [0.24, 1.2, 0.34], way: [0.8, 0.3, 0.5] }, back: Stance = { ...rake, grip: [-0.22, 1.2, 0.56], way: [-0.5, 0, 0.86], edge: [-0.86, 0, -0.5] }, gone: Stance = { ...rake, grip: [-0.56, 1.26, 0.06], way: [-0.96, 0.2, -0.1], edge: [0, 0, -1], turn: [0.06, -0.6, 0], bend: [0.08, -0.45, 0] };
    const high: Stance = { ...rest, grip: [-0.34, 1.76, 0], way: [-0.1, 0.96, -0.25], edge: [0, 0.25, 0.96], free: [0.34, 1.72, 0.02], hips: [0, 0.03, -0.1], turn: [-0.12, 0, 0], bend: [-0.34, 0, 0], look: [-0.2, 0, 0] }, slam: Stance = { ...rest, grip: [-0.16, 0.72, 0.58], way: [0.06, -0.86, 0.5], edge: [0, 0.5, 0.86], free: [0.2, 0.8, 0.52], hips: [0, -0.42, 0.18], turn: [0.44, 0, 0], bend: [0.48, 0, 0], left: [0.2, 0, 0.54, 0.1], right: [-0.24, 0.06, -0.38, -0.3] };
    const crouch: Stance = { ...rest, hips: [0, -0.36, -0.04], bend: [0.4, -0.2, 0], grip: [-0.44, 0.78, 0.06], way: [-0.2, -0.5, 0.84] }, tear: Stance = { ...rest, grip: [-0.1, 1.5, 0.56], way: [0.1, 0.72, 0.68], edge: [0, 0.68, -0.72], hips: [0, -0.08, 0.16], turn: [-0.06, 0.4, 0], bend: [-0.1, 0.3, 0], left: [0.18, 0, 0.5, 0.1] };
    const load: Stance = { ...rest, free: [0.42, 1.34, -0.16], turn: [0, 0.6, 0], bend: [0, 0.4, 0] }, throwing: Stance = { ...rest, free: [0.06, 1.36, 0.66], grip: [-0.5, 1.1, -0.12], way: [-0.5, -0.5, -0.4], hips: [0, -0.16, 0.1], turn: [0.08, -0.35, 0], bend: [0.1, -0.3, 0], left: [0.18, 0, 0.46, 0.1] };
    const curl: Stance = { ...rest, grip: [-0.12, 1.24, 0.3], way: [0.3, 0.6, 0.7], free: [0.1, 1.22, 0.3], hips: [0, -0.34, 0], turn: [0.3, 0, 0], bend: [0.5, 0, 0], look: [0.3, 0, 0] }, burst: Stance = { ...rest, grip: [-0.66, 1.5, 0.1], way: [-0.8, 0.5, 0.3], edge: [0, 0.4, -0.9], free: [0.66, 1.5, 0.1], hips: [0, 0.02, 0], turn: [-0.12, 0, 0], bend: [-0.34, 0, 0], look: [-0.3, 0, 0] };
    const hop: Stance = { ...rest, hips: [0, -0.24, -0.18], bend: [0.24, -0.1, 0], left: [0.18, 0.12, 0.36, 0.1], right: [-0.22, 0.06, -0.34, -0.6] }, ram: Stance = { ...rest, grip: [-0.06, 1.24, 0.62], way: [0.02, 0.04, 1], edge: [0, 1, 0], free: [0.44, 1.0, -0.24], hips: [0, -0.24, 0.24], turn: [0.24, 0.2, 0], bend: [0.24, 0.2, 0], left: [0.16, 0, 0.58, 0.05], right: [-0.2, 0.1, -0.44, -0.4] };
    // A sentença: a mão de gente aperta a chama do peito, o corpo se abre, e a garra desce de uma vez.
    const hold: Stance = { ...rest, free: [0.04, 1.36, 0.24], hips: [0, -0.06, 0], bend: [0.24, 0, 0], look: [0.24, 0, 0] }, wide: Stance = { ...burst, hips: [0, 0.05, 0], bend: [-0.26, 0, 0] }, over: Stance = { ...rest, grip: [-0.34, 1.02, 0.2], free: [0.26, 0.98, 0.14], hips: [0, -0.03, 0], turn: [0, 0, 0], bend: [0.06, 0, 0], look: [0.34, 0, 0] };
    return pack(rest, cut('garra', [[0, rest], [0.32, cock], [0.43, cock], [0.51, rake], [0.6, past], [0.72, past], [1.1, rest]], 0.46, 0.56),
      cut('garra de volta', [[0, past], [0.17, wind], [0.25, wind], [0.31, back], [0.39, gone], [0.52, gone], [1, rest]], 0.27, 0.36), cut('cravada', [[0, rest], [0.48, high], [0.9, high], [1.01, slam], [1.42, slam], [1.9, rest]], 0.96, 1.02), cut('some', [[0, rest], [0.3, crouch], [0.78, crouch], [0.88, tear], [1.06, tear], [1.5, rest]], 0.8, 0.92),
      cut('chamas', [[0, rest], [0.36, load], [0.64, load], [0.71, throwing], [0.9, throwing], [1.25, rest]], 0.66, 0.71), cut('chuva', [[0, rest], [0.44, high], [0.86, high], [0.94, burst], [1.24, burst], [1.7, rest]], 0.85, 0.9), cut('onda', [[0, rest], [0.4, curl], [0.88, curl], [0.98, burst], [1.35, burst], [1.9, rest]], 0.92, 1.1),
      cut('recuo', [[0, rest], [0.1, hop], [0.28, hop], [0.38, rest]], 0.03, 0.29), cut('investida', [[0, rest], [0.36, crouch], [0.6, crouch], [0.7, ram], [1.04, ram], [1.6, rest]], 0.62, 1.02),
      cut('sentença', [[0, rest], [0.5, hold], [1.4, hold], [1.9, wide], [3.0, { ...wide, hips: [0, 0.09, 0], bend: [-0.32, 0, 0] }], [3.16, cock], [3.24, rake], [3.4, past], [4.2, past], [5.4, over], [9, over]], 3.2, 3.3));
  }
  const guard: Stance = { grip: [-0.2, 1.06, 0.24], way: [-0.24, 0.92, -0.2], edge: [0.2, 0.2, 1], low: 0.3, hips: [0, -0.1, 0], turn: [0.02, -0.3, 0], bend: [0.06, -0.2, 0], left: [0.2, 0, 0.3, 0.1], right: [-0.22, 0, -0.24, -0.7] };
  const cock: Stance = { ...guard, grip: [-0.38, 1.22, -0.08], way: [-0.84, 0.36, -0.42], edge: [0, 0, 1], hips: [0, -0.12, -0.08], turn: [0, -0.8, 0], bend: [0, -0.55, 0] }, across: Stance = { ...cock, grip: [0.02, 1.02, 0.5], way: [0.14, -0.08, 1], edge: [1, 0, 0], hips: [0, -0.2, 0.12], turn: [0.1, 0.1, 0], bend: [0.14, 0.12, 0], left: [0.2, 0, 0.48, 0.1] }, past: Stance = { ...across, grip: [0.36, 1.08, 0.2], way: [0.96, 0.14, 0.1], edge: [0, 0, -1], hips: [0.04, -0.16, 0.06], turn: [0.06, 0.8, 0], bend: [0.06, 0.55, 0] };
  const from: Stance = { ...past, edge: [0, 0, 1], grip: [0.34, 1.16, 0.12], way: [0.9, 0.34, -0.2] }, mid: Stance = { ...across, edge: [-1, 0, 0], way: [-0.1, -0.04, 1] }, far: Stance = { ...cock, grip: [-0.4, 1.06, 0.14], way: [-0.96, 0.1, 0.16], edge: [0, 0, -1], hips: [-0.02, -0.18, 0.08], left: [0.2, 0, 0.44, 0.1] };
  const lift: Stance = { ...guard, grip: [-0.12, 1.72, 0.02], ...chop(-0.95, -0.06), hips: [0, 0.02, -0.12], turn: [-0.14, -0.1, 0], bend: [-0.36, -0.1, 0] }, slam: Stance = { ...guard, grip: [-0.05, 0.78, 0.58], ...chop(1.9), hips: [0, -0.36, 0.2], turn: [0.44, 0, 0], bend: [0.44, 0, 0], left: [0.2, 0, 0.56, 0.1], right: [-0.24, 0.08, -0.4, -0.3] };
  const hip: Stance = { ...guard, grip: [-0.3, 1.1, -0.16], way: [0.1, 0.03, 1], edge: [1, 0, 0], hips: [0, -0.2, -0.1], turn: [0, -0.6, 0], bend: [0.1, -0.4, 0] }, lunge: Stance = { ...hip, grip: [-0.06, 1.16, 0.52], way: [0.01, -0.02, 1], hips: [0, -0.26, 0.24], turn: [0.14, 0.2, 0], bend: [0.18, 0.3, 0], left: [0.16, 0, 0.62, 0.05], right: [-0.2, 0.08, -0.44, -0.4] };
  const crouch: Stance = { ...lift, grip: [-0.24, 1.12, 0.12], ...chop(-0.5, -0.1), hips: [0, -0.42, 0], turn: [0.24, -0.1, 0], bend: [0.28, 0, 0] }, air: Stance = { ...lift, hips: [0, 0.06, 0], left: [0.22, 0.34, 0.2, 0.1], right: [-0.22, 0.24, -0.3, -0.4] }, whirl = (spin: number): Stance => ({ ...across, grip: [-0.02, 1.08, 0.46], way: [-0.5, 0, 0.86], edge: [1, 0, 0.5], turn: [0.08, 0, 0], bend: [0.1, 0, 0], spin }), hop: Stance = { ...guard, hips: [0, -0.24, 0], bend: [0.18, -0.2, 0], left: [0.3, 0.08, 0.26, 0.1], right: [-0.32, 0.06, -0.2, -0.6] };
  return pack(guard, cut('corte', [[0, guard], [0.46, cock], [0.66, cock], [0.77, across], [0.88, past], [1.04, past], [1.55, guard]], 0.7, 0.86),
    cut('volta do corte', [[0, past], [0.24, from], [0.4, from], [0.5, mid], [0.6, far], [0.8, far], [1.4, guard]], 0.44, 0.58), cut('talho', [[0, guard], [0.5, lift], [0.92, { ...lift, bend: [-0.44, -0.1, 0] }], [1.05, slam], [1.5, slam], [2, guard]], 1, 1.06), cut('estocada', [[0, guard], [0.4, hip], [0.66, hip], [0.76, lunge], [1.12, lunge], [1.65, guard]], 0.68, 1.08),
    cut('salto', [[0, guard], [0.4, crouch], [0.62, air], [0.94, air], [1.06, slam], [1.5, slam], [2, guard]], 1.02, 1.08), cut('redemoinho', [[0, guard], [0.4, whirl(-0.9)], [0.76, whirl(-1.1)], [0.96, whirl(Math.PI)], [1.16, whirl(Math.PI * 2)], [1.36, whirl(Math.PI * 2 + 0.3)], [1.75, { ...guard, spin: Math.PI * 2 }]], 0.8, 1.15), cut('lado', [[0, guard], [0.1, hop], [0.27, hop], [0.36, guard]], 0.04, 0.28));
}

const rest = new Quaternion(), aim = new Quaternion(), way = new Vector3(), down = new Vector3(0, -1, 0);
/** A corrente do mangual: solta, ela pende; no golpe, estica até `long` metros: na ponta do cabo, ou reta para a frente (`forward`). `pull`, de 0 a 1, é quanto dela o golpe já tomou. */
export function swingChain(chain: Object3D, heading: number, pull: number, long: number, forward: boolean, time: number): void {
  chain.parent!.getWorldQuaternion(rest).invert();
  way.copy(down).applyAxisAngle(out, 0.12 * Math.sin(time * 2.3)).applyQuaternion(rest);
  aim.setFromUnitVectors(up, way);
  if (pull > 0) { const to = forward ? new Vector3(Math.sin(heading), -0.06, Math.cos(heading)).normalize().applyQuaternion(rest) : up; aim.slerp(new Quaternion().setFromUnitVectors(up, to), pull); }
  chain.quaternion.copy(aim);
  chain.scale.y = 1 + pull * (long / 0.78 - 1);
  chain.children[0]!.scale.y = 1 / chain.scale.y;
}
