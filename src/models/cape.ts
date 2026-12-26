/** Capa do personagem: um pano por código, que segue o corpo com atraso em vez de simular tecido de verdade. */
import { BufferAttribute, BufferGeometry, Matrix4, Mesh, MeshBasicMaterial, type Object3D, type SkinnedMesh, Sphere, Vector3 } from 'three';

const ROWS = 11, COLUMNS = 26;
export interface CapeOptions {
  cloth: string;
  /** Material da barra; vários, de cima para baixo, fazem o pano mudar aos poucos até ela. */
  trim: string | readonly string[];
  /** Barra rasgada: até quantos metros as pontas sobem e descem. */
  ragged?: number;
  /** Da nuca à barra: 1 chega ao meio da canela. */
  length?: number;
  /** Quanto o pano é largo embaixo. */
  width?: number;
  /** Quanto o pano é estreito em volta dos ombros: 1 é a medida de sempre. */
  narrow?: number;
  /** Quanto a barra se afasta das costas, em metros, para não encostar na saia. */
  away?: number;
  /**
   * Bordado nas costas do pano: figuras planas, cada uma com o seu material. Os pontos vão de -1 a 1 de lado a lado das
   * costas, e de 0 (nuca) a 1 (barra) na altura; de três em três, formam triângulos.
   */
  stitch?: readonly { material: string; triangles: readonly (readonly [across: number, down: number])[] }[];
}

/** Medidas de cada fileira na pose de repouso, do pescoço à barra. `arc` é até onde ela dá a volta no corpo. */
const profileOf = (length: number, width: number, away: number, narrow: number) => Array.from({ length: ROWS + 1 }, (_, i) => {
  // A última fileira é estreita: é a barra, de outra cor.
  const t = i === ROWS ? 1 : (i / (ROWS - 1)) * 0.94, over = Math.min(1, t / 0.13);
  return {
    t, y: 1.555 - 0.065 * over - 0.9 * length * Math.max(0, t - 0.13), back: 0.1 + 0.095 * over - 0.02 * t + away * Math.min(1, t * 1.6),
    half: narrow * (0.105 + 0.135 * Math.sqrt(over) + (0.1 + 0.24 * (width - 1)) * t), deep: narrow * (0.17 - 0.04 * t), arc: 2.1 - 0.7 * over - 0.05 * t,
  };
});
/** O que empurra o pano: raio e ossos, de cima para baixo. */
const LIMBS = (['L', 'R'] as const).flatMap((s) => [
  { radius: 0.085, bones: [`DEF-thigh${s}`, `DEF-shin${s}`, `DEF-foot${s}`] },
  { radius: 0.06, bones: [`DEF-upper_arm${s}`, `DEF-forearm${s}`, `DEF-hand${s}`] },
]);
/** A coluna, de baixo para cima: as fileiras do alto acompanham as costas. */
const SPINE = ['DEF-hips', 'DEF-spine001', 'DEF-spine002', 'DEF-spine003'];
const TAU = Math.PI * 2, STEP = 1 / 120;
/** A altura do chão para o pano, a partir dos pés dele. */
const FLOOR = 0.03;
/** Que parte da largura do pano, para cada lado, é o que se vê de costas. O resto dá a volta nos ombros. */
const SPREAD = 0.37;
/** Velocidade a partir da qual o pano quase não voa mais. */
const FULL_SAIL = 1.9;

interface Spring { at: number; speed: number }
const pull = (s: Spring, to: number, stiff: number, dt: number) => {
  s.speed += (stiff * stiff * (to - s.at) - 1.1 * stiff * s.speed) * dt;
  s.at += s.speed * dt;
};

export interface Cape {
  object: Mesh;
  /** Uma vez por quadro, depois de animar o corpo. */
  update(dt: number): void;
  /** O vento, de 0 a 1: quanto ele levanta e ondula o pano de quem está parado. */
  wind: number;
  /** Pano em repouso, onde o corpo está. Use depois de teletransportar. */
  reset(): void;
}

/** `skin` é a malha do corpo: dela saem os ossos e a pose de repouso. */
export function cape(root: Object3D, skin: SkinnedMesh, { cloth, trim: hem, length = 1, width: wide = 1, away = 0, ragged = 0, stitch = [], narrow = 1 }: CapeOptions): Cape {
  const profile = profileOf(length, wide, away, narrow);
  const bone = (name: string) => root.getObjectByName(name)!;
  const spine = SPINE.map((name) => {
    const b = bone(name), rest = skin.skeleton.boneInverses[skin.skeleton.bones.indexOf(b as never)]!.clone().multiply(skin.bindMatrix);
    return { bone: b, rest, y: new Vector3().setFromMatrixPosition(rest.clone().invert()).y, now: new Matrix4() };
  });
  // Da cintura para baixo o pano pende: usa o apoio da cintura.
  const support = profile.map((p) => {
    const y = Math.max(1.02, p.y), i = Math.max(0, Math.min(spine.length - 2, spine.findIndex((s) => s.y > y) - 1 + (spine.at(-1)!.y <= y ? spine.length : 0))), a = spine[i]!, b = spine[i + 1]!;
    return { a, b, k: Math.min(1, Math.max(0, (y - a.y) / (b.y - a.y))), rest: new Vector3(0, y, -p.back), at: new Vector3() };
  });
  const limbs = LIMBS.map((l) => ({ radius: l.radius, bones: l.bones.map(bone), at: l.bones.map(() => new Vector3()) }));

  const width = COLUMNS + 1, position = new BufferAttribute(new Float32Array((ROWS + 1) * width * 3), 3), index: number[] = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLUMNS; c++) {
    const a = r * width + c;
    index.push(a, a + width, a + 1, a + 1, a + width, a + width + 1);
  }
  const geometry = new BufferGeometry().setAttribute('position', position).setIndex(index), row = COLUMNS * 6, trims = [hem].flat();
  geometry.addGroup(0, index.length - row * trims.length, 0);
  trims.forEach((_, i) => geometry.addGroup(index.length - row * (trims.length - i), row, i + 1));
  // Pontas desiguais: uma funda, uma rasa, e nenhuma igual à vizinha.
  const tear = Array.from({ length: width }, (_, c) => ragged * ((c % 2 ? 0.75 : -0.35) + 0.5 * Math.sin(c * 2.7) * Math.cos(c * 1.3)));
  geometry.boundingSphere = new Sphere(new Vector3(0, 1, 0), 1.3);
  const object = new Mesh(geometry, [cloth, ...trims].map((name) => Object.assign(new MeshBasicMaterial(), { name })));
  object.name = 'capa';
  root.add(object);
  // O bordado acompanha o pano: cada ponto fica no lugar dele entre os quatro vértices em volta, um fio para fora.
  const patches = stitch.map(({ material, triangles }) => {
    const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(triangles.length * 3), 3)).setAttribute('normal', new BufferAttribute(new Float32Array(triangles.length * 3), 3));
    g.boundingSphere = geometry.boundingSphere;
    const mesh = new Mesh(g, Object.assign(new MeshBasicMaterial(), { name: material }));
    root.add(mesh);
    return { g, spots: triangles.map(([across, down]) => ({ c: Math.min(COLUMNS - 1e-4, Math.max(0, (across * SPREAD + 0.5) * COLUMNS)), r: Math.min(ROWS - 1 - 1e-4, Math.max(0, down / 0.94 * (ROWS - 1))) })) };
  });

  const rows = profile.map(() => ({ yaw: { at: 0, speed: 0 }, trail: { at: 0, speed: 0 }, side: { at: 0, speed: 0 } }));
  const last = new Vector3(), now = new Vector3(), v = new Vector3(), toLocal = new Matrix4();
  let yaw = 0, time = 0, walking = 0, gust = 0;
  const cape: Cape = { object, wind: 0, update, reset };
  const heading = () => { v.set(0, 0, 1).transformDirection(root.matrixWorld); return Math.atan2(v.x, v.z); };

  function shape(): void {
    toLocal.copy(root.matrixWorld).invert();
    for (const s of spine) s.now.multiplyMatrices(toLocal, s.bone.matrixWorld).multiply(s.rest);
    support.forEach(({ a, b, k, rest, at }, r) => {
      at.copy(rest).applyMatrix4(a.now).lerp(v.copy(rest).applyMatrix4(b.now), k);
      // Pende do ponto mais saliente das costas: daí para baixo não volta para a frente.
      if (r) at.z = Math.min(at.z, support[r - 1]!.at.z);
    });
    for (const l of limbs) l.bones.forEach((b, i) => root.worldToLocal(l.at[i]!.setFromMatrixPosition(b.matrixWorld)));
    profile.forEach((p, r) => {
      const s = rows[r]!, turn = Math.min(0.75, Math.max(-0.75, s.yaw.at - yaw)), cos = Math.cos(turn), sin = Math.sin(turn), base = support[r]!.at, drop = base.y - support[r]!.rest.y;
      const lift = Math.abs(s.trail.at) * 0.35; // o que vai para trás também sobe um pouco
      for (let c = 0; c < width; c++) {
        const a = (c / COLUMNS - 0.5) * 2 * p.arc, fold = p.t ** 0.7 * (0.04 * Math.cos(a * 6.5) + (0.004 + 0.012 * walking) * Math.sin(time * 5 - p.t * 5 + a * 2) + 0.05 * cape.wind * gust * Math.sin(time * 3.4 - p.t * 6.5 + a * 1.4));
        const x = Math.sin(a) * (p.half + fold), z = (1 - Math.cos(a)) * p.deep - s.trail.at - fold, y = p.y + drop + lift + (r === ROWS ? tear[c]! : r === ROWS - 1 ? tear[c]! * 0.4 : 0);
        const px = base.x + x * cos + z * sin + s.side.at;
        let pz = base.z + z * cos - x * sin, py = y;
        // O que passaria do chão se deita atrás dele: quem se senta não enterra a capa.
        if (y < FLOOR) { pz -= (FLOOR - y) * 0.8; py = FLOOR + 0.006 * Math.sin(a * 5); }
        // Perna ou braço que vem para trás empurra o pano, em vez de furar.
        if (Math.abs(a) < 1.45) for (const { at, radius } of limbs) for (let i = 0; i < 2; i++) {
          const top = at[i]!, low = at[i + 1]!;
          if (y > Math.max(top.y, low.y) || y < Math.min(top.y, low.y)) continue;
          const k = (top.y - y) / (top.y - low.y || 1), away = (px - (top.x + (low.x - top.x) * k)) / (radius * 2.2);
          if (Math.abs(away) < 1) pz = Math.min(pz, top.z + (low.z - top.z) * k - radius * (1.15 - away * away * 0.9));
        }
        position.setXYZ(r * width + c, px, py, pz);
      }
    });
    position.needsUpdate = true;
    geometry.computeVertexNormals();
    const normal = geometry.getAttribute('normal'), n = new Vector3(), corner = new Vector3();
    for (const { g, spots } of patches) {
      const p = g.getAttribute('position'), q = g.getAttribute('normal');
      spots.forEach(({ c, r }, i) => {
        const c0 = Math.floor(c), r0 = Math.floor(r), a = c - c0, b = r - r0;
        v.set(0, 0, 0);
        n.set(0, 0, 0);
        for (const [dc, dr, w] of [[0, 0, (1 - a) * (1 - b)], [1, 0, a * (1 - b)], [0, 1, (1 - a) * b], [1, 1, a * b]] as const) {
          const k = (r0 + dr) * width + c0 + dc;
          v.addScaledVector(corner.fromBufferAttribute(position, k), w);
          n.addScaledVector(corner.fromBufferAttribute(normal, k), w);
        }
        n.normalize();
        if (n.z > 0) n.negate(); // para fora é para trás
        p.setXYZ(i, v.x + n.x * 0.02, v.y + n.y * 0.02, v.z + n.z * 0.02);
        q.setXYZ(i, n.x, n.y, n.z);
      });
      p.needsUpdate = q.needsUpdate = true;
    }
  }

  function reset(): void {
    root.updateWorldMatrix(true, true);
    last.setFromMatrixPosition(root.matrixWorld);
    yaw = heading();
    time = walking = 0;
    for (const s of rows) { s.yaw = { at: yaw, speed: 0 }; s.trail = { at: 0, speed: 0 }; s.side = { at: 0, speed: 0 }; }
    shape();
  }

  function update(dt: number): void {
    root.updateWorldMatrix(true, true);
    now.setFromMatrixPosition(root.matrixWorld);
    if (now.distanceTo(last) > 0.8 * Math.max(1, root.scale.y)) { reset(); return; }
    const facing = heading();
    yaw += facing - yaw - TAU * Math.round((facing - yaw) / TAU); // sem saltar de volta ao dar a volta
    const speed = dt > 0 ? now.distanceTo(last) / dt : 0, raw = dt > 0 ? ((now.x - last.x) * Math.sin(yaw) + (now.z - last.z) * Math.cos(yaw)) / dt / root.scale.y : 0;
    // Numa investida o pano estica até certo ponto, e não quatro metros.
    const along = FULL_SAIL * Math.tanh(raw / FULL_SAIL);
    last.copy(now);
    time += dt;
    // Vem em rajadas compridas.
    gust = 0.55 + 0.45 * Math.sin(time * 0.9) * Math.sin(time * 0.37 + 1);
    walking += (Math.min(1, speed) - walking) * Math.min(1, dt * 6);
    const n = Math.ceil(dt / STEP - 1e-6), h = dt / n;
    for (let i = 0; i < n; i++) rows.forEach((s, r) => {
      const { t } = profile[r]!, stiff = 26 - 18 * t; // embaixo o pano é mais lento
      pull(s.yaw, yaw, stiff, h);
      pull(s.trail, 0.2 * t ** 1.3 * along + 0.16 * cape.wind * gust * t ** 1.5, stiff, h);
      // Na curva a barra é jogada para fora.
      pull(s.side, -0.035 * t * s.yaw.speed * Math.abs(along) + 0.12 * cape.wind * gust * t, stiff, h);
    });
    shape();
  }
  reset();
  return cape;
}
