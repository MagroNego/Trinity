/** Junta as regras (`rules.ts`) com a cena: a cada passo, lê o estado da luta e põe corpos, golpes, efeitos e câmera no lugar. */
import type { Figure } from './mapstage';
import { Waders } from './waders';
import { type AnimationClip, MathUtils, type Mesh, type Object3D, PointLight, Quaternion, type SkinnedMesh, Vector3 } from 'three';
import type { AsciiEngine } from '../engine';
import { createDemoScene, type DemoScene } from '../demo/scene';
import { atDoor, AXIS, CLIMB, climbing, ENDS, heightAt, STAIR_SUN } from './realms/escada';
import { type Actor, type Build, clipOf, fallen, master, guardian, valkyrie, type Weapon } from '../models/cast';
import type { FallenMoves } from '../models/fallen';
import { guardPaint } from '../models/guardians';
import { chase } from '../models/moves';
import type { ScytheMoves } from '../models/scythe';
import { BLUE_MOON, REEL, scythe } from '../models/scythe';
import { regalia } from '../models/noble/regalia';
import type { ValkyrieMoves } from '../models/valkyrie';
import { iceGate } from './arena';
import { EFFECT_MATERIALS, Effects } from './effects';
import { VINE_MATERIAL, Vines } from './vines';
import { Ghosts } from './ghosts';
import { applyGraphics, fitLetters, type Graphics, PROFILES } from './graphics';
import { ELEMENTS, type Guardian, VALKYRIE_GUARD } from './guardians';
import { arrival, bosqueLand } from '../world/bosque';
import type { Take } from './film';
import { SLAB } from '../world/pomar';
import { type Beyond, type Door, fromCenter, type Place, THRONE, toWall } from './place';
import { duelOf, HEIR, type MasterKind } from './duelists';
import { HEIR_MATERIALS, PALCO } from './realms/palco';
import { Falter, RITE, Unravel, STEADY } from './tear';
import { tarot, CHAIN, dart, masterPaint, NOCKED, swingChain } from '../models/duelists';
import { Puppet } from './puppet';
import { Sips } from './sip';
import { createWorlds, isRegion, type RealmId, type Worlds } from './realms';
import { FACING } from './realms/common';
import { floorOf, FLOORS } from './tower';
import { camp, CAMP_MATERIALS, EMBER, HEARTH, KEPT } from '../models/camp';
import type { Good } from './pantry';
import { backdrop, gear, GEAR_MATERIALS, type Thing } from '../models/gear';
import { HARVEST_MATERIALS } from '../models/harvest';
import { PLOT_MATERIALS } from '../models/plots';
import { ARTS } from './arts';
import { MOVES } from './skills';
import { ASH, STEP } from './ashes';
import { HAND } from '../models/ashmoves';
import { ASH_GHOST, EMBER as BRASA } from './ashfx';
import { BEAST_MATERIALS, beastOf } from '../models/beasts';
import { AMPARO_MATERIALS } from '../models/amparo';
import { CRAG_MATERIALS } from '../models/crag';
import { CROW_MATERIALS } from '../models/crowford';
import { CROW_CLOTHS } from '../models/crowfolk';
import { WILD_MATERIALS } from '../models/crowwild';
import { HOMUNCULO_MATERIALS } from '../models/homunculos';
import { CROWFOE_MATERIALS } from '../models/crowfoes';
import { Constellations } from './constellations';
import { OBSCURE_MATERIALS } from '../models/obscuros';
import { DEED_MATERIALS } from './realms/provas';
import { EASTERN_MATERIALS } from '../models/eastern';
import { sculpt } from '../models/dragon';
import { sculptLeviathan } from '../models/leviathan';
import { loadDragon, loadLeviathan } from '../demo/model';
import type { Beast } from '../models/quadruped';
import { FOE_KINDS } from './foes';
import { AIR, aloft, blowOf, type Boss, BOSS, calm, DASH, Fight, type Foe, type FoeKind, FOES, type GameEvent, HERO, charged, isFoe, isSinger, LANES, lastCut, tallOf, PLUNGE, type Orders, PARRY, GATHER, SLASHES, type Spell, SPELLS, wrapAngle } from './rules';

/** Zoom de cada parte. No caminho vê-se o personagem; na arena, quem vem; com ela, ela inteira. */
/** A câmera da subida: em que ângulo, a partir do meio da tela, ela vira; quanto e em quantos segundos; e o zoom no caminho e na porta. */
const LEDGE = { corner: 1.1, turn: 2, time: 0.75, zoom: 88, door: 108 } as const;
const SHOTS = { caminho: 172, arena: 146, chefe: 112, solto: 98, alto: 122, conversa: 236, cena: 208, segredo: 262, lanterna: 450, bolsa: 346 } as const;
/** O que o quadro de um chefe guarda livre, em pixels na altura 1080: a barra de vida em cima, um respiro embaixo. */
const ROOM = { top: 132, foot: 64 } as const;
/** Conversa com quem é gigante: quanto da altura da tela os dois ocupam, e a que altura do pé dela ficam os pés dele. A fala ocupa o que está embaixo. */
const TALK = { room: 0.56, foot: 0.31 } as const;
/** Em quantos degraus o quadro se abre quando os dois se afastam. São poucos: a cada mudança de zoom a grade inteira se refaz. */
const WIDER = [1, 0.8, 0.64, 0.52] as const;

const byName = (_mesh: Object3D, source: { name: string }) => source.name;

export interface Game {
  engine: AsciiEngine;
  demo: DemoScene;
  fight: Fight;
  effects: Effects;
  /** Avança o jogo. As teclas de ação valem só no passo em que descem. */
  step(dt: number, orders: Orders): void;
  resize(width: number, height: number): void;
  /** `dt` infinito encaixa a câmera na hora. */
  follow(dt: number): void;
  /** Recomeça da entrada da arena, na onda em que caiu. */
  retry(): void;
  /** Vai direto a uma onda (0 a 2) ou à valquíria (3). */
  skipTo(wave: number): void;
  worlds: Worlds;
  /** Vai para o começo de um capítulo. */
  travel(id: RealmId, at?: { x: number; z: number; heading: number } | null): void;
  /** Põe o herói no pé da escada que dá a volta na torre até o andar `n`. Dali é o jogador que sobe: `climb` é o passo do jogo na escada, e diz quando ele chegou à porta. */
  ascend(n: number): void;
  climb(dt: number, orders: Orders): boolean;
  /** Passa por uma porta: entra na sala, ou sai dela e acha lá fora como deixou. */
  through(to: Exclude<Door['to'], Beyond>): void;
  /** O capítulo que vem depois deste, se houver. */
  readonly next: RealmId | null;
  /** Ele entrou na passagem. Sem ninguém para cuidar da cortina, a viagem é na hora. */
  onCross: (to: RealmId) => void;
  /** O pé do herói bateu na água: 1 é um passo; 2, uma investida. */
  onSplash: (force: number) => void;
  /** Um pé do herói bateu no chão, na hora em que a animação o põe lá. `wet`, se foi dentro d'água. */
  onStep: (foot: 0 | 1, wet: boolean) => void;
  /** Trocou de arma: a foice se desfaz em luar, ou a cinza sobe do chão até a mão. */
  onArm: () => void;
  /** Fundo de menu: põe o herói parado no melhor ponto do lugar atual, de frente para quem olha. */
  pose(region?: string): void;
  /** Esta fogueira já foi achada? As que foram ficam acesas; as outras, só em brasa. */
  kindled: (at: { x: number; z: number }) => boolean;
  /** Fundo de menu: só o ar e o corpo, sem luta. */
  idle(dt: number): void;
  /** Quanto a imagem do vilão está falhando agora: o nome dele falha junto. */
  readonly failing: { k: number; beat: number };
  /** Ele toma uma poção ou come: o gesto e a cor dela. */
  sip(id: Good): void;
  /** O painel da lanterna: o mundo parado, ele com ela diante do rosto e a câmera perto. `x` é onde ele fica na tela, de 0 a 1. */
  muse(dt: number, x: number): void;
  /** A luta para, e ele fica de frente, com o meio do corpo na coluna `x` da tela, de 0 a 1: é o da bolsa. */
  stand(dt: number, x: number): void;
  /** Enquadra o herói numa fração da tela: 0,5 e 0,5 é o meio. O passeio da câmera até lá leva uns décimos. */
  frame(x: number, y: number, zoom: number, dt: number): void;
  /** Cinema: mostra uma tomada, `t` segundos depois de ela começar, com `line` falas já começadas. `null` devolve a luz, a lanterna e a câmera. */
  shoot(take: Take | null, t?: number, line?: number, dt?: number): void;
  /** Conversa: a câmera chega perto de alguém e o deixa à direita, para a lista caber ao lado. */
  approach(who: { x: number; z: number }, dt: number, talking?: boolean, /** Quem fala é bem maior que gente: o quadro abre para caber a cabeça. */ huge?: boolean): void;
  /** Conversa com a lanterna: ele a ergue diante do rosto, e a câmera chega perto dos dois. Sentado, ela está no fogo, ao lado dele. */
  confide(dt: number): void;
  /** Onde o herói, ou outro ponto do chão, está na tela, de 0 a 1 a partir do alto, à esquerda. */
  spot(who?: { x: number; z: number }, up?: number): readonly [x: number, y: number];
  /** Mostra um item girando num ponto da tela, com `size` metros de raio; `null` o guarda. Só num menu: quem o anima é `idle`. */
  showcase(item: Thing | null, x: number, y: number, size?: number): void;
  /** Onde ficam na tela o pescoço, o peito, as duas mãos, a lâmina e o cabo dele: os lugares do equipamento. */
  body(): readonly (readonly [x: number, y: number])[];
  /** Onde a chama da lanterna está na tela, de 0 a 1. */
  /** Um corpo de cada tipo, só para mostrar: parado, fora das regras. Quem pede o põe na cena. */
  figure(kind: FoeKind, heading: number): Figure;
  flame(): readonly [x: number, y: number];
  /** O lugar do mundo sob um ponto da tela, em metros a partir do herói. É a mira do mouse. */
  under(x: number, y: number): { x: number; z: number };
  /** Aplica as opções gráficas. `lens` abre o foco raso, para o menu. */
  setGraphics(g: Graphics, lens?: number): void;
  readonly graphics: Graphics;
  /** Quanto o jogador aproximou (acima de 1) ou afastou a câmera. Chega lá aos poucos. */
  closeness: number;
  /** O capuz, na cabeça ou indo para ela. Quem não tem um ignora. */
  hood: boolean;
}

/** A cor de quem está para bater, no tempo exato em que dá para aparar. */
const TELL = '#ffd9a0';
/** O gesto de cada magia. Em todas a lanterna vem à frente antes de a foice se mexer. */
const GESTURE = { crescente: 'sling', constelacao: 'cast', eclipse: 'hook', encanto: 'temper', lua: 'call' } as const satisfies Record<Spell, keyof ScytheMoves>;
/** Em que segundo do gesto a magia sai, como ele foi animado. */
const PLAYED = { crescente: 0.24, constelacao: 0.2, eclipse: 0.28, encanto: 0.3, lua: 0.55 } as const satisfies Record<Spell, number>;
/** Os golpes que também bebem da lanterna: o cometa. */
const COMET = 5;
const UPWARD = new Vector3(0, 1, 0), TURNED = new Quaternion(), TILTED = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.12);
/** Altura, em metros, em que a mira do mouse encontra o mundo. */
const AIM = 0.9;
/** Um bicho que só está ali, para `figure`. */
const FIGURE = { state: 'vigia', t: 0, x: 0, z: 0, side: 1, down: 0 } as const;
/** O segundo da queda em que ele já está no chão, e quanto leva para se levantar. */
const DOWN = { lie: 1.5, rise: 0.42 } as const;
/** Quanto a lâmina acesa cresce. */
const GROW = 0.24;

/** Força da mola que vira o corpo do herói: em 0,1 s ele já fez 80% da volta. */
const TURN = 30;

/** O corpo de um chefe. O dono dos números é `guard`. */
interface Chief { guard: Guardian; root: Object3D; /** Do chão ao alto do que ele tem na cabeça, em metros. */ tall: number; dressed: Actor<ValkyrieMoves>['dressed']; moves: ValkyrieMoves; weapon: Weapon; puppet: Puppet; cleave: { cut: (dt: number, on: boolean) => void } }
/** Altura de um corpo com o que ele usa na cabeça. A arma fica de fora: ela pode passar por trás da barra. */
const HEAD = 'DEF-head', crownOf = (root: Object3D): number => {
  const at = new Vector3();
  let top = 0;
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    const mesh = o as SkinnedMesh, spots = (o as Mesh).geometry?.attributes['position'];
    if (!spots) return;
    let worn = false;
    if (!mesh.isSkinnedMesh) { for (let p = o.parent; p && !worn; p = p.parent) worn = p.name === HEAD; if (!worn) return; }
    const { skinIndex, skinWeight } = mesh.geometry.attributes, head = mesh.isSkinnedMesh ? mesh.skeleton.bones.findIndex((b) => b.name === HEAD) : -1;
    for (let i = 0; i < spots.count; i++) {
      if (!worn) { let held = 0; for (let k = 0; k < 4; k++) if (skinIndex!.getComponent(i, k) === head) held += skinWeight!.getComponent(i, k); if (held < 0.5) continue; }
      top = Math.max(top, mesh.getVertexPosition(i, at).applyMatrix4(mesh.matrixWorld).y);
    }
  });
  return top;
};
const isMaster = (kind: FoeKind): kind is MasterKind => !!duelOf(kind);
interface FoeBody { /** Só do Lázaro: a imagem dele falha. */ falter?: Falter; /** Só dos homúnculos: o mesmo, no ritmo do corpo. */ unravel?: Unravel; /** A carta que o Heitor tira. */ card?: ReturnType<typeof tarot>; /** Quanto o corpo está tombado, no ar. */ tip: number; puppet: Puppet | null; actor: Actor<FallenMoves> | null; /** Quem não é gente tem corpo próprio. */ beast: Beast | null; root: Object3D; foe: Foe | null; flash: number; /** Só dos mestres de arma: o rastro da lâmina, a corrente e quanto dela o golpe já tomou, e a flecha no arco. */ arms?: { cleave: { cut: (dt: number, on: boolean) => void; clear: () => void }; chain?: Object3D; arrow?: Object3D; pull: number } }

/** Os de quatro patas. */
const LONG_BODIES = /^(lobo|encharcado|glacial|cervo|urso|javali|mula)/;
export async function createGame(canvas: HTMLCanvasElement, width: number, height: number, build: Build = 'nobre', reached: (step: 2 | 3) => Promise<void> = async () => {}): Promise<Game> {
  const [demo] = await Promise.all([createDemoScene(canvas, width, height, undefined, build), loadDragon().then(({ scene }) => sculpt(scene)), loadLeviathan().then(({ scene }) => sculptLeviathan(scene))]), { engine, model, hero, walker, arena } = demo;
  // Tudo que a cena pôs no mundo, menos quem vai junto na viagem: o herói e as três luzes do céu.
  const traveling = new Set<Object3D>([hero.root, demo.sun, demo.sun.target, demo.fill, demo.fill.target, demo.sky]), home = engine.scene.children.filter((o) => !traveling.has(o));
  demo.setMood({ night: true, lamps: true, moon: true, shadows: true, torch: false, fog: false, rain: false });
  // Longe do caminho, e a luz dele tomaria o lugar da de uma pedra da lua.
  demo.firefly.visible = false;
  // As armas não param quietas: com sombra própria, a cena inteira seria redesenhada em volta delas a cada quadro.
  hero.weapon.light.castShadow = false;

  await reached(2);
  const worlds = createWorlds(engine, demo, home), fight = Object.assign(new Fight(), { kit: 'nove' as const }), { start } = fight.place;
  let graphics: Graphics = PROFILES.cinema, lens = 0, crossing = 0;
  /** Quanto o jogador aproximou a câmera: onde está, e onde quer. */
  const near = { now: 1, want: 1 };
  worlds.onAir = (air) => { hero.lantern.reach = air.lamp; applyGraphics(engine, graphics, air, lens, near.want); };
  worlds.enter('lua');
  await reached(3);
  const effects = new Effects(engine, () => (build === 'nobre' ? regalia({ intensity: 3 }) : scythe({ intensity: 3 }))), sips = new Sips(engine, effects), mouth = new Vector3(), belt = new Vector3(), skull = hero.root.getObjectByName('DEF-head')!;
  const sky = new Constellations(engine);
  const hit = clipOf(model, 'Hit_Chest'), fall = clipOf(model, 'Death01'), { moves } = hero, his = { hit: clipOf(hero.model, 'Hit_Chest'), fall: clipOf(hero.model, 'Death01') };
  const { lantern, ash } = hero;
  /** O anel está na mão dele: a foice some, e quem trabalha é a direita vazia. */
  const ringed = () => fight.weapon === 'anel', hue = () => (ringed() ? 'brasa' : 'lua');
  const palms = [hero.root.getObjectByName('DEF-handR')!, hero.root.getObjectByName('DEF-handL')!] as const, ringHand = new Vector3(), leadHand = new Vector3();
  /** Que golpe de mão sai em cada corte da sequência, e de que lado ele vem. */
  const SWAT = [1, 0, 0, 2, 1, 0, 0, 2, 1] as const, FROM = [-0.2, -1, 1] as const;
  lantern.object.visible = true;
  lantern.light.castShadow = false;
  // O braço da lanterna acompanha um pouco a passada: preso de todo, ele pareceria de outro corpo.
  demo.animator.addOverlay(moves.bear, 'DEF-shoulderL', 0.84);
  // Beber e comer: só o braço da lanterna e a cabeça, por cima de qualquer passada.
  const sipping = [demo.animator.addOverlay(moves.sip, 'DEF-shoulderL', 0), demo.animator.addOverlay(moves.sip, 'DEF-neck', 0)];
  // Pôr e tirar o capuz: a mão vai à nuca e o traz até a testa.
  const { hood } = hero, hooding = hero.pull.map((c) => [demo.animator.addOverlay(c, 'DEF-shoulderL', 0), demo.animator.addOverlay(c, 'DEF-neck', 0)]);
  const body = new Puppet(model, hero.root, [...moves.slashes.map((s) => s.clip), moves.dash, ...Object.values(hero.ash).flat(), moves.hurl, moves.sling, moves.cast, moves.hook, moves.temper, moves.call, moves.guard, moves.deflect, moves.gather, moves.muse, moves.kick, moves.hunt, ...Object.values(moves.arts), moves.sit, ...moves.pastimes, his.hit, his.fall], null, demo), slash = effects.trail(hero.weapon, 'lua'), ghosts = new Ghosts(engine, hero.root);
  /** Atacar andando: quanto as pernas já são da caminhada, para que lado, e onde ele estava. */
  const roam = { k: 0, a: 0, x: 0, z: 0 };
  let skid = 0;
  /** Os vultos da esquiva já são de cinza. */
  let sooty = false;
  let haunt = 0, chip = 0, glint = 0, gaze = 0;
  demo.animator.onStep = (foot) => { const h = fight.hero; if (!h.act) game.onStep(foot, !!fight.place.land?.wading?.(h.x, h.z)); };
  /** A luz no caminho da lanterna à foice, quanto dela já está na lâmina, e quanto a lâmina cresceu. */
  const flow = { head: 0, tail: 0 }, lit = { k: 0, grow: 0 };
  // Correndo, ele se joga para a frente, e a foice desce do ombro e vai arrastada atrás.
  Object.assign(demo.animator, { lean: 0.12, sway: 1, grip: 0.25 });
  /** Onde o último risco da corrida começou. */
  const shine = { x: 0, z: 0 };
  let gliding = false, towed = 0, still = 0;
  // As regras viram o herói num instante; o corpo chega lá como uma mola, sem tranco no começo nem no fim.
  const yaw = new Vector3(start.heading), yawSpeed = new Vector3(), yawGoal = new Vector3();

  // -------------------------------------------------------------------------------------------------------- os chefes
  // A valquíria já nasce pronta; os guardiões da torre, cada um quando o andar dele se abre.
  const chiefs = new Map<string, Chief>();
  const chiefOf = (guard: Guardian): Chief => {
    let c = chiefs.get(guard.id);
    if (c) return c;
    const { root, dressed, moves: vm, weapon } = guard.id === 'valquiria' ? valkyrie(model) : guardian(model, guard.id, guard.size, ELEMENTS[guard.element].color);
    weapon.light.castShadow = false;
    engine.add(root, { layer: 'character', material: byName });
    engine.contact(root, 1.15 * guard.size, 0.75);
    const tall = crownOf(root);
    const puppet = new Puppet(model, root, [vm.sweep.clip, vm.back.clip, vm.chop.clip, vm.leap.clip, vm.call, vm.kneel], vm.carry);
    puppet.animator.sway = 0.7;
    chiefs.set(guard.id, (c = { guard, root, tall, dressed, moves: vm, weapon, puppet, cleave: effects.trail(weapon, 'gelo') }));
    return c;
  };
  let queen = chiefOf(VALKYRIE_GUARD), ladyFlash = 0, veiled = false;
  // Ela é grande e fica entre ele e a câmera; justo nos golpes dela, sem o vulto, não se vê para onde desviar.
  let behind: Object3D | null = null;
  const veil = (on: boolean) => { if (on === veiled) return; behind = null; engine.through(hero.root, (veiled = on) ? [queen.root] : [], 'vulto'); };
  /** O mesmo com quem é grande e anda solto: dragão, leviatã, gigante. */
  const shade = (root: Object3D | null) => { if (root === behind || veiled) return; behind = root; engine.through(hero.root, root ? [root] : [], 'vulto'); };
  /** Põe em cena o chefe do lugar, com as cores e o elemento dele. Sem chefe, o frio do portão é o de sempre. */
  const crown = (guard: Guardian | null) => {
    veil(false);
    queen.root.visible = false;
    if (guard) {
      queen = chiefOf(guard);
      queen.root.visible = false;
      if (guard.id !== 'valquiria') for (const [name, def] of Object.entries(guardPaint(guard.id))) engine.materials.retune(name, def);
    }
    painted = null;
    effects.soak(guard?.element ?? 'gelo');
  };

  // --------------------------------------------------------------------------------------------------------- os caídos
  const makers = { guerreiro: fallen(model, 'guerreiro'), lanceiro: fallen(model, 'lanceiro'), bruto: fallen(model, 'bruto'), druida: fallen(model, 'druida'), atlante: fallen(model, 'atlante'), mareante: fallen(model, 'mareante'), gigante: fallen(model, 'gigante'), pomareiro: fallen(model, 'pomareiro'), guarda: fallen(model, 'guarda'), alferes: fallen(model, 'alferes') }, bodies = Object.fromEntries(FOE_KINDS.map((k) => [k, [] as FoeBody[]])) as Record<FoeKind, FoeBody[]>;
  for (const [name, def] of Object.entries(BEAST_MATERIALS)) engine.materials.define(name, def);
  /** Os mestres de arma vestem os materiais dos guardiões: quem está pintado neles agora, se é um mestre. */
  let painted: MasterKind | null = null;
  const paint = (kind: MasterKind) => { painted = kind; for (const [name, def] of Object.entries(masterPaint(kind))) engine.materials.retune(name, def); };
  const grow = (kind: FoeKind): FoeBody => {
    const beast = beastOf(kind), actor: Actor<FallenMoves> | null = beast ? null : isMaster(kind) ? master(model, kind, '#dfe8ff') : makers[kind as keyof typeof makers](), root = beast?.root ?? actor!.root;
    engine.add(root, { layer: 'character', material: byName });
    engine.contact(root, FOES[kind].radius * 1.15, 0.45);
    const b: FoeBody = { actor, beast, root, puppet: actor && new Puppet(model, root, [actor.moves.blow.clip, ...(actor.moves.more ?? []).map((m) => m.clip), hit, fall], actor.moves.carry, undefined, isMaster(kind) ? 'DEF-spine001' : undefined), foe: null, flash: 0, tip: 0 };
    if (isMaster(kind)) { const chain = root.getObjectByName(CHAIN), arrow = root.getObjectByName(NOCKED); b.arms = { cleave: effects.trail(actor!.weapon!, 'gelo'), ...(chain && { chain }), ...(arrow && { arrow }), pull: 0 }; }
    if (kind === 'cientista' || kind === 'serpentario') { b.falter = new Falter(root, FOES[kind].tall, kind === 'serpentario' ? RITE : {}); engine.prepareTear(); }
    if (beast?.glitch !== undefined) { b.unravel = new Unravel(root, FOES[kind].tall); engine.prepareTear(); }
    if (kind === 'serpentario') { b.card = tarot(); engine.add(b.card.object, { layer: 'character', material: byName, castShadow: false }); }
    if (b.puppet) Object.assign(b.puppet.animator, { sway: 0.8, grip: 0.4 });
    root.visible = false;
    bodies[kind].push(b);
    return b;
  };
  for (const [kind, n] of [['guerreiro', 10], ['lanceiro', 3], ['bruto', 2], ['lobo', 3], ['glacial', 2]] as const) for (let i = 0; i < n; i++) grow(kind);
  const everyone = () => Object.values(bodies).flat();
  const bodyOf = (foe: Foe) => everyone().find((b) => b.foe === foe);

  const gate = iceGate('gelo');
  engine.add(gate.object, { layer: 'detail', material: byName });
  let closing = 0;

  // Um quadro com tudo à vista: a placa de vídeo prepara cada material agora, e não no meio do primeiro golpe.
  const stage = [queen.root, ...everyone().map((b) => b.root), gate.object];
  gate.grow(1);
  for (const o of stage) { o.visible = true; o.position.set(start.x - 1, 0, start.z); }
  const done = effects.warm();
  veil(true);
  ghosts.warm();
  queen.weapon.light.visible = false;
  engine.camera.target.set(start.x, 1, start.z);
  engine.render();
  done();
  ghosts.clear();
  queen.weapon.light.visible = true;
  for (const o of stage) o.visible = false;
  gate.grow(0);
  gate.stand(fight.place);
  queen.root.position.set(THRONE.x, 0, THRONE.z);

  // ------------------------------------------------------------------------------------------------------- o que houve
  /** A altura do chão num ponto, contada a partir da dele: no plano dá na mesma, no morro não. */
  const base = ({ x, z }: { x: number; z: number }): number => { const { land } = fight.place, h = fight.hero; return demo.ground.y + (land?.rise ? land.rise(x, z) - land.rise(h.x, h.z) : 0); };
  const react = (e: GameEvent) => {
    const h = fight.hero;
    switch (e.type) {
      case 'investida':
        if (ringed()) { effects.spark('cinza-rastro', e.from.x, demo.ground.y, e.from.z, Math.atan2(e.to.x - e.from.x, e.to.z - e.from.z)); break; }
        effects.spark('investida', e.from.x, demo.ground.y, e.from.z, Math.atan2(e.to.x - e.from.x, e.to.z - e.from.z));
        effects.ink.trail(e.from, Math.atan2(e.to.x - e.from.x, e.to.z - e.from.z), DASH.distance);
        break;
      case 'rasgo': effects.rip(e.x, e.z, e.heading, DASH.distance); effects.flash(BLUE_MOON, e.x + Math.sin(e.heading) * 2, 1.2, e.z + Math.cos(e.heading) * 2, 12, 0.3); break;
      case 'esquiva': effects.burst(ringed() ? 'cinza-sobe' : 'esquiva', h.x, 0.1, h.z); effects.ring(hue(), h.x, h.z, 3.4, 0.5); effects.flash(ringed() ? BRASA : '#a9c4ff', h.x, 1.5, h.z, 16, 0.4); effects.hush = 1; break;
      case 'aparou': {
        effects.burst('faisca', e.x, 1.25, e.z, e.heading);
        effects.ring(hue(), h.x, h.z, 2.4, 0.32);
        effects.flash('#ffe9c4', e.x, 1.5, e.z, 16, 0.28);
        effects.shake = Math.max(effects.shake, 0.09);
        effects.hush = Math.max(effects.hush, 0.8);
        if (isFoe(e.target)) { const b = bodyOf(e.target); if (b) b.flash = 1; } else ladyFlash = 0.35;
        break;
      }
      case 'contra': {
        effects.rip(e.from.x, e.from.z, e.heading, Math.hypot(e.to.x - e.from.x, e.to.z - e.from.z) + 1.6);
        effects.flash(BLUE_MOON, e.to.x, 1.3, e.to.z, 13, 0.35);
        break;
      }
      case 'cinza': case 'cinza-sai': case 'punhado': case 'cinzas-caem': case 'brasas': case 'estala': case 'explode': case 'esfera': case 'esfera-atira':
        palms[0].getWorldPosition(ringHand);
        effects.ash.on(e, ringHand);
        break;
      case 'acerto': {
        const heavy = e.heavy && !e.magic, burnt = ringed();
        // O crítico racha: faíscas quentes, um clarão curto e um tranco a mais.
        if (e.crit) { effects.burst('faisca', e.x, e.y, e.z, e.heading, 1.2); effects.flash('#ffd38a', e.x, 1.5, e.z, 13, 0.24); effects.shake = Math.max(effects.shake, 0.09); }
        if (burnt) effects.burst('cinza-bate', e.x - Math.sin(e.heading) * 0.2, e.y, e.z - Math.cos(e.heading) * 0.2, e.heading, e.heavy ? 1.25 : 0.7);
        else effects.burst(e.heavy ? 'forte' : 'corte', e.x - Math.sin(e.heading) * 0.2, e.y, e.z - Math.cos(e.heading) * 0.2, e.heading);
        if (heavy) { effects.flash(burnt ? BRASA : BLUE_MOON, e.x, 1.4, e.z, 9, 0.25); effects.shake = Math.max(effects.shake, 0.06); }
        if (isFoe(e.target) && FOES[e.target.kind].clan === 'estrela') effects.burst('vaza', e.x, e.y - 0.3, e.z, e.heading, e.heavy ? 1.25 : 0.85);
        if (isFoe(e.target)) { const b = bodyOf(e.target); if (b) b.flash = 1; } else ladyFlash = e.heavy ? 0.1 : 0.05;
        break;
      }
      case 'nasce': {
        const b = bodies[e.foe.kind].find((o) => !o.foe) ?? grow(e.foe.kind);
        Object.assign(b, { foe: e.foe, flash: 0, tip: 0 });
        if (isMaster(e.foe.kind) && painted !== e.foe.kind) paint(e.foe.kind);
        b.arms?.cleave.clear();
        b.root.position.set(e.foe.x, 0, e.foe.z);
        b.root.rotation.y = e.foe.heading;
        b.puppet?.reset();
        b.beast?.reset(e.foe);
        effects.burst(['obscuro', 'estrela'].includes(FOES[e.foe.kind].clan) ? 'falha' : 'poeira', e.foe.x, 0, e.foe.z);
        break;
      }
      case 'colhe': effects.spark('derrama', lantern.heart.x, lantern.heart.y, lantern.heart.z); effects.ring('lua', h.x, h.z, GATHER.reach * 0.7, 0.45); break;
      case 'coleta': for (const d of e.drops) { effects.lift(d); const big = d.sparks > 100; effects.loot(d.x, 0.7, d.z, big ? 9 : Math.min(3, 1 + Math.floor(d.coins / 6)), big ? 9 : 2); } effects.flash('#c6d8ff', h.x, 1.6, h.z, 12, 0.4); break;
      case 'lumen': effects.ink.ring(h.x, h.z, 1.7, 0.34, 7); effects.burst('luar', h.x, 0.1, h.z, 0, 0.8); effects.flash('#7ea6ff', h.x, 1.3, h.z, 16, 0.4); break;
      case 'derrubou': effects.burst('poeira', e.foe.x, 0, e.foe.z, 0, 1.1); break;
      case 'sobe': effects.burst('luar', e.foe.x, 0.1, e.foe.z, 0, 0.45); effects.ring('lua', e.foe.x, e.foe.z, 1.5, 0.3); break;
      case 'baque': effects.ring('lua', e.x, e.z, AIR.radius + 0.6, 0.35); effects.burst('poeira', e.x, 0, e.z, 0, 1.4); effects.burst('forte', e.x, 0.3, e.z); effects.shake = Math.max(effects.shake, 0.1); break;
      case 'revida': { const b = bodyOf(e.foe); if (b) b.flash = 1; effects.burst('faisca', e.foe.x, 1.4, e.foe.z, 0, 0.7); break; }
      case 'fervor': effects.ring(hue(), h.x, h.z, 1.6 + 0.5 * e.level, 0.4); effects.burst(ringed() ? 'cinza-sobe' : 'esquiva', h.x, 0.1, h.z, 0, 0.6 + 0.2 * e.level); break;
      case 'uniao': {
        const big = e.union === 'total' ? 1.6 : e.union === 'estouro' || e.union === 'conjuncao' ? 1 : 0.8;
        effects.ring('lua', e.x, e.z, 2.6 * big, 0.4);
        effects.burst(e.union === 'estouro' ? 'luar' : 'esquiva', e.x, 0.4, e.z, 0, 0.8 * big);
        effects.flash('#c6d8ff', e.x, 1.6, e.z, 15 * big, 0.35);
        effects.shake = Math.max(effects.shake, 0.06 * big);
        break;
      }
      case 'bebeu':
        // O frasco vira em cima da chama. Sozinha, ela bebe a toda hora: aí o gesto é mais apagado.
        sips.take('luar', e.alone); if (!e.alone) effects.ring('lua', h.x, h.z, 1.8, 0.45); break;
      case 'marulhou': for (let k = 0; k < 4; k++) effects.burst('respingo', h.x + Math.cos(k * 1.57) * 0.5, 0.05, h.z + Math.sin(k * 1.57) * 0.5, 0, 2); effects.ring('lua', h.x, h.z, 1.5, 0.45); break;
      case 'gelou': effects.burst('luar', h.x, 0.2, h.z, 0, 0.5); effects.ring('lua', h.x, h.z, 1.3, 0.4); break;
      case 'morte': effects.burst('alma', e.foe.x, 0.1, e.foe.z); if (FOES[e.foe.kind].clan === 'estrela') for (const a of [0, 3.1]) effects.burst('vaza', e.foe.x, 0.9, e.foe.z, a, 1.7); break;
      case 'ferido': effects.burst('ferida', h.x, 1.1, h.z, e.heading); effects.shake = Math.max(effects.shake, 0.09); break;
      case 'magia': effects.spark('derrama', lantern.heart.x, lantern.heart.y, lantern.heart.z); break;
      case 'encanto': effects.burst('esquiva', h.x, 0.3, h.z); effects.ring('lua', h.x, h.z, 2.2, 0.45); effects.flash('#c6d8ff', h.x, 2, h.z, 14, 0.5); break;
      case 'apaga': hero.weapon.object.localToWorld(at.copy(hero.weapon.crown)); effects.spark('derrama', at.x, at.y, at.z); break;
      case 'eclipse': effects.eclipse(e.well); effects.flash(BLUE_MOON, e.well.x, 1.8, e.well.z, 12, 1.2); break;
      case 'colapso': effects.collapse(e.well); break;
      case 'carregado': hero.weapon.object.localToWorld(at.copy(hero.weapon.crown)); effects.spark('derrama', at.x, at.y, at.z); effects.flash('#c6d8ff', at.x, at.y - demo.ground.y, at.z, 12, 0.35); effects.ring('lua', h.x, h.z, 1.7, 0.35); break;
      case 'arremesso': effects.burst('lasca', h.x, 1.2, h.z, e.thrown.heading); break;
      case 'volta': effects.burst('chegada', h.x, 0.2, h.z); effects.flash(BLUE_MOON, h.x, 1.4, h.z, 7, 0.2); break;
      case 'fenda': effects.crack(e.x, e.z, e.heading); break;
      case 'skill':
        if (e.move === 'encalco') { const a = h.act; if (a?.kind === 'skill') { const far = Math.hypot(a.x, a.z); if (far > 0.8) effects.ink.trail(e, e.heading, far); effects.spark('investida', e.x, demo.ground.y, e.z, e.heading); } }
        else if (e.move === 'condensacao') { const { ahead, radius, from } = MOVES.condensacao; effects.ink.gatherIn(e.x + Math.sin(e.heading) * ahead, e.z + Math.cos(e.heading) * ahead, radius, from); }
        else if (e.move === 'caca') effects.ink.gatherIn(e.x, e.z, 3, MOVES.caca.wind);
        if (e.move !== 'chute') effects.spark('derrama', lantern.heart.x, lantern.heart.y, lantern.heart.z);
        break;
      case 'solta': {
        const sx = Math.sin(e.heading), sz = Math.cos(e.heading), ahead = (d: number) => ({ x: e.x + sx * d, z: e.z + sz * d });
        if (e.move === 'encalco') { effects.ink.ring(e.x, e.z, 2.3, 0.32, 9); effects.flash(BLUE_MOON, ahead(1.2).x, 1.3, ahead(1.2).z, 11, 0.25); }
        else if (e.move === 'chute') { effects.ink.shove(e.x, e.z, e.heading); effects.burst('poeira', e.x, 0.1, e.z, 0, 0.7); }
        else if (e.move === 'preamar') { const p = ahead(MOVES.preamar.ahead); effects.ink.tide(p.x, p.z, MOVES.preamar.radius); effects.burst('luar', p.x, 0.1, p.z, 0, 0.7); effects.flash(BLUE_MOON, p.x, 1.6, p.z, 20, 0.45); effects.shake = Math.max(effects.shake, 0.1); }
        else if (e.move === 'condensacao') { const p = ahead(MOVES.condensacao.ahead); effects.ink.bloom(p.x, p.z, MOVES.condensacao.radius); effects.flash('#dce8ff', p.x, 1.5, p.z, 26, 0.32); effects.shake = Math.max(effects.shake, 0.12); }
        else if (e.move === 'caca') { effects.ink.reap(e.x, e.z, e.heading, MOVES.caca.span + 0.5); effects.burst('poeira', ahead(2).x, 0.1, ahead(2).z, 0, 1.2); effects.flash('#dce8ff', ahead(3).x, 1.8, ahead(3).z, 34, 0.5); effects.shake = Math.max(effects.shake, 0.2); effects.hush = Math.max(effects.hush, 0.7); }
        else if (e.move === 'vazante') {
          // A primeira volta passa alta; a segunda, rente ao chão, e leva o pó com ela.
          if (e.n === 0) effects.ink.ring(e.x, e.z, MOVES.vazante.span * 0.86, 0.3, 8);
          else { effects.ink.ebb(e.x, e.z, e.heading, MOVES.vazante.span + 0.35); effects.ring('lua', e.x, e.z, MOVES.vazante.span + 0.2, 0.34); effects.burst('poeira', e.x, 0, e.z, 0, 1.5); effects.flash(BLUE_MOON, e.x, 0.9, e.z, 16, 0.3); effects.shake = Math.max(effects.shake, 0.1); }
        }
        else if (e.move === 'marca') effects.flash(BLUE_MOON, h.x, 1.3, h.z, 9, 0.22);
        break;
      }
      case 'cacado': effects.ring('lua', e.target.x, e.target.z, 1.7, 0.35); effects.burst('corte', e.target.x, 1.2, e.target.z); break;
      case 'desafio': effects.ring('lua', e.foe.x, e.foe.z, HEIR.ring, 1.1); effects.burst('luar', e.foe.x, 0.3, e.foe.z); effects.flash('#cfe0ff', e.foe.x, 2, e.foe.z, 20, 0.6); effects.shake = Math.max(effects.shake, 0.14); break;
      case 'rendeu': effects.ring('lua', e.foe.x, e.foe.z, 7, 1.1); effects.burst('luar', e.foe.x, 0.4, e.foe.z); effects.flash('#a9c4ff', e.foe.x, 2, e.foe.z, 22, 1); effects.shake = Math.max(effects.shake, 0.16); break;
      case 'leu': case 'devolve': effects.burst('brilho', e.foe.x, 1.7, e.foe.z); effects.flash('#ffd98a', e.foe.x, 1.7, e.foe.z, 9, 0.35); break;
      case 'barrou': effects.burst('faisca', e.foe.x + Math.sin(e.foe.heading) * 0.5, 1.4, e.foe.z + Math.cos(e.foe.heading) * 0.5, e.foe.heading); effects.flash('#ffe9c4', e.foe.x, 1.5, e.foe.z, 8, 0.2); break;
      case 'porteira': effects.burst('estilhaco', e.foe.x + Math.sin(e.foe.heading) * 1, 1.2, e.foe.z + Math.cos(e.foe.heading) * 1, e.heading, 0.7); break;
      case 'semporta': effects.burst('estilhaco', e.foe.x + Math.sin(e.foe.heading) * 1.1, 1.1, e.foe.z + Math.cos(e.foe.heading) * 1.1, 0, 2); effects.burst('poeira', e.foe.x, 0, e.foe.z, 0, 1.6); effects.shake = Math.max(effects.shake, 0.16); break;
      case 'fechou': effects.flash('#b9ccff', e.sign.x, 0.8, e.sign.z, 16, 0.32); effects.ring('lua', e.sign.x, e.sign.z, e.sign.size * 1.15, 0.4); effects.shake = Math.max(effects.shake, e.hit ? 0.16 : 0.06); break;
      case 'encheu': effects.ring('gelo', e.foe.x, e.foe.z, 8.5, 1); effects.burst('jorro', e.foe.x, 0, e.foe.z, 0, 1.4); effects.shake = Math.max(effects.shake, 0.12); break;
      case 'aqueceu': effects.burst('alma', e.foe.x, 1, e.foe.z, e.foe.t, 1); break;
      case 'roubou': effects.burst('brilho', h.x, 1.1, h.z); effects.flash('#ffb066', e.foe.x, 1.4, e.foe.z, 9, 0.35); break;
      case 'fogueira': effects.burst('poeira', e.x, 0.5, e.z); break;
      case 'quebrou': effects.ink.ring(e.target.x, e.target.z, 1.9, 0.45, 8); effects.ring(hue(), e.target.x, e.target.z, 2.3, 0.4); effects.burst('faisca', e.target.x, 1.4, e.target.z, 0, 1.4); effects.flash('#ffe9c4', e.target.x, 1.8, e.target.z, 18, 0.35); effects.shake = Math.max(effects.shake, 0.11); break;
      case 'dardo': effects.burst('faisca', e.foe.x + Math.sin(e.foe.heading) * 0.7, 1.35, e.foe.z + Math.cos(e.foe.heading) * 0.7, e.foe.heading, 0.5); break;
      case 'fisgou': effects.burst('faisca', h.x, 1.1, h.z, 0, 1); effects.shake = Math.max(effects.shake, 0.08); break;
      // A mira travada: um anel que se fecha em volta do herói, mais apertado a cada pulso, e a chama dele puxando a da lanterna.
      case 'mira': { const k = Math.max(0, Math.min(1, e.left / 3.2)); effects.warnCircle(h.x, h.z, 0.8 + 2.9 * k, 0.42); effects.flash('#5fb2ff', e.foe.x, 1.5, e.foe.z, 12 + 26 * (1 - k), 0.4); effects.burst('esquiva', e.foe.x, 1.2, e.foe.z, 0, 0.5 + 0.9 * (1 - k)); effects.spark('derrama', lantern.heart.x, lantern.heart.y, lantern.heart.z); effects.shake = Math.max(effects.shake, 0.02 + 0.08 * (1 - k)); break; }
      case 'selou': bodyOf(e.foe)?.falter?.jolt(1); effects.ink.ring(h.x, h.z, 3.4, 0.6, 10); effects.ring('gelo', h.x, h.z, 7, 0.8); effects.burst('nevasca', h.x, 0, h.z, 1, 1.4); effects.burst('falha', h.x, 0, h.z, 0, 1.6); effects.flash('#bfe2ff', h.x, 1.8, h.z, 46, 1.1); effects.shake = 0.42; break;
      case 'metade':
      case 'firmou': { const b = bodyOf(e.foe); if (b) b.flash = 1; effects.ring('gelo', e.foe.x, e.foe.z, FOES[e.foe.kind].radius + 2.6, 0.5); effects.burst('poeira', e.foe.x, 0, e.foe.z, 0, 2); effects.flash('#ffd9a0', e.foe.x, 2, e.foe.z, 16, 0.35); effects.shake = Math.max(effects.shake, 0.12); break; }
      case 'afiou': { const w = hero.weapon; w.object.localToWorld(at.copy(w.crown)); effects.spark('firme', at.x, at.y, at.z, 0, 1.6); effects.flash('#ffdf9a', at.x, at.y - demo.ground.y, at.z, 9, 0.3); break; }
      case 'interrompeu': effects.burst('faisca', e.foe.x, 1.35, e.foe.z, 0, 1.1); effects.flash('#ffe9c4', e.foe.x, 1.5, e.foe.z, 14, 0.25); break;
      case 'segurou': effects.burst('faisca', h.x + Math.sin(h.heading) * 0.6, 1.2, h.z + Math.cos(h.heading) * 0.6, h.heading, 0.9); effects.shake = Math.max(effects.shake, 0.07); break;
      case 'arte':
        effects.spark('derrama', lantern.heart.x, lantern.heart.y, lantern.heart.z);
        // Antes do fio da noite o mundo perde a cor por um instante.
        if (e.art === 'noite') { effects.hush = Math.max(effects.hush, 1); effects.burst('sorve', h.x, 0.6, h.z, 0, 0.5); }
        break;
      case 'arrebenta': effects.ink.breaker(e.x, e.z, e.heading, e.long, e.load); effects.flash(BLUE_MOON, e.x + Math.sin(e.heading) * 2.6, 1.4, e.z + Math.cos(e.heading) * 2.6, 16 + 10 * e.load, 0.35); effects.shake = Math.max(effects.shake, 0.08 + 0.05 * e.load); break;
      case 'redemoinho': effects.ink.ring(e.x, e.z, ARTS.redemoinho.radius * 1.25, 0.42, 7); effects.ring('lua', e.x, e.z, ARTS.redemoinho.radius, 0.36); effects.flash('#a9c4ff', e.x, 1.5, e.z, 18, 0.35); effects.shake = Math.max(effects.shake, 0.1); break;
      case 'eco': ghosts.leave(ARTS.eco.fuse + 0.16); effects.ink.trail(e.echo, e.echo.heading + Math.PI, ARTS.eco.back); break;
      case 'eco-corta': effects.ink.ring(e.echo.x, e.echo.z, ARTS.eco.radius, 0.4, 9); effects.ring('lua', e.echo.x, e.echo.z, ARTS.eco.radius * 0.92, 0.26); effects.flash(BLUE_MOON, e.echo.x, 1.4, e.echo.z, 15, 0.3); effects.shake = Math.max(effects.shake, 0.07); break;
      case 'noite': effects.ink.slashes(e.x, e.z, e.heading); effects.flash('#dce8ff', e.x + Math.sin(e.heading) * 2.8, 1.6, e.z + Math.cos(e.heading) * 2.8, 26, 0.4); effects.shake = Math.max(effects.shake, 0.13); break;
      case 'crescente': effects.flash(BLUE_MOON, h.x, 1.3, h.z, 8, 0.25); break;
      case 'constelacao': effects.constellation(e.stars); break;
      case 'estouro': for (const m of e.stars.marks) { effects.burst('corte', m.target.x + m.dx, isFoe(m.target) ? 0.9 : 1.7, m.target.z + m.dz); } if (e.stars.marks[0]) { const { target } = e.stars.marks[0]; effects.flash('#a9c4ff', target.x, 1.6, target.z, 14, 0.35); } break;
      case 'lua': effects.moonfall(e.moon); break;
      case 'impacto-lua': effects.moonHit(e.moon); break;
      case 'dominio': effects.ring('lua', e.x, e.z, 8, 1.2); effects.burst('luar', e.x, 0.4, e.z); effects.flash('#a9c4ff', e.x, 2, e.z, 18, 0.9); break;
      case 'passagem': effects.ring('lua', e.x, e.z, 5, 0.9); effects.burst('luar', e.x, 0.4, e.z); effects.flash('#a9c4ff', e.x, 2, e.z, 18, 0.9); break;
      case 'travessia': effects.burst('luar', h.x, 0.3, h.z); effects.flash('#a9c4ff', h.x, 1.6, h.z, 22, 0.6); if (game.next) game.onCross(game.next); break;
      case 'perigo': if (e.hazard.kind === 'chuva') effects.warnCircle(e.hazard.x, e.hazard.z, e.hazard.radius, e.hazard.fuse); break;
      case 'gelo': effects.spike(e.hazard); break;
      case 'aviso': {
        const b = fight.boss!, state = e.move, alive = () => fight.boss === b && b.state === state;
        if (state === 'varrida' || state === 'reves') effects.warnSector(b, BOSS[state].reach * b.guard.size, e.time, alive);
        else if (state === 'talho') for (const off of LANES.slice(0, b.guard.lanes)) effects.warnLane(b, BOSS.line.half + 0.15, (w) => Math.min(BOSS.line.start * b.guard.size + BOSS.line.length, toWall(w, fight.place)), e.time, alive, off);
        break;
      }
      case 'alvo': effects.warnCircle(e.x, e.z, e.radius, e.time); break;
      case 'raizes': if (e.water) effects.geyser(e.x, e.z, e.radius); else effects.roots(e.x, e.z, e.radius); break;
      case 'enraizou': effects.burst(e.water ? 'respingo' : 'viceja', h.x, 0, h.z, 0, e.water ? 3 : 0.8); break;
      // Na água o golpe se perde; fora dela, o bicho inteiro na pedra. E quando ela volta, volta toda.
      case 'abafou': if (FOES[e.foe.kind].hide) { effects.burst('estilhaco', e.foe.x + (h.x - e.foe.x) * 0.4, 1.6, e.foe.z + (h.z - e.foe.z) * 0.4, 0, 0.6); break; } effects.burst('respingo', e.foe.x + (h.x - e.foe.x) * 0.5, 0.2, e.foe.z + (h.z - e.foe.z) * 0.5, 0, 2.4); break;
      // O chão racha, cai, e às vezes leva a arma junto.
      case 'racha': effects.warnCircle(e.x, e.z, 2.1, SLAB.crack); effects.burst('poeira', e.x, 0, e.z, 0, 1.6); break;
      case 'desaba': effects.burst('poeira', e.x, 0, e.z, 0, 2.4); effects.shake = Math.max(effects.shake, 0.16); break;
      case 'prendeu': effects.burst('estilhaco', e.foe.x + Math.sin(e.foe.heading) * 3.6, 0.2, e.foe.z + Math.cos(e.foe.heading) * 3.6, 0, 1.6); break;
      case 'encalhou': effects.burst('poeira', e.foe.x, 0, e.foe.z, 0, 2.4); effects.geyser(e.foe.x, e.foe.z, 1.6); effects.shake = Math.max(effects.shake, 0.2); break;
      case 'mergulhou': effects.geyser(e.foe.x, e.foe.z, 2.6); effects.ring('gelo', e.foe.x, e.foe.z, 4.4, 0.6); effects.shake = Math.max(effects.shake, 0.22); break;
      case 'cantou': {
        // A bandeira não canta: manda. O fogo dela é de brasa, e o do druida é verde.
        if (e.foe.kind === 'alferes') {
          effects.burst('ordem', e.foe.x, 0, e.foe.z);
          effects.flash('#ffab5c', e.foe.x, 2.4, e.foe.z, 14, 0.5);
          for (const o of fight.foes) if (o.sung > 0 && !isSinger(o.kind) && o.state !== 'morto') effects.burst('brio', o.x, 0, o.z, 0, tallOf(o.kind) / 2.2);
          break;
        }
        effects.burst('canto', e.foe.x, 0, e.foe.z);
        effects.flash('#a8e07a', e.foe.x, 2, e.foe.z, 12, 0.6);
        for (const o of fight.foes) if (o.sung > 0 && o.kind !== 'druida' && o.state !== 'morto') effects.burst('viceja', o.x, 0, o.z, 0, tallOf(o.kind) / 2.4);
        break;
      }
      case 'murchou': effects.burst('desfolha', e.foe.x, 0, e.foe.z); break;
      // O dragão avisa no chão por onde vem: em volta, na cauda; em faixa, no sopro e na corrida.
      case 'bote': {
        const f = e.foe, b = blowOf(f), alive = () => f.state === 'golpe' && f.t < b.from;
        if (!FOES[f.kind].chief && f.kind !== 'estaca') break;
        if (b.shape === 'passo') effects.burst('poeira', f.x, 0, f.z, 0, 0.6);
        else if (b.shape === 'dardo' && b.count === 1) effects.warnLane(f, 0.24, () => Math.min(13, b.reach), b.from, alive);
        else if (b.shape === 'gancho') effects.warnLane(f, 0.42, () => b.reach, b.from, alive);
        else if (b.shape === 'cauda') effects.warnCircle(f.x, f.z, b.reach, b.from);
        else if (b.shape === 'sopro') effects.warnLane(f, f.kind === 'estaca' ? 0.62 : 1.6, () => b.reach, b.from, alive);
        else if (b.shape === 'carga') effects.warnLane(f, FOES[f.kind].radius + 0.2, () => b.run!, b.from, alive);
        break;
      }
      case 'sopro': if (e.foe.kind === 'estaca') { effects.spark('risco', e.foe.x, base(e.foe) + 1.25, e.foe.z, e.foe.heading); effects.flash('#ff3a4c', e.foe.x, 1.3, e.foe.z, 9, 0.16); break; } if (e.foe.kind === 'mula') { effects.spark('vapor', e.foe.x + Math.sin(e.foe.heading) * 1.7, base(e.foe) + 1.15, e.foe.z + Math.cos(e.foe.heading) * 1.7, e.foe.heading); break; } { const jet = e.foe.kind === 'leviata', far = jet ? 3.2 : 4.3; effects.spark(jet ? 'jato' : 'sopro', e.foe.x + Math.sin(e.foe.heading) * far, base(e.foe) + (jet ? 2.1 : 1.9), e.foe.z + Math.cos(e.foe.heading) * far, e.foe.heading); effects.shake = Math.max(effects.shake, 0.03); break; }
      case 'cristal': effects.spark('cristal', e.x, base(e) + e.y, e.z); effects.flash('#7ff5d8', e.x, e.y, e.z, e.left ? 18 : 34, e.left ? 0.35 : 0.8); effects.shake = Math.max(effects.shake, e.left ? 0.11 : 0.2); if (!e.left) effects.ring('lua', e.foe.x, e.foe.z, 6, 0.8); break;
      case 'trombou': effects.burst('poeira', e.foe.x + Math.sin(e.foe.heading) * 1.5, 0, e.foe.z + Math.cos(e.foe.heading) * 1.5, 0, 1.6); effects.shake = Math.max(effects.shake, FOES[e.foe.kind].chief ? 0.2 : 0.07); break;
      case 'falha': bodyOf(e.foe)?.falter?.jolt(1); for (const p of [e.from, e.to]) { effects.burst('falha', p.x, 0, p.z, 0, tallOf(e.foe.kind) / 2.3); effects.flash('#ff2f45', p.x, 1.2, p.z, 8, 0.2); } break;
      case 'buraco': effects.pit(e.x, e.z, e.radius, e.time); break;
      case 'poste': worlds.now.lamps?.(e.lamp, e.on); if (e.on) { effects.burst('faisca', e.x, 2.6, e.z); effects.flash('#ffc074', e.x, 2.8, e.z, 26, 0.6); } else { effects.burst('falha', e.x, 0.6, e.z, 0, 1.3); effects.shake = Math.max(effects.shake, 0.1); } break;
      case 'pancada': if (e.dark) { effects.burst('falha', e.x, 0, e.z, 0, e.radius / 1.1); effects.burst('poeira', e.x, 0, e.z, 0, 1.4); effects.flash('#ff2f45', e.x, 0.8, e.z, 13, 0.3); effects.shake = Math.max(effects.shake, 0.12); break; } effects.ring('gelo', e.x, e.z, e.radius); effects.burst('estilhaco', e.x, 0.1, e.z, 0, 1.3); effects.burst('poeira', e.x, 0, e.z, 0, 1.5); effects.flash(effects.tone, e.x, 1.2, e.z, 12, 0.35); effects.shake = Math.max(effects.shake, 0.13); break;
      case 'pouso': effects.ring('gelo', e.x, e.z, 5, 0.7); effects.burst('nevasca', e.x, 0, e.z, 0, 1.4); effects.flash(effects.tone, e.x, 2, e.z, 24, 0.9); effects.shake = Math.max(effects.shake, 0.22); break;
      case 'furia': { const b = fight.boss!; effects.ring('gelo', b.x, b.z, 6, 0.8); effects.burst('nevasca', b.x, 0, b.z, 1, 1.5); effects.flash(effects.tone, b.x, 3, b.z, 22, 0.9); break; }
      case 'joelhos': { const b = fight.boss!; effects.ring('lua', b.x, b.z, 4, 0.6); effects.shake = Math.max(effects.shake, 0.12); break; }
      case 'vitoria': { const b = fight.boss!; effects.ring('lua', b.x, b.z, 9, 1.1); effects.burst('luar', b.x, 0.4, b.z); effects.flash('#a9c4ff', b.x, 3, b.z, 26, 1.2); break; }
    }
  };

  // ----------------------------------------------------------------------------------------------------------- os corpos
  /** A lanterna, a luz que sai dela e a lâmina que a recebe. */
  const beside = new Vector3();
  /** Quando a chama solta a próxima fagulha e o próximo brilho. */
  const ember = { next: 0, shine: 0, turn: 0 };
  const kindle = (dt: number) => {
    const h = fight.hero, { act } = h, cast = act?.kind === 'magia' ? SPELLS[act.spell].cast : act?.kind === 'golpe' && act.index === COMET ? SLASHES[COMET].from : 0, t = cast ? (act as { t: number }).t : 0;
    // Carregando, a luz corre sem parar enquanto ele segura; solto o golpe, o que sobrou do fio entra na lâmina.
    const load = act?.kind === 'golpe' || act?.kind === 'arte' ? charged(act) : act?.kind === 'skill' && act.move === 'caca' ? Math.min(1, act.t / MOVES.caca.wind) * (act.t < MOVES.caca.to ? 1 : 0) : 0;
    if ((act?.kind === 'golpe' || act?.kind === 'arte') && act.charge) { flow.head = MathUtils.smoothstep(act.charge, 0.04, 0.3); flow.tail = act.held ? 0 : Math.min(1, flow.tail + dt * 9); }
    // A luz chega à ponta um pouco antes de a magia sair; depois a lanterna para de dar, e o fio se recolhe na lâmina.
    else if (cast && t < cast + 0.22) { flow.head = MathUtils.smoothstep(t, 0.02, cast * 0.92); flow.tail = MathUtils.smoothstep(t, cast * 0.62, cast + 0.2); } else flow.head = flow.tail = 0;
    const full = cast ? MathUtils.smoothstep(flow.head, 0.45, 1) * (1 - MathUtils.smoothstep(t, cast + 0.12, cast + 0.4)) : 0, hot = act?.kind === 'golpe' && (act.moonlit || act.index > 2) ? 0.7 : act?.kind === 'aparo' && (act.done || act.t < act.window) ? 0.85 : act?.kind === 'investida' && act.rip ? 0.8 : 0;
    const goal = Math.max(full, load ? 0.3 + 0.7 * load : hot, h.lit > 0 ? 0.86 + 0.14 * Math.sin(engine.weather.time * 9) : 0);
    lit.k += (goal - lit.k) * (1 - Math.exp(-dt * (goal > lit.k ? 34 : 9)));
    lit.grow += ((h.lit > 0 ? GROW : 0) + GROW * load - lit.grow) * (1 - Math.exp(-dt * 10));
    hero.weapon.charge(lit.k, lit.grow);
    hero.weapon.object.visible = !fight.thrown && !ringed();
    hero.ring.visible = ringed();
    body.bearing = ringed() ? 0 : 1;
    // Apagada, a foice não gasta uma das luzes da tela: quem ilumina em volta é a lanterna.
    hero.weapon.light.visible = lit.k > 0.05 && !ringed();
    lantern.update(dt, engine.weather.time, MathUtils.lerp(h.moon / fight.might.tank, fight.lantern.on ? fight.lantern.at : 0, musing.k), (cast && t < cast) || ((act?.kind === 'golpe' || act?.kind === 'arte') && act.held && act.charge) || act?.kind === 'coleta' ? 1 : act?.kind === 'descanso' ? 0.35 : 0, engine.camera.groundDirection(1, 0, beside));
    effects.pour(lantern, hero.weapon, flow.head, flow.tail);
    // Quanto mais lua ele tem, mais fagulhas; derramando, elas jorram.
    const { heart } = lantern, moon = h.moon / fight.might.tank, spill = flow.head > 0 && flow.tail < 1;
    if ((ember.next -= dt * (spill ? 4 : 1)) <= 0 && dt > 0) { ember.next = 0.26 - 0.14 * moon; effects.spark('fagulha', heart.x, heart.y + 0.04, heart.z, ember.turn += 2.4, 0.75 + 0.35 * moon + (spill ? 0.3 : 0)); }
    if ((ember.shine -= dt) <= 0 && dt > 0) { ember.shine = 0.5 + 0.9 * Math.random(); effects.spark('cintila', heart.x, heart.y, heart.z, ember.turn); }
  };

  /** Parado e em paz, de tempo em tempo ele se distrai com alguma coisa; nunca a mesma duas vezes seguidas. */
  const hobby = { now: null as AnimationClip | null, t: 0, wait: 3.2, last: -1 };
  const pass = (dt: number, calm: boolean) => {
    if (!calm) { hobby.now = null; hobby.wait = 3.2; return; }
    if (hobby.now) { if ((hobby.t += dt) >= hobby.now.duration) { hobby.now = null; hobby.wait = 2.5 + 3 * Math.random(); } return; }
    if ((hobby.wait -= dt) > 0) return;
    const n = moves.pastimes.length, i = (hobby.last + 1 + Math.floor(Math.random() * (n - 1))) % n;
    Object.assign(hobby, { now: moves.pastimes[i]!, t: 0, last: i });
  };
  /** Os pousos do lugar; no título, o primeiro vai para onde ele está. */
  for (const [name, def] of Object.entries(CAMP_MATERIALS)) engine.materials.define(name, def);
  const camps = [camp(1), camp(2)].map((c) => { engine.add(c.object, { layer: 'detail', material: byName }); c.light.castShadow = false; c.object.visible = false; engine.scene.add(c.smoke); c.smoke.visible = false; return { ...c, lit: 0 }; });
  let kindled: Game['kindled'] = () => false;
  /** Finca uma delas no chão, na altura em que ele está ali. A da sala, que já tem lareira, só empresta o lugar. */
  const pitch = (c: (typeof camps)[number], r: { x: number; z: number; heading: number; bare?: boolean }) => {
    c.object.visible = c.smoke.visible = !r.bare;
    c.object.position.set(r.x, fight.place.land?.rise?.(r.x, r.z) ?? 0, r.z);
    c.object.rotation.y = r.heading;
    c.smoke.position.copy(HEARTH).applyAxisAngle(UPWARD, r.heading).add(c.object.position);
    c.smoke.updateMatrixWorld();
  };
  /** São dois, e os lugares podem ter mais: cada um fica no pouso mais perto dele que ainda não tem um. */
  const settleCamps = (near = -1) => {
    const h = fight.hero, away = (r: { x: number; z: number }) => Math.hypot(r.x - h.x, r.z - h.z), rests = [...fight.place.rests ?? []].sort((a, b) => away(a) - away(b)).slice(0, camps.length);
    const free = camps.filter((c) => near < 0 || (away(c.object.position) > near && !rests.some((r) => r.x === c.object.position.x && r.z === c.object.position.z)));
    if (near < 0) for (const c of camps) { c.object.visible = c.smoke.visible = false; c.lit = 0; c.object.position.set(1e6, 0, 0); }
    for (const r of rests) {
      if (camps.some((c) => c.object.position.x === r.x && c.object.position.z === r.z)) continue;
      const c = free.shift();
      if (!c) return;
      c.lit = kindled(r) ? KEPT : EMBER;
      pitch(c, r);
    }
  };
  const tend = (dt: number) => {
    settleCamps(18);
    const { act } = fight.hero;
    for (const c of camps) {
      const his = act?.kind === 'descanso' && act.t > 0.5 && Math.hypot(c.object.position.x - act.at.x, c.object.position.z - act.at.z) < 0.1;
      c.lit += ((his ? 1 : kindled(c.object.position) ? KEPT : EMBER) - c.lit) * (1 - Math.exp(-dt * (his ? 1.6 : 3)));
      if (c.object.visible) c.burn(engine.weather.time, c.lit);
      if (his) { c.object.updateMatrixWorld(); lantern.set = c.object.localToWorld(hearth.copy(HEARTH)); }
    }
    if (act?.kind !== 'descanso') lantern.set = laid;
  };
  const hearth = new Vector3();
  /** Onde a lanterna está largada, numa tomada em que ele ainda não a pegou. */
  let laid: Vector3 | null = null;
  /** Ele encara a lanterna: `on` enquanto o painel dela está aberto, e `k` é quanto a chama na mão já mostra o que se ajusta, em vez da lua que ele tem. */
  const musing = { on: false, t: 0, k: 0, /** De frente, mas sem olhar para a lanterna. */ still: false };
  const moveHero = (dt: number) => {
    tend(dt);
    musing.k += ((musing.on && !musing.still ? 1 : 0) - musing.k) * (1 - Math.exp(-dt * 6));
    lantern.near = musing.k;
    if (cape) cape.wind += ((fight.hero.act?.kind === 'descanso' ? 1 : 0) - cape.wind) * (1 - Math.exp(-dt * 1.2));
    const h = fight.hero, { act } = h;
    let cutting = false;
    // As distrações dele são todas com a foice na mão.
    pass(dt, !act && h.speed < 0.05 && !fight.fighting && !ringed());
    if (musing.on && !musing.still && act?.kind !== 'descanso') body.show(moves.muse, musing.t % moves.muse.duration, 0.4);
    else if (!act) { if (hobby.now) body.show(hobby.now, hobby.t, 0.35); else body.show(null); }
    else if (act.kind === 'descanso') body.show(moves.sit, act.t % moves.sit.duration, 0.6);
    else if (act.kind === 'golpe' && ringed()) {
      const s = SLASHES[act.index]!, way = SWAT[act.index]!, was = act.t - dt;
      body.show(ash.hands[way]!, act.t < s.from ? (act.t / s.from) * HAND.hit : HAND.hit + ((act.t - s.from) / (s.end - s.from)) * (HAND.end - HAND.hit));
      if (was < s.from && act.t >= s.from && dt > 0) effects.ash.swat(h.x, demo.ground.y + 1.15, h.z, h.heading, s.reach, FROM[way]!);
    } else if (act.kind === 'cinza') {
      const { t } = act;
      if (act.ash === 'flecha') { const drawn = ASH.flecha.dash + ASH.flecha.draw * 0.8; if (act.shot >= 0) body.show(ash.solta, t - act.shot); else if (t < drawn) body.show(ash.recuo, t); else body.show(ash.mira, 0); }
      // Na rajada, cada tiro dá um tranco na mão.
      else if (act.ash === 'rajada') { const { from, tick, hits } = ASH.rajada, k = (t - from) / tick; body.show(ash.rajada, t - (k > 0 && k < hits - 2 ? 0.02 * Math.sin((k % 1) * Math.PI) : 0)); }
      else body.show(ash[act.ash], t);
    } else if (act.kind === 'golpe') {
      const s = SLASHES[act.index]!, m = moves.slashes[act.index]!;
      // Cheio, o braço treme.
      body.show(m.clip, act.held ? act.t + 0.006 * charged(act) * Math.sin(engine.weather.time * 70) : act.t);
      cutting = act.t > s.from - 0.04 && act.t < lastCut(s) + 0.03;
    } else if (act.kind === 'guarda') { if (ringed()) body.show(ash.escudo, 0.3); else body.show(moves.guard, 0.12); }
    else if (act.kind === 'skill') {
      const t = act.t - act.run, { move } = act;
      if (move === 'encalco') { if (t < 0) body.show(moves.dash, Math.min(0.12, act.t)); else body.show(moves.slashes[6]!.clip, 0.11 + t); cutting = t > -0.02 && t < 0.16; }
      else if (move === 'chute') body.show(moves.kick, act.t);
      // Golpes feitos para outro tempo: o corpo chega na pose do impacto na mesma hora em que a regra fere.
      else if (move === 'preamar') { body.show(moves.slashes[3]!.clip, act.t < MOVES.preamar.from ? (act.t / MOVES.preamar.from) * 0.24 : 0.24 + (act.t - MOVES.preamar.from)); cutting = act.t > 0.14 && act.t < 0.36; }
      else if (move === 'condensacao') body.show(moves.call, act.t < MOVES.condensacao.from ? 0.3 + (act.t / MOVES.condensacao.from) * 0.4 : 0.7 + (act.t - MOVES.condensacao.from));
      else if (move === 'colheita') { const { from, hits, tick } = MOVES.colheita, on = act.t < from + hits * tick; if (on) body.show(moves.arts.redemoinho, act.t % REEL); else body.show(moves.arts.pouso, act.t - from - hits * tick); cutting = on; }
      else if (move === 'reversa') { const { from, hits, tick } = MOVES.reversa, on = act.t < from + hits * tick; if (on) body.show(moves.arts.redemoinho, REEL - (act.t % REEL)); else body.show(moves.arts.pouso, act.t - from - hits * tick); cutting = on; }
      else if (move === 'vazante') {
        // Duas poses do combo emendadas: o giro de corpo inteiro e a rasteira.
        const { spin, from } = MOVES.vazante, sweep = spin + 0.09, low = act.t > sweep;
        if (low) body.show(moves.slashes[8]!.clip, act.t < from ? ((act.t - sweep) / (from - sweep)) * 0.19 : 0.19 + (act.t - from) * 1.3); else body.show(moves.slashes[1]!.clip, act.t < spin ? (act.t / spin) * 0.16 : 0.16 + (act.t - spin) * 1.3);
        cutting = (act.t > spin - 0.05 && act.t < sweep) || (act.t > from - 0.08 && act.t < from + 0.1);
      }
      else if (move === 'caca') { body.show(moves.hunt, act.t); cutting = act.t > MOVES.caca.wind - 0.06 && act.t < MOVES.caca.to + 0.06; }
      else body.show(moves.sling, act.t * (PLAYED.crescente / MOVES.marca.from));
    } else if (act.kind === 'arte') {
      if (act.art === 'redemoinho') { if (act.out) body.show(moves.arts.pouso, act.t - act.out); else body.show(moves.arts.redemoinho, act.t % REEL); }
      else body.show(moves.arts[act.art], act.held ? act.t + 0.004 * charged(act) * Math.sin(engine.weather.time * 70) : act.t);
      cutting = act.art === 'redemoinho' ? !act.out : act.art === 'arrebenta' ? act.t > ARTS.arrebenta.from - 0.04 && act.t < ARTS.arrebenta.to + 0.03 : act.art === 'noite' && act.t > ARTS.noite.from - 0.02 && act.t < ARTS.noite.from + 0.12;
    } else if (act.kind === 'investida') body.show(moves.dash, ringed() ? act.t * (DASH.time / STEP.time) : act.t);
    else if (act.kind === 'aparo') { if (ringed()) body.show(act.done ? ash.devolve : ash.escudo, act.t); else body.show(act.done ? moves.deflect : moves.guard, act.t); }
    else if (act.kind === 'arremesso') body.show(moves.hurl, act.t);
    else if (act.kind === 'coleta') body.show(moves.gather, act.t);
    // Os gestos foram feitos com um tempo; as regras os querem mais curtos. O corpo acompanha a hora em que a magia sai.
    else if (act.kind === 'magia') body.show(moves[GESTURE[act.spell]], act.t * (PLAYED[act.spell] / SPELLS[act.spell].cast));
    else body.show(act.kind === 'caido' ? his.fall : his.hit, act.t);
    // Em luta, o olhar vai para a mira antes do corpo. Com ela nas costas, ele olha para onde corre. Sem luta, só para a frente.
    const off = h.look === null || act || musing.on || !fight.fighting ? 0 : wrapAngle(h.look - yaw.x);
    gaze += (off * (1 - MathUtils.smoothstep(Math.abs(off), 1.7, 2.5)) - gaze) * (1 - Math.exp(-dt * 9));
    demo.animator.gaze = gaze;
    // Encarando a lanterna, ele se vira para quem olha; as regras não sabem disso, e ao fechar o corpo volta para onde estava.
    yawGoal.x = yaw.x + wrapAngle((musing.on && act?.kind !== 'descanso' ? FACING + 0.35 : h.heading) - yaw.x);
    chase(yaw, yawSpeed, yawGoal, TURN, dt);
    walker.place(h.x, h.z, yaw.x);
    walker.speed = h.speed;
    // Atacando enquanto anda, as pernas ficam na caminhada e viram para o caminho. No giro do estalo o corpo inteiro roda: ali elas não têm lado.
    const roams = ringed() && fight.ashes.stroll, whirls = act?.kind === 'cinza' && act.ash === 'estalo' && act.t < ASH.estalo.snap;
    roam.k += ((roams ? 1 : 0) - roam.k) * (1 - Math.exp(-dt * 16));
    if (roams && dt > 0) { const goal = whirls ? 0 : wrapAngle(Math.atan2(h.x - roam.x, h.z - roam.z) - yaw.x); roam.a = roam.k < 0.15 ? goal : wrapAngle(roam.a + wrapAngle(goal - roam.a) * (1 - Math.exp(-dt * 14))); }
    Object.assign(roam, { x: h.x, z: h.z });
    Object.assign(demo.animator, { loose: roam.k < 0.01 ? 0 : roam.k, drift: roam.a });
    // O tranco da rajada o arrasta para trás, e o pé risca o chão.
    if (act?.kind === 'cinza' && act.ash === 'rajada' && !roams && act.t > ASH.rajada.from && act.t < 0.95 && (skid -= dt) <= 0) { skid = 0.16; effects.spark('poeira', h.x + Math.sin(h.heading) * 0.2, demo.ground.y, h.z + Math.cos(h.heading) * 0.2, 0, 0.45); }
    for (const o of sipping) o.weight = sips.reach;
    // No meio de um golpe o capuz se mexe sozinho: os braços são da luta.
    const tug = hood && !act ? hood.reach * (1 - sips.reach) : 0;
    hooding.forEach((pair, i) => { for (const o of pair) o.weight = tug * (i ? hood!.up : 1 - hood!.up); });
    body.blend(dt);
    demo.animator.ride(fight.ridden.x, fight.ridden.z);
    demo.advance(dt);
    sips.update(dt, { mouth: mouth.set(0.02, 0.07, 0.2).applyMatrix4(skull.matrixWorld), belt: belt.set(0.24, 1, 0.1).applyMatrix4(hero.root.matrixWorld), flame: lantern.heart }, engine.camera.groundDirection(1, 0, beside));
    // Desce depressa; ao parar, espera baixa um instante e só então volta ao ombro, sem pressa. Uma parada curta não a balança.
    const running = !act && h.speed > HERO.speed * 0.6;
    still = running ? 0 : still + dt;
    if (running || still > 0.4) towed = Math.min(1, Math.max(0, towed + dt * (running ? 1 / 0.2 : -1 / 0.6)));
    hero.tow.update(dt, (ringed() ? 0 : demo.carry.weight) * towed * towed * (3 - 2 * towed));
    kindle(dt);
    // Rasgando, a lâmina deixa rastro na investida inteira.
    slash.cut(dt, cutting || (act?.kind === 'investida' && !!act.rip));
    palms[0].getWorldPosition(ringHand);
    palms[1].getWorldPosition(leadHand);
    effects.ash.update(dt, fight.ashes, ringed() && act?.kind !== 'caido', h, act?.kind === 'cinza' ? act : null, ringHand, leadHand);
    if (ringed() !== sooty) { sooty = ringed(); ghosts.tone = sooty ? BRASA : '#4a86ff'; engine.materials.retune('fantasma', sooty ? ASH_GHOST : EFFECT_MATERIALS['fantasma']!); }
    chip -= dt;
    if (cutting && chip <= 0) {
      chip = 0.022;
      hero.weapon.object.localToWorld(at.copy(hero.weapon.tip));
      effects.spark('lasca', at.x, at.y, at.z, Math.atan2(at.x - h.x, at.z - h.z) + 0.9);
    }
    // De mão firme, o fio brilha em ouro, aqui e ali.
    if (h.keen > 0 && (glint -= dt) <= 0) { glint = 0.26; if (ringed()) at.copy(ringHand); else hero.weapon.object.localToWorld(at.lerpVectors(hero.weapon.crown, hero.weapon.tip, Math.random())); effects.spark('firme', at.x, at.y, at.z); }
    const reaping = act?.kind === 'skill' && (act.move === 'colheita' || act.move === 'reversa') && act.t < MOVES[act.move].from + MOVES[act.move].hits * MOVES[act.move].tick ? act.move : null;
    effects.ink.storming(!!reaping || (act?.kind === 'arte' && act.art === 'redemoinho' && !act.out), h.x, h.z, dt, reaping ? 0.8 : 1, reaping === 'reversa' ? -1.3 : 1);
    // Enchendo a lâmina, a luz vem de volta dele e entra pela mão.
    if (act?.kind === 'skill' && act.move === 'caca' && act.t < MOVES.caca.wind - 0.2) {
      if (Math.floor(act.t / 0.3) !== Math.floor((act.t - dt) / 0.3)) { const w = hero.weapon; w.object.localToWorld(at.lerpVectors(w.heel, w.crown, 0.5)); effects.spark('sorve', at.x, at.y, at.z, 0, 0.42); }
    }
    // A corrida Lúmen: a luz desce para as pernas, a passada se estica, e o caminho fica riscado atrás dele.
    const glow = fight.lumen, eased = glow * glow * (3 - 2 * glow);
    Object.assign(demo.animator, { stride: 1 + 0.75 * eased, lean: 0.12 + 0.2 * eased });
    hero.lantern.light.intensity *= 1 + 1.4 * eased;
    if (fight.running) {
      const far = Math.hypot(h.x - shine.x, h.z - shine.z);
      if (far > 6) Object.assign(shine, { x: h.x, z: h.z });
      else if (far > 1.7) { effects.ink.trail(shine, Math.atan2(h.x - shine.x, h.z - shine.z), far + 0.5); effects.spark('investida', h.x, demo.ground.y, h.z, h.heading); Object.assign(shine, { x: h.x, z: h.z }); }
    } else Object.assign(shine, { x: h.x, z: h.z });
    // Um vulto na saída e mais um a cada trecho igual do caminho.
    const rushing = act?.kind === 'skill' && act.move === 'encalco' && act.t < act.run;
    if ((act?.kind === 'investida' || rushing) && act.t >= haunt) { ghosts.leave(); haunt += DASH.time / 3; }
    if (act?.kind !== 'investida' && !rushing) haunt = 0;
    ghosts.update(dt);
    // Na investida ele se desfaz em estrelas e se refaz na chegada.
    if (gliding && act?.kind !== 'investida') effects.spark('chegada', h.x, demo.ground.y, h.z, h.heading);
    gliding = act?.kind === 'investida';
    const slipping = act?.kind === 'arte' && act.art === 'eco' ? Math.min(1, act.t / ARTS.eco.time) % 1 : rushing ? Math.min(0.999, act.t / act.run) : 0;
    const leaving = fight.stage === 'travessia' ? Math.min(1, fight.since / 0.5) : 0;
    if (act?.kind === 'despenca') engine.look(hero.root, { color: '#a9c4ff', flash: act.t / PLUNGE.time, vanish: Math.min(1, act.t / PLUNGE.time) });
    else engine.look(hero.root, leaving ? { color: '#a9c4ff', flash: leaving, vanish: leaving } : { color: act?.kind === 'ferido' ? '#ff8a74' : sips.glow.k > 0 && !act ? sips.glow.color : ringed() ? BRASA : '#8fb6ff', flash: act?.kind === 'investida' ? 0.55 * Math.max(0, 1 - act.t / DASH.time) + 0.2 : slipping ? 0.5 * (1 - slipping) + 0.2 : act?.kind === 'ferido' ? 0.6 * Math.max(0, 1 - act.t / 0.15) : h.chill > 0 ? 0.26 * Math.min(1, h.chill * 2) : sips.glow.k > 0 && !act ? 0.42 * sips.glow.k : (0.34 + 0.07 * Math.sin(engine.weather.time * 9)) * eased, vanish: slipping ? 0.86 * Math.sin(Math.PI * slipping) : act?.kind === 'investida' ? 0.78 * Math.sin((Math.PI * act.t) / DASH.time) ** 0.8 : 0 });
  };

  /** Quem está marcado solta uma faísca de lua por cima da cabeça, de tempo em tempo. */
  const marks = new WeakMap<object, number>();
  const moonmark = (who: { x: number; z: number }, y: number, dt: number) => {
    const left = (marks.get(who) ?? 0) - dt;
    marks.set(who, left > 0 ? left : 0.16);
    if (left <= 0) effects.burst('brilho', who.x, y, who.z);
  };
  /** Um elo por árvore: da semente do cajado ao peito dela. */
  const vines = new Vines(), seed = new Vector3(0.02, 1.42, 0);
  engine.materials.define('elo-seiva', VINE_MATERIAL);
  engine.add(vines.object, { layer: 'detail', material: byName, castShadow: false });
  const tieVines = (dt: number) => {
    const ties = fight.foes.flatMap((f) => {
      // Enquanto dormem, nada os denuncia: são mais uma árvore na mata.
      const by = f.bond && f.state !== 'morto' && f.state !== 'vigia' && f.state !== 'nasce' ? fight.foes.find((o) => o.id === f.bond) : null, body = by && bodyOf(by);
      if (!by || !body) return [];
      const at = seed.clone(), staff = body.root.getObjectByName('arma');
      if (staff) { staff.updateWorldMatrix(true, false); staff.localToWorld(at); } else at.set(by.x, 2, by.z);
      return [{ owner: f, from: at, to: { x: f.x + Math.sin(f.heading) * 0.35, y: base(f) + 1.75, z: f.z + Math.cos(f.heading) * 0.35 } }];
    });
    vines.update(ties, effects.toViewer(), dt, engine.weather.time);
  };
  /** O que se mexe na arma de um mestre: o rastro do corte, a corrente do mangual e a flecha no arco. */
  const wield = (b: FoeBody, arms: NonNullable<FoeBody['arms']>, f: Foe, dt: number) => {
    const { cleave, chain, arrow } = arms, k = blowOf(f), on = f.state === 'golpe';
    b.actor!.dressed.update(dt);
    cleave.cut(dt, on && !arrow && (k.shape === undefined || k.shape === 'cauda' || k.shape === 'baque') && f.t > k.from - 0.1 && f.t < k.to + 0.06);
    if (arrow) arrow.visible = on && (k.shape === 'dardo' || k.shape === 'chuva') && f.t < k.from;
    if (!chain) return;
    // Estica de uma vez no golpe, e volta a pender sem pressa. No gancho, vai até onde ele alcança e vem trazendo quem pegou.
    const hook = k.shape === 'gancho', live = on && k.shape !== 'passo' && f.t > k.from - (hook ? 0.05 : 0.3) && f.t < k.to + 0.24, far = hook ? (f.struck ? Math.max(1.2, Math.hypot(f.x - fight.hero.x, f.z - fight.hero.z) - 0.9) : k.reach - 1) : 1.15;
    arms.pull += ((live ? 1 : 0) - arms.pull) * (1 - Math.exp(-dt * (live ? 22 : 7)));
    b.root.updateMatrixWorld(true);
    swingChain(chain, f.heading, arms.pull, far, hook, f.t);
  };
  /** As flechas e as facas no ar. */
  const quiver = Array.from({ length: 10 }, () => { const o = dart(); o.visible = false; engine.add(o, { layer: 'character', material: byName }); return o; });
  const loosen = () => quiver.forEach((o, i) => { const d = fight.darts[i]; o.visible = !!d; if (d) { o.position.set(d.x, base(d) + 1.35, d.z); o.rotation.y = d.heading; } });
  const moveFoes = (pace: number) => {
    engine.tear = null;
    for (const b of everyone()) {
      let dt = pace;
      const { foe: f, root, puppet, actor, beast } = b;
      if (f && !fight.foes.includes(f)) b.foe = null;
      root.visible = !!b.foe && (worlds.now.shows?.(f!.x, f!.z) ?? true);
      if (b.card) { const from = f && f.blow ? FOES[f.kind].more?.[f.blow - 1]?.from ?? 0 : 0; b.card.show(f?.blow ?? 0, root.visible && f!.state === 'golpe' && from ? 1 - f!.t / from : 0, f?.x ?? 0, (f ? effects.floor(f.x, f.z) : 0) + 2.95, f?.z ?? 0); }
      if (!f || !b.foe) continue;
      b.flash = Math.max(0, b.flash - dt / 0.13);
      // A tela rasga um corpo por vez: entre os homúnculos, o que mais falha agora.
      if (b.unravel && root.visible) { const { unravel } = b, tear = unravel.update(f, dt, b.flash, beast?.glitch ?? 0); if (tear.amount > (engine.tear?.amount ?? 0.08)) engine.tear = tear; if (unravel.began) effects.burst('rito', f.x, 0, f.z, 0, FOES[f.kind].tall / 2.3); }
      if (b.falter) {
        engine.tear = b.falter.update(f, dt, b.flash);
        // Travou: o corpo fica onde estava, e depois alcança tudo de uma vez.
        if (b.falter.stuck) { b.falter.owed += dt; continue; }
        dt += b.falter.owed;
        b.falter.owed = 0;
      }
      const rise = f.state === 'nasce' ? Math.min(1, f.t / 0.75) : 1, late = FOES[f.kind].swims ? 2.5 : 0.55, gone = f.gone !== undefined ? Math.min(1, f.gone / HEIR.leave) : f.state === 'morto' ? Math.max(0, f.t - late) / 0.9 : 0;
      root.position.set(f.x, f.y + aloft(f) - (beast ? 0 : 1.7 * (1 - rise) ** 2), f.z);
      if (beast) beast.update(f, dt, fight.hero);
      else if (puppet && actor) {
      root.rotation.y = f.heading;
      // No ar ele tomba para trás, e gira um pouco a cada corte que o segura.
      b.tip += ((f.y > 0.05 ? -1.15 : 0) - b.tip) * (1 - Math.exp(-dt * (f.y > 0.05 ? 9 : 16)));
      root.rotation.x = b.tip;
      // De arma presa no chão, ele fica curvado em cima dela, puxando.
      const stuck = f.state === 'aparado' && f.blow > 0 && !!blowOf(f).stuck, held = blowOf(f).from + 0.35;
      // Um herdeiro vencido fica de joelho; ceifando, ele dá o golpe à toa, sem ninguém na frente.
      const kneel = f.state === 'rendido', reaping = !!f.truce && !!f.mime;
      const clip: AnimationClip | null = kneel ? actor.moves.more!.at(-1)!.clip : reaping ? actor.moves.blow.clip : f.state === 'golpe' ? (f.blow ? actor.moves.more?.[f.blow - 1] ?? actor.moves.blow : actor.moves.blow).clip : stuck ? actor.moves.more![f.blow - 1]!.clip : f.state === 'ferido' || f.state === 'aparado' || f.state === 'ar' ? hit : f.state === 'morto' || f.state === 'derrubado' ? fall : null;
      // Derrubado, ele cai depressa e, no fim, faz o caminho de volta: levanta.
      puppet.show(clip, kneel ? Math.min(8, f.t) : reaping ? 0.62 - f.mime! : f.state === 'derrubado' ? Math.min(DOWN.lie, 0.12 + f.t * 2.4) * Math.min(1, (f.down - f.t) / DOWN.rise) : f.state === 'morto' ? 0.12 + f.t * 1.5 : stuck ? held + (f.t % 0.9) : f.state === 'aparado' ? Math.min(0.3, f.t * 1.4) : f.state === 'ar' ? 0.16 : f.t);
      puppet.blend(dt);
      puppet.animator.update(dt);
      if (b.arms) wield(b, b.arms, f, dt);
      }
      // Acende em claro quente na hora de aparar, e pulsa em azul enquanto está de guarda aberta.
      const k = blowOf(f), now = f.state === 'golpe' && !f.struck && (k.shape === undefined || k.shape === 'carga' || k.shape === 'pisca' || k.shape === 'gancho') && f.t > k.from - PARRY.window && f.t < k.from, open = f.state === 'aparado';
      engine.look(root, { color: f.state === 'nasce' ? effects.tone : now ? TELL : open || ((f.mark > 0 || f.hunt > 0) && b.flash < 0.1) ? '#8fb6ff' : '#dce8ff', flash: Math.max(b.flash * 0.85, now ? 0.55 : 0, open ? 0.2 + 0.14 * Math.sin(f.t * 16) : 0, f.mark > 0 || f.hunt > 0 ? 0.3 : 0), vanish: f.state === 'nasce' ? 1 - rise : gone });
      if ((f.mark > 0 || f.hunt > 0) && f.state !== 'morto') moonmark(f, f.y + tallOf(f.kind), dt);
    }
  };

  /** Numa conversa a luta está parada, mas ele não: respira, e continua falhando. */
  const breathe = (dt: number) => { const b = everyone().find((o) => o.foe && o.falter && o.root.visible); if (!b) return; engine.tear = b.falter!.update(b.foe!, dt); if (b.foe!.state !== 'golpe') b.puppet!.show(null); b.puppet!.blend(dt); b.puppet!.animator.update(dt); };

  const moveQueen = (dt: number) => {
    const b: Boss | null = fight.boss, { moves: vm, puppet: lady, cleave } = queen;
    queen.root.visible = !!b && !(b.state === 'vencida' && b.t > 4.2);
    veil(!!b && b.state !== 'vencida'); // vencida, ela se desfaz, e ele aparece por si
    if (!b) return;
    if ((b.mark > 0 || b.hunt > 0) && b.state !== 'vencida') moonmark(b, queen.tall + b.y, dt);
    ladyFlash = Math.max(0, ladyFlash - dt / 0.9);
    queen.root.position.set(b.x, b.y, b.z);
    queen.root.rotation.y = b.heading;
    let cutting = false;
    switch (b.state) {
      case 'anda': lady.show(null); break;
      // No ar com o machado erguido; no chão, o fim do salto.
      case 'desce': lady.show(vm.leap.clip, b.t < 1.1 ? 0.8 + (b.t / 1.1) * 0.5 : 1.3 + (b.t - 1.1) * 0.75); break;
      case 'varrida': lady.show(vm.sweep.clip, b.t); cutting = b.t > 0.8 && b.t < 1.06; break;
      case 'reves': lady.show(vm.back.clip, b.t); cutting = b.t > 0.43 && b.t < 0.69; break;
      case 'talho': lady.show(vm.chop.clip, b.t); cutting = b.t > 0.97 && b.t < 1.17; break;
      case 'salto': lady.show(vm.leap.clip, b.t); cutting = b.t > 1.2 && b.t < 1.42; break;
      case 'gelo': lady.show(vm.call, b.t); break;
      case 'aparada': lady.show(vm.kneel, 0.42 * Math.sin((Math.PI * Math.min(1, b.t / PARRY.stagger)) ** 0.9)); break;
      case 'joelhos': lady.show(vm.kneel, Math.min(b.t * 1.6, 1)); break;
      case 'vencida': lady.show(vm.kneel, Math.min(b.t, 1)); break;
    }
    lady.blend(dt);
    lady.animator.update(dt);
    queen.dressed.update(dt);
    cleave.cut(dt, cutting);
    if (b.state === 'vencida' && b.t > 1.4 && b.t < 4 && Math.floor(b.t * 5) !== Math.floor((b.t - dt) * 5)) effects.burst('alma', b.x + Math.sin(b.t * 9) * 0.7, 0.3 + (b.t % 1) * 1.6, b.z + Math.cos(b.t * 7) * 0.7, b.t, 1.5);
    const now = (b.state === 'varrida' || b.state === 'reves' || b.state === 'talho') && !b.struck && b.t > BOSS[b.state].from - PARRY.window && b.t < BOSS[b.state].from;
    engine.look(queen.root, { color: b.state === 'vencida' ? '#cfe2ff' : now ? TELL : b.state === 'aparada' ? '#8fb6ff' : '#eaf6ff', flash: Math.max(ladyFlash, now ? 0.4 : b.state === 'aparada' ? 0.18 : 0, b.state === 'desce' ? 0.7 * Math.max(0, 1 - b.t / 1.3) : 0), vanish: b.state === 'vencida' ? MathUtils.clamp((b.t - 1.6) / 2.5, 0, 1) : 0 });
  };

  /** Faíscas azuis que se soltam dele: da barra da capa, do penacho e da ponta da lâmina, uma de cada vez. */
  const at = new Vector3(), way = new Vector3(), { cape, plume } = hero.dressed;
  let spark = 0, turn = 0;
  const vertex = (mesh: { geometry: { getAttribute(n: string): { count: number; getX(i: number): number; getY(i: number): number; getZ(i: number): number } }; matrixWorld: Parameters<Vector3['applyMatrix4']>[0] }, from: number) => {
    const p = mesh.geometry.getAttribute('position'), i = Math.min(p.count - 1, Math.floor((from + (1 - from) * Math.random()) * p.count));
    return at.set(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(mesh.matrixWorld);
  };
  const sparkle = (dt: number) => {
    spark -= dt;
    if (spark > 0 || fight.hero.act?.kind === 'caido') return;
    spark = 0.1;
    const who = turn++ % 5;
    if (who === 1 && plume) vertex(plume.object as never, 0.85);
    else if (who === 3 && ringed()) return;
    else if (who === 3) hero.weapon.object.localToWorld(at.lerpVectors(hero.weapon.heel, hero.weapon.tip, 0.4 + 0.6 * Math.random()));
    else if (who === 4) at.copy(lantern.heart);
    else if (cape) vertex(cape.object as never, 0.9);
    effects.spark('brilho', at.x, at.y, at.z);
  };

  const stones = arena.stones.map((s) => ({ s, lit: 0 }));
  /** Quem entra no riacho afunda um pouco, solta anéis e respinga. */
  const waders = new Waders(), { ripples } = engine.weather;
  effects.floor = (x, z) => fight.place.land?.floor?.(x, z) ?? 0;
  const wade = (dt: number) => {
    waders.update(dt, fight.place.land, [fight.hero, ...fight.foes], {
      ring: (x, z, force, vx, vz) => ripples.drop(engine.weather.time, x, z, force, vx, vz),
      splash: (x, z, force, who) => { effects.spark('respingo', x, fight.place.land?.surface ?? 0, z, 0, force > 1 ? 1.7 : 1); if (who === fight.hero && fight.hero.act?.kind === 'investida') game.onSplash(force); },
    }, (who) => who !== fight.hero && ((who as Foe).state === 'morto' || (who as Foe).state === 'nasce' || (who as Foe).y >= 0.05));
    ripples.bodies(waders.wet);
    if (!fight.place.land) return;
    const { act } = fight.hero, fell = act?.kind === 'despenca' ? act.t : 0;
    demo.ground.y = waders.height(fight.hero) - 13 * fell * fell;
    const { slope } = fight.place.land;
    for (const b of everyone()) if (b.foe) {
      b.root.position.y += waders.height(b.foe);
      // Quem tem quatro patas acompanha a ladeira com o corpo; quem tem duas fica em pé.
      if (!slope || !LONG_BODIES.test(b.foe.kind) || b.tip) continue;
      const s = slope.call(fight.place.land, b.foe.x, b.foe.z), yaw = b.root.rotation.y, up = s.x * Math.sin(yaw) + s.z * Math.cos(yaw);
      b.root.rotation.set(-0.85 * Math.atan(up), yaw, 0, 'YXZ');
    }
  };
  const step = (dt: number, orders: Orders) => {
    PALCO.heir = fight.heir;
    PALCO.hero = Object.assign(PALCO.hero ?? { x: 0, y: 0, z: 0, heading: 0 }, { x: fight.hero.x, y: demo.ground.y, z: fight.hero.z, heading: fight.hero.heading });
    musing.on = false;
    const pace = fight.update(dt, orders);
    for (const e of fight.events) react(e);
    moveHero(pace);
    moveFoes(pace);
    loosen();
    tieVines(pace);
    moveQueen(pace);
    effects.hurled(fight.thrown, pace);
    sky.update(fight.signs, (x, z) => fight.place.land?.rise?.(x, z) ?? 0);
    effects.update(pace, fight.bolts.length ? [...fight.shots, ...(fight.bolts as unknown as typeof fight.shots)] : fight.shots, lantern.heart);
    effects.lay(fight.drops, pace);
    sparkle(pace);
    closing = MathUtils.clamp(closing + (fight.closed && fight.stage !== 'vitoria' && fight.stage !== 'refugio' ? pace : -pace) / 0.5, 0, 1);
    // Mais perto de outra arena da terra: o portão e o chefe passam a ser os dela.
    // Vale também para quem já cai dentro da arena, com o portão fechando no mesmo passo.
    if (fight.place !== ground) { ground = fight.place; if (ground.fields) { gate.stand(ground); crown(ground.boss); } }
    if (fight.boss && (painted || queen.guard.id !== fight.boss.guard.id)) crown(fight.boss.guard);
    gate.grow(closing);
    crossing = MathUtils.clamp(crossing + (fight.passage !== 'fechada' || fight.stage === 'travessia' || fight.stage === 'refugio' ? pace : -pace) / 0.8, 0, 1);
    worlds.now.gate.open(MathUtils.smoothstep(crossing, 0, 1));
    worlds.update(engine.weather.time, pace, fight.hero);
    // Depois do ar, que também mexe na cor: na ordem contrária ela piscava por um quadro a cada passo de uma divisa.
    const { grade } = worlds.air;
    engine.grade.saturation = grade.saturation * (1 - 0.62 * effects.hush);
    engine.grade.contrast = grade.contrast + 0.12 * effects.hush;
    wade(pace);
    for (const o of stones) {
      // O desenho fica aceso para sempre; a luz em volta, só enquanto ele está por perto.
      const away = Math.hypot(o.s.x - fight.hero.x, o.s.z - fight.hero.z);
      if (o.lit === 0 && away < 3.2) effects.burst('brilho', o.s.x, 1.3, o.s.z, 0, 2);
      if (o.lit > 0 || away < 3.2) { o.lit = Math.min(1, o.lit + pace / 0.6); o.s.set(o.lit, 1 - MathUtils.smoothstep(away, 3, 5)); }
    }
  };

  // ------------------------------------------------------------------------------------------------------------ câmera
  const goal = new Vector3(), side = new Vector3(), from = { zoom: SHOTS.caminho as number, zoomTo: SHOTS.caminho as number, now: SHOTS.caminho as number, k: 1, /** Em quantos segundos o quadro chega lá: ao fechar um painel no meio da luta, depressa. */ time: 0.9 }, aim = new Vector3();
  const settled = new Vector3(start.x, 1, start.z);
  /** Leva a câmera a `goal` e ao zoom pedido, sem tranco; `dt` infinito encaixa na hora. */
  const glide = (zoom: number, dt: number) => {
    const { camera } = engine;
    if (zoom !== from.zoomTo) Object.assign(from, { zoom: from.now, zoomTo: zoom, k: 0 });
    from.k = Math.min(1, from.k + dt / from.time);
    if (from.k === 1) from.time = 0.9;
    from.now = MathUtils.lerp(from.zoom, from.zoomTo, MathUtils.smoothstep(from.k, 0, 1));
    near.now = Number.isFinite(dt) ? near.now + (near.want - near.now) * (1 - Math.exp(-dt * 9)) : near.want;
    if (Math.abs(near.want - near.now) < 0.004) near.now = near.want;
    camera.pixelsPerUnit = Math.round(from.now * near.now * (height / 1080));
    if (!Number.isFinite(dt)) settled.copy(goal); else settled.lerp(goal, 1 - Math.exp((-dt * 4.5) / from.time));
    camera.target.copy(settled);
    fitLetters(engine, graphics, near.want);
  };
  /** O bicho alto com quem ele está às voltas: gigante, andarilho, ancião. Fica o mesmo até cair ou ficar longe, para o quadro não pular de um para outro. */
  let titan: Foe | undefined;
  const loom = (): Foe | undefined => {
    const h = fight.hero, away = (f: Foe) => Math.hypot(f.x - h.x, f.z - h.z), up = (f: Foe) => f.state !== 'morto' && !calm(f) && tallOf(f.kind) >= 4;
    if (titan && fight.foes.includes(titan) && up(titan) && away(titan) < 13) return titan;
    return (titan = fight.foes.filter((f) => up(f) && away(f) < 11).sort((p, q) => away(p) - away(q))[0]);
  };
  /** O chefe que se levantou e avisa: o quadro já é dele. */
  const rising = (): Foe | undefined => fight.foes.find((f) => f.state === 'avisa' && FOES[f.kind].chief);
  const follow = (dt: number) => {
    const h = fight.hero, { camera } = engine, b = fight.boss, lord = b ? undefined : fight.lord ?? rising() ?? loom();
    shade((lord && bodyOf(lord)?.root) ?? null);
    // Barranco não balança o quadro; ilha alta, ou fundo de poço, ele acompanha inteiro.
    // O morro ele sobe junto: só o degrau e o vau é que não o balançam.
    const rise = demo.ground.y, hill = fight.place.land?.rise?.(h.x, h.z) ?? 0, level = rise - 0.4 * MathUtils.clamp(rise - hill, -2.2, 2.2), under = lord ? (fight.place.land?.floor?.(lord.x, lord.z) ?? 0) + aloft(lord) : 0;
    goal.set(h.x, 1 + level, h.z);
    // O quadro abre para onde a luta está, sem nunca perder o herói.
    if (b) { goal.lerp(aim.set(b.x, 3.6 * b.guard.size + b.y * (b.state === 'desce' ? 0 : 0.5), b.z), b.state === 'desce' ? 0.62 : 0.45); }
    // O chefe solto é grande: o quadro é dele e do herói, e não da média de quem está em volta.
    else if (lord) goal.lerp(aim.set(lord.x, under + 0.5 * tallOf(lord.kind), lord.z), 0.42);
    else {
      const near = fight.foes.filter((f) => f.state !== 'morto' && !calm(f));
      if (near.length) { aim.set(0, 1 + level, 0); for (const f of near) { aim.x += f.x / near.length; aim.z += f.z / near.length; } goal.lerp(aim, Math.min(0.32, 2.6 / Math.max(0.1, goal.distanceTo(aim)))); }
      else goal.add(aim.set(Math.sin(h.heading), 0, Math.cos(h.heading)).multiplyScalar(0.8 + 3 * fight.lumen));
    }
    // Perto de algo que vale ver, o quadro abre e sobe até lá. A folga na saída evita ir e vir na divisa.
    const quiet = !b && !fight.fighting, view = quiet ? worlds.now.views?.find((w) => Math.hypot(h.x - w.at.x, h.z - w.at.z) < w.r + (w === sight ? 0.9 : 0)) ?? null : null;
    sight = view;
    if (view) goal.add(camera.groundDirection(0, 1, side).multiplyScalar(view.up)).setY(goal.y + view.lift);
    let wide = 0;
    const giant = b ? { x: b.x, z: b.z, tall: queen.tall * (b.state === 'desce' ? 0.8 : b.state === 'vencida' ? 0.7 : 1) } : lord ? { x: lord.x, z: lord.z, tall: 1.12 * tallOf(lord.kind) } : null, base = b ? SHOTS.chefe / (0.5 + 0.5 * b.guard.size) : lord && isMaster(lord.kind) ? SHOTS.arena : lord && !FOES[lord.kind].chief ? SHOTS.alto : SHOTS.solto;
    if (giant) {
      // Quanto os dois ocupam de alto a baixo da tela, em metros: a cabeça de quem estiver mais em cima e os pés de quem estiver mais embaixo.
      const sin = Math.sin(camera.pitch), cos = Math.cos(camera.pitch), away = (p: { x: number; z: number }) => -(p.x * Math.sin(FACING) + p.z * Math.cos(FACING)) * sin;
      const top = Math.max(away(giant) + (under + giant.tall) * cos, away(h) + (rise + 2) * cos), foot = Math.min(away(giant) + under * cos, away(h) + rise * cos) - 0.3, fits = (1080 - ROOM.top - ROOM.foot) / (top - foot);
      wide = WIDER.findIndex((k) => base * k <= fits);
      if (wide < 0) wide = WIDER.length - 1;
      // Só fecha de novo com folga, para não ficar indo e vindo na divisa.
      if (wide < opened && base * WIDER[wide]! * 1.14 > fits) wide = opened;
      const px = base * WIDER[wide]! * near.now, at = away(goal) + (goal.y) * cos, /* Com as tarjas na tela, a folga de cima é maior; e no salto o quadro sobe com ela, sem mudar de tamanho. */ roof = b && (fight.stage === 'descida' || (fight.stage === 'chefe' && fight.since < 2)) ? ROOM.top + 56 : ROOM.top, high = top + (b?.state === 'salto' ? b.y * cos : 0) - (540 - roof) / px, low = foot + (540 - ROOM.foot) / px;
      // O herói manda: se não couber tudo, o que sai do quadro é a ponta de cima do chefe.
      goal.y += (Math.min(Math.max(at, high), low) - at) / cos;
    }
    opened = wide;
    const zoom = b || lord ? Math.round(base * WIDER[wide]!) : view ? view.zoom : fromCenter(h.x, h.z, fight.place) < fight.place.arena.r + 1.5 ? worlds.now.zoom?.[1] ?? SHOTS.arena : worlds.now.zoom?.[0] ?? SHOTS.caminho;
    // Correndo, o quadro abre e olha mais à frente: há menos tempo para ver o que vem.
    glide(fight.running ? Math.round(zoom * 0.84) : zoom, dt);
    if (effects.shake > 0.004) {
      const t = engine.weather.time * 60;
      camera.target.add(camera.groundDirection(1, 0, side).multiplyScalar(Math.sin(t * 1.3) * effects.shake * graphics.shake)).add(side.set(0, Math.cos(t * 1.7) * effects.shake * graphics.shake, 0));
    }
    camera.sway.subVectors(camera.target, settled);
  };
  let ground: Place | null = null;
  let opened = 0, sight: { zoom: number } | null = null;

  const settle = () => {
    yaw.set(fight.hero.heading, 0, 0);
    yawSpeed.set(0, 0, 0);
    towed = 0;
    gliding = false;
    walker.place(fight.hero.x, fight.hero.z, fight.hero.heading);
    demo.advance(0);
    demo.settle();
    body.reset();
    lantern.reset();
    Object.assign(lit, { k: 0, grow: 0 });
    kindle(0);
    effects.clear();
    sips.hide();
    ghosts.clear();
    haunt = 0;
    for (const b of everyone()) { b.foe = null; b.root.visible = false; }
    settleCamps();
    Object.assign(hobby, { now: null, wait: 3.2 });
    engine.look(hero.root, { flash: 0, vanish: 0 });
    follow(Infinity);
  };
  settle();
  const framed = { x: 0.5, y: 0.5 };
  /** Onde ele está na escada, em radianos sem dar a volta, e o giro da câmera em volta da torre: de `from` a `to`. */
  const ascent = { a: CLIMB.from as number, from: 0, to: 0, k: 1 };
  /**
   * A câmera da subida. Ela não gira sem parar: a cada giro a engine perde o histórico das letras, e a torre inteira ferveria. Fica parada
   * num lado da torre e, quando ele chega perto da quina, vira de uma vez para o lado seguinte.
   */
  const watch = (dt: number) => {
    const { camera } = engine, h = fight.hero, off = ascent.a - ascent.to;
    if (ascent.k >= 1 && (off > LEDGE.corner || off < -LEDGE.corner - 0.3)) Object.assign(ascent, { from: ascent.to, to: ascent.to + Math.sign(off) * LEDGE.turn, k: 0 });
    ascent.k = Math.min(1, ascent.k + dt / LEDGE.time);
    camera.yaw = FACING + (ascent.k < 1 ? MathUtils.lerp(ascent.from, ascent.to, MathUtils.smootherstep(ascent.k, 0, 1)) : ascent.to);
    // A luz vira junto: a torre está sempre clara do lado que se vê.
    const turn = camera.yaw - FACING, [x, y, z] = STAIR_SUN;
    demo.sun.position.set(x * Math.cos(turn) + z * Math.sin(turn), y, z * Math.cos(turn) - x * Math.sin(turn));
    // Ele um pouco acima do meio da tela: embaixo fica o aviso.
    goal.set(MathUtils.lerp(AXIS.x, h.x, 0.74), demo.ground.y + 0.7, MathUtils.lerp(AXIS.z, h.z, 0.74));
    glide(ascent.a > CLIMB.to - 0.75 ? LEDGE.door : LEDGE.zoom, dt);
  };
  // A vitrine: o item da vez, virado para a câmera, à frente de tudo e com luz própria.
  for (const [name, def] of Object.entries({ ...GEAR_MATERIALS, ...EASTERN_MATERIALS, ...CRAG_MATERIALS, ...OBSCURE_MATERIALS, ...DEED_MATERIALS, ...AMPARO_MATERIALS, ...HEIR_MATERIALS, ...CROW_MATERIALS, ...CROWFOE_MATERIALS, ...CROW_CLOTHS, ...WILD_MATERIALS, ...HOMUNCULO_MATERIALS, ...HARVEST_MATERIALS, ...PLOT_MATERIALS })) engine.materials.define(name, def);
  const gears = new Map<Thing, Object3D>(), vitrine = { item: null as Thing | null, o: null as Object3D | null, x: 0.5, y: 0.4, size: 1, t: 0, night: backdrop(), light: new PointLight('#e8eeff', 16, 9, 1.2) };
  vitrine.light.visible = false;
  vitrine.night.forEach((m, i) => { m.visible = false; engine.add(m, { layer: 'character', material: byName, castShadow: false }); engine.look(m, { vanish: i / 6 }); });
  engine.scene.add(vitrine.light);
  const present = (dt: number) => {
    const { o, light } = vitrine, { object } = engine.camera;
    if (!o) return;
    vitrine.t += dt;
    engine.camera.object.updateMatrixWorld();
    at.set(vitrine.x * 2 - 1, 1 - vitrine.y * 2, 0).unproject(object);
    // Bem mais perto da câmera que o herói: nada da cena fica na frente dele.
    object.getWorldDirection(way);
    o.position.copy(at).addScaledVector(way, side.copy(hero.root.position).sub(at).dot(way) - 7);
    o.quaternion.copy(object.quaternion).multiply(TURNED.setFromAxisAngle(UPWARD, 0.5 * Math.sin(vitrine.t * 0.9) + vitrine.t * 0.55)).multiply(TILTED);
    // Entra crescendo, e boia.
    const grow = 1 - (1 - Math.min(1, vitrine.t / 0.28)) ** 3;
    // O tamanho é na tela, seja qual for o zoom de quem está atrás.
    const lens = (SHOTS.conversa * (height / 1080)) / engine.camera.pixelsPerUnit;
    o.scale.setScalar(vitrine.size * 2 * lens * (0.6 + 0.4 * grow));
    o.position.y += 0.03 * Math.sin(vitrine.t * 1.7);
    engine.look(o, { vanish: 1 - grow, flash: 0.5 * (1 - grow), color: '#dfe8ff' });
    for (const m of vitrine.night) { m.position.copy(o.position).addScaledVector(way, 2.4); m.quaternion.copy(object.quaternion); m.scale.setScalar(1.3 * lens); }
    light.position.copy(o.position).addScaledVector(way, -1.6).add(engine.camera.groundDirection(-1, 0, side).multiplyScalar(1.2));
    light.position.y += 1.1;
  };
  const game: Game = {
    engine, demo, fight, effects, step, follow, worlds,
    get hood() { return hood?.want ?? false; }, set hood(on) { if (hood) hood.want = on; },
    get closeness() { return near.want; }, set closeness(v) { if (v === near.want) return; near.want = v; applyGraphics(engine, graphics, worlds.air, lens, v); },
    get graphics() { return graphics; },
    get next() { return FLOORS[floorOf(worlds.id)]?.id && floorOf(worlds.id) ? FLOORS[floorOf(worlds.id)]!.id : null; },
    onCross: (to) => game.travel(to),
    onSplash: () => {}, onStep: () => {},
    onArm() { const h = fight.hero; if (ringed()) { effects.burst('cinza-sobe', h.x, 0, h.z, 0, 0.8); effects.flash(BRASA, h.x, 1.2, h.z, 12, 0.4); } else { effects.burst('chegada', h.x, 0.2, h.z); effects.flash(BLUE_MOON, h.x, 1.4, h.z, 9, 0.3); } },
    setGraphics(g, open = 0) { graphics = g; lens = open; demo.sun.castShadow = g.shadows; applyGraphics(engine, g, worlds.air, open, near.want); },
    ascend(n) {
      const realm = worlds.stairs(n), { camera } = engine;
      fight.travel(realm.place);
      gate.stand(realm.place);
      closing = crossing = 0;
      gate.grow(0);
      Object.assign(ascent, { a: CLIMB.from, from: 0, to: 0, k: 1 });
      demo.ground.y = 0;
      engine.weather.time += 0.001;
      settle();
      camera.yaw = FACING;
      Object.assign(from, { now: LEDGE.zoom, zoomTo: LEDGE.zoom, k: 1 });
      watch(Infinity);
      realm.update(engine.weather.time, 0, fight.hero, worlds.hour);
    },
    climb(dt, orders) {
      const h = fight.hero, { camera } = engine, at = ascent.a + FACING, sin = Math.sin(at), cos = Math.cos(at), east = Math.cos(camera.yaw), south = Math.sin(camera.yaw);
      const { along, out } = climbing(orders.x * east - orders.z * south, -orders.x * south - orders.z * east, at - camera.yaw, ascent.a);
      step(dt, { x: along * cos + out * sin, z: -along * sin + out * cos, ...(orders.dash && { dash: true }) });
      const dx = h.x - AXIS.x, dz = h.z - AXIS.z, r = Math.hypot(dx, dz);
      ascent.a += wrapAngle(Math.atan2(dx, dz) - at);
      const kept = MathUtils.clamp(ascent.a, ENDS.low, ENDS.high);
      if (kept !== ascent.a) { ascent.a = kept; h.x = AXIS.x + Math.sin(kept + FACING) * r; h.z = AXIS.z + Math.cos(kept + FACING) * r; }
      demo.ground.y = heightAt(kept);
      watch(dt);
      return atDoor(kept, r);
    },
    through(to) {
      const { door } = fight;
      if (to !== 'fora' && !door) return;
      const realm = to === 'fora' ? worlds.enter(worlds.id) : worlds.room(to);
      if (to === 'fora') fight.comeOut(); else if (door) fight.visit(realm.place, door);
      gate.stand(realm.place);
      gate.grow(0);
      engine.weather.time += 0.001;
      settle();
      realm.update(engine.weather.time, 0, fight.hero, worlds.hour);
    },
    travel(id, at = null) {
      demo.ground.y = 0;
      engine.camera.yaw = FACING;
      const realm = worlds.enter(id);
      fight.travel(realm.place);
      // Uma parte da terra não é outro lugar: é onde se chega nela.
      const spot = at ?? (isRegion(id) && id !== 'bosque' ? arrival(id) : null);
      if (spot) Object.assign(fight.hero, { x: spot.x, z: spot.z, heading: spot.heading });
      // Os chefes da terra se montam agora, com a cortina fechada: montar um no meio da estrada seria um tranco.
      for (const p of realm.place.fields ?? []) if (p.boss) chiefOf(p.boss);
      crown(realm.place.boss);
      // E quem vem nas ondas também: o mais que cada tipo aparece junto.
      for (const wave of realm.place.waves) for (const kind of new Set(wave)) for (let n = wave.filter((k) => k === kind).length - bodies[kind].length; n > 0; n--) grow(kind);
      ground = realm.place;
      gate.stand(realm.place);
      closing = crossing = 0;
      gate.grow(0);
      realm.gate.open(0);
      engine.weather.time += 0.001;
      settle();
      realm.update(engine.weather.time, 0, fight.hero, worlds.hour);
    },
    get kindled() { return kindled; }, set kindled(f) { kindled = f; },
    pose(region) {
      const shot = (region && worlds.now.scenes?.[region]) || worlds.now.shots[0]!;
      const at = { x: shot.at.x, z: shot.at.z, heading: 0.35 };
      Object.assign(fight.hero, { ...at, speed: 0, act: { kind: 'descanso', t: 0.6, from: at, at } });
      settle();
      // O pouso vai junto, já aceso.
      const c = camps[0]!;
      pitch(c, at);
      c.lit = 1;
      for (let i = 0; i < 60; i++) moveHero(1 / 30);
      framed.x = NaN;
    },
    showcase(item, x, y, size = 0.95) {
      if (vitrine.item !== item) {
        if (vitrine.o) vitrine.o.visible = false;
        vitrine.o = item ? gears.get(item) ?? null : null;
        if (item && !vitrine.o) { vitrine.o = gear(item); gears.set(item, vitrine.o); engine.add(vitrine.o, { layer: 'character', material: byName, castShadow: false }); }
        if (vitrine.o) vitrine.o.visible = true;
        Object.assign(vitrine, { item, t: 0 });
      }
      Object.assign(vitrine, { x, y, size });
      vitrine.light.visible = !!item;
      for (const m of vitrine.night) m.visible = !!item;
    },
    get failing() { return (engine.tear && everyone().find((b) => b.foe && b.falter)?.falter?.noise) || STEADY; },
    idle(dt) { present(dt); breathe(dt); if (fight.hero.act?.kind === 'descanso') fight.hero.act.t += dt; moveHero(dt); effects.update(dt, [], lantern.heart); sparkle(dt); worlds.update(engine.weather.time, dt, fight.hero); },
    sip(id) { sips.take(id); },
    stand(dt, x) { musing.still = true; present(dt); game.muse(dt, x); },
    muse(dt, x) {
      const { camera } = engine, { still } = musing, k = 1 - Math.exp(-(still ? 9 : 4.5) * dt);
      musing.on = true;
      musing.t += dt;
      moveHero(dt);
      musing.still = false;
      effects.update(dt, [], lantern.heart);
      sparkle(dt);
      worlds.update(engine.weather.time, dt, fight.hero);
      Object.assign(from, { now: from.now + ((still ? SHOTS.bolsa : SHOTS.lanterna) / near.now - from.now) * k, zoomTo: NaN, time: fight.fighting ? 0.35 : 0.7 });
      camera.pixelsPerUnit = Math.round(from.now * near.now * (height / 1080));
      goal.copy(hero.root.position).setY(hero.root.position.y + (still ? 0.92 : fight.hero.act?.kind === 'descanso' ? 0.9 : 1.62)).sub(camera.groundDirection(1, 0, side).multiplyScalar(((x - 0.5) * engine.renderer.domElement.width) / camera.pixelsPerUnit));
      camera.target.copy(settled.lerp(goal, k));
      fitLetters(engine, graphics, near.want);
    },
    approach(who, dt, talking = false, huge = false) {
      const { camera } = engine, k = 1 - Math.exp(-4.5 * dt);
      // O herói e quem fala com ele cabem os dois; ao sair, `follow` abre o quadro a partir daqui.
      const h = fight.hero, floor = fight.place.land?.floor?.(who.x, who.z) ?? 0;
      // Quem é bem maior que gente manda no quadro: cabem a cabeça dela, em cima, e os pés dele, por cima da fala.
      const sin = Math.sin(camera.pitch), cos = Math.cos(camera.pitch), away = (p: { x: number; z: number }) => -(p.x * Math.sin(FACING) + p.z * Math.cos(FACING)) * sin, top = away(who) + 0.74 * queen.tall * cos, foot = Math.min(away(h), away(who)), scene = huge ? Math.min(SHOTS.cena, (1080 * TALK.room) / (top - foot)) : SHOTS.cena;
      Object.assign(from, { now: from.now + ((talking ? scene : SHOTS.conversa) - from.now) * k, zoomTo: NaN });
      camera.pixelsPerUnit = Math.round(from.now * (height / 1080));
      // Numa cena os dois ficam no meio e um pouco para cima, porque a fala ocupa o pé da tela. Na loja, à direita da lista.
      if (talking) { goal.set((who.x + h.x) / 2, floor + 0.35, (who.z + h.z) / 2); if (huge) goal.y = (foot + (1080 * (0.5 - TALK.foot)) / scene - away(goal)) / cos; }
      else goal.set((who.x * 2 + h.x) / 3, floor + 1.05, (who.z * 2 + h.z) / 3).sub(camera.groundDirection(1, 0, side).multiplyScalar((0.27 * engine.renderer.domElement.width) / camera.pixelsPerUnit));
      camera.target.copy(settled.lerp(goal, k));
      fitLetters(engine, graphics, near.want);
    },
    confide(dt) {
      const { camera } = engine, h = fight.hero, k = 1 - Math.exp(-4.5 * dt), sat = h.act?.kind === 'descanso';
      musing.on = true;
      musing.t += dt;
      game.idle(dt);
      Object.assign(from, { now: from.now + (SHOTS.segredo - from.now) * k, zoomTo: NaN });
      camera.pixelsPerUnit = Math.round(from.now * (height / 1080));
      // Os dois acima da fala, que ocupa o pé da tela.
      goal.copy(hero.root.position).setY(hero.root.position.y + (sat ? 0.3 : 0.86));
      camera.target.copy(settled.lerp(goal, k));
      fitLetters(engine, graphics, near.want);
    },
    body() {
      const seen = () => { at.project(engine.camera.object); return [(at.x + 1) / 2, (1 - at.y) / 2] as const; }, { object, crown, heel } = hero.weapon;
      const bone = (name: string) => { hero.root.getObjectByName(name)!.getWorldPosition(at); return seen(); };
      return [bone('DEF-neck'), bone('DEF-spine003'), bone('DEF-handL'), bone('DEF-handR'), (object.localToWorld(at.copy(crown)), seen()), (object.localToWorld(at.copy(heel).multiplyScalar(-0.35)), seen())];
    },
    figure(kind, heading) {
      const beast = beastOf(kind);
      if (beast) {
        const still = { ...FIGURE, heading }, ahead = { x: Math.sin(heading) * 9, z: Math.cos(heading) * 9 };
        beast.reset(still);
        return { root: beast.root, idle(dt) { still.t += dt; beast.update(still, dt, ahead); } };
      }
      const actor = makers[kind as keyof typeof makers](), puppet = new Puppet(model, actor.root, [], actor.moves.carry);
      puppet.animator.footLock = false;
      actor.root.rotation.y = heading;
      return { root: actor.root, idle(dt) { puppet.blend(dt); puppet.animator.update(dt); } };
    },
    flame() { at.copy(lantern.heart).project(engine.camera.object); return [(at.x + 1) / 2, (1 - at.y) / 2]; },
    spot(who = hero.root.position, up = 1.1) { at.set(who.x, up + (who === hero.root.position ? demo.ground.y : effects.floor(who.x, who.z)), who.z).project(engine.camera.object); return [(at.x + 1) / 2, (1 - at.y) / 2]; },
    under(x, y) {
      // Na altura do peito, e não no chão: quem mira põe o cursor no corpo do inimigo.
      const { camera } = engine, h = fight.hero;
      camera.groundDirection(0, -1, way).multiplyScalar(Math.cos(camera.pitch)).y = Math.sin(camera.pitch);
      at.set(x * 2 - 1, 1 - y * 2, 0).unproject(camera.object);
      // E a partir do chão em que ele está: numa ilha, a oito metros de altura, a mira cairia longe do cursor.
      at.addScaledVector(way, (AIM + demo.ground.y - at.y) / way.y);
      return { x: at.x - h.x, z: at.z - h.z };
    },
    frame(x, y, zoom, dt) {
      const { camera } = engine, k = Number.isNaN(framed.x) ? 1 : 1 - Math.exp(-7 * dt);
      if (k === 1) Object.assign(framed, { x, y });
      framed.x += (x - framed.x) * k;
      framed.y += (y - framed.y) * k;
      camera.pixelsPerUnit = Math.round(zoom * (height / 1080));
      // Um vaivém lento, para a cena nunca parecer uma foto.
      const t = engine.weather.time, px = (framed.x - 0.5) * engine.renderer.domElement.width + 14 * Math.sin(t * 0.21), py = (framed.y - 0.5) * height + 8 * Math.sin(t * 0.17 + 1);
      camera.target.set(fight.hero.x, 1, fight.hero.z).sub(camera.groundDirection(1, 0, side).multiplyScalar(px / camera.pixelsPerUnit));
      camera.target.y += py / camera.pixelsPerUnit / Math.cos(camera.pitch);
      settled.copy(camera.target);
    },
    shoot(take, t = 0, line = 0, dt = 0) {
      const { camera } = engine, h = fight.hero, { lantern } = hero;
      if (!take) { laid = null; hero.root.visible = lantern.object.visible = true; worlds.lend(null); follow(Infinity); return; }
      const { man, lamp, day = 1 } = take, onFoot = man?.does === 'anda', still = { ...bosqueLand.at(...take.at), heading: 0 };
      if (t === 0) {
        // Fora do quadro ele continua por perto: é em volta dele que a terra se monta e chove.
        const from = man ? bosqueLand.at(...man.at) : still, to = man ? bosqueLand.at(...man.to) : still;
        // Sentado, é numa fogueira que já existe: a mais perto do ponto pedido.
        const seat = man?.does === 'senta' ? [...fight.place.rests ?? []].sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z))[0] : undefined;
        Object.assign(h, { x: from.x, z: from.z, heading: Math.atan2(to.x - from.x, to.z - from.z), speed: 0, look: null, act: null, ...(seat && { x: seat.x, z: seat.z, heading: seat.heading, act: { kind: 'descanso', t: 1, from: { x: seat.x, z: seat.z }, at: seat } }) });
        laid = typeof lamp === 'string' ? null : (() => { const p = bosqueLand.at(...lamp); return new Vector3(p.x, bosqueLand.rise(p.x, p.z) + 0.02, p.z); })();
        settle();
        worlds.lend(null);
        for (let i = 0; i < 45; i++) moveHero(1 / 30);
      }
      if (man?.does === 'ceifa') {
        // Dois golpes largos, um para cada lado, e um respiro.
        const beat = t % 2.3, k = beat < 1.1 ? 0 : 1, at = beat - 1.1 * k;
        h.act = at < 0.62 ? { kind: 'golpe', index: k, t: at, hit: new Set(), moonlit: false } : null;
        // Com a lanterna na mão, a espiga vira pó antes de a lâmina chegar.
        if (lamp === 'mao' && at >= 0.16 && at - dt < 0.16) for (const w of [-0.7, 0, 0.7]) { const x = h.x + Math.sin(h.heading + w) * 1.5, z = h.z + Math.cos(h.heading + w) * 1.5; effects.burst('poeira', x, 0.7, z, 0, 1.5); }
      } else if (onFoot && laid) {
        const dx = laid.x - h.x, dz = laid.z - h.z, away = Math.hypot(dx, dz);
        if (h.act?.kind === 'coleta') { h.act.t += dt; if (h.act.t > 0.42) laid = null; }
        else if (away > 0.62) { h.speed = Math.min(1.7, (away - 0.5) * 2.4 + 0.3); h.x += (dx / away) * h.speed * dt; h.z += (dz / away) * h.speed * dt; h.heading = Math.atan2(dx, dz); }
        else { h.speed = 0; if (line > 1) h.act = { kind: 'coleta', t: 0, done: true }; }
      } else if (onFoot && lamp === 'nada') { h.speed = 1.5; h.x += Math.sin(h.heading) * h.speed * dt; h.z += Math.cos(h.heading) * h.speed * dt;
      } else if (onFoot && h.act?.kind === 'coleta') { h.act.t += dt; if (h.act.t > moves.gather.duration) h.act = null; }
      engine.weather.time += dt;
      game.idle(dt);
      hero.root.visible = !!man;
      const dark = !man || lamp === 'nada';
      lantern.object.visible = !dark;
      if (dark) lantern.light.intensity = 0;
      if (day < 1) { const { sun, sky, fill } = worlds.now.air; demo.sun.intensity = sun.intensity * day; demo.sky.intensity = sky.intensity * (0.35 + 0.65 * day); demo.fill.intensity = fill.intensity * (0.35 + 0.65 * day); }
      camera.pixelsPerUnit = take.zoom * (1 + (take.near ?? 0) * t) * (height / 1080);
      const p = bosqueLand.at(take.at[0] + take.drift[0] * t, take.at[1] + take.drift[1] * t);
      camera.target.set(p.x, take.up, p.z);
      settled.copy(camera.target);
    },
    resize(w, h) { height = h; engine.resize(w, h); follow(Infinity); },
    retry() {
      // Numa terra aberta ele acorda no último pouso; se caiu numa masmorra, do lado de fora dela.
      if (fight.revive()) { const realm = worlds.enter(worlds.id); gate.stand(realm.place); closing = 0; gate.grow(0); engine.weather.time += 0.001; settle(); realm.update(engine.weather.time, 0, fight.hero, worlds.hour); return; }
      fight.retry(); closing = 1; settle();
    },
    skipTo(wave) { fight.skipTo(wave); closing = 1; settle(); },
  };
  return game;
}
