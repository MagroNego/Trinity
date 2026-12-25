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
| Terra com teto de brilho menor (`ink` até 0,62 e 0,72) e `grain` no máximo | Escurece, mas os `cxz` continuam: `ink` muda o brilho, não a densidade |
| `hold` maior no capim | Não muda nada: o valor já está no teto |
| Contorno mais forte na frente, ligado ao `fade` | Não melhorou na comparação lado a lado; o motivo exato não foi anotado |
| Névoa com alcance proporcional ao zoom | Idem |
| Contorno na chama | Idem |
| Flores com `*o0@` | Viravam zeros |
| Taboas na grade grande | Grossas demais |
| `grain` na base de pedra da casa | Diferença mínima, e o bloco perdia o desenho |
| Pinheiro com camadas só pela normal; depois com a borda muito irregular | A primeira não aparecia de cima; a segunda ficava torta |
| Copas com todos os glifos de volume | Letras e números juntos (`69Q66o`) pareciam texto |

## Medidas

Feitas sem GPU (SwiftShader), em 1080p. Servem para comparar antes e depois, **não** para dizer se chega a
60 FPS.

Tempo por quadro, média de duas rodadas alternadas entre a base e o resultado (p50 de 8 quadros em cada). A
mesma câmera variou até 25% entre rodadas, então diferenças menores que isso não querem dizer nada:

| Câmera | Dia, base | Dia, depois | Noite, base | Noite, depois |
|---|---|---|---|---|
| perto | 343 ms | 297 ms | 541 ms | 456 ms |
| jogo | 318 ms | 334 ms | 548 ms | 478 ms |
| construcao | 323 ms | 350 ms | 512 ms | 487 ms |
| ampla | 310 ms | 318 ms | 451 ms | 466 ms |

Troca de glifo com a câmera andando e o relógio parado, em 12 quadros (`npm run views -- --flicker`):

| Grade | Base, pior câmera | Depois, pior câmera |
|---|---|---|
| Cenário | 0,0029% | 0,0040% (jogo, noite; zero nas outras) |
| Detalhe | 0,0137% | 0,3713% (perto; zero nas outras) |
| Personagem | 0,0054% | 0,0180% (perto; zero nas outras) |

O 0,3713% são 3 trocas em 12 quadros, todas em lâminas de capim mais finas que a célula. Em 24 quadros a taxa
cai para 0,1586%, o que combina com nenhuma troca nova: assenta no começo e não fica piscando.

Com a câmera parada e o fogo variando, à noite, grama, terra, telha, reboco e viga não trocam de glifo; trocam a chama, os
vaga-lumes, a água e a pele do personagem (`--flicker --clock`).

## Pontos fracos da entrega, corrigidos depois

Os três foram corrigidos no começo da Etapa 4, um commit para cada:

| Ponto fraco | Causa | Correção |
|---|---|---|
| Terra junto ao fogo com fileiras de `cxz` | O ASCII não tem caractere de densidade média que não pareça letra | Pontilhado: `variety` 4 mistura caracteres vazios e cheios, em vez de procurar o meio-termo que não existe. De longe, o olho soma |
| Lado da casa na sombra sem reboco livre | Duas janelas e as vigas ocupavam a parede | Uma janela só, solta da viga, e uma escora no vão liso |
| Pinheiros recortados na vista ampla | A barra de cada camada tinha dentes de uma ou duas células | Barra mais lisa e contorno mais fraco (`contour` 0,75) |

Tentado e descartado nesta rodada:

| Tentativa | Por que saiu |
|---|---|
| Terra com `coxz` e `variety` 3 | As fileiras continuam |
| Terra com `~+coxz` ou `~+=*` | `~` lembra água; a segunda vira listras |
| Terra com `!~+*oc`, `!+xs%` ou `"+oc%` | Barulho |
| Terra com `+ox`, `variety` 5 e `gamma` 2,3 | Densa demais, volta a disputar com o personagem |
| Pinheiro sem contorno | A árvore se desmancha no fundo |
| Pinheiro só com o contorno mais fraco | Os dentes continuam |

## Limites

- A meta de 60 FPS em 1080p na RX 6650 XT **não foi medida**: o ambiente desta sessão não tem GPU. O comando é
  `npm run bench`.
- A demo não tem colisão. Um teste (`tests/unit/route.test.ts`) confere que o percurso automático não encosta
  em casa, pedra, tronco nem luz; andando pelo teclado, dá para atravessar as paredes.
- As construções e a vegetação são geometria feita por código. Nenhum modelo de terceiros foi acrescentado.
