# Etapa 3 — água, chuva, neblina, sombras e várias luzes

## Implementado

- **Sombra** de uma luz direcional (`castShadow`), com borda presa ao mundo.
- **Várias luzes:** até 4 direcionais e 8 pontuais (`PointLight` do Three.js), coloridas e móveis.
- **Neblina** presa ao mundo, mais densa no chão, em bancos levados pelo vento e coloridos pelas luzes.
- **Água:** ondas, reflexo das luzes e anéis de chuva (`water` no material).
- **Chuva:** gotas em 3D que somem atrás dos objetos e respingam no chão.
- `engine.weather`: relógio, vento, neblina e chuva. O relógio é avançado pelo jogo.
- Materiais ganharam `hold` (resistência à troca de glifo) e `glow` (brilho próprio).
- Demo com lago, duas lâmpadas e um vagalume, feitos por código; teclas 1 a 5 ligam cada efeito.

## Planejado, ainda não existe

- Etapa 4: API documentada e exemplo jogável.

## Decisões e porquê

- **Tudo passa pela escolha de glifo.** Sombra, neblina e luz mudam a cor das amostras da cena, e a
  célula escolhe o caractere pela forma do resultado. Não há efeito desenhado por cima da imagem.
- **Neblina densa tem glifos próprios.** Com os glifos do chão ela parecia só um chão mais claro. No
  personagem não: o corpo mantém os glifos dele e a silhueta segue nítida.
- **Chuva em grade separada, igual à do cenário.** Uma gota anda mais de uma célula por quadro; na mesma
  grade, ela estragaria o histórico das células por onde passa. A chuva nunca cobre o personagem nem
  substitui um contorno, e usa `!` `:` `;` porque `|` e `/` são só de contornos.
- **`hold` por material.** A trava que impede o chão de cintilar congelava a água: em 1 s, só 6% das
  células dela mudavam. Água e neblina usam um quarto da trava.
- **Sombra em texels inteiros.** A área coberta anda junto com a câmera em passos do próprio mapa, para
  a borda da sombra não tremer.
- **Neblina por conta exata.** Com câmera ortográfica, a soma da neblina no olhar só depende da altura
  do ponto. Sai de graça, sem marchar raios.

## Medido

Troca de glifos com **tudo ligado**, comparada com a cena limpa:

| | Cena limpa | Tudo ligado |
|---|---|---|
| Câmera andando, relógio parado, cenário | 0,0004% | 0,0003% |
| Câmera andando, relógio parado, personagem | 0% | 0% |
| Tinta do personagem que muda por quadro, andando | 20,7% | 20,2% |
| A mesma, girando | 20,6% | 20,5% |

Com a câmera parada e o relógio correndo, a parte do cenário que troca de glifo por quadro
(`node tools/stability-weather.mjs`): água 1,49%, neblina 0,75%, chão 0,17%, pedra e postes 0%. O vaivém,
glifo que troca e volta ao anterior no quadro seguinte, foi 0% em todos.

Conferido contra a conta feita à mão, nos testes de GPU:

| | Resultado |
|---|---|
| Sombra de um bloco, ponto a ponto, contra a reta até a luz | 0 erradas em cerca de 159 mil amostras por ângulo |
| Luz pontual contra a fórmula do Three.js | erro de até 0,1% da intensidade |
| Neblina contra a conta exata | erro de até 0,0002 |

A comparação da sombra ignora uma faixa de 3 cm em volta da borda, onde ela é suave.

## Limitações conhecidas

- Só uma luz direcional projeta sombra. As pontuais iluminam através dos objetos.
- A sombra do personagem aparece como mancha escura, sem forma de gente: o chão usa glifos ralos.
- À noite, longe das lâmpadas, a sombra quase não se vê.
- Anéis de chuva na água são discretos: mudam cerca de uma célula em cada dez do lago.
- A água reflete só as luzes, não os objetos. Pensada para malhas planas.
- A chuva nunca passa na frente do personagem, e respinga só na altura zero.
- Neblina parada parece luz no chão; é o movimento que a denuncia.
- Objeto com menos de uma célula e meia de altura some e volta ao passar entre duas células. O vagalume do
  demo tinha uma célula e sumia em 15% dos quadros; com pouco mais de uma e meia, em nenhum.
- Sombra recebida só entre -1 e 5 unidades de altura.
- Sem colisão: pelo teclado o personagem anda sobre o lago.
- Valem ainda as limitações da [Etapa 2](etapa-2.md).

## Desempenho

Não medido: o ambiente de desenvolvimento não tem GPU. Na RX 6650 XT, `npm run bench` roda o percurso em
1080p duas vezes, com a cena limpa e com tudo ligado, e mostra p50, p95 e p99 de cada uma. Para achar o
que pesa: `npm run bench -- --moods "limpo;shadows;fog;rain;night,lamps;tudo"`.

## Voltar atrás

`git switch --detach etapa-2` volta ao estado da etapa anterior; a tag `etapa-3` marca este.
