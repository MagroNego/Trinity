# Etapa 1 — cena parada, câmera andando, três tamanhos de célula

Retrato da tag `etapa-1`. O que mudou depois está em [etapa-2.md](etapa-2.md).

## Implementado

- Atlas próprio: contornos vetoriais da fonte viram bitmaps de célula e vetores de forma, com
  resultado idêntico em qualquer máquina.
- Passe de cena com 5×8 amostras por célula no cenário e 4×6 no personagem (cor iluminada, normal,
  profundidade, material e objeto).
- Detecção de silhueta por profundidade e de dobra por normal.
- Escolha de glifo por forma, com conjunto de glifos por material e histórico do quadro anterior.
- Camada do personagem em grade 2×2 dentro da célula do cenário, com oclusão.
- Câmera ortográfica isométrica alinhada à grade, com a sobra compensada na imagem.
- Luz direcional (até 4 no código; a cena usa 1) e luz ambiente céu/chão.
- Medição de quadro, CPU e GPU, com p50, p95 e p99.

## Planejado, ainda não existe

- Etapa 2: humanoide andando, parando e girando. O `.glb` já traz `Idle_Loop` e `Walk_Loop`, mas
  hoje só o primeiro quadro de `Idle_Loop` é usado, como pose fixa.
- Etapa 3: água, chuva, neblina, sombras e luzes pontuais. **Hoje não há sombra projetada.**
- Etapa 4: API documentada e exemplo jogável.

## Tamanhos comparados (1920×1080)

**Escolhido: M.** É o padrão da engine (`DEFAULT_CELL`). P e G continuam no demo, só para comparar.

| | Cenário | Personagem | Caracteres do cenário na tela |
|---|---|---|---|
| P | 10×16 px | 5×8 px | 192 × 67,5 |
| M | 12×20 px | 6×10 px | 160 × 54 |
| G | 16×26 px | 8×13 px | 120 × 41,5 |

## Decisões e porquê

- **Personagem com exatamente metade da célula.** Com razão inteira as grades se encaixam: uma célula
  do cenário ou aparece inteira ou some inteira. Outra razão cortaria glifos na borda.
- **Câmera em pixels inteiros.** `célula × tamanho + sobra = posição` vale sem erro de ponto
  flutuante, então a cena parada cai sempre nas mesmas amostras.
- **Variedade sorteada pela posição no mundo.** Glifos de densidade parecida se alternam, mas o
  sorteio é fixo para cada lugar; não muda com o tempo nem com a câmera.
- **Contorno com moldes deslocados.** Uma aresta quase nunca passa no centro da célula. Sem os
  deslocamentos, vertical encostada no lado virava parêntese.
- **Composição sem acesso à cena.** O shader final só recebe glifo, cor e atlas. É garantia por
  construção, e o teste confirma refazendo a imagem.

## Estabilidade medida

Cena parada, câmera andando, célula M, 300 quadros. Fração das células que trocam de glifo em
relação à mesma célula de mundo no quadro anterior (`npm run stability -- --all --frames 300`):

| Configuração | Cenário | Personagem |
|---|---|---|
| Sem alinhar, sem histórico (base) | 5,488% | 64,685% |
| Sem alinhar, com histórico | 1,468% | 51,025% |
| Alinhada, sem histórico | 0,0002% (6 trocas) | 0 |
| **Alinhada, com histórico (engine)** | **0,0002% (4 trocas)** | **0** |

Com tudo parado, quem resolve é o alinhamento. O histórico só vai ser exigido de verdade na
Etapa 2, com o personagem atravessando células.

## Limitações conhecidas

- Linhas na inclinação isométrica (cerca de 30°) saem em degraus de `-` e `_`: não existe caractere
  ASCII nesse ângulo.
- O contorno é desenhado na posição do glifo, até meia célula longe da aresta real.
- Só zoom e ângulo fixos foram avaliados. Mudar um deles descarta o histórico naquele quadro.
- `/ \ | - ( )` ficam restritos a contornos, mais o `_`, que incluí para as horizontais baixas.
  Caracteres parecidos (`!`, `[`, `]`, `I`) são permitidos no volume; a casca do tronco usa.
- Precisa de `EXT_color_buffer_float`, presente nas GPUs de mesa com WebGL2.
- A cena é leve. O tempo de quadro vai subir na Etapa 3.

## Desempenho

Não medido: o ambiente de desenvolvimento não tem GPU. Comando para a RX 6650 XT: `npm run bench`
(mede o M; `npm run bench -- --sizes p,m,g` mede os três).

## Voltar atrás

`git log --oneline` mostra os pontos de retorno; a tag `etapa-1` marca este estado.
