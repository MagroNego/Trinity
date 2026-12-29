/** Quem mora em Crowford: o carteiro dos corvos, a padeira, o gravador, a professora de céu, o aluno, a reitora e a anã que ficou do lado de fora. */
import { BoxGeometry, type BufferGeometry, ConeGeometry, CylinderGeometry, Group, type Mesh, OctahedronGeometry, SphereGeometry, TorusGeometry } from 'three';
import type { AsciiMaterialDef } from 'glifo3d';
import { ball, beard, belt, type Body, both, box, cape, CHEST, cloth, dome, face, H, sleeves, stand, torus, up, v } from './folkwear';
import { part } from './lamps';
import type { Tailor } from './tailor';

/** Entram no fim da fila de materiais, com os outros de Crowford. */
export const CROW_CLOTHS: Record<string, AsciiMaterialDef> = {
  'gente-noite': cloth('#4f5fb4'), 'gente-breu': cloth('#4a4766'), 'gente-ameixa': cloth('#8a5488'), 'gente-chama': { ...cloth('#ef7a34', 0.7), glyphs: '~*x', core: '#ffd27a' },
  'gente-signo': { glyphs: '*+x', color: '#dfe6ff', core: '#ffffff', ink: [0.7, 1], variety: 0, contour: 0, crease: 0, glow: 1.2 },
};
const bare = (g: BufferGeometry) => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv') as BufferGeometry;
const piece = (material: string, ...parts: BufferGeometry[]): Mesh[] => parts.map((g) => part(bare(g), material));
/** Um punhado de estrelas bordadas, na barra e no peito. */
const stars = (t: Tailor, at: readonly (readonly [number, number, number])[]) => t.rigid(CHEST, 'gente-signo', ...at.map(([x, y, z]) => (new OctahedronGeometry(0.018, 0).deleteAttribute('uv') as BufferGeometry).scale(1, 1.4, 0.5).translate(x, y, z)));
const glasses = (t: Tailor, material = 'gente-ouro') => t.rigid(H, material, ...[-1, 1].map((s) => torus(0.032, 0.006, 14).translate(s * 0.04, 1.672, 0.118)), box(0, 1.674, 0.122, 0.022, 0.007, 0.007));

export type CrowId = 'vicente' | 'odete' | 'ciro' | 'iolanda' | 'martim' | 'augusta' | 'brita';
export const CROW_BODIES: Readonly<Record<CrowId, Body>> = {
  // Carteiro: comprido, de chapéu largo, com gola de pena e um corvo que não sai do ombro.
  vicente: {
    bulk: 0.92, size: 1.07, chest: 'gente-breu', arms: 'gente-breu', legs: 'gente-preto',
    wear(t) {
      face(t, 'gente-grisalho'); beard(t, 'gente-grisalho', 0.07);
      t.rigid(H, 'gente-preto', dome(0, 1.75, -0.015, 0.128, [1, 1.05, 1.04], 0.5), (new CylinderGeometry(0.255, 0.27, 0.018, 20).deleteAttribute('uv') as BufferGeometry).rotateX(0.05).translate(0, 1.76, 0)); t.rigid(H, 'gente-ouro', torus(0.13, 0.012).rotateX(Math.PI / 2).translate(0, 1.785, -0.012));
      t.rigid(CHEST, 'gente-preto', ...Array.from({ length: 15 }, (_, i) => { const a = (i / 15) * Math.PI * 2; return (new ConeGeometry(0.034, 0.17, 4).deleteAttribute('uv') as BufferGeometry).rotateX(Math.PI).rotateZ(Math.sin(a) * 0.75).rotateX(-Math.cos(a) * 0.6).translate(Math.sin(a) * 0.15, 1.45, Math.cos(a) * 0.12 - 0.01); }));
      t.skirt('gente-breu', 0.02, 1.5, { gap: 0.16, flare: 0.8 }); belt(t, 'gente-couro', 1.05, 0.06);
      t.rigid(CHEST, 'gente-couro', box(0.17, 1.02, 0.1, 0.2, 0.17, 0.09)); t.rigid(CHEST, 'gente-linho', box(0.17, 1.12, 0.1, 0.13, 0.06, 0.05));
      // O corvo no ombro.
      t.rigid(CHEST, 'gente-preto', ball(0.2, 1.6, -0.02, 0.055, 0.06, 0.1), ball(0.2, 1.68, 0.05, 0.036, 0.036, 0.04), (new ConeGeometry(0.03, 0.16, 4).deleteAttribute('uv') as BufferGeometry).rotateX(-1.9).translate(0.2, 1.55, -0.14)); t.rigid(CHEST, 'gente-ouro', (new ConeGeometry(0.013, 0.05, 4).deleteAttribute('uv') as BufferGeometry).rotateX(Math.PI / 2).translate(0.2, 1.68, 0.105));
    },
    pose: stand([-0.3, 1.1, 0.24], [0, 0.6, 0.8], [0.26, 1.08, 0.2]), act: { grip: [-0.24, 1.32, 0.34], look: [0.05, 0.4, 0.05], bend: [0.02, 0.08, 0] },
    holds: () => new Group().add(...piece('gente-linho', new BoxGeometry(0.17, 0.012, 0.11).translate(0, 0.01, 0), new BoxGeometry(0.17, 0.012, 0.11).rotateY(0.3).translate(0.01, 0.026, 0)), ...piece('gente-vinho', new BoxGeometry(0.03, 0.018, 0.03).translate(0.02, 0.034, 0))),
  },
  // Padeira: larga, de lenço na cabeça, manga arregaçada, e a tábua com as estrelas.
  odete: {
    bulk: 1.28, size: 0.95, skin: 'gente-pele-escura', chest: 'gente-ameixa', arms: 'gente-pele-escura', legs: 'gente-ameixa',
    wear(t) {
      face(t); t.rigid(H, 'gente-linho', dome(0, 1.735, -0.024, 0.134, [1, 1.02, 1.04], 0.54), ball(0, 1.66, -0.135, 0.07, 0.05, 0.05), box(0.05, 1.58, -0.15, 0.05, 0.14, 0.02)); t.rigid(H, 'gente-vinho', torus(0.133, 0.014).rotateX(Math.PI / 2 - 0.12).translate(0, 1.745, -0.02));
      t.skirt('gente-ameixa', 0.03, 1.86, { gap: 0.012, flare: 0.9 }); t.skirt('gente-linho', 0.045, 1.3, { lift: 0.014, gap: 0.42, flare: 0.94 }); t.rigid(CHEST, 'gente-linho', box(0, 1.25, 0.19, 0.27, 0.3, 0.026)); belt(t, 'gente-linho', 1.04, 0.05);
      both((s, side) => { const u = t.joint(`DEF-upper_arm${side}`), a = t.joint(`DEF-forearm${side}`); t.rigid(`DEF-upper_arm${side}`, 'gente-ameixa', ball(u.x + s * 0.08, u.y, u.z, 0.12, 0.085, 0.088), torus(0.074, 0.022, 16).rotateY(Math.PI / 2).translate(a.x - s * 0.03, a.y, a.z)); });
      stars(t, [[0.07, 1.36, 0.208], [-0.05, 1.31, 0.21], [0.02, 1.2, 0.21]]);
    },
    pose: stand([-0.26, 1.16, 0.34], [0, 0.4, 0.9], [0.26, 1.16, 0.34]), act: { grip: [-0.26, 1.24, 0.4], free: [0.26, 1.24, 0.4], look: [0.06, 0.24, 0.05], bend: [0.05, 0.05, 0] },
    holds: () => new Group().add(...piece('gente-couro', new BoxGeometry(0.62, 0.025, 0.3).translate(0.26, 0, 0)), ...piece('gente-mostarda', ...Array.from({ length: 6 }, (_, i) => new OctahedronGeometry(0.052, 0).scale(1, 0.45, 1).rotateY(i).translate(0.06 + (i % 3) * 0.2, 0.034, -0.07 + Math.floor(i / 3) * 0.14)))),
  },
  // Gravador: magro, de boina e óculos na ponta do nariz, avental de couro e o dedo sujo de tinta.
  ciro: {
    bulk: 0.94, size: 0.99, chest: 'gente-linho', arms: 'gente-linho', legs: 'gente-cinza',
    wear(t) {
      face(t, 'gente-preto'); glasses(t); t.rigid(H, 'gente-preto', ball(0, 1.6, 0.1, 0.05, 0.028, 0.03), ball(0, 1.7, -0.06, 0.12, 0.1, 0.09)); t.rigid(H, 'gente-vinho', ball(0.02, 1.8, -0.02, 0.165, 0.05, 0.16), torus(0.13, 0.018).rotateX(Math.PI / 2).translate(0, 1.768, -0.01));
      t.skirt('gente-couro', 0.03, 1.16, { lift: 0.014, gap: 0.4, flare: 0.95 }); t.rigid(CHEST, 'gente-couro', box(0, 1.24, 0.165, 0.28, 0.36, 0.026)); belt(t, 'gente-couro', 1.04, 0.05); t.rigid(CHEST, 'gente-ouro', ...[-0.08, -0.03, 0.02].map((x) => box(x, 1.3, 0.186, 0.012, 0.12, 0.012)));
      both((_s, side) => { const a = t.joint(`DEF-forearm${side}`); t.rigid(`DEF-forearm${side}`, 'gente-noite', torus(0.05, 0.018, 14).rotateY(Math.PI / 2).translate(a.x, a.y, a.z)); });
    },
    pose: stand([-0.2, 1.22, 0.32], [0, 0.5, 0.86], [0.12, 1.2, 0.36], { look: [0.3, -0.1, 0], bend: [0.12, 0, 0] }), act: { grip: [-0.1, 1.24, 0.36], look: [0.34, 0.1, 0], bend: [0.14, 0.05, 0] },
    holds: () => new Group().add(...piece('gente-linho', new BoxGeometry(0.15, 0.24, 0.012).rotateX(-0.6).translate(0.08, 0.05, 0.04)), ...piece('gente-signo', new OctahedronGeometry(0.034, 0).scale(1, 1.4, 0.4).rotateX(-0.6).translate(0.08, 0.055, 0.052)), ...piece('gente-ferro', new CylinderGeometry(0.006, 0.009, 0.2, 6).rotateZ(-0.8).translate(-0.02, 0.09, 0.08))),
  },
  // Professora de céu: pequena, curvada, de coque branco, com a capa bordada de estrelas e a bengala.
  iolanda: {
    bulk: 0.95, size: 0.88, chest: 'gente-noite', arms: 'gente-noite', legs: 'gente-noite', cape: cape('gente-noite', 'gente-ouro', 1.02, 0.34),
    wear(t) {
      face(t, 'gente-prata'); glasses(t, 'gente-ferro'); t.rigid(H, 'gente-prata', dome(0, 1.735, -0.026, 0.126, [1, 1, 1.02], 0.5), ball(0, 1.84, -0.07, 0.062, 0.05, 0.062)); t.rigid(H, 'gente-ouro', (new CylinderGeometry(0.006, 0.006, 0.24, 5).deleteAttribute('uv') as BufferGeometry).rotateZ(1.2).translate(0, 1.845, -0.07));
      t.skirt('gente-noite', 0.03, 1.88, { gap: 0.012, flare: 0.84 }); sleeves(t, 0.1, 'gente-noite', 'gente-ouro'); belt(t, 'gente-ouro', 1.06, 0.035);
      stars(t, [[-0.09, 1.4, 0.15], [0.03, 1.33, 0.17], [0.1, 1.42, 0.14], [-0.05, 1.2, 0.17], [0.08, 1.16, 0.17], [0.0, 0.92, 0.2], [0.12, 0.78, 0.22], [-0.11, 0.7, 0.23]]);
    },
    pose: stand([-0.26, 0.96, 0.24], [0, 1, 0.06], [0.2, 1.06, 0.2], { bend: [0.22, 0, 0], look: [-0.3, 0, 0] }), act: { free: [0.2, 1.5, 0.3], look: [-0.5, 0.2, 0], bend: [0.1, 0.06, 0] },
    holds: () => new Group().add(...piece('gente-couro', new CylinderGeometry(0.014, 0.02, 0.98, 7).translate(0, -0.42, 0)), ...piece('gente-ouro', new SphereGeometry(0.034, 8, 7).translate(0, 0.09, 0), new TorusGeometry(0.05, 0.007, 5, 14).translate(0, 0.09, 0))),
  },
  // Aluno: comprido e ainda sem jeito, com o cachecol da escola e a capa do irmão, que é grande demais.
  martim: {
    bulk: 0.86, size: 0.98, chest: 'gente-cinza', arms: 'gente-cinza', legs: 'gente-preto', cape: cape('gente-breu', 'gente-noite', 1.16, 0.42),
    wear(t) {
      face(t); t.rigid(H, 'gente-cabelo', dome(0, 1.745, -0.02, 0.134, [1.02, 1, 1.04], 0.5), ...Array.from({ length: 6 }, (_, i) => ball(-0.09 + i * 0.036, 1.78 + 0.02 * (i % 2), 0.088, 0.03, 0.036, 0.03)));
      t.rigid(CHEST, 'gente-noite', torus(0.1, 0.036).rotateX(Math.PI / 2 - 0.2).translate(0, 1.5, 0.01), box(0.07, 1.33, 0.155, 0.075, 0.32, 0.026)); t.rigid(CHEST, 'gente-ouro', box(0.07, 1.4, 0.171, 0.076, 0.018, 0.008), box(0.07, 1.34, 0.171, 0.076, 0.018, 0.008), box(0.07, 1.2, 0.171, 0.076, 0.018, 0.008)); belt(t, 'gente-couro', 1.03, 0.045);
    },
    pose: stand([-0.2, 1.12, 0.3], [0, 0.8, 0.5], [0.18, 1.1, 0.3], { look: [0.22, 0.12, 0], bend: [0.08, 0, 0] }), act: { grip: [-0.16, 1.26, 0.34], look: [0.3, 0, 0], bend: [0.08, 0.04, 0] },
    holds: () => new Group().add(...piece('gente-linho', new SphereGeometry(0.058, 10, 8).translate(0, 0.02, 0), new CylinderGeometry(0.02, 0.024, 0.08, 8).translate(0, 0.09, 0)), ...piece('gente-signo', new SphereGeometry(0.044, 8, 6).translate(0, 0.01, 0.022))),
  },
  // Reitora: alta, reta, de cabelo de prata curto, com o casaco comprido de gola alta e o broche da casa.
  augusta: {
    bulk: 0.96, size: 1.05, chest: 'gente-preto', arms: 'gente-preto', legs: 'gente-preto', cape: cape('gente-noite', 'gente-prata', 1.3, 0.36),
    wear(t) {
      face(t, 'gente-prata'); t.rigid(H, 'gente-prata', dome(0, 1.74, -0.022, 0.13, [1, 1.02, 1.03], 0.52), ball(0.1, 1.68, -0.01, 0.032, 0.07, 0.06), ball(-0.1, 1.68, -0.01, 0.032, 0.07, 0.06));
      t.skirt('gente-preto', 0.02, 1.86, { gap: 0.1, flare: 0.78 }); t.rigid(CHEST, 'gente-prata', torus(0.088, 0.022).rotateX(Math.PI / 2 - 0.1).translate(0, 1.53, 0), ...[1.42, 1.32, 1.22, 1.12].map((y) => ball(0, y, 0.158, 0.013, 0.013, 0.01)), box(0.075, 1.26, 0.15, 0.012, 0.4, 0.012), box(-0.075, 1.26, 0.15, 0.012, 0.4, 0.012)); belt(t, 'gente-prata', 1.07, 0.04); sleeves(t, 0.07, 'gente-preto', 'gente-prata');
      t.rigid(CHEST, 'gente-ouro', torus(0.034, 0.008, 14).translate(0.1, 1.4, 0.15)); stars(t, [[0.1, 1.4, 0.156]]);
    },
    pose: stand([-0.2, 1.04, 0.18], [0, 1, 0.1], [0.14, 1.05, 0.2]), act: { grip: [-0.2, 1.3, 0.3], look: [0, 0.3, 0], bend: [-0.02, 0.05, 0] },
    holds: () => new Group().add(...piece('gente-linho', new BoxGeometry(0.13, 0.21, 0.01).translate(0, 0.1, 0.01)), ...piece('gente-noite', new BoxGeometry(0.1, 0.17, 0.012).translate(0, 0.1, 0.012)), ...piece('gente-signo', new OctahedronGeometry(0.03, 0).scale(1, 1.5, 0.4).translate(0, 0.1, 0.022))),
  },
  // Mestra de forno: baixa e larga, de tranças acesas, óculos de solda na testa e o malho descansando no ombro.
  brita: {
    bulk: 1.62, size: 0.72, skin: 'gente-pele-escura', chest: 'gente-couro', arms: 'gente-pele-escura', legs: 'gente-terra',
    wear(t) {
      face(t, 'gente-chama'); t.rigid(H, 'gente-chama', dome(0, 1.735, -0.024, 0.138, [1.02, 1, 1.04], 0.52), ...[-1, 1].flatMap((s) => [0, 1, 2, 3, 4].map((i) => ball(s * (0.125 + 0.012 * i), 1.62 - i * 0.075, 0.05 + 0.012 * i, 0.042 - 0.004 * i, 0.044, 0.04)))); t.rigid(H, 'gente-ferro', ...[-1, 1].map((s) => torus(0.04, 0.014, 14).translate(s * 0.047, 1.79, 0.115)), torus(0.142, 0.012).rotateX(Math.PI / 2 - 0.1).translate(0, 1.775, -0.012));
      // Calça larga presa na bota, e o avental de couro por cima, até a canela.
      t.skirt('gente-terra', 0.03, 1.62, { gap: 0.02, flare: 1.05 }); t.skirt('gente-couro', 0.05, 1.5, { lift: 0.014, gap: 0.34, flare: 1.04 }); belt(t, 'gente-ferro', 1.04, 0.08);
      both((_s, side) => { const n = t.joint(`DEF-shin${side}`), f = t.joint(`DEF-foot${side}`); t.rigid(`DEF-shin${side}`, 'gente-couro', ball(n.x + (f.x - n.x) * 0.62, n.y + (f.y - n.y) * 0.62, n.z + (f.z - n.z) * 0.62, 0.105, 0.17, 0.11)); }); t.rigid(CHEST, 'gente-ferro', box(0, 1.05, 0.21, 0.12, 0.1, 0.03), ...[-1, 1].map((s) => ball(s * 0.2, 1.5, 0, 0.09, 0.055, 0.09)));
      both((s, side) => { const a = t.joint(`DEF-forearm${side}`), w = t.joint(`DEF-hand${side}`); t.rigid(`DEF-forearm${side}`, 'gente-ferro', torus(0.056, 0.022, 14).rotateY(Math.PI / 2).translate(a.x + (w.x - a.x) * 0.7 + s * 0, a.y + (w.y - a.y) * 0.7, a.z + (w.z - a.z) * 0.7)); });
      t.band({ material: 'gente-couro', center: v(0, 1.28, 0), normal: up, width: 0.05, lift: 0.02, reach: 0.34 });
    },
    pose: stand([-0.3, 1.34, 0.16], [0.2, 0.9, -0.4], [0.32, 1.0, 0.1]), act: { free: [0.34, 1.3, 0.3], look: [0.05, 0.24, 0], bend: [0, 0.1, 0] },
    holds: () => new Group().add(...piece('gente-terra', new CylinderGeometry(0.02, 0.024, 0.95, 7).translate(0, 0.22, 0)), ...piece('gente-ferro', new BoxGeometry(0.34, 0.2, 0.2).translate(0, 0.72, 0)), ...piece('gente-chama', new BoxGeometry(0.02, 0.17, 0.17).translate(0.175, 0.72, 0), new BoxGeometry(0.02, 0.17, 0.17).translate(-0.175, 0.72, 0))),
  },
};
