/**
 * Exemplo mínimo: um personagem anda à noite por uma clareira, com um montante no ombro e uma
 * tocha na mão. Só movimento.
 * Da engine, usa apenas o que vem de 'glifo3d'; o resto é código de jogo. Referência: docs/api.md.
 */
import { DirectionalLight, HemisphereLight, MathUtils, Mesh, MeshBasicMaterial, type Object3D, PlaneGeometry, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { AsciiEngine, WalkAnimator } from 'glifo3d';
import { CLOTHES_MATERIALS, dress, holdInHand, HUMANOID_LEGS, HUMANOID_TORSO, TORCH_ARM } from '../../src/models/humanoid';
import { greatsword, holdSword, sheatheSword, shoulderCarry, SWORD_ARM, SWORD_MATERIALS } from '../../src/models/greatsword';
import { brazier, castsShadow, lamp, LAMP_MATERIALS, type LightSource, torch } from '../../src/models/lamps';
import { fallingLeaves, LEAF_MATERIALS } from '../../src/models/leaves';
import { crystal, MAGIC_MATERIALS, staff } from '../../src/models/magic';
import { bush, flowers, grass, NATURE_MATERIALS, natureLayer, pine, rocks, tree } from '../../src/models/nature';
import heroUrl from '../../assets/models/humanoide.glb?url';

// 1. A engine desenha em pixels físicos: a imagem precisa ter exatamente o tamanho do canvas na tela.
const canvas = document.querySelector('canvas')!;
const engine = new AsciiEngine({ canvas, width: 1, height: 1 });
function fit() {
  const width = Math.round(innerWidth * devicePixelRatio), height = Math.round(innerHeight * devicePixelRatio);
  engine.resize(width, height);
  canvas.style.width = `${width / devicePixelRatio}px`;
  canvas.style.height = `${height / devicePixelRatio}px`;
}
addEventListener('resize', fit);
fit();

// 2. Materiais: um nome, os glifos que podem aparecer e a cor.
for (const [name, def] of Object.entries({ ...NATURE_MATERIALS, ...LAMP_MATERIALS, ...MAGIC_MATERIALS, ...CLOTHES_MATERIALS, ...SWORD_MATERIALS, ...LEAF_MATERIALS })) engine.materials.define(name, def);
engine.materials.define('grama', {
  glyphs: ` .,'\`:;"^vwyYV*`, color: '#596b4f', ink: [0.12, 0.8], gamma: 2, variety: 0.8, contour: 0,
  pattern: { kind: 'tufts', size: [0.34, 0.24], strength: 0.95, relief: 0.3, grain: 0.85, tint: '#7f8764' }, // tufos maiores que a célula
});

// 3. Cena: chão, luzes e a mata em volta. Alto só no fundo, para nada esconder a clareira.
const CLEARING = 3.2;
const ground = new Mesh(new PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new MeshBasicMaterial());
engine.add(ground, { material: 'grama', castShadow: false });

const moon = new DirectionalLight('#a9bfe8', 0.5);
moon.position.set(-3, 6, 4.5);
moon.castShadow = true;
engine.scene.add(moon, new HemisphereLight('#5f76a8', '#262a38', 0.16));

const plants: Object3D[] = [];
/** `side` em graus: 0 é o fundo da tela, 90 a direita, 180 a frente. */
function plant(object: Object3D, side: number, far: number) {
  const a = MathUtils.degToRad(side);
  engine.camera.groundDirection(Math.sin(a), Math.cos(a), object.position).multiplyScalar(far);
  engine.add(object, { material: (_mesh, source) => source.name, layer: natureLayer }); // as malhas trazem o nome do material
  plants.push(object);
}
plant(tree(3), -48, 4.8); plant(pine(5), -20, 4.9); plant(tree(11, 2.8), 14, 4.7); plant(pine(8, 3), 42, 5); plant(tree(6), 72, 5.2);
plant(pine(12, 3.9), -34, 7.2); plant(tree(15, 3.5), -4, 7); plant(pine(18, 3.8), 28, 7.3); plant(tree(20, 3.4), 56, 7.6); plant(pine(22, 3.4), -70, 6.4);
plant(rocks(4, 0.7), -84, 4.4); plant(bush(7, 0.5, true), -62, 3.9); plant(bush(2), 0, 3.9); plant(rocks(9, 0.5, 3), 30, 3.9); plant(bush(13, 0.46, true), 58, 3.9);
plant(rocks(31, 0.62), 98, 4.3); plant(bush(17, 0.5), 122, 4); plant(rocks(21, 0.45), 150, 4); plant(bush(23, 0.44, true), 176, 4); plant(rocks(27, 0.55, 3), 204, 4.2); plant(bush(29, 0.5), 232, 4); plant(bush(33, 0.4), 256, 4.1);
plant(flowers(1, 'amarela'), -30, 2.9); plant(flowers(2, 'branca'), 140, 2.6);
for (let i = 0; i < 9; i++) plant(grass(i + 1, 0.24 + (i % 3) * 0.07), i * 137, 0.9 + i * 0.27);

const leaves = fallingLeaves(plants); // caem das copas perto de quem passa
engine.add(leaves.object, { layer: 'detail', material: (_mesh, source) => source.name, castShadow: false });

const lights: LightSource[] = [];
function light(source: LightSource, side: number, far: number) {
  plant(source.object, side, far);
  // De novo, agora na grade fina, que mostra o desenho do lampião; e a chama e o vidro não fazem sombra.
  engine.add(source.object, { layer: 'detail', material: (_mesh, src) => src.name, castShadow: castsShadow });
  engine.contact(source.object, 0.17); // escurece o chão no pé: nada parece flutuar
  lights.push(source);
  return source.object;
}
light(brazier(1), -58, 3.6); light(brazier(2), 24, 3.6); light(crystal(3), 112, 3.6);
light(lamp(1.65, 'vidro-frio', '#5cc4ff'), 218, 3.6).rotation.y = Math.PI / 2;

// 4. Personagem: o jogo move e gira o objeto, e o WalkAnimator tira a passada desse movimento.
const model = await new GLTFLoader().loadAsync(heroUrl);
const cloak = dress(model.scene); // separa as peças em materiais, põe os acessórios e devolve a capa
const hero = engine.add(model.scene, { layer: 'character', material: (_mesh, source) => source.name });
for (const leg of HUMANOID_LEGS) engine.contact(hero.getObjectByName(leg.toe)!, 0.1);
engine.contact(hero, 0.3, 0.42);
const clip = (name: string) => model.animations.find((a) => a.name === name)!;
const steps = new WalkAnimator(hero, { idle: clip('Idle_Loop'), walk: clip('Walk_Loop'), legs: HUMANOID_LEGS, torso: HUMANOID_TORSO });

// O que vai na mão, uma coisa por vez: entra na engine como qualquer outro objeto e depois vai para o osso.
const inHand = [torch(5), staff(3)];
for (const item of inHand) {
  engine.add(item.object, { layer: 'character', material: (_mesh, source) => source.name, castShadow: false });
  holdInHand(hero, item.object);
  lights.push(item);
}
const arm = steps.addOverlay(clip('Idle_Torch_Loop'), TORCH_ARM); // só o braço; o resto continua andando
let choice = 0; // 0 tocha, 1 cajado, 2 mão vazia

// O montante são dois objetos iguais, na mão direita e nas costas; aparece um de cada vez.
const drawn = greatsword(), stowed = greatsword();
for (const sword of [drawn, stowed]) engine.add(sword, { layer: 'character', material: (_mesh, source) => source.name });
holdSword(hero, drawn);
sheatheSword(hero, stowed);
const swordArm = steps.addOverlay(shoulderCarry(hero, clip('Idle_Loop'), clip('Idle_Torch_Loop')), SWORD_ARM);
let onShoulder = true;

// 5. Teclado.
const held = new Set<string>();
addEventListener('keydown', (e) => { held.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); if (e.repeat) return; if (e.code === 'KeyF') choice = (choice + 1) % 3; if (e.code === 'KeyE') onShoulder = !onShoulder; });
addEventListener('keyup', (e) => held.delete(e.code));
addEventListener('blur', () => held.clear());
const axis = (plus: string[], minus: string[]) => Number(plus.some((k) => held.has(k))) - Number(minus.some((k) => held.has(k)));

// 6. Movimento: gira até olhar para onde quer ir, e só anda para a frente.
const TURN = 3.8, ACCELERATION = 3.5;
const want = new Vector3();
let heading = Math.PI / 4, spin = 0, speed = 0;
function move(dt: number) {
  engine.camera.groundDirection(axis(['KeyD', 'ArrowRight'], ['KeyA', 'ArrowLeft']), axis(['KeyW', 'ArrowUp'], ['KeyS', 'ArrowDown']), want);
  let goal = 0, turn = 0;
  if (want.lengthSq() > 0) {
    const error = MathUtils.euclideanModulo(Math.atan2(want.x, want.z) - heading + Math.PI, Math.PI * 2) - Math.PI;
    turn = MathUtils.clamp(error * 6, -TURN, TURN); // perto da direção certa, pede cada vez menos giro
    goal = steps.naturalSpeed * Math.cos(Math.min(Math.PI / 2, Math.abs(error) * 0.75)); // um quarto de volta se faz andando
  }
  spin += (turn - spin) * (1 - Math.exp(-20 * dt)); // o corpo tem embalo: nem começa nem para de girar de uma vez
  heading += spin * dt;
  speed += MathUtils.clamp(goal - speed, -ACCELERATION * dt, ACCELERATION * dt);
  hero.position.x += Math.sin(heading) * speed * dt;
  hero.position.z += Math.cos(heading) * speed * dt;
  hero.position.clampLength(0, CLEARING);
  hero.rotation.y = heading;
  arm.weight = MathUtils.clamp(arm.weight + (inHand[choice] ? dt : -dt) * 4, 0, 1);
  inHand.forEach((item, i) => { item.object.visible = i === choice && arm.weight > 0.5; });
  swordArm.weight = MathUtils.clamp(swordArm.weight + (onShoulder ? dt : -dt) * 4, 0, 1);
  drawn.visible = swordArm.weight > 0.5;
  stowed.visible = !drawn.visible;
  steps.update(dt);
  cloak.update(dt); // depois do corpo: o pano segue os ossos
  leaves.update(dt, hero.position.x, hero.position.z, speed);
}

// 7. Um quadro: mover, seguir com a câmera, desenhar.
engine.camera.pixelsPerUnit = 205;
engine.camera.target.y = 0.9;
let last = performance.now();
requestAnimationFrame(function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); // aba parada: sem salto na volta
  last = now;
  move(dt);
  engine.weather.time += dt;
  for (const l of lights) l.burn(engine.weather.time);
  const { target } = engine.camera, follow = 1 - Math.exp(-6 * dt);
  target.x += (hero.position.x - target.x) * follow;
  target.z += (hero.position.z - target.z) * follow;
  engine.render();
});

export { engine, hero, steps }; // só para os testes
