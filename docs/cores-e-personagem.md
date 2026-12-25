# Cores, magia, virada e roupa

Rodada pedida depois da Etapa 4. O ponto de partida é a tag `etapa-4` (`3402e7f`).

## Mudanças e porquê

| O que incomodava | O que mudou |
|---|---|
| Tudo colorido, nada em destaque | As 55 cores de superfície perderam 48% da saturação, sem mudar matiz nem claridade. Água e o que emite luz ficaram de fora |
| O lago ficava cinza perto de uma lâmpada | Lâmpada quase não pinta mais a água: só reflete. O reflexo estica na direção da câmera e a crista da onda o quebra em riscos |
| Luzes fracas contra a noite | Lua e céu mais fracos, fogo e lampiões mais fortes, e o chão com uma faixa maior entre escuro e claro |
| Não havia magia | Altar com cristal flutuante e cajado com orbe (`src/models/magic.ts`). São `LightSource`, como a tocha. O violeta só aparece neles |
| A virada parecia de estátua | Um quarto de volta agora é feito andando. No exemplo, o giro acelera e freia. A cabeça e o tronco antecipam a curva (`torso` no `WalkAnimator`) |
| Personagem com cara de manequim | Capa com barra, capuz caído, cinto com fivela, alça com bolsa, ombreira, canos e punhos (`src/models/cape.ts` e `outfit.ts`) |

A magia é só efeito visual. Não há feitiço, combate nem sistema por trás.

## Como a roupa funciona

- **Faixas** (cinto, alça, punhos, canos) medem o corpo com raios na pose de repouso e copiam o peso dos ossos de onde
  encostam. Por isso dobram com ele.
- **Capa**: cada fileira segue a coluna e pende do ponto mais saliente das costas. Três molas por fileira dão o atraso ao
  andar e ao virar, e pernas e braços empurram o pano. Não é simulação de tecido: ela não encosta em objetos da cena.
- O jogo chama `capa.update(dt)` depois de `steps.update(dt)`, e `capa.reset()` ao teletransportar.
- Peça mais fina que duas células fica sem contorno. Com ele, o peito virava só riscos.

## Medidas

Virada, simulada com o modelo do jogo a 60 passos por segundo:

| Curva | Menor velocidade, em m/s | Escorregão médio do pé, em cm/s |
|---|---|---|
| 90 graus | 0,16 antes, 0,56 agora | 9,8 antes, 9,4 agora |
| 180 graus | 0 antes e agora | 20,8 antes, 12,9 agora |

A cabeça chegava a 38 graus à frente do corpo nessa medida. Depois dela, a antecipação foi reduzida em um quarto.

Cintilação com a câmera andando: o personagem não troca nenhum glifo. No cristal, cerca de uma célula troca a cada oito
quadros, na ponta de baixo. Pedra, capim, arbusto e junco trocam exatamente o mesmo que antes.

Com o personagem andando (`npm run stability:walk -- --engine --from 1 --to 5`), a tinta dele muda 16,2% por quadro; antes
da roupa eram 18,1%. A pose mudando conta nesses números.

Tempo por quadro no SwiftShader, sem GPU, em três câmeras: de 2% a menos a 5% a mais. A versão antiga varia até 9%
entre duas rodadas, então a diferença não é mensurável aqui. **Os 60 FPS na RX 6650 XT seguem sem medição.**

## Limitações

- Na câmera `ampla`, o personagem tem poucas células: os acessórios somem e sobram a capa e as cores.
- A capa pode encostar no braço quando ele vai muito para trás.
- O cristal ocupa o lugar de um dos três braseiros da demo, para continuar em 8 luzes na tela.

## Voltar atrás

Cada melhoria é um commit e sai com `git revert`. Para o estado anterior inteiro: `git switch --detach etapa-4`.
