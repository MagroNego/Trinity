# Cachoeira, rio, folhas e montante

Rodada depois de [cores, magia e personagem](cores-e-personagem.md). O ponto de partida é a tag `base-agua` (`b39d494`).

## Mudanças e porquê

| Pedido | O que mudou |
|---|---|
| Cachoeira branca, densa, com detalhes em verde-água | Fios brancos em pedaços, cada faixa na sua velocidade, com a cor da corrente só nas beiradas. Entre eles se vê a pedra |
| Vários glifos caindo, batendo em pedras e espirrando | Quatro pedras em degraus no caminho da água. 226 gotas caem, quicam nelas e soltam respingos onde batem, inclusive no poço. São quatro materiais, cada um com seu repertório de glifos |
| Rio com animação limpa, verde-água só no movimento | O fundo é azul-escuro e quase liso. Só os riscos que descem são verde-água, e descem inteiros, sem se deformar |
| Folhas caindo de leve quando se passa | `src/models/leaves.ts`: saem das copas perto de quem anda, balançam, pousam e somem. No rio, boiam e descem |
| Outra paleta para o personagem | Duas famílias: verde-cinza na capa e couro no resto. Aço, pele e lâmina são o que clareia |
| Mais detalhes no personagem | Casaco com saia aberta na frente, cota nas mangas, ombreiras de duas placas, braçadeiras, broche, cabelo até o ombro e barba |
| Usuário de montante | `src/models/greatsword.ts`: 1,6 m, guarda larga e ganchos de aparar. Vai no ombro direito ou nas costas |

O desenho do personagem é original, na linha de um patrulheiro de fantasia. Não copia personagem nem símbolo de
nenhuma obra. O montante é visual: não há ataque nem combate.

## Como funciona

- **Rio e lago são um contorno só.** `waterway()` calcula a distância até a margem numa grade e corta a malha na linha
  da água. Cada vértice leva o atributo `flow`: posição de margem a margem, posição rio abaixo, força e espuma.
- **"Rio abaixo" é tempo, não distância.** Onde a água corre mais, o risco estica em vez de ultrapassar o vizinho.
  É isso que mantém o desenho inteiro.
- **Cada gota tem um caminho de verdade.** Ele é calculado inteiro quando ela sai da beira (queda, batida em cada
  pedra, salto) e depois só lido pela hora. A mesma hora dá sempre a mesma imagem. A gravidade é 5,2 em vez de 9,8, para
  dar tempo de seguir um glifo com o olho.
- **A primeira versão era uma cortina lisa** e parecia um pano branco: tudo cheio, tudo o mesmo glifo. O que resolveu
  foi abrir vãos, porque é a diferença entre cheio e vazio que faz a engine escolher glifos variados.
- **Espuma é branca até perto do fogo.** Ela guarda só 30% da cor da luz. Antes, à noite, a queda ficava rosada.
- **A pose do ombro é calculada**, com cinemática inversa sobre o clipe parado, e só mexe no braço direito. A mão
  esquerda continua livre para a tocha ou o cajado. Os dedos são os da pose da tocha, espelhados.
- **A lâmina fica a uns 58° do chão.** A primeira versão tinha 37° e a câmera olha de 35°: de costas, a espada
  apontava para quem olha e sumia.
- **Limite de mapa na demo:** o personagem não entra na água, fora da ponte, nem no paredão. É código da demo, não
  da engine. Casa, pedras e troncos continuam sem limite.

## Medidas

Medidas na mesma máquina, sem placa de vídeo (desenho por software). Servem só para comparar antes e depois.

| | `base-agua` | agora |
|---|---|---|
| Quadro na câmera `jogo`, noite, p50 (duas medições) | 477 e 472 ms | 549 e 549 ms |
| Quadro na câmera `lago`, noite, p50 (duas medições) | 394 e 389 ms | 414 e 430 ms |
| `stability:walk`, andando / parando | 16,2% / 14,1% | 15,8% / 15,2% |

Glifos que trocam com a câmera andando e o relógio parado (24 quadros, dia, noite e cajado, quatro câmeras): cenário
até 0,006%, detalhe até 0,16% e personagem até 0,02%. No personagem é uma célula que troca uma vez, na roupa de couro;
antes da rodada era zero.

O custo subiu cerca de 16% na câmera de jogo. A meta de 60 FPS em 1080p
na RX 6650 XT **continua sem medida**.

## O que ainda está ruim

- A cachoeira muda quase inteira a cada quadro, de propósito. Em vídeo muito comprimido, vira borrão.
- Na sombra, o paredão mostra campos grandes de `x` e `=`.
- De perfil, a lâmina é tão fina que vira só contorno.
- Os riscos do rio usam `*` e `#`, e perto do fogo o reflexo laranja passa por cima deles.
- O rosto tem três ou quatro linhas de altura: barba e cabelo se leem, a expressão não.

## Voltar atrás

`git switch --detach base-agua` mostra a versão anterior. Para desfazer uma parte, `git revert` no commit dela:
água, folhas, personagem com montante e exemplo estão em commits separados.
