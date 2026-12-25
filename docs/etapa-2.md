# Etapa 2 — personagem andando, parando e girando

Retrato da tag `etapa-2`. O que mudou depois está em [etapa-3.md](etapa-3.md).

## Implementado

- `WalkAnimator`: o jogo move e gira o objeto raiz; a passada, o arranque, a parada e os passos ao
  girar no lugar saem desse movimento.
- Pé de apoio preso ao chão por correção da perna (coxa, canela e pé), sem dobrar o joelho para trás.
- Grade do personagem presa ao corpo dele (`engine.characterAnchor`).
- Demo com percurso automático e controle por teclado. O código que decide para onde andar fica em
  `src/demo/walker.ts`, fora da engine.
- Troca de glifo mais exigente: margem de volume 0,025 → 0,06 e de contorno 0,07 → 0,12.
- Tolerância de profundidade na oclusão 0,5 → 0,2: a pedra perdia pedaços do contorno quando o
  personagem passava rente por trás dela.

## Planejado, ainda não existe

- Etapa 3: água, chuva, neblina, sombras e luzes pontuais.
- Etapa 4: API documentada e exemplo jogável.

## Decisões e porquê

- **Grade presa ao corpo.** Com a grade presa ao mundo, cada pixel andado mudava a posição do corpo
  dentro das células, e quase todos os glifos trocavam mesmo sem mudança de pose. Agora o corpo
  desliza em pixels inteiros e cada caractere fica na mesma parte dele.
- **Glifo cortado, nunca.** As duas grades agora se desencontram. Onde uma célula do personagem
  encosta em uma do cenário, só uma das duas aparece, e inteira. O preço é um vão de até quase uma
  célula do cenário em volta do corpo.
- **Passada pela distância, não pelo tempo.** O clipe de caminhada tem uma velocidade natural, medida
  no próprio clipe. A fase avança com a distância percorrida, então mudar a velocidade não solta o pé.
- **O calcanhar sobe quando a perna não alcança.** Antes, a ponta do pé era arrastada no fim do apoio.

## Medido

Pontas dos pés no percurso do demo (14,5 s a 60 quadros por segundo), em cm/s, enquanto estão a menos
de 8 mm do chão:

| | Média | p95 | Pior quadro |
|---|---|---|---|
| Só misturando os clipes | 32,9 | 114,6 | 260,9 |
| **Com apoio (engine)** | **4,4** | **31,7** | **179,7** |

Contando só o pé que está em apoio, o p95 é zero: em ao menos 95% dos quadros ele não sai do lugar. A
média é 3,1 e o pior quadro 135 (2,3 cm em um quadro). O que sobra se concentra nas viradas bruscas,
no giro no lugar e na parada final.

Tinta do personagem que muda de um quadro para o outro (`npm run stability:walk`):

| | Parado | Girando | Andando | Parando |
|---|---|---|---|---|
| Grade no mundo, com histórico | 2,6% | 22,9% | 80,5% | 11,6% |
| Grade no corpo, sem histórico | 6,1% | 30,2% | 30,9% | 17,4% |
| **Grade no corpo, com histórico (engine)** | **2,5%** | **20,6%** | **20,7%** | **10,9%** |

Deslizando em pose fixa, a grade no mundo troca 73,4% e a grade no corpo 0,0%. Ou seja, o que resta
andando vem da mudança de pose.

## Limitações conhecidas

- A grade acompanha um personagem por vez. Outros na mesma camada vão ferver ao andar.
- Cerca de um quinto da tinta do personagem ainda muda por quadro enquanto ele anda, principalmente
  na borda de braços e pernas.
- De perfil e de costas, os braços se confundem com o tronco em algumas poses.
- Pé ainda desliza por instantes em viradas bruscas.
- Chão plano, raiz sem escala, só caminhada. Sem corrida e sem clipe próprio de giro.
- Sem colisão: pelo teclado o personagem atravessa pedra e árvore. Física está fora do escopo.
- Sem sombra, o contato do pé com o chão é menos claro. Sombra é da Etapa 3.

## Desempenho

Não medido: o ambiente de desenvolvimento não tem GPU. Na RX 6650 XT: `npm run bench`, que roda o
percurso do demo em 1080p e mostra p50, p95 e p99.

## Voltar atrás

`git switch --detach etapa-1` volta ao estado da etapa anterior; a tag `etapa-2` marca este.
