# glifo3d

Engine gráfica ASCII para jogos 3D, em TypeScript e WebGL2. Só a parte gráfica: cena, câmera,
luz, animação e desenho em caracteres.

**Situação:** Etapas 1 (cena, câmera e célula M, 12×20), 2 (personagem andando) e 3 (água, chuva,
neblina, sombras e várias luzes) implementadas, com um [refino visual](docs/refino-visual.md) por
cima. A meta de 60 FPS em 1080p na RX 6650 XT ainda não foi medida. Detalhes, limites e o que é plano:
[etapa 3](docs/etapa-3.md), [etapa 2](docs/etapa-2.md) e [etapa 1](docs/etapa-1.md).

## Rodar

Precisa de Node 22 ou mais novo e de um navegador Chromium (Chrome, Chromium, Brave...).

```sh
npm ci
npm run dev          # demo; WASD ou setas andam, Shift só gira, R volta ao percurso, 1 a 6 ligam os efeitos
npm test             # unidade + GPU (sobe um Chromium sem janela)
npm run bench        # tempo de quadro em 1080p, cena limpa e completa: p50, p95 e p99
```

Outros: `npm run views` (quatro câmeras fixas; com `-- --flicker` ou `-- --time`, mede cintilação e tempo),
`npm run capture` (imagens em `saida/`; com `-- --video`, o percurso em vídeo),
`npm run sheet` (folhas com as poses), `npm run stability` (cintilação com a câmera andando),
`npm run stability:walk` (cintilação do personagem), `npm run stability:weather` (o que troca sozinho no
cenário), `npm run demo:single` (demo em um HTML só). Se o navegador não for achado:
`CHROME_PATH=/usr/bin/brave npm run bench`.

## Como a imagem nasce

| Passo | Módulo | O que faz |
|---|---|---|
| 1. Cena | `src/engine/scene`, `materials/surface-material.ts` | Desenha a cena 3D pequena, com 5×8 amostras por célula, e grava cor iluminada, normal, profundidade e ID |
| 2. Bordas | `ascii/edge-pass.ts` | Marca silhueta (salto de profundidade) e dobra (quina entre normais) |
| 3. Escolha | `ascii/select-pass.ts` | Um cálculo por célula: compara a forma da célula com a de cada glifo permitido |
| 4. Composição | `ascii/compose-pass.ts` | Monta a tela só com glifo, cor e fundo; não recebe nenhuma textura da cena |

Personagens repetem 1 a 3 em uma grade própria, com células de metade do tamanho, presa ao corpo do
personagem principal (`engine.characterAnchor`). A chuva também tem grade própria. Sombra, luzes, neblina e
água entram no passo 1, na cor de cada amostra (`scene/shadow.ts`, `lights.ts`, `weather.ts` e
`materials/water.ts`). Outros módulos: `atlas` (glifos e suas formas),
`camera` (alinhamento às grades), `animation` (passada e apoio dos pés), `metrics` (tempos de quadro).

## Uso

A API ainda pode mudar até a Etapa 4, quando será documentada por inteiro.

```ts
import { AsciiEngine } from './src/engine';

const engine = new AsciiEngine({ canvas, width: 1920, height: 1080 }); // célula 12×20
engine.materials.define('pedra', { glyphs: '8@%&#0S$xo=+:', color: '#a4a7ad' });
engine.add(rochedo, { material: 'pedra' });
engine.add(heroi, { layer: 'character', material: 'pedra' });
engine.scene.add(sol);                 // DirectionalLight, PointLight e HemisphereLight do Three.js
engine.camera.target.copy(heroi.position);
engine.render();                       // uma vez por quadro
```

Para o personagem andar, o jogo só move e gira o objeto. A passada sai do movimento:

```ts
const passos = new WalkAnimator(heroi, { idle, walk, legs }); // clipes parado e andando, e os ossos
heroi.position.x += velocidade * dt;
passos.update(dt);                     // depois de mover, uma vez por quadro
```

Sombra, água e clima:

```ts
sol.castShadow = true;                 // a primeira DirectionalLight com castShadow faz sombra
engine.materials.define('agua', { glyphs: ' .`:~"^+=*', color: '#3a83a6', water: { waves: 1 } });
engine.weather.fog.density = 1;        // 0 desliga
engine.weather.rain.amount = 0.8;      // 0 desliga, 1 é chuva forte
engine.weather.time += dt;             // ondas, neblina e chuva andam com este relógio
```

Fontes e licenças de modelos e fonte: [assets/CREDITOS.md](assets/CREDITOS.md).
