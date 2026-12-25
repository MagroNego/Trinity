# Refino visual

Sessão de 2 horas sobre a cena da Etapa 3, no branch `refino-visual`. O método não mudou: a cena 3D só
alimenta a escolha de um caractere por célula, e nenhum pixel dela aparece na tela.

- **Base:** tag `base-refino`, no `main`. Para voltar: `git switch main`.
- **Para desfazer só uma mudança:** cada uma tem o seu commit; use `git revert <commit>`.
- **Para ver:** `npm run dev`. As quatro câmeras fixas saem com `npm run views -- --out saida/cameras`.

## Os cinco maiores defeitos da base

| Defeito | O que foi feito |
|---|---|
| Chão era um tapete uniforme de `=~+:` | Grama em tufos, terra batida em manchas, pedrinhas, laje e caminhos |
| Sombra era um buraco preto e nada tocava o chão | Luz de céu e de preenchimento, sombra de contato nos pés e nos objetos das grades finas |
| Vista ampla vazia | Mata em volta, galpão, cerca, poço, lago com plantas e flores |
| Textura só mudava de cor, e o personagem sumia no chão | Padrões presos ao mundo com peças maiores que a célula; personagem vestido, com halo e luz de recorte |
| Poste parecia chuveiro e tocha parecia vela | Lanterna quadrada em poste de madeira, braseiro com brasas e tocha de pano |

## O que mudou na engine

| Controle | Onde | Para que serve |
|---|---|---|
| `pattern` | material | Desenho da superfície: `stones`, `cells`, `planks`, `tiles` ou `tufts`. De longe, a peça dobra de tamanho e depois some |
| `pattern.grain` | material | Quanto cada célula sorteia o próprio glifo dentro da peça. Evita filas de um caractere só |
| `inner` | material | Força do contorno entre partes do mesmo objeto. Em folhagem é 0: sem traços soltos dentro da copa |
| `engine.contact(objeto, raio, altura)` | engine | Escurece o chão perto do que está nas grades finas, que não escurecem o cenário sozinhas |
| `engine.depth` | engine | `occlusion` (cantos), `fade` (apaga ao fundo), `haze` (puxa para a cor do céu), `halo` e `rim` (destacam o personagem) |
| `engine.wash` | engine | Fundo da célula tingido, de leve, com a cor do caractere |
| `layer` como função | `engine.add` | Cada malha do objeto escolhe a grade: telhado na grande, janela na fina |

A sombra das lâmpadas passou a ser guardada por face do cubo. Quando o personagem anda perto de uma
lâmpada, só as faces em que ele aparece são refeitas: 20 a 23 por quadro na cena do demo, em vez de 36. Um
teste compara o mapa guardado com o refeito do zero e exige a mesma imagem.

## O que foi tentado e descartado

| Tentativa | Por que saiu |
|---|---|
| Casa inteira na grade grande | Porta e janela ilegíveis |
| Enxaimel com muitas vigas, todas com contorno | Virava uma grade de traços |
| Terra com `ocsx%`, com `~o=c` e com `~+r` | Barulho; parecia água; disputava com o personagem |
| Terra com `"~*o`, sem letras | Filas de `****` junto ao fogo, confundidas com as flores |
| Contorno mais forte na frente, ligado ao `fade` | Não melhorou na comparação lado a lado; o motivo exato não foi anotado |
| Névoa com alcance proporcional ao zoom | Idem |
| Contorno na chama | Idem |
| Flores com `*o0@` | Viravam zeros |
| Taboas na grade grande | Grossas demais |
| `grain` na base de pedra da casa | Diferença mínima, e o bloco perdia o desenho |

## Pontos ainda fracos

1. **Terra junto ao fogo.** Falta no ASCII um caractere de densidade média que não pareça letra. Bem
   iluminada, a terra mostra `cxz`.
2. **Lado da casa na sombra.** Vigas, venezianas e janelas ocupam quase toda a parede, e sobra pouco reboco
   para descansar a vista.
3. **Contorno dos pinheiros na vista ampla.** Com célula de 12×20, cada degrau da silhueta tem uma ou duas
   células, e a borda sai recortada.

## Limites

- A meta de 60 FPS em 1080p na RX 6650 XT **não foi medida**: o ambiente desta sessão não tem GPU. O comando é
  `npm run bench`.
- A demo não tem colisão. Um teste (`tests/unit/route.test.ts`) confere que o percurso automático não encosta
  em casa, pedra, tronco nem luz; andando pelo teclado, dá para atravessar as paredes.
- As construções e a vegetação são geometria feita por código. Nenhum modelo de terceiros foi acrescentado.
