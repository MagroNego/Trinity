# Cachoeira, rio, folhas e montante

Rodada depois de [cores, magia e personagem](cores-e-personagem.md). O ponto de partida é a tag `base-agua` (`b39d494`).

## Mudanças e porquê

| Pedido | O que mudou |
|---|---|
| Cachoeira como a do vídeo de referência, alta, com glifos saltando | Queda de 18 m entre dois patamares, com neve no topo. A água é um véu azulado que desce com milhares de traços brancos por cima. Pedras escuras saem dos lados, com crista branca e faíscas onde a água bate. No pé ela explode num leque branco, com névoa |
| Rio como o do segundo vídeo de referência | Água lisa, anil quase preta. Duas linhas finas de espuma azul-clara, com falhas, descem com a corrente, contornam as pedras e as ninfeias, e pegam um pouco da cor do fogo. No pé das pedras, um arco fino e uns pingos. Pouca pedrinha na margem |
| Sombra sem letra, junto com a textura ASCII | A letra aparece só onde a luz direta bate. Na sombra fica o tom, que passa aos poucos. Vale para pedra, paredão, alvenaria, cascalho e chão |
| Passagem do rio para a queda mais suave | O véu da queda começa ralo ainda em cima do rio, e as linhas de espuma se apagam dentro dele. No poço, a névoa cobre o encontro |
| Folhas caindo de leve quando se passa | `src/models/leaves.ts`: saem das copas perto de quem anda, balançam, pousam e somem. No rio, boiam e descem |
| Outra paleta para o personagem | Duas famílias: verde-cinza na capa e couro no resto. Aço, pele e lâmina são o que clareia |
| Mais detalhes no personagem | Casaco com saia aberta na frente, cota nas mangas, ombreiras de duas placas, braçadeiras, broche, cabelo até o ombro e barba |
| Usuário de montante | `src/models/greatsword.ts`: 1,6 m, guarda larga e ganchos de aparar. Vai no ombro direito ou nas costas |

O desenho do personagem é original, na linha de um patrulheiro de fantasia. Não copia personagem nem símbolo de
nenhuma obra. O montante é visual: não há ataque nem combate.

## Como funciona

- **Rio e lago são um contorno só.** `waterway()` calcula a distância até a margem numa grade e corta a malha na linha
  da água. Cada vértice leva o atributo `flow`: posição de margem a margem, posição rio abaixo, força e espuma.
- **"Rio abaixo" é tempo, não distância.** Onde a água corre mais, a linha estica em vez de ultrapassar a de trás.
- **A linha de espuma são centenas de glifos miúdos encostados** (`foamLines()` em `src/models/river.ts`). Cada um tem lugar fixo
  dentro da linha, então ela desce com as mesmas dobras e falhas. Quem chega ao fim volta ao começo na hora em que o de trás
  ocupa o lugar dele: não há emenda, e um teste confere isso.
- **Desviar da pedra é uma conta só:** cada ponto do caminho é empurrado para fora do raio dela, com força que cai depressa.
- **`shade`** (material): o passe de cena mede quanta luz direta chega em cada amostra e guarda no alfa da cor. Com pouca, o
  alvo de densidade cai até o espaço. Céu e luz de preenchimento não contam: eles são a cor da sombra.
- **`fill`** (material): o tom da célula enche o fundo dela. O tom é a mistura das quatro células vizinhas da mesma
  superfície, para passar aos poucos em vez de em quadrados. Só entram tintas já escolhidas, uma por célula, e nenhum pixel
  da cena 3D: o teste refaz a imagem inteira com essa conta e compara.
- **As pedras não têm mais traço em volta.** Quem dá a forma é a passagem do claro para o escuro.
- **Perto do fogo a água não muda de cor**, só a espuma. Antes havia manchas laranja e roxas à noite. O preço é que lampião e
  cristal não se refletem na água.
- **A água da queda são glifos soltos**, fora da grade (`LooseGlyphs`). É um desvio de propósito da regra de "tudo em grade", só para
  água, espuma, faísca e neve caindo: preso à grade, o movimento vira troca de letra no lugar. Chão, pedra, casa e personagem
  continuam na grade.
- **O véu não é filtro de brilho.** Ele tinge o fundo de cada célula com uma cor só, e não lê a imagem pronta.
- **As versões anteriores falharam** por copiar só os glifos, na queda, e por pintar a corrente como mancha macia, no rio. Na
  queda, quem dá massa é o véu. No rio, a água fica parada e escura, e quem se move é a linha.
- **A quantidade foi medida, não só olhada.** A primeira versão das linhas tinha três, grossas, e glifo claro cobria 13% da
  água. No quadro do vídeo cobre uns 5%. Agora são 3% a 5%, conforme o trecho (pixels claros e azulados, mesmo recorte).
- **O caminho é calculado uma vez** e depois só lido pela hora. A mesma hora dá sempre a mesma imagem. A gravidade é 5,2 em
  vez de 9,8, com velocidade máxima de 6,5 m/s, para o olho conseguir seguir.
- **A câmera abre perto do poço**, em um segundo. A tecla 9 mostra a cachoeira inteira.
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
| Quadro na câmera `jogo`, noite, p50 (duas medições alternadas) | 546 e 498 ms | 737 e 689 ms |
| Quadro na câmera `lago`, noite, p50 (idem) | 418 e 407 ms | 595 e 584 ms |
| `stability:walk`, andando / parando | 16,2% / 14,1% | 15,8% / 15,2% |

Glifos que trocam com a câmera andando e o relógio parado (24 quadros, dia e noite):

| Câmera | cenário | detalhe | personagem |
|---|---|---|---|
| `jogo` | 0% | 0,0043% | 0% |
| `cachoeira` | 0% | 0,0012% | fora do quadro |
| `lago` | 0,0026% (era 0,0058%) | 0,0092% (era 0,030%) | 0,0199% (era 0%) |

Os 0,0199% do personagem no lago são uma célula da bota, trocada uma vez. Em 90 quadros são quatro trocas, em quatro células
diferentes, e nenhuma volta atrás. Glifo solto não entra nessa conta, porque não tem célula.

`stability:walk` chegou a dar 61% nesta rodada. Era erro do medidor: o passe dos glifos soltos deixa a câmera alinhada a outra
grade, e o recorte tremia. O medidor agora realinha a câmera antes de ler.

O custo subiu cerca de 37% na câmera de jogo e 43% no lago. Os glifos soltos somam uns 44 ms disso no lago. A meta de 60 FPS em 1080p
na RX 6650 XT **continua sem medida**.

## O que ainda está ruim

- A cachoeira muda quase inteira a cada quadro, de propósito. Em vídeo muito comprimido, vira borrão.
- De longe, a neve do topo ainda mostra fileiras de `o` e `*`.
- Quando a câmera abre, todos os glifos trocam durante um segundo.
- De perfil, a lâmina é tão fina que vira só contorno.
- A margem do rio ainda é uma escada, de degraus pequenos.
- Na sombra das pedras, à noite, ainda sobram uns `~` e `=` soltos onde a tocha chega fraca.
- As linhas de espuma passam por cima do pé das taboas em vez de abrir em volta delas.
- No vídeo de referência o personagem se reflete na água. Aqui não há reflexo.
- Com a câmera aberta no poço, um pedaço de contorno de telhado ainda pode trocar quando ela anda.
- O rosto tem três ou quatro linhas de altura: barba e cabelo se leem, a expressão não.

## Voltar atrás

`git switch --detach base-agua` mostra a versão anterior. Para desfazer uma parte, `git revert` no commit dela:
água, folhas, personagem com montante e exemplo estão em commits separados.
