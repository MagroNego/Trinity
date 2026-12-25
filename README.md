# glifo3d

Engine gráfica ASCII para jogos 3D, em TypeScript e WebGL2. Só a parte gráfica: cena, câmera,
luz, animação e desenho em caracteres.

**Situação:** Etapa 1 implementada, com célula M (12×20) escolhida como padrão. A meta de 60 FPS
em 1080p na RX 6650 XT ainda não foi medida.
Detalhes, limites e o que é plano: [docs/etapa-1.md](docs/etapa-1.md).

## Rodar

Precisa de Node 22 ou mais novo e de um navegador Chromium (Chrome, Chromium, Brave...).

```sh
npm ci
npm run dev          # demo; teclas 1 2 3 trocam a célula, espaço pausa a câmera
npm test             # unidade + GPU (sobe um Chromium sem janela)
npm run bench        # tempo de quadro em 1080p: p50, p95 e p99
```

Outros: `npm run capture -- --video` (imagens e vídeo em `saida/`), `npm run stability`
(cintilação), `npm run demo:single` (demo em um HTML só). Se o navegador não for achado:
`CHROME_PATH=/usr/bin/brave npm run bench`.

## Como a imagem nasce

| Passo | Módulo | O que faz |
|---|---|---|
| 1. Cena | `src/engine/scene`, `materials/surface-material.ts` | Desenha a cena 3D pequena, com 5×8 amostras por célula, e grava cor iluminada, normal, profundidade e ID |
| 2. Bordas | `ascii/edge-pass.ts` | Marca silhueta (salto de profundidade) e dobra (quina entre normais) |
| 3. Escolha | `ascii/select-pass.ts` | Um cálculo por célula: compara a forma da célula com a de cada glifo permitido |
| 4. Composição | `ascii/compose-pass.ts` | Monta a tela só com glifo, cor e fundo; não recebe nenhuma textura da cena |

Personagens repetem 1 a 3 em uma grade 2×2 dentro da célula do cenário. Outros módulos:
`atlas` (glifos e suas formas), `camera` (alinhamento à grade), `metrics` (tempos de quadro).

## Uso

A API ainda pode mudar até a Etapa 4, quando será documentada por inteiro.

```ts
import { AsciiEngine } from './src/engine';

const engine = new AsciiEngine({ canvas, width: 1920, height: 1080 }); // célula 12×20
engine.materials.define('pedra', { glyphs: '8@%&#0S$xo=+:', color: '#a4a7ad' });
engine.add(rochedo, { material: 'pedra' });
engine.add(heroi, { layer: 'character', material: 'pedra' });
engine.scene.add(sol);                 // DirectionalLight e HemisphereLight do Three.js
engine.camera.target.copy(heroi.position);
engine.render();                       // uma vez por quadro
```

Fontes e licenças de modelos e fonte: [assets/CREDITOS.md](assets/CREDITOS.md).
