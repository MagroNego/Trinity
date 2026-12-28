# glifo3d

Engine gráfica ASCII para jogos 3D, em TypeScript e WebGL2, e um jogo curto feito com ela. A engine
(`src/engine`) é só a parte gráfica: cena, câmera, luz, animação e desenho em caracteres. O jogo
(`src/game`) tem as regras, os menus, um Bosque aberto com mapa, riachos, moinhos e três masmorras (uma mina, uma cisterna alagada e um
pomar no ar), mais a vila, o passo de neve, a arena da lua, um refúgio com lojas e igreja e a Torre de Babel, de dez andares.

**Situação:** as quatro etapas estão implementadas: [1](docs/etapa-1.md) (cena, câmera e célula),
[2](docs/etapa-2.md) (personagem andando), [3](docs/etapa-3.md) (água, chuva, neblina, sombras e luzes) e
[4](docs/etapa-4.md) (API e exemplo jogável), mais um [refino visual](docs/refino-visual.md), uma rodada
de [cores, magia e personagem](docs/cores-e-personagem.md), outra de
[cachoeira, rio, folhas e montante](docs/agua-folhas-montante.md), a do
[jogo: foice, arena e valquíria](docs/arena-da-lua.md) e a de
[lente, mundo, menus, refúgio e torre](docs/mundo-e-menus.md), [combate, torre por fora, salas e programa](docs/mundo-vivo.md) e [som](docs/som.md). O [mundo aberto](docs/mundo-aberto.md) está em andamento, com a
[lore](docs/lore.md) que o guia. A meta de 60 FPS em 1080p
foi medida numa RX 6650 XT, em luta: p50 de 7 a 8 ms, p95 de 9 a 11 ms, p99 de 11 a 17 ms, contra os 16,7 ms da meta.

**Autor:** [MagroNego](https://github.com/MagroNego).

**Para usar no seu jogo:** [referência da API](docs/api.md).

## Rodar

Precisa de Node 22 ou mais novo e de um navegador Chromium (Chrome, Chromium, Brave...).

```sh
npm ci
npm run dev          # o jogo; no endereço, `?capitulo=vila` (bosque, passo, lua, refugio, andar1 a andar10) pula o título, e `?onda=9` vai ao chefe
npm run example      # exemplo jogável mínimo: WASD ou setas andam, F guarda e pega a tocha, E acende e apaga a lâmina da foice
npm run demo         # o quintal da engine; WASD ou setas andam, Shift só gira, R volta ao percurso, 1 a 7 ligam os efeitos, 8 mostra a cachoeira inteira
npm test             # unidade + GPU (sobe um Chromium sem janela)
npm run bench        # tempo de quadro em 1080p, quintal limpo, quintal completo e luta nos perfis Cinema e Equilibrado: p50, p95 e p99
```

| No jogo | Teclado e mouse | Controle |
|---|---|---|
| Andar | WASD ou setas | Alavanca esquerda |
| Mirar | Mouse | Alavanca direita |
| Ceifa: cinco cortes, que devolvem um pouco de lua | Botão esquerdo ou J | X |
| Encalço: corre até o alvo e corta | Shift + botão esquerdo | RB + X |
| Colheita; no meio dela, o giro de volta | Q; botão direito | Y; LB |
| Caça às Bruxas | Shift + Q | RB + Y |
| Condensação | E | B |
| Chute Ruptor | F | RT |
| Preamar | Shift + F | RB + RT |
| Vazante: gira e derruba com uma rasteira | Shift + botão direito | RB + LB |
| Marca da Caçada | R | LT |
| Aparar, na hora em que o inimigo acende; segurado, guarda | Botão direito, V ou botão do meio | LB |
| Investida | Shift sozinho, ou Espaço | A |
| Corrida Lúmen, fora de luta | Shift segurado enquanto anda; depois de acesa, pode soltar | RB ou A segurado |
| Beber um frasco de luar | 1 ou C | Direcional ↑ |
| Bolsa: equipamento, poções e comidas, despojos | I ou Tab | Exibir |
| Teclas rápidas da bolsa | 2 e 3 | RB + direcional |
| Pôr e tirar o capuz | H | RB + ↓ |
| Painel da lanterna: com quanto de lua ela bebe sozinha | L | Alavanca dir. |
| Falar, entrar numa porta, sentar para descansar | T ou Enter | X |
| Colher espólios com a lanterna | G | Direcional para baixo |
| Mapa | M | Apertar a alavanca esquerda |
| Diário: o que cada um pediu e onde fica | N | Pela pausa |
| No mapa: pôr e tirar um ponto; mover; aproximar | Clique e botão direito; arrastar; roda | Direcional escolhe um lugar; LT e RT |
| No mapa: teleportar ou marcar; ir andando; limpar | Enter; F; X | A; X; Y |
| Aproximar ou afastar a câmera | Z e a roda do mouse | Direcional para os lados |
| Pausa, com a página de skills | Esc ou P | Menu |

As teclas se trocam em Opções, Controles. Quem ataca pelo teclado mira para onde anda.

Outros: `npm run views` (seis câmeras fixas; com `-- --flicker` ou `-- --time`, mede cintilação e tempo),
`npm run capture` (imagens em `saida/`; com `-- --video`, o percurso em vídeo),
`npm run sheet` (folhas com as poses), `npm run stability` (cintilação com a câmera andando),
`npm run stability:walk` (cintilação do personagem), `npm run stability:weather` (o que troca sozinho no
cenário), `npm run fight` (imagens de momentos da luta),
`npm run game:single`, `npm run demo:single` e `npm run example:single` (jogo, demo e exemplo em um HTML só, em `saida/`). Se o navegador não for achado:
`CHROME_PATH=/usr/bin/brave npm run bench`.

**Como programa**, sem navegador: `npm run launcher` monta `saida/programa/Trinity-win32-x64` (com `-- linux-x64`, a de Linux). O fluxo
`programa`, em Actions, faz o mesmo numa máquina Windows, abre o jogo nela para conferir a imagem e publica o `.zip` em Releases.

**No Windows**, os mesmos comandos funcionam no Prompt de Comando. Chrome, Brave, Vivaldi e Edge são achados sozinhos; para usar
outro, `set CHROME_PATH=C:\pasta\navegador.exe` antes. No PowerShell, se o `npm` for bloqueado, escreva `npm.cmd`.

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

```ts
import { AsciiEngine } from 'glifo3d';

const engine = new AsciiEngine({ canvas, width: 1920, height: 1080 }); // célula 12×20
engine.materials.define('pedra', { glyphs: '8@%&#0S$xo=+:', color: '#a4a7ad' });
engine.add(rochedo, { material: 'pedra' });
engine.add(heroi, { layer: 'character', material: 'pedra' });
engine.scene.add(sol);                 // DirectionalLight, PointLight e HemisphereLight do Three.js
engine.camera.target.copy(heroi.position);
engine.render();                       // uma vez por quadro
```

Um jogo inteiro em um arquivo, a instalação em outro projeto, materiais, luzes, clima e animação estão em
[docs/api.md](docs/api.md). O código do exemplo está em [examples/minimo/main.ts](examples/minimo/main.ts).

Fontes e licenças de modelos e fonte: [assets/CREDITOS.md](assets/CREDITOS.md).
