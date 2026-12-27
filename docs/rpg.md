# Do jogo de ação ao RPG de mundo aberto

O rumo decidido. **Só está no jogo o que diz que está.** Os números são ponto de partida, tirados de uma conta, e mudam com o teste.

## Decidido

- RPG de mundo aberto, para um jogador, e não linear. Farm, dungeons e exploração valem fora da história.
- **Áreas progressivas, sem tranca:** o jogador pode entrar em qualquer uma. Fora do nível, apanha mais e ganha menos XP e drop.
- Os grupos de inimigos voltam por tempo fixo, e cada área pede uma volta entre eles. Áreas diferentes rendem XP, dinheiro e drops diferentes, com chances baixas.
- Várias builds, conforme a atividade.
- Um mapa só, do mundo até a área. Teleporte em pontos descobertos. Hoje as fogueiras já levam de uma a outra.
- Corrida Lúmen: ele brilha azul e corre depressa pelo mapa.
- Inimigos mais espertos e que ferem mais, para cobrar constância na rotação.
- A cidade no alto da torre e a lança mecânica. Veja [a lore](lore.md).

## Golpes da foice

**No jogo.** Regras e números em `src/game/skills.ts`; testes em `tests/unit/skills.test.ts`, que jogam a rotação e cobram as doze voltas do relógio.

| Comando | Golpe | Dura (s) | Recarga (s) | Lua |
|---|---|---|---|---|
| Esquerdo | Ceifa, a sequência básica | 0,24 cada | 0 | devolve 5 por corte |
| Shift + esquerdo | Encalço: avança até o alvo e corta | 0,4 | 6 | 6 |
| F | Chute Ruptor: cancela e interrompe | 0,3 | 3 | devolve 10 |
| Shift + F | Preamar: ergue do chão quem estiver perto | 0,55 | 10 | 14 |
| E | Condensação: explode; em quem está no ar, esmaga | 0,45 | 6 | 16 |
| Q | Colheita: gira avançando | 1,0 | 8 | 14 |
| Direito durante Q | Colheita Reversa: o giro de volta | 0,65 | 8 | 12 |
| Shift + Q | Caça às Bruxas: carrega 1,5 s sem ser interrompido | 1,8 | 12 | 24 |
| R | Marca da Caçada: projétil que baixa a resistência | 0,35 | 12 | 8 |

Jogada nas regras, a volta fecha em 12,1 s, rende 2,2 vezes o que rende só cortar, e a lua chega a 5 de 100 no pior momento.

- **Cancelamentos.** Cada skill diz quando solta (`next`) e quem pode cortá-la antes (`YIELD`). O chute corta a volta de quase todas; a Condensação entra
  mais cedo na Preamar. Ninguém corta a preparação. O pedido espera 0,25 s pela vez.
- **Postura.** Cada inimigo tem uma, que enche com os golpes e esvazia se ele ficar 2,4 s sem apanhar. Quebrada, ele fica aberto por 2,3 s e leva 35% a mais.
  Corte comum não para um golpe que já vai no meio: para isso há o chute, o aparo ou sair da frente.
- **Guarda.** O mesmo botão de aparar, segurado. O que vem da frente fere igual e não interrompe; custa 6 de lua por golpe. Dos lados, não vale.
- **Inimigos.** Cada um tem um lugar em volta do herói, e só um fica na frente. O lanceiro recua de quem encosta. Quem é pesado larga o descanso para
  punir a Caça às Bruxas, e não sobe com a Preamar. Ferem 30% mais que antes.

### O combate de antes

As magias (Crescente, Constelação, Eclipse, Lâmina Acesa, Lua Cheia), o golpe carregado e os comandos por direção saíram das teclas e **não foram apagados**:
as regras e os efeitos continuam no código, no conjunto `antigo` de `Fight.kit`, e os testes deles continuam rodando. O jogo inteiro como era está no
commit `a719906`. Os pontos gastos neles na igreja voltaram para o jogador.

## Ordem

1. Combate novo e inimigos espertos. 2. Farm, corrida e mapa. 3. Criaturas. 4. Som. 5. Cidade e lança.

## Em aberto

Se as magias antigas voltam como augments das skills novas, uma por skill, ou como outra coisa.
