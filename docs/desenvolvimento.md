# Desenvolvimento

Como rodar, testar e empacotar o Trinity, e como a imagem nasce. O jogo fica em `src/game`; a engine, chamada `glifo3d`, em `src/engine`, e não depende
dele. Para usar só a engine: [referência da API](api.md).

## Rodar

Precisa de Node 22 ou mais novo e de um navegador Chromium (Chrome, Chromium, Brave...).

```sh
npm ci
npm run dev          # o jogo; no endereço, `?capitulo=vila` (bosque, passo, lua, refugio, andar1 a andar10) pula o título, `?onda=9` vai ao chefe, e `&hora=18` começa nessa hora do dia
npm run example      # exemplo jogável mínimo: WASD ou setas andam, F guarda e pega a tocha, E acende e apaga a lâmina da foice
npm run demo         # o quintal da engine; WASD ou setas andam, Shift só gira, R volta ao percurso, 1 a 7 ligam os efeitos, 8 mostra a cachoeira inteira
npm test             # unidade + GPU (sobe um Chromium sem janela)
npm run bench        # tempo de quadro em 1080p, quintal limpo, quintal completo e luta nos perfis Cinema e Equilibrado: p50, p95 e p99
```

Outros: `npm run views` (seis câmeras fixas; com `-- --flicker` ou `-- --time`, mede cintilação e tempo),
`npm run capture` (imagens em `saida/`; com `-- --video`, o percurso em vídeo),
`npm run sheet` (folhas com as poses), `npm run stability` (cintilação com a câmera andando),
`npm run stability:walk` (cintilação do personagem), `npm run stability:weather` (o que troca sozinho no
cenário), `npm run fight` (imagens de momentos da luta),
`npm run game:single`, `npm run demo:single` e `npm run example:single` (jogo, demo e exemplo em um HTML só, em `saida/`). Se o navegador não for achado:
`CHROME_PATH=/usr/bin/brave npm run bench`.

## Programa para Windows e Linux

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
[docs/api.md](api.md). O código do exemplo está em [examples/minimo/main.ts](../examples/minimo/main.ts).

## Documentos

| Assunto | Onde |
|---|---|
| O mundo e a história | [lore.md](lore.md), [historia.md](historia.md) |
| Regras: níveis, skills, lugares de caça, masmorras | [rpg.md](rpg.md) |
| Terra aberta, mapa e viagem | [mundo-aberto.md](mundo-aberto.md) |
| Som, música e a voz da Lua | [som.md](som.md) |
| Desempenho | [desempenho.md](desempenho.md) |
| O que falta para a 1.0 | [caminho-1.0.md](caminho-1.0.md) |
| Como se chegou até aqui | [etapa-1](etapa-1.md), [etapa-2](etapa-2.md), [etapa-3](etapa-3.md), [etapa-4](etapa-4.md), [refino visual](refino-visual.md), [cores e personagem](cores-e-personagem.md), [água, folhas e montante](agua-folhas-montante.md), [arena da lua](arena-da-lua.md), [mundo e menus](mundo-e-menus.md), [mundo vivo](mundo-vivo.md) |
