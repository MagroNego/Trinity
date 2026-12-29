# API da glifo3d

A engine desenha uma cena do Three.js só com caracteres. O jogo monta a cena, move os objetos e chama
`engine.render()`. O resto é por conta dela.

Tudo que é público sai de `'glifo3d'`. O que estiver marcado como `@internal` no código pode mudar sem aviso.

- [Instalar](#instalar)
- [Primeiro jogo](#primeiro-jogo)
- [AsciiEngine](#asciiengine)
- [Objetos e grades](#objetos-e-grades)
- [Materiais](#materiais)
- [Câmera](#câmera)
- [Luzes e sombras](#luzes-e-sombras)
- [Profundidade](#profundidade)
- [Clima](#clima)
- [Animação](#animação)
- [Medição](#medição)
- [Limites](#limites)
- [Avisos e erros](#avisos-e-erros)

## Instalar

A engine não está no npm. Gere o pacote aqui e instale-o no projeto do jogo, junto com o Three.js:

```sh
npm pack                                  # na pasta da engine: cria glifo3d-0.1.0.tgz
npm install ./glifo3d-0.1.0.tgz three@0.188   # na pasta do jogo
npm install -D vite typescript @types/three@0.188
```

- O pacote traz TypeScript, não JavaScript pronto. Quem compila é o Vite do jogo.
- O Three.js é do jogo, e a engine usa o mesmo. Com duas cópias na página, o Three.js avisa no console, e os objetos de uma podem falhar na outra.
- O navegador precisa de WebGL2 com `EXT_color_buffer_float`. Qualquer placa de vídeo de mesa recente tem.

## Primeiro jogo

Um arquivo só, sem modelo nenhum: uma cápsula que anda com WASD.

<!-- arquivo: jogo.ts -->
```ts
import { CapsuleGeometry, DirectionalLight, HemisphereLight, IcosahedronGeometry, Mesh, PlaneGeometry, Vector3 } from 'three';
import { AsciiEngine } from 'glifo3d';

const canvas = document.querySelector('canvas')!;
const engine = new AsciiEngine({ canvas, width: innerWidth, height: innerHeight });

// Materiais: um nome, os caracteres que podem aparecer e a cor.
engine.materials.define('chao', { glyphs: ` .,'\`:;"`, color: '#4d7038', ink: [0.2, 0.7], gamma: 2, contour: 0 });
engine.materials.define('pedra', { glyphs: '8%&#0S$xo=+:;.', color: '#9b9a94' });
engine.materials.define('heroi', { glyphs: '@#%&8S$oa=+:', color: '#5f8fe0' });

// Cena: chão, pedras, sol e céu.
engine.add(new Mesh(new PlaneGeometry(200, 200).rotateX(-Math.PI / 2)), { material: 'chao', castShadow: false });
for (const [x, z] of [[-2, -1], [2.4, 0.6], [0.4, -3]] as const) {
  const rock = engine.add(new Mesh(new IcosahedronGeometry(0.7, 0)), { material: 'pedra' });
  rock.position.set(x, 0.3, z);
}
const sun = new DirectionalLight('#fff1d6', 1.4);
sun.position.set(-3, 6, 4.5);
sun.castShadow = true;
engine.scene.add(sun, new HemisphereLight('#7f9bd0', '#3a3428', 0.5));

// Personagem: grade própria, com células menores.
const hero = engine.add(new Mesh(new CapsuleGeometry(0.3, 1.1, 6, 16).translate(0, 0.85, 0)), { layer: 'character', material: 'heroi' });
engine.contact(hero, 0.3); // assenta no chão

const held = new Set<string>();
addEventListener('keydown', (e) => held.add(e.code));
addEventListener('keyup', (e) => held.delete(e.code));
const axis = (plus: string, minus: string) => Number(held.has(plus)) - Number(held.has(minus));

engine.camera.pixelsPerUnit = 150;
const step = new Vector3();
let last = performance.now();
requestAnimationFrame(function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  engine.camera.groundDirection(axis('KeyD', 'KeyA'), axis('KeyW', 'KeyS'), step);
  hero.position.addScaledVector(step, 2 * dt);
  engine.camera.target.set(hero.position.x, 0.7, hero.position.z);
  engine.render();
});
```

O exemplo completo, com personagem animado, tocha e luzes de fogo, está em
[examples/minimo](../examples/minimo/main.ts). Rode com `npm run example`.

## AsciiEngine

```ts
import { AsciiEngine } from 'glifo3d';

const engine = new AsciiEngine({ canvas, width: 1920, height: 1080 });
```

| Opção | Padrão | O que é |
|---|---|---|
| `canvas` | obrigatório | `HTMLCanvasElement` ou `OffscreenCanvas` |
| `width`, `height` | obrigatório | Tamanho da imagem em **pixels físicos**: tamanho na tela × `devicePixelRatio` |
| `cell` | `DEFAULT_CELL`, 12×20 | Célula do cenário. Largura e altura pares, a partir de 4 |
| `characterCell` | a das grades finas | Célula só do personagem, em pixels: mais letras no corpo dele, sem mexer no mundo. Depois, `setCell(célula, doPersonagem)` |
| `background` | `#07080b` | Cor onde não há nada |
| `weight` | `{ scenery: 'medium', character: 'heavy' }` | Peso da letra. As duas grades finas usam o de `character` |

| Propriedade | O que é |
|---|---|
| `scene` | A `Scene` do Three.js. Luzes entram com `scene.add`; malhas, com `engine.add` |
| `camera` | [Câmera](#câmera) |
| `materials` | [Materiais](#materiais) |
| `weather` | [Clima](#clima) |
| `depth`, `wash` | [Profundidade](#profundidade) |
| `optics`, `grade`, `focusOn` | [Luz e lente](#luz-e-lente) |
| `characterAnchor` | Objeto que carrega a grade `character`. É o primeiro adicionado com `layer: 'character'`, então adicione o personagem antes do que ele segura. O jogo pode trocar. Com `null`, a grade fica presa ao mundo |
| `effort` | `'full'`, o normal, ou `'lean'`: a mesma letra, escolhida com menos amostras da cena, sombra de canto mais simples, mapa de sombra do sol menor e lampiões em rodízio. Para placa fraca |
| `relay` | Para telas rápidas, acima de uns 100 quadros por segundo: num quadro sai a cena, no outro as sombras, as letras dessa cena, os reflexos e o brilho. Personagens, efeitos soltos e câmera andam em todos. A imagem é a mesma; só o que se mexe no mundo, como água e folha, passa a andar na metade da taxa e chega à tela um quadro depois. Com `optics.mix` ligado, não vale |
| `stillShadows` | `0`, a sombra do sol é refeita em todo quadro. Um número diz por quantos quadros ela pode ser reaproveitada enquanto a câmera não se mexe. Serve para maquete e menu, onde quase nada anda; numa cena de jogo, a sombra de quem anda ficaria atrasada |
| `generate` | Liga a folga que `interpose` usa para deslizar o mundo. Enquanto está ligado, `relay` não vale. Vem desligado |
| `stats` | [Medição](#medição) |

| Método | O que faz |
|---|---|
| `add(objeto, opções)` | Põe o objeto na cena com materiais ASCII e o devolve |
| `remove(objeto)` | Tira da cena e devolve os materiais originais. Geometrias e texturas continuam sendo do jogo |
| `fine(material)` | Função do jogo: diz que materiais vão para a grade fina mesmo quando `add` pede o cenário. Padrão: nenhum |
| `contact(objeto, raio, altura?)` | Escurece o chão em volta do objeto. Veja [Luzes e sombras](#luzes-e-sombras) |
| `look(objeto, { flash?, vanish?, color? })` | Muda a aparência de um objeto adicionado, sem trocar o material. `flash`, de 0 a 1, puxa tudo para `color`: é o clarão de quem levou um golpe. `vanish`, de 0 a 1, desfaz o corpo em pedaços, com a borda na mesma cor. O que não for dito fica como está |
| `through(objeto, tapam, material)` | Mostra o vulto do objeto através dos personagens da lista `tapam`: onde um deles o cobre, a forma aparece numa cor só, com contorno. O cenário continua tapando. O material precisa de `glow`, porque o vulto não recebe luz. Lista vazia desliga. Só para a grade `character` |
| `render()` | Desenha um quadro. Chame uma vez por quadro, depois de mover tudo |
| `resize(largura, altura)` | Novo tamanho da imagem, em pixels físicos |
| `setCell({ width, height }, doPersonagem?)` | Troca a célula com o jogo rodando. A segunda é só do personagem; `null` a desfaz |
| `prepareCell({ width, height }, doPersonagem?)` | Deixa pronto outro tamanho de letra, com os shaders montados, para um `setCell` futuro não travar. Chame numa hora em que ninguém vê |
| `tear` | Um personagem cuja imagem falha: faixas de letras escorregam, blocos caem no lugar errado, sobra uma cópia quente de um lado e uma fria do outro. `null` quando ninguém falha, e aí nada roda. Recebe um `Tear`: quem é (`at`, `tall`), que materiais falham primeiro e quais só depois (`first`, `rest`), as forças de 0 a 1 (`amount`, `spread`, `smear`), até onde uma faixa vai em metros (`reach`), o sorteio (`beat`) e as duas cores |
| `prepareTear()` | Monta o shader da falha antes da hora, para a primeira não travar |
| `prepareSurfaces()` | Monta em segundo plano os shaders de todos os materiais da biblioteca. Sem isso, cada feitio trava o quadro em que aparece pela primeira vez. Chamar de novo só cuida do que é novo |
| `interpose(k, segundos)` | Um quadro gerado entre dois `render()`: o mundo já desenhado desliza com a câmera, e quem está na grade `character` segue na velocidade em que ia. `k` é que fração do último quadro já passou. Pede `generate`. Devolve `false`, sem desenhar, quando não há o que deslizar |
| `dispose()` | Libera o que a engine criou na placa de vídeo |

A imagem precisa ter exatamente o tamanho do canvas na tela. Se o navegador esticar o canvas, os caracteres
ficam borrados:

```ts
const width = Math.round(innerWidth * devicePixelRatio), height = Math.round(innerHeight * devicePixelRatio);
engine.resize(width, height);
canvas.style.width = `${width / devicePixelRatio}px`;
canvas.style.height = `${height / devicePixelRatio}px`;
```

## Objetos e grades

```ts
engine.add(rock, { material: 'pedra' });
engine.add(house, {
  material: (mesh, source) => source.name,                                    // o nome que veio do glTF
  layer: (mesh, source) => (source.name === 'telhado' ? 'scenery' : 'detail'), // cada malha na sua grade
  castShadow: (mesh) => mesh.name !== 'vidro',
});
```

| Opção | Padrão | O que é |
|---|---|---|
| `material` | obrigatório | Nome do material, ou função que o escolhe por malha |
| `layer` | `'scenery'` | Grade em que a malha é desenhada, ou função que a escolhe por malha |
| `castShadow` | `true` | Se faz sombra, ou função que decide por malha |

São três grades. As células das duas finas têm metade do lado (`CHARACTER_RATIO` é 2):

| `layer` | Célula | Presa a | Use para |
|---|---|---|---|
| `scenery` | 12×20 | mundo | Chão, árvores, pedras, telhados |
| `detail` | 6×10 | mundo | O que é parado e fino demais para a grade normal: janela, lampião, cerca |
| `character` | 6×10 | personagem | Quem anda. Presa ao corpo, ela só troca de caractere onde a pose muda |

As três se tapam pela distância, sempre em caracteres inteiros.

Para prender um objeto a outro, como uma tocha na mão, adicione-o primeiro e mude de pai depois:

```ts
engine.add(torch, { layer: 'character', material: 'madeira', castShadow: false });
hero.getObjectByName('mao')!.add(torch);
```

Regras que valem para todo objeto:

- Só malhas aparecem: `Mesh`, `SkinnedMesh` e `InstancedMesh`. Linhas, pontos e sprites, não.
- `engine.add` vale para os filhos que existem naquela hora. Se acrescentar outro depois, chame `add` nele.
- Textura, transparência, cor por vértice e morph targets são ignorados. Quem dá a cor é o material ASCII.
- Com `layer` em função, nenhum objeto vira `characterAnchor` sozinho. Defina-o você.
- Ao remover o personagem, `characterAnchor` volta a `null`.
- Chamar `add` de novo no mesmo objeto troca material e grade, sempre a partir dos materiais originais.
- Se editar os vértices de uma malha parada, marque `geometry.attributes.position.needsUpdate = true`. É por aí
  que a sombra das lâmpadas sabe que precisa ser refeita.

## Materiais

```ts
engine.materials.define('muro', {
  glyphs: '8%&#0S$963oxs=+:;.',
  color: '#9b9a94',
  ink: [0.24, 0.95],
  gamma: 1.2,
  variety: 1,
  pattern: { kind: 'stones', size: [0.42, 0.24], strength: 0.95, relief: 0.7, tint: '#8b7b68' },
});
```

Defina o material antes de usá-lo em `add`. Um nome não pode ser definido duas vezes; `materials.has(nome)` diz se
já existe.

| Opção | Padrão | O que é |
|---|---|---|
| `glyphs` | obrigatório | De 2 a 28 caracteres ASCII, em qualquer ordem. O espaço vale |
| `color` | obrigatório | Cor da superfície |
| `ink` | `[0.3, 1]` | Brilho do caractere no ponto mais escuro e no mais claro |
| `gamma` | `1` | Acima de 1, caracteres mais vazios no meio-tom; abaixo, mais cheios |
| `variety` | `0.5` | Quanto o sorteio mistura os caracteres. Até 1, só os de densidade parecida; de 3 a 6, vira pontilhado |
| `contour` | `1.2` | Brilho do contorno. Em 0, o material não tem contorno |
| `crease` | `0.8` | Força das dobras (quinas) dentro do objeto, de 0 a 1 |
| `inner` | `1` | Força do contorno entre partes do mesmo objeto, de 0 a 1. Use 0 em folhagem |
| `hold` | `1` | Quanto o caractere resiste a trocar, de 0 a 1. Use menos no que se move sozinho, ou ele congela. Em água, o padrão é 0,25 |
| `fill` | `0` | Quanto da cor da célula enche o fundo dela, de 0 a 1. Em 0 vale o `engine.wash`. Perto de 1 a superfície fica lisa, quase sem caractere à vista: é para água limpa. Não vale para personagem: para ele há `body` |
| `body` | `0` | O `fill` de quem está na camada `character`, de 0 a 1: o tom da superfície vai por baixo das letras, sem emenda entre as células. Com 0,6 as dobras de uma roupa escura aparecem |
| `shade` | `0` | Quanto a sombra afina o caractere, de 0 a 1. Em 1, onde a luz direta não chega ele cai à metade da densidade. Com um pouco de `fill` o tom da sombra aparece atrás da letra; um espaço em `glyphs` deixa buracos nela |
| `glow` | `0` | Brilho próprio. Não ilumina os outros: para isso, junte uma `PointLight` |
| `core` | igual a `color` | Cor do brilho próprio no miolo, para chama e lâmpada |
| `mirror` | `0` | Quanto espelha o que está em cima, com `optics.reflections` ligado. Água que não cai começa em 0,55 |
| `rank` | 0 | Quanto pesa a mais quando divide uma célula com outro material. Com 1,5, uma linha mais fina que uma letra sai inteira, e não pontilhada |
| `pattern` | nenhum | Desenho da superfície: pedra, tábua, telha |
| `detail` | nenhum | Manchas suaves na luz |
| `water` | nenhum | Transforma a malha em água |

`materials.retune(nome, opções)` troca a aparência de um material já em uso: tudo que é feito dele muda no mesmo quadro,
sem refazer malha nem shader. Serve para dar outra paleta a um lugar ou a um personagem sem gastar mais um dos 1024 materiais.
O tipo do `pattern` tem de continuar o mesmo, e água não troca.

Dois ganchos deixam um perfil gráfico mudar a densidade sem mexer em quem monta a cena. Ligue-os antes de definir e adicionar:

```ts
engine.fine = (material) => material === 'laje';                              // vai para a grade fina, mesmo que `add` peça o cenário
engine.materials.adapt = (name, def) => (name === 'laje' ? { ...def, fill: 0.6 } : def); // última passada em `define` e `retune`
```

Os caracteres `/ \ | - ( )` são recusados em `glyphs`. Eles são só dos contornos, que a engine desenha sozinha
onde há borda ou dobra de verdade.

Como escolher `glyphs`: misture vazios, médios e cheios. Do mais vazio para o mais cheio, por exemplo:
`` ` . ' , : ; " ~ ^ = + * v c x o s a 3 6 9 # $ % & 0 8 @ ``. Se faltar meio-termo, a superfície pula de vazia para
cheia. Quando não houver caractere para o meio, aumente `variety`.

**`pattern`** fica preso ao objeto e não desliza. Com o zoom afastado, a peça dobra de tamanho e depois some.

| Campo | Padrão | O que é |
|---|---|---|
| `kind` | obrigatório | `PatternKind`: `stones` (fiadas de pedra), `cells` (placas irregulares), `planks` (tábuas), `tiles` (telhas) ou `tufts` (tufos) |
| `size` | obrigatório | Largura e altura da peça, em unidades de mundo. Precisa ser maior que uma célula |
| `strength` | `0.8` | Contraste entre as peças e nas juntas |
| `relief` | `0.5` | Quanto a borda da peça responde à luz |
| `grain` | `0` | Em 0, cada peça tem um caractere só, como um tijolo. Perto de 1, eles se misturam, como em grama |
| `tint` | nenhuma | Segunda cor, para parte das peças |

**`detail`** tem `size` (tamanho da mancha em x, y, z), `strength` (de 0 a 1) e `flow` (para onde ela corre, em
unidades por segundo). É o `flow` que faz a chama subir.

**`water`** transforma a malha em água. É pensada para malhas planas, menos na queda:

| Campo | Padrão | O que é |
|---|---|---|
| `waves` | `1` | Força das ondas, de 0 a 2 |
| `shine` | `70` | Concentração dos reflexos das luzes |
| `mirror` | `1` | Quanto ela espelha as luzes, de 0 a 1. Baixo, ela clareia perto do fogo mas continua da própria cor |
| `current` | nenhuma | Cor dos riscos que descem com a corrente. Sem ela, a água é parada |
| `speed` | `1` | Velocidade da corrente, em unidades por segundo |
| `clear` | nenhum | Água transparente: `{ stone, sand, sky }`: a cor dos seixos, a da areia do fundo e quanto do céu ela devolve nas faces da onda, de 0 (debaixo da terra) a 1, que é o padrão. Só com `current`. A malha precisa também do atributo `shoal`, a distância até a margem em metros: é dela que sai a profundidade. No raso se vê o fundo entortado pela corrente; mais fundo ele vai ficando da cor do material, sem deixar de ser visto. Com `mirror` do material acima de 0,9, o reflexo do que está na margem passa por cima do fundo em vez de tapá-lo |
| `fall` | `false` | Queda d'água: fios soltos na cor do material, com a cor de `current` nas beiradas. Nos vãos não há água, e aparece o que estiver atrás |

Com `current`, a malha precisa do atributo `flow`, com quatro números por vértice: posição de margem a margem,
posição rio abaixo (as duas em unidades de mundo), força da corrente e espuma (estas de 0 a 1). Onde a força é
zero, a água volta a ter só ondas: é assim que o rio entra no lago sem emenda. Numa queda, ali os fios somem. A água anda com `weather.time`.


```ts
engine.materials.define('agua', { glyphs: ' .`:~"^+=*', color: '#3a83a6', contour: 0.9, water: { waves: 1 } });
engine.materials.define('rio', { glyphs: ' .:~=+*#%', color: '#2b6f9c', variety: 0, contour: 0.9, water: { current: '#6fe6cb', speed: 0.9 } });
engine.materials.define('chama', { glyphs: 'o&8@S$', color: '#ff5a1c', core: '#ffd27a', glow: 1.6, hold: 0.3, contour: 0 });
```

## Câmera

Isométrica e ortográfica. Ela sempre se encaixa na grade; o jogo só diz para onde olhar.

| Membro | Padrão | O que é |
|---|---|---|
| `target` | `(0, 0, 0)` | Ponto do mundo no centro da tela |
| `pixelsPerUnit` | `110` | Zoom: pixels por unidade de mundo |
| `yaw` | 45° | Giro em volta do eixo vertical, em radianos |
| `pitch` | `ISOMETRIC_PITCH` | Inclinação, em radianos |
| `groundDirection(x, y, destino?)` | | Direção no chão que aponta para (x, y) **na tela**: (1, 0) é direita, (0, 1) é para cima |

```ts
engine.camera.groundDirection(right, up, direction);        // teclas ou direcional, de -1 a 1
hero.position.addScaledVector(direction, speed * dt);
engine.camera.target.lerp(hero.position, 1 - Math.exp(-6 * dt)); // segue com suavidade
```

Andar com a câmera quase não troca caracteres. Mudar zoom ou ângulo troca todos os caracteres da tela, então
prefira cortes a um zoom contínuo.

## Luzes e sombras

São as luzes do Three.js, com as mesmas contas de intensidade, `distance` e `decay`:

| Luz | Limite | Sombra |
|---|---|---|
| `DirectionalLight` | 4 (`MAX_DIRECTIONAL`) | Só a primeira com `castShadow = true` |
| `PointLight` | 10 na tela (`MAX_POINT`), as mais próximas do centro; perto de perder a vez, a luz vai sumindo | Todas que tiverem `castShadow = true` |
| `HemisphereLight` | sem limite | Não faz sombra. É a luz do céu e do chão |

`AmbientLight`, `SpotLight` e `RectAreaLight` não iluminam. No lugar da primeira, use uma `HemisphereLight`.

A sombra de uma `PointLight` é guardada e só é refeita quando a luz ou algo perto dela se move. Luz parada com
objetos parados não refaz nada. Uma tocha na mão refaz a dela a cada quadro. Para uma chama que treme, mude a
`intensity`, não a posição.

**Sombra de contato.** O que está nas grades finas não escurece o chão sozinho e parece flutuar. Diga onde ele
encosta:

```ts
engine.contact(lamp, 0.17);          // raio: metade da largura do pé
engine.contact(hero, 0.3, 0.42);     // o terceiro número é a altura do centro
```

Aparecem até 16 na tela (`MAX_CONTACT`). `engine.remove` tira o contato junto com o objeto.

## Profundidade

`engine.depth` separa frente e fundo. Todos vão de 0 (desligado) a 1, e só mudam a tinta: nenhum caractere troca
por causa deles.

| Campo | Padrão | O que faz |
|---|---|---|
| `occlusion` | `0.75` | Escurece cantos e o que fica logo atrás de um contorno |
| `fade` | `0.34` | Apaga aos poucos o que está mais ao fundo que o centro da tela |
| `haze` | `0.45` | Puxa o fundo para a cor do céu, que é a da `HemisphereLight` |
| `halo` | `0.6` | Apaga o cenário em volta do personagem |
| `rim` | `0.5` | Acende a borda do corpo do personagem |

`engine.wash` (padrão `0.1`) é o quanto o fundo de cada célula leva da cor do caractere.

## Luz e lente

`engine.optics` começa toda em zero, menos `sharp`: quem não usa não paga. As contas são por célula, depois que os
caracteres já foram escolhidos. Elas só mudam o tom do fundo da célula e a cor da letra; nenhuma imagem pronta é
borrada e a letra continua nítida.

| Campo | Padrão | O que faz |
|---|---|---|
| `glow` | `0` | Quanto a luz do que tem `glow` no material vaza para as células em volta |
| `reflections` | `0` | Quanto o chão molhado e os materiais com `mirror` espelham o que está em cima deles |
| `blur` | `0` | Desfoque do que está longe do foco: letra apagada e tom misturado com o das vizinhas |
| `sharp` | `0.45` | Meia largura da faixa nítida, em fração do que a tela alcança. `0.15` é retrato |
| `motion` | `0` | Rastro da cor quando a câmera anda |
| `shafts` | `0` | Feixes da luz principal no ar, com as sombras recortadas neles |
| `halos` | `0` | Bruma em volta das lâmpadas |
| `mix` | `0` | Fora de foco, quatro células da mesma superfície viram uma letra do dobro do tamanho |

O foco fica no centro da tela. `engine.focusOn`, um `Vector3` do mundo, muda isso; `null` volta ao centro.

`engine.grade` é a cor geral: `saturation` e `contrast` (1 não muda nada), `light`, que multiplica os claros, e
`shadow`, que é somado nos escuros.

```ts
Object.assign(engine.optics, { glow: 0.8, reflections: 1, blur: 0.5, motion: 0.7, mix: 0.6 });
engine.focusOn = hero.position;
engine.grade.saturation = 0.95;
engine.grade.shadow.set(0, 0.01, 0.04); // escuros azulados
engine.weather.wet = 0.8;               // chão molhado: escurece e passa a espelhar
```

`tools/views.mjs --flicker` mede quanto isso pisca, e `npm run bench` quanto custa.

## Clima

`engine.weather` começa desligado. O relógio é do jogo:

```ts
engine.weather.time += dt;               // move ondas, neblina, chuva e `detail.flow`
engine.weather.wind.set(0.35, 0.1);      // no chão, x e z, em unidades por segundo
engine.weather.fog.density = 0.4;
engine.weather.rain.amount = 0.8;
```

**`weather.ripples`** faz a água `clear` sentir quem passa. Um anel abre, perde força e desce com a corrente; quem está dentro dela
recebe a água de um lado e deixa um V do outro.

```ts
const { ripples, time } = engine.weather;
ripples.drop(time, 2, 5, 1, 0.9, 0);          // um anel em x 2, z 5: a força, e a velocidade da água ali
ripples.bodies([{ x: 2, z: 5, dx: 0.9, dz: 0 }]); // quem está na água agora, e a corrente vista por ele, em m/s
ripples.clear();
```

Cabem 24 anéis e 6 corpos; passando disso, o anel mais velho dá lugar e os corpos a mais ficam de fora.

| Campo | Padrão | O que é |
|---|---|---|
| `fog.density` | `0` | 0 desliga; 0,3 é névoa leve; acima de 1 o chão some |
| `fog.height` | `0.6` | Altura em que a densidade cai a um terço |
| `fog.base` | `0` | Altura do mundo em que ela é mais densa |
| `fog.patches` | `0.6` | Quanto ela se junta em bancos, de 0 a 1 |
| `fog.color` | `#c3d2e6` | |
| `rain.amount` | `0` | 0 desliga; 1 é chuva forte |
| `rain.speed` | `7` | Velocidade da queda |
| `rain.length` | `0.42` | Comprimento do risco |
| `rain.color` | `#a9c1dc` | |
| `rain.shelter` | raio 0 | Um círculo do chão onde não chove nem forma poça: `shelter.set(x, z, raio)` |
| `wet` | `0` | Chão molhado, de 0 a 1. Com `optics.reflections`, espelha |

Para trocar os caracteres da neblina densa, defina um material chamado `neblina` antes de ligá-la.

## Glifos soltos

`LooseGlyphs` é um enxame de caracteres fora da grade. Serve para o que se move o tempo todo, como água caindo, faísca ou
neve. O que tem forma e volume fica melhor na grade. Ele é um objeto do Three.js: some com `visible`, move com `position` e
entra com `engine.scene.add`. Tudo depende só de `weather.time`, então a mesma hora dá a mesma imagem.

| Campo | Padrão | O que é |
|---|---|---|
| `count` | obrigatório | Quantos no ar ao mesmo tempo |
| `glyphs` | obrigatório | De 1 a 32 caracteres. `/ \ \| - ( )` são só de contorno, e aqui dão erro |
| `colors` | obrigatório | De 1 a 8 cores, sorteadas |
| `paths` | obrigatório | Caminhos, um atrás do outro: `steps` pontos cada, com x, y, z e opacidade |
| `steps` | obrigatório | Pontos por caminho, no mínimo 2 |
| `period` | obrigatório | Segundos para andar o caminho inteiro |
| `own` | nenhum | Sem ele, cada glifo sorteia caminho e hora. Com ele, são 3 números por glifo (caminho, fase e opacidade) e nada é sorteado: é o que faz filas que não se sobrepõem |
| `size` | `[1, 1]` | Menor e maior tamanho, em células do personagem |
| `turn` | `0` | Giro máximo, em radianos |
| `stretch` | `0` | Quanto estica na vertical por metro por segundo |
| `glow` | `0.4` | Brilho mínimo, mesmo sem luz |
| `tint` | `0.1` | Quanto pega a cor da luz que chega nele, de 0 a 1 |
| `plate` | `0.5` | Quanto escurece o fundo logo atrás de cada glifo |
| `full` | `205` | Zoom em que aparecem todos. De mais longe, só os primeiros da lista |
| `veil` | nenhum | Largura e altura em metros. Em vez de glifo, cada um tinge o fundo das células por onde passa, uma cor por célula. É para névoa e para o corpo da água |
| `ragged` | `1` | Quanto o véu é desfiado: 0 é liso |
| `once` | `false` | Toca uma vez só, a cada `play()`, em vez de repetir para sempre. Todos começam juntos; para atrasar um, comece o caminho dele com opacidade 0 |

Com `once: true`, `play(hora)` solta o enxame e `playing(hora)` diz se ele ainda está no ar; a hora é `weather.time`. É para o
que acontece num instante, como o estilhaço de um golpe. Parado, ele não custa nada.

`share`, de 0 a 1, diz que parte dos glifos aparece: rareia uma chuva ou uma queda de folhas sem trocar o objeto.

`paint(cores)` troca as cores no mesmo quadro, sem refazer nada: o mesmo enxame serve a fogo, gelo ou tinta.

Um glifo solto some inteiro atrás de um objeto. O véu é cortado célula a célula. Chame `dispose()` ao tirar da cena.

```ts
import { LooseGlyphs } from 'glifo3d';

// Uma faísca que sobe um metro e apaga.
const paths = new Float32Array([0, 0, 0, 1, 0, 0.7, 0, 0.8, 0, 1, 0, 0]);
engine.scene.add(new LooseGlyphs({ count: 1, glyphs: '*+.', colors: ['#ffd27a'], paths, steps: 3, period: 1.2 }));
```

## Animação

`WalkAnimator` tira a passada do movimento. O jogo move e gira o personagem; ele acerta o ritmo das pernas e prende
no chão o pé de apoio, inclusive ao arrancar, parar e girar no lugar.

```ts
import { WalkAnimator } from 'glifo3d';

const clip = (name: string) => gltf.animations.find((a) => a.name === name)!;
const steps = new WalkAnimator(hero, {
  idle: clip('Idle_Loop'),
  walk: clip('Walk_Loop'),
  legs: [
    { thigh: 'thigh_l', shin: 'calf_l', foot: 'foot_l', toe: 'ball_l' },
    { thigh: 'thigh_r', shin: 'calf_r', foot: 'foot_r', toe: 'ball_r' },
  ],
});

hero.position.addScaledVector(direction, steps.naturalSpeed * dt);
steps.update(dt); // uma vez por quadro, depois de mover
```

`run`, opcional, é o clipe de corrida: acima do passo natural ele entra aos poucos, com o mesmo pé no chão que a caminhada.

`torso: { spine, head }`, opcional, dá o nome de um osso do tronco e o da cabeça. Com ele, na curva a cabeça vira antes,
o tronco segue e se inclina um pouco para dentro. Sem ele, o corpo gira inteiro de uma vez.

| Membro | O que é |
|---|---|
| `update(dt)` | Avança a animação. `dt` em segundos |
| `naturalSpeed` | Velocidade em que o clipe de andar não desliza. Boa para a velocidade máxima |
| `runSpeed` | O mesmo para `run`. Sem corrida, é igual a `naturalSpeed` |
| `ride(dx, dz)` | O chão andou e levou o corpo, como uma balsa: chame antes de `update`, com quanto ele andou, e quem vai parado em cima não anda no lugar |
| `reset()` | Volta à pose parada. Use depois de teletransportar |
| `onStep` | Função chamada na hora em que um pé bate no chão andando, com 0 ou 1 para o pé. Serve para o som do passo cair junto com ele |
| `addOverlay(clipe, osso, peso?)` | Toca outro clipe só daquele osso para baixo, como o braço que segura a tocha. Devolve um `PoseOverlay`, com `weight` de 0 a 1 |
| `addAction(clipe)` | Toca um clipe no corpo todo, como um golpe. Devolve uma `BodyAction`: a cada quadro, antes de `update`, o jogo põe `weight` (de 0 a 1) e `time` (segundos dentro do clipe); `duration` é quanto ele dura. Enquanto ela vale, os pés seguem o clipe; no fim, voltam a se prender no chão |
| `phase`, `weight`, `running` | Ponto da passada, quanto está andando e quanto disso é corrida, de 0 a 1 |
| `lean` | Quanto o tronco se joga para a frente em plena corrida, em radianos. A cabeça continua erguida. Começa em 0 e precisa de `torso` |
| `sway` | Quanto o tronco responde ao peso, de 0 a 1: para a frente ao arrancar, para trás ao frear, para dentro na curva. Começa em 0 e precisa de `torso` |
| `stride` | Quanto a passada de corrida se estica. Começa em 1; com 1,8, o mesmo passo cobre quase o dobro do chão. Combine com `grip` baixo |
| `grip` | Quanto o pé de apoio fica preso no chão em plena corrida, de 0 a 1. Começa em 1; com menos, a perna corre mais solta e o pé escorrega um pouco |

O que o modelo precisa ter: dois clipes em laço, sem deslocamento próprio e de frente para +Z;
tamanho humano, em metros, ou a raiz com a mesma escala nos três eixos, para um gigante; e chão plano na altura da raiz. Os nomes dos ossos perdem pontos e espaços no
`GLTFLoader`.

## Medição

```ts
const { interval, cpu, gpu } = engine.stats;
console.log(interval.summary().p95);                         // tempo entre quadros, em ms
if (gpu.supported) console.log(gpu.samples.summary().p95);   // tempo de GPU, em ms
engine.stats.reset();
```

`summary()` devolve `count`, `mean`, `p50`, `p95`, `p99` e `max` das últimas 600 medidas. `cpu` é o tempo dentro de
`render()`. Para outra lista de números, `summarize(valores)` faz a mesma conta.

Na pasta da engine, `npm run bench` mede a demo em 1080p e mostra p50, p95 e p99.

## Limites

- Chão plano: `WalkAnimator`, respingo da chuva e sombra de contato supõem isso.
- A sombra do sol só cai entre as alturas -1 e 5 do mundo.
- Até 1024 materiais e 16384 objetos com número próprio. Eles não podem ser redefinidos nem apagados.
- Objeto com menos de uma célula e meia some e volta quando a câmera anda. Aumente-o ou use `detail`.
- Todos os personagens dividem a grade do `characterAnchor`. Os outros aparecem, mas trocam mais de caractere ao
  andar.
- A água reflete as luzes. Os objetos só aparecem nela com `optics.reflections`, e só o que está na tela.
- Num corte brusco de luz, como do dia para a noite de uma vez, cerca de um terço dos caracteres do cenário continua
  o de antes, com o brilho novo. É a trava contra cintilação; `hold` menor a enfraquece.
- Não há colisão, física, som nem interface: isso é do jogo.

## Avisos e erros

| Mensagem | O que fazer |
|---|---|
| `Material ASCII não definido` | Chame `materials.define` antes de `add`. Com nome vindo do glTF, confira o nome do material no arquivo |
| `só pode aparecer em contornos` | Tire `/ \ \| - ( )` de `glyphs` |
| `está na cena sem material ASCII e não aparece` | A malha entrou por `scene.add`. Use `engine.add` |
| `além do limite` | Há mais luzes na tela do que a engine usa. Dê `distance` às pontuais |
| `a GPU precisa de EXT_color_buffer_float` | O navegador não tem o recurso. Confira se a aceleração de vídeo está ligada |
| `osso "..." não existe no modelo` | Confira os nomes em `legs` e `torso` |
