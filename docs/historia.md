# A história

O que o jogo conta, em que ordem, e o que cada pessoa esconde. O mundo está em `docs/lore.md`; as falas, em `src/game/stories/`. Cada parte diz se já está no jogo.

## Em uma frase

Um ceifeiro comum carrega um lampião de volta para casa, e o lampião tem vergonha de dizer que é só isso.

## A verdade

1. A Lua da lanterna é um lampião de rua da cidade do alto da torre. Quer voltar e não tem pernas.
2. O poder é dela, e fica com quem a estiver carregando. Já foram muitos.
3. As três forças são óleo para a subida. Que as terras se curem quando ela as leva é verdade, e é sem querer.
4. O Refúgio é onde mora quem desistiu dela.
5. Ela promete a cada um o que o faria andar: a Mirela, um ducado; a Tobias, perdão; à Valquíria, um destino; ao ceifeiro, o trigo de volta.
6. Na torre, os construtores pedem a luz da escada, que é ela. Ela traduz outra coisa.

## Quem é quem

| Quem | Como fala | Quanto carregou | O que esconde |
|---|---|---|---|
| Ele | Pouco, educado, repara nas coisas | Está carregando | Nada. Só quer trabalhar |
| Lua | Curiosa, vaidosa, corrige os outros, some do assunto | | Que é um lampião |
| Tobias | Curto, foge com serviço | Até o terceiro andar; diz que foi o quinto | Levou a única luz dos trinta |
| Firmina | Mandona, emenda uma frase na outra, dá comida | Dez meses; diz onze | Deixou a tia para trás |
| Mirela | Conta tudo, fala em dinheiro | Vendeu a lanterna três vezes | Não mandou a carroça dos vinte |
| Bastião | Rabugento, só elogia ferro | Um inverno, dentro da forja | Riu do avô a vida inteira |
| Noa | Rápido, pula de assunto | Um dia: desmontou | Guarda a peça que sobrou |
| Celeste | Calma, pergunta de volta | Uma noite, de joelhos | Sabe a verdade, e prometeu não contar |

Ninguém é tratado por "ele" ou "ela" quando é Noa.

## Em que ordem se conta

Tudo daqui está no jogo. O fio principal fica em `src/game/stories/lua.ts`, e quem só lesse esse arquivo tem de entender a história inteira.

**A abertura.** Nove vistas da própria terra, contadas pela Lua: o ceifeiro, o outono que não acaba, a chuva, a neve, a torre, a lanterna achada na estrada. Um
minuto, e se pula. Só no fim se sabe que quem contava era a lanterna.

**1. O acordo** (`lua:comeco`). À beira do lago ela diz quem é, o que quer dele e o que ele ganha: no alto da torre solta a mão dele, e para chegar lá precisam
de três forças. Ele pode perguntar o que são, o que acontece com as terras, e por que ele. No Refúgio cada morador se apresenta e diz que já a carregou.

**2. Outono** (`lua:outono`). A primeira terra se solta. Tobias ouviu dela que eram duas forças, e não três: ela esconde alguma coisa.

**3. Chuva** (`lua:chuva`). Diante do poste caído ela fica calada pela primeira vez. Mirela conta o que ela prometeu a cada um; Celeste sabe a verdade, não
conta, e diz onde perguntar.

**4. A pergunta** (`lua:fogueira`). Numa fogueira, ela diz que é um lampião de rua. É o meio da história: até aqui ele a carrega para ficar livre dela; daqui em
diante, para levá-la para casa. Quem chega à força do calor sem ter perguntado a ouve ali mesmo.

**5. Berta** (`lua:berta`, ou `lua:berta-antes` para quem ainda não sabe). A Valquíria guarda a escadaria para que ninguém mais siga a lanterna, que lhe disse que
ela era a escolhida. "Para mim ela disse que estava escuro."

**6. Calor** (`lua:calor`). A última força. Só falta a torre.

**7. O Escriba** (`lua:escriba`, quinto andar). Ele entende uma palavra, *luz*: os guardiões não querem matá-lo, querem a luz da escada de volta, que é ela.

**8. A esquina** (`lua:topo`). A cidade está vazia e apagada. "Achei que iam ter deixado uma acesa." Ele escolhe: pô-la no poste, ou levá-la com ele. Cada escolha
tem o seu fim, e nos dois ela volta ao Refúgio, porque é o que ela sempre faz, e o jogo continua.

*(Planejado: gente no mapa, fora do Refúgio, com pedidos próprios.)*

## Como se escreve

- **Quem nunca jogou tem de entender.** Na primeira conversa a pessoa diz o nome, o que faz e o que teve com a lanterna. Todo pedido diz o quê, onde e por quê.
- Português de conversa, frase curta e inteira. Palavra que se teria de explicar, como "coro", "eira" ou "dom", dá lugar a uma que não se explica.
- O que é preciso saber fica no caminho; o que é bom saber fica numa pergunta (`?`), que ele faz se quiser.
- Cada cena tem alguém querendo uma coisa. Se ninguém quer nada, é conversa à toa, e cabe em três falas.
- Fala é coisa concreta: lençol, bota, telhado, saco contado. Ninguém explica o que está sentindo.
- Frase de efeito, no máximo uma por cena. Se a cena acaba bem sem ela, sai.
- As respostas dele mudam o tom da resposta do outro, e nunca trancam nada. Só a do alto da torre fica guardada, e o corte de cena para nela.
- Nenhuma fala passa de 140 letras.
- A Lua fala em inglês britânico; a legenda é a fala escrita aqui.
