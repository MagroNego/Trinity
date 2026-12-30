# Lente, mundo, lanterna, menus, refúgio e Torre de Babel

Rodada depois da [arena da lua](arena-da-lua.md). O ponto de partida, e de volta, é o commit `feca459`.

Tudo que é jogo mora em `src/game` e em `src/models`. A engine continua só gráfica e não importa nada dali.

## Mudanças e porquê

| Parte | O que mudou |
|---|---|
| Lente | Brilho, reflexo, foco raso, borrão de movimento e feixes de luz, tudo **em contas por célula**, depois que os caracteres já foram escolhidos. Nenhuma imagem é borrada por cima. Ver [API](api.md#luz-e-lente) |
| Densidade | O jogo abre com célula de 10×16 no cenário e 5×8 nos personagens (44% de células a mais). No fundo, parte da grade usa letras maiores |
| Lugares | Bosque de outono, vila na chuva, passo de neve e arena da lua, cada um com paleta, vento, clima e luz próprios |
| Combate | Mira no mouse, golpe normal e carregado, combos, arremesso da foice, eclipse, lâmina acesa, **aparar e contra-atacar** |
| Lanterna | Flutua ao lado do personagem, em vez de sair do corpo dele. É dela que a luz das magias parte para a foice |
| Personagem | Cabeça refeita, dois ou três caracteres fixos por peça: a silhueta não troca de letra de um passo para o outro |
| Menus e painel | Título, opções gráficas, controles, pausa e painel desenhados com caracteres, na cor do lugar |
| Refúgio | Praça com cinco moradores, três lojas, igreja e a entrada da torre |
| Torre de Babel | Dez andares, cada um com arquitetura, paleta, hordas e guardião próprios |
| Reflexo | Piso polido devolve quem está em cima **com os próprios caracteres, virados**, e não com uma mancha de cor |
| Sombra | Contato maior em quem luta; na arena, mais luar e menos lanterna no chão, para a sombra dele existir |

## Refúgio

Chega-se a ele pelo título, pela pausa, ao cair, ao fim de uma luta e pela passagem que se abre quando um andar é vencido (dele
se segue para o próximo). Na torre, sobe-se pela escada de fora até o andar seguinte. Ninguém luta ali: perto de alguém, `T` ou o golpe normal abre a conversa.

| Quem | O que faz |
|---|---|
| Mirela, ourives | Amuletos (dano) e anéis (dano recebido a menos) |
| Bastião, armeiro | Armaduras (vida e proteção) e as quatro primeiras ferramentas |
| Firmina | Poções, comidas, frascos de luar e mudas |
| Noa | Encaixes para a foice: contra-ataque, vida por inimigo caído, lua, investida, golpe pesado, magia |
| Irmã Celeste, dentro da Igreja da Vigília | Troca centelhas por nível (até 30) e pontos por poder (sete poderes, até 5). Ponto gasto se devolve quando quiser |
| Tobias, porteiro | Escolhe o andar da torre, entre os que já se abriram |

- **Usa-se ao mesmo tempo:** 1 amuleto, 2 anéis, 1 armadura e 2 encaixes.
- **Despojos:** guerreiro deixa retalho, lanceiro deixa ponta, bruto deixa placa, lobo deixa presa, guardião deixa selo e a valquíria deixa pluma.
  Vendem-se em qualquer das três lojas, e os itens melhores pedem despojos além das moedas. Vender tudo cedo custa caro depois.
- **Tudo fica guardado** no navegador (`trinity.jornada.1`). Quem perde uma luta fica com o que já juntou.

As contas estão em `src/game/journey.ts`, sem tela e sem combate, e as regras da luta só leem o resultado (`might`).

## Torre de Babel

| Andar | Nome | Guardião |
|---|---|---|
| 1 | O Alicerce | O Porteiro |
| 2 | A Casa dos Teares | A Tecelã |
| 3 | A Fornalha | O Forneiro |
| 4 | A Cisterna | A Dama da Cisterna |
| 5 | A Sala das Tábuas | O Escriba |
| 6 | Os Jardins Suspensos | A Jardineira |
| 7 | O Carrilhão | O Sineiro |
| 8 | O Observatório | A Astrônoma |
| 9 | A Corte Rubi | A Rainha sem Língua |
| 10 | O Topo Inacabado | O Primeiro Arquiteto |

São duas ondas nos três primeiros andares e três nos outros, e depois o guardião. Vencer abre a escada para o andar seguinte.
A cada andar, os inimigos ganham 20% de vida e 12% de dano sobre o primeiro, e deixam 30% mais moedas e centelhas.

- **Mais andares:** o nome em `src/game/tower.ts`, o guardião em `guardians.ts` e o cenário em `realms/torre.ts` (tabela `SCENES`).
- **Um material, dez pisos.** Os andares usam os mesmos onze materiais, e `engine.materials.retune` troca a paleta na entrada.
  Sem isso seriam 110 materiais, perto da metade do limite da engine.

## Como funciona

- **Aparar tem hora, não adivinhação.** A janela é de 0,2 s, na hora em que o inimigo acende. Quem apara abre a guarda dele e tem
  0,95 s para o contra-ataque, que salta até o alvo. Apertar sem parar encolhe a janela para 0,07 s.
- **O reflexo é procurado na tela.** Cada célula do piso sobe pela imagem atrás do que estaria ali num espelho deitado. Por isso só
  reflete o que está no quadro. O que é de personagem ou detalhe volta com a letra dele; traço de contorno não volta, porque
  repetido linha a linha viraria escada.
- **Poça fica em tom, piso polido fica em letra.** Um lençol claro no chão molhado parecia tinta.
- **O quadro do chefe usa a altura real dele**, medida no modelo com o que ele leva na cabeça. Abre em quatro degraus, com folga
  para não ficar indo e vindo, e a cabeça fica abaixo da barra de vida. A arma pode passar por trás dela.
- **Dez luzes por vez.** Cada andar acende seis no máximo; as outras quatro são da lanterna, da foice, do chefe e das magias.

## Medidas

Mesma máquina, sem placa de vídeo (desenho por software). O tempo serve só para comparar antes e depois.

| | `feca459` | agora |
|---|---|---|
| Luta em 1080p, célula 12×20, p50 | 274,9 ms | 385,3 ms (perfil Equilibrado) |
| Luta em 1080p, perfil Cinema (10×16), p50 | não existia | 490,4 ms |
| Luta em 1440×810, perfil Leve, p50 | não existia | 187,1 ms |
| `stability:walk`, andando / parando | 16,1% / 16,9% | 14,8% / 15,0% |
| Robô na arena da lua, 8 partidas | 8 vitórias | 8 vitórias, 52 a 55 s |

O custo subiu, e o que mais pesa são as letras finas e o reflexo. Se faltar quadro, o perfil Equilibrado tira as letras finas.

Caracteres que trocam com a câmera andando e o relógio parado (24 quadros, 1280×720, perfil Cinema):

| Lugar | cenário | detalhe | personagem |
|---|---|---|---|
| Arena da lua | 0,001% | 0% | 0,024% |
| Refúgio | 0,001% | 0% | 0,004% |
| Andar 1 | 0,002% | 0,033% | 0,016% |
| Andar 4 | 0,001% | 0% | 0,047% |
| Andar 6 | 0,001% | 0% | 0,016% |
| Andar 9 | 0,003% | 0,030% | 0% |
| Andar 10 | 0,001% | 0% | 0% |

## Limitações

- **60 FPS em 1080p na RX 6650 XT não foi medido.** `npm run bench` mede, e a luta agora roda no perfil do jogo. Antes ela era
  medida na célula 12×20 mesmo com o jogo abrindo na 10×16, o que daria um número melhor que o real.
- O controle de videogame segue o mapa padrão do navegador, mas não foi testado com um aparelho.
- A dificuldade da torre foi acertada com um robô. Gente erra mais.
- Glifos soltos (faíscas, folhas, moedas) não seguem a grade. São a exceção combinada, e nunca usam `/ \ | - ( )`.

## Tentado e descartado

- **Sombra com borda macia:** em células, a borda virava ruído.
- **Célula de 8×14:** a letra do personagem deixava de se ler.
- **Sombra projetada que resiste às luzes pequenas:** não mudou nada que se visse.
