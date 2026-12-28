/**
 * A gente do Amparo. Cada um está num ponto diferente do caminho: uma folha no cabelo, um braço de casca, uma perna que já decidiu, e a que não se levanta
 * mais. Tudo o que é casca e folha usa os materiais `virada-*`: quando a pessoa sara, essas peças somem e o resto fica.
 */
import { CatmullRomCurve3, Group, TubeGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { chair } from './amparo';
import { ball, bare, beard, belt, type Body, both, box, CHEST, dome, face, gem, H, HIPS, sleeves, stand, torus, tube, up, v } from './folkwear';
import { tuft } from './grove';
import { part } from './lamps';
import type { Tailor } from './tailor';

const BARK = 'virada-casca', LEAF = 'virada-folha';
const leaves = (x: number, y: number, z: number, r: number, k: number) => tuft(x, y, z, r, k).deleteAttribute('uv');
const vine = (points: readonly Vector3[], r: number) => bare(new TubeGeometry(new CatmullRomCurve3([...points]), 9, r, 5));
/** Casca num braço: lascas em volta do antebraço e da mão. */
const barkArm = (t: Tailor, side: 'L' | 'R', far = false) => {
  const s = side === 'L' ? 1 : -1, a = t.joint(`DEF-forearm${side}`), b = t.joint(`DEF-hand${side}`), u = t.joint(`DEF-upper_arm${side}`);
  t.rigid(`DEF-forearm${side}`, BARK, ...[0.12, 0.42, 0.74].map((k, i) => ball(a.x + (b.x - a.x) * k, a.y + 0.004, a.z, 0.075, 0.056 - 0.004 * i, 0.06)));
  t.rigid(`DEF-hand${side}`, BARK, ball(b.x + s * 0.05, b.y, b.z, 0.07, 0.036, 0.05), ...[-1, 0, 1].map((i) => box(b.x + s * 0.15, b.y, b.z + i * 0.026, 0.13, 0.018, 0.018)));
  if (far) t.rigid(`DEF-upper_arm${side}`, BARK, ball(u.x + s * 0.06, u.y, u.z, 0.1, 0.085, 0.085), ball(u.x + s * 0.17, u.y - 0.004, u.z, 0.08, 0.062, 0.066));
};
/** Uma perna de casca, com a raiz já saindo do pé. */
const barkLeg = (t: Tailor, side: 'L' | 'R') => {
  const s = side === 'L' ? 1 : -1, k = t.joint(`DEF-shin${side}`), f = t.joint(`DEF-foot${side}`);
  t.rigid(`DEF-shin${side}`, BARK, ...[0.1, 0.45, 0.8].map((i) => ball(k.x + (f.x - k.x) * i, k.y + (f.y - k.y) * i, k.z + (f.z - k.z) * i, 0.075, 0.09, 0.08)));
  t.rigid(`DEF-foot${side}`, BARK, ball(f.x, 0.05, f.z + 0.07, 0.075, 0.05, 0.14), ...[-0.7, 0, 0.7, 2.4].map((a) => vine([v(f.x, 0.05, f.z + 0.06), v(f.x + Math.sin(a) * 0.14 + s * 0.02, 0.035, f.z + 0.06 + Math.cos(a) * 0.15), v(f.x + Math.sin(a) * 0.27, 0, f.z + 0.06 + Math.cos(a) * 0.29)], 0.018)));
};
const apron = (t: Tailor, material: string) => { t.skirt(material, 0.03, 1.4, { lift: 0.014, gap: 0.42, flare: 0.94 }); t.rigid(CHEST, material, box(0, 1.25, 0.168, 0.25, 0.3, 0.026)); };

export type ValeId = 'anselmo' | 'vera' | 'dita' | 'horacio' | 'ines';
export const AMPARO_BODIES: Readonly<Record<ValeId, Body>> = {
  // Zelador, era lenhador: largo, de barba grisalha, com um braço inteiro de casca e uma cadeira debaixo do outro.
  anselmo: {
    bulk: 1.3, size: 1.02, skin: 'gente-pele-escura', chest: 'gente-vinho', arms: 'gente-vinho', legs: 'gente-couro',
    wear(t) {
      face(t, 'gente-grisalho');
      t.rigid(H, 'gente-terra', dome(0, 1.75, -0.02, 0.135, [1, 0.86, 1.06], 0.5), torus(0.128, 0.022).rotateX(Math.PI / 2).translate(0, 1.765, -0.02));
      beard(t, 'gente-grisalho', 0.2);
      belt(t, 'gente-couro', 1.03, 0.07);
      t.rigid(CHEST, 'gente-couro', ...[-1, 1].map((s) => box(s * 0.1, 1.28, 0.162, 0.04, 0.42, 0.024)));
      t.skirt('gente-vinho', 0.02, 0.5, { gap: 0.1 });
      barkArm(t, 'L', true);
      t.rigid(CHEST, BARK, ball(0.13, 1.47, 0.02, 0.1, 0.06, 0.09), ball(0.07, 1.52, 0.03, 0.05, 0.05, 0.05));
      t.rigid(H, LEAF, leaves(0.115, 1.7, -0.03, 0.055, 3));
      t.rigid(CHEST, LEAF, leaves(0.24, 1.52, 0, 0.075, 5));
    },
    pose: stand([-0.32, 1.02, 0.1], [0, 1, 0.1], [0.3, 1.0, 0.12]), act: { free: [0.2, 1.3, 0.3], look: [-0.3, 0.2, 0], bend: [-0.02, 0.1, 0] },
    holds: () => { const c = chair(); c.scale.setScalar(0.72); c.rotation.set(0, 0, 1.5); c.position.set(-0.02, -0.06, 0.06); return new Group().add(c); },
  },
  // Médica: avental branco, mangas arregaçadas, coque apertado e a bacia que ninguém mais segura.
  vera: {
    bulk: 0.98, size: 0.96, chest: 'gente-azul', arms: 'gente-pele', legs: 'gente-azul',
    wear(t) {
      face(t);
      t.rigid(H, 'gente-cabelo', dome(0, 1.73, -0.026, 0.124, [0.97, 1, 1], 0.46), ball(0, 1.78, -0.13, 0.058, 0.055, 0.055));
      t.skirt('gente-azul', 0.03, 1.84, { gap: 0.015, flare: 0.86 });
      apron(t, 'gente-linho');
      t.rigid(CHEST, 'gente-linho', ...[-1, 1].map((s) => box(s * 0.1, 1.44, 0.11, 0.034, 0.14, 0.05)));
      both((s, side) => { const u = t.joint(`DEF-upper_arm${side}`), a = t.joint(`DEF-forearm${side}`); t.rigid(`DEF-upper_arm${side}`, 'gente-azul', ball(u.x + s * 0.09, u.y, u.z, 0.11, 0.075, 0.078), torus(0.066, 0.02, 16).rotateY(Math.PI / 2).translate(a.x - s * 0.04, a.y, a.z)); });
      belt(t, 'gente-linho', 1.04, 0.045);
      t.rigid(CHEST, 'gente-vinho', box(0, 1.29, 0.186, 0.07, 0.022, 0.008), box(0, 1.29, 0.186, 0.022, 0.07, 0.008));
    },
    pose: stand([-0.14, 1.06, 0.32], [0.05, 1, 0], [0.14, 1.06, 0.32]), act: { look: [0.12, 0.1, 0], bend: [0.08, 0, 0] },
    holds: () => new Group().add(part(bare(tube(0.2, 0.13, 0.1, 18).translate(0.13, 0.03, 0.05)), 'gente-prata'), part(bare(tube(0.18, 0.18, 0.012, 18).translate(0.13, 0.075, 0.05)), 'gente-azul')),
  },
  // Nove anos: vestido mostarda acima do joelho, meia, uma folha só, em pé no alto da cabeça, e o jornal aberto.
  dita: {
    bulk: 0.9, size: 0.7, chest: 'gente-mostarda', arms: 'gente-linho', legs: 'gente-linho',
    wear(t) {
      face(t);
      // Cabelo curto, com duas marias-chiquinhas.
      t.rigid(H, 'gente-cabelo', dome(0, 1.73, -0.024, 0.135, [1, 1, 1.02], 0.5), ...[-1, 1].map((s) => ball(s * 0.15, 1.69, -0.045, 0.058, 0.075, 0.055)));
      t.rigid(H, 'gente-vinho', ...[-1, 1].map((s) => ball(s * 0.118, 1.735, -0.04, 0.024, 0.024, 0.024)));
      t.skirt('gente-mostarda', 0.02, 1.12, { gap: 0.015, flare: 1.15 });
      t.skirt('gente-linho', 1.1, 1.2, { lift: -0.002, gap: 0.015, flare: 1.15 });
      belt(t, 'gente-vinho', 1.05, 0.03);
      t.rigid(H, LEAF, vine([v(0.01, 1.85, -0.01), v(0.02, 1.92, 0), v(0.01, 1.99, 0.02)], 0.007), ball(0.045, 2.02, 0.02, 0.055, 0.012, 0.03).rotateZ(0), ball(-0.012, 2.035, 0.03, 0.018, 0.04, 0.014));
    },
    pose: stand([-0.16, 1.2, 0.27], [0.1, 1, 0.3], [0.16, 1.2, 0.27], { look: [0.1, 0, 0] }), act: { look: [-0.5, 0.5, 0.1], bend: [-0.05, 0.12, 0] },
    holds: () => new Group().add(part(mergeGeometries([bare(box(0.06, 0.1, 0, 0.24, 0.34, 0.012).rotateY(0.28)), bare(box(0.3, 0.1, 0, 0.24, 0.34, 0.012).rotateY(-0.28))]), 'gente-linho'), part(mergeGeometries([0.2, 0.14, 0.08, 0.02].flatMap((y, i) => [bare(box(0.06, y, 0.01, i ? 0.18 : 0.2, i ? 0.016 : 0.036, 0.006).rotateY(0.28)), bare(box(0.3, y, 0.01, 0.18, 0.016, 0.006).rotateY(-0.28))])), 'gente-preto')),
  },
  // Professor de dança: colete, gravata-borboleta, os dois braços na posição de galho, e a perna direita que já se decidiu.
  horacio: {
    bulk: 0.86, size: 1.02, chest: 'gente-roxo', arms: 'gente-linho', legs: 'gente-preto',
    wear(t) {
      face(t, 'gente-prata');
      t.rigid(H, 'gente-prata', dome(0, 1.735, -0.03, 0.122, [0.96, 1, 1.02], 0.42), ball(0, 1.8, 0.05, 0.075, 0.028, 0.05), ball(0, 1.68, -0.07, 0.1, 0.09, 0.06));
      t.rigid(H, 'gente-prata', ...[-1, 1].map((s) => box(s * 0.03, 1.652, 0.12, 0.05, 0.012, 0.012).rotateZ(0)));
      t.rigid(CHEST, 'gente-linho', box(0, 1.34, 0.15, 0.1, 0.3, 0.02));
      t.rigid(CHEST, 'gente-vinho', ...[-1, 1].map((s) => gem(s * 0.034, 1.5, 0.12, 0.034)), ball(0, 1.5, 0.128, 0.014, 0.014, 0.012));
      t.rigid(CHEST, 'gente-ouro', ...[0, 1, 2].map((i) => ball(0, 1.12 + i * 0.075, 0.168, 0.012, 0.012, 0.01)));
      sleeves(t, 0.085, 'gente-linho', 'gente-linho');
      belt(t, 'gente-preto', 1.03, 0.04);
      barkLeg(t, 'R');
      t.rigid(H, LEAF, leaves(-0.1, 1.82, -0.05, 0.07, 9), leaves(0.07, 1.86, -0.06, 0.05, 12));
      t.rigid(CHEST, LEAF, leaves(-0.21, 1.5, -0.02, 0.06, 15));
    },
    pose: stand([-0.42, 1.78, 0.1], [-0.3, 1, 0.1], [0.5, 1.52, 0.12], { look: [-0.42, 0.25, 0.06], bend: [-0.05, 0, 0.05] }), act: { grip: [-0.46, 1.7, 0.14], free: [0.46, 1.66, 0.14], look: [-0.36, -0.15, 0.04], bend: [-0.05, 0, -0.04] },
  },
  // Vidreira: da cintura para baixo já é tronco. Ruiva, com o xale azul, um ninho no ombro e a mão que não fecha.
  ines: {
    bulk: 0.96, size: 0.98, chest: 'gente-azul', arms: 'gente-azul', legs: 'gente-terra',
    wear(t) {
      face(t, 'gente-cobre');
      t.rigid(H, 'gente-cobre', dome(0, 1.735, -0.028, 0.132, [1, 1.02, 1.02], 0.48), ball(0, 1.62, -0.08, 0.12, 0.17, 0.07), ball(0.09, 1.52, -0.03, 0.05, 0.12, 0.045));
      t.rigid(CHEST, 'gente-linho', tube(0.115, 0.245, 0.2, 16, true).translate(0, 1.42, -0.012));
      // O tronco sobe até a cintura, e as raízes se abrem no chão.
      t.rigid(HIPS, BARK, tube(0.19, 0.25, 0.5, 13).translate(0, 0.78, 0), tube(0.25, 0.32, 0.56, 13).translate(0, 0.28, 0), ...[0, 1, 2, 3, 4, 5, 6].map((i) => { const a = i * 0.9 + 0.2; return vine([v(Math.sin(a) * 0.2, 0.62, Math.cos(a) * 0.2), v(Math.sin(a) * 0.31, 0.2, Math.cos(a) * 0.31), v(Math.sin(a) * (0.6 + 0.12 * (i % 3)), -0.02, Math.cos(a) * (0.6 + 0.1 * (i % 2)))], 0.055); }));
      t.rigid(HIPS, LEAF, leaves(0.26, 0.66, 0.08, 0.1, 21), leaves(-0.27, 0.4, 0.1, 0.085, 24));
      barkArm(t, 'L');
      barkArm(t, 'R', true);
      t.rigid(H, LEAF, leaves(0.11, 1.84, -0.04, 0.085, 27), leaves(-0.09, 1.87, -0.06, 0.07, 30), leaves(0.01, 1.92, -0.05, 0.06, 33));
      // O ninho, com o passarinho dentro.
      t.rigid(CHEST, 'gente-couro', torus(0.062, 0.026, 14).rotateX(Math.PI / 2).translate(-0.17, 1.53, 0));
      t.rigid(CHEST, 'gente-ouro', ball(-0.17, 1.56, 0, 0.036, 0.032, 0.046), ball(-0.17, 1.592, 0.03, 0.022, 0.022, 0.022));
    },
    pose: stand([-0.3, 1.14, 0.24], [0, 1, 0.1], [0.34, 1.3, 0.24], { look: [-0.34, 0.12, 0] }), act: { free: [0.42, 1.52, 0.26], look: [-0.44, -0.2, 0], bend: [-0.05, -0.08, 0] },
  },
};
export { up };
