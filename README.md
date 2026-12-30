<h1 align="center">Trinity</h1>

<p align="center"><b>Um RPG de ação 3D em que tudo o que se vê é letra.</b><br>
Mundo aberto, combate de combo e uma lanterna que fala demais.</p>

<p align="center">
  <a href="https://github.com/MagroNego/Trinity/releases/latest"><img alt="Baixar para Windows" src="https://img.shields.io/badge/baixar-Windows-e8324a"></a>
  <a href="https://github.com/MagroNego/Trinity/releases"><img alt="Versão" src="https://img.shields.io/github/v/release/MagroNego/Trinity?label=vers%C3%A3o&color=7ea6ff"></a>
  <a href="https://github.com/MagroNego/Trinity/actions/workflows/testes.yml"><img alt="Testes" src="https://github.com/MagroNego/Trinity/actions/workflows/testes.yml/badge.svg"></a>
  <img alt="TypeScript e WebGL2" src="https://img.shields.io/badge/TypeScript-WebGL2-e8c874">
</p>

![Trinity](docs/img/capa.jpg)

Você corta trigo por diária. Pegou uma lanterna no chão porque estava escuro. Ela fala, está perdida, quer voltar para casa, e a casa dela fica no alto de
uma torre. Você só queria devolvê-la.

Cada quadro é um mundo 3D de verdade, com luz, sombra, água e chuva, desenhado célula por célula com os caracteres do teclado. Nenhum pixel da cena 3D
chega à tela: a engine olha a forma de cada pedaço da imagem e escolhe a letra que mais se parece com ele.

## Jogar

1. Baixe o `Trinity-Windows.zip` da [versão mais recente](https://github.com/MagroNego/Trinity/releases/latest).
2. Extraia a pasta inteira.
3. Abra `Trinity.exe`.

Não precisa instalar nada. O jogo está em desenvolvimento: dá para jogar a história inteira, da abertura aos dois finais, no alto da torre.

## O que tem

- **Uma terra só, sem telas de carregamento** entre o Refúgio, o Bosque, a Vila da Chuva, o Passo de neve, Montferraz e Crowford, com mapa, rotas e fogueiras para viajar.
- **Combate de combo:** nove skills de foice que se encadeiam, aparo na hora certa, golpe pelas costas, e inimigos que cercam e fintam.
- **Uma segunda arma,** o Ashband: um anel que domina cinzas, com oito skills de área e um estalo de dedos que explode tudo.
- **Três masmorras com fundo e chefe:** a mina do Dragão de Adamantita, a cisterna do Leviatã, que só se vence sem água, e o pomar suspenso do Pomareiro.
- **A Torre de Babel,** de dez andares, que se sobe por fora, com hordas, dez guardiões e cinco mestres de arma do seu tamanho.
- **A Lua,** a voz da lanterna, com 251 falas gravadas e legenda em português.
- **Uma cidade vitoriana viva,** com casas de tijolo, lampiões a gás, gente na rua e uma história só dela.
- **Uma cidade de magia na neve,** Crowford, onde a estrela dá a força e a carta de tarot diz o que fazer com ela.
- **Gente com assunto:** o Refúgio conversa, faz pedidos e lembra do que você respondeu.

| | |
|---|---|
| ![Luta no Bosque](docs/img/luta.jpg) | ![Vila da Chuva](docs/img/vila.jpg) |
| ![Refúgio](docs/img/refugio.jpg) | ![Passo de neve](docs/img/passo.jpg) |
| ![Avenida de Montferraz](docs/img/cidade.jpg) | ![Casa das Caldeiras](docs/img/caldeiras.jpg) |
| ![Rua das casas de signo, em Crowford](docs/img/crowford.jpg) | ![Casa Treze](docs/img/treze.jpg) |
| ![O estalo do Ashband](docs/img/ashband.jpg) | |

## Controles

As teclas se trocam em Opções, Controles. Os principais: **WASD** anda, o **mouse** mira, **botão esquerdo** ataca, **botão direito** apara, **Espaço** investe,
**T** fala, **M** abre o mapa.

<details>
<summary>Todas as teclas, no teclado e no controle</summary>

| No jogo | Teclado e mouse | Controle |
|---|---|---|
| Andar | WASD ou setas | Alavanca esquerda |
| Mirar | Mouse | Alavanca direita |
| Ceifa: cinco cortes, que devolvem um pouco de lua | Botão esquerdo ou J | X |
| Encalço: corre até o alvo e corta | Shift + botão esquerdo | RB + X |
| Colheita; no meio dela, o giro de volta | Q; botão direito | Y; LB |
| Caça às Bruxas | Shift + Q | RB + Y |
| Condensação | E | B |
| Chute Ruptor | F | RT |
| Preamar | Shift + F | RB + RT |
| Vazante: gira e derruba com uma rasteira | Shift + botão direito | RB + LB |
| Marca da Caçada | R | LT |
| Trocar entre a foice e o Ashband, fora de luta | X | RB + ↑ |
| Aparar, na hora em que o inimigo acende; segurado, guarda | Botão direito, V ou botão do meio | LB |
| Investida | Espaço | A |
| Corrida Lúmen, fora de luta | Shift segurado enquanto anda; depois de acesa, pode soltar | RB ou A segurado |
| Beber um frasco de luar | 1 ou C | Direcional ↑ |
| Bolsa: equipamento, poções e comidas, despojos, ferramentas e coleta, amuletos | I ou Tab | Exibir |
| Teclas rápidas da bolsa | 2 e 3 | RB + direcional |
| Pôr e tirar o capuz | H | RB + ↓ |
| Painel da lanterna: com quanto de lua ela bebe sozinha | L | Alavanca dir. |
| Falar, entrar numa porta, sentar para descansar | T ou Enter | X |
| Colher espólios com a lanterna | G | Direcional para baixo |
| Mapa | M | Apertar a alavanca esquerda |
| Diário: o que cada um pediu e onde fica | N | Pela pausa |
| Skills: o que cada uma faz e com que força está | K | Pela pausa |
| No mapa: pôr e tirar um ponto; mover; aproximar | Clique e botão direito; arrastar; roda | Direcional escolhe um lugar; LT e RT |
| No mapa: teleportar ou marcar; ir andando; limpar | Enter; F; X | A; X; Y |
| Aproximar ou afastar a câmera | Z e a roda do mouse | Direcional para os lados |
| Pausa, com a página de skills | Esc ou P | Menu |

As teclas se trocam em Opções, Controles. Quem ataca pelo teclado mira para onde anda.

Com o Ashband na mão, as mesmas teclas fazem outra coisa:

| Com o Ashband | Tecla da foice em que ela fica |
|---|---|
| Punhado de Cinzas: deixa cinza no chão | Encalço (Shift + botão esquerdo) |
| Brasas ao Alto: só com cinza no chão | Chute Ruptor (F) |
| Estalo: gira, estala os dedos e explode a cinza | Preamar (Shift + F) |
| Rajada de Cinzas: metralha, e guarda a frente | Vazante (Shift + botão direito) |
| Roda de Cinzas: puxa, cura e explode; de novo, explode antes | Condensação (E) |
| Flecha de Cinzas: recua; segurada, mira | Colheita (Q) |
| Esfera de Cinzas: uma bolinha que acompanha ele e atira junto | Caça às Bruxas (Shift + Q) |
| Salto em Brasa: salta, explode e volta | Marca da Caçada (R) |

</details>

## Por dentro

A engine, `glifo3d`, foi escrita do zero em TypeScript e WebGL2. O Three.js cuida da cena, dos modelos e da animação; a escolha das letras, a luz, a sombra,
a água, a chuva e a composição são dela. Ela funciona separada do jogo.

```sh
npm ci
npm run dev    # o jogo no navegador
npm test       # testes de unidade e de vídeo
```

- [Guia de desenvolvimento](docs/desenvolvimento.md): comandos, empacotamento e como a imagem nasce
- [Referência da API](docs/api.md) da engine
- [Desempenho](docs/desempenho.md): o que foi medido, e como
- [Registro de mudanças](CHANGELOG.md) e [o que falta para a 1.0](docs/caminho-1.0.md)

## In English

Trinity is a 3D action RPG drawn entirely with keyboard characters: an open world, combo combat and a lantern that talks too much. It runs on a custom
TypeScript + WebGL2 engine that picks, for every cell of the screen, the glyph whose shape best matches the 3D scene. The text is in Brazilian Portuguese;
the lantern speaks English. [Download for Windows](https://github.com/MagroNego/Trinity/releases/latest).

## Autor

Criado por [MagroNego](https://github.com/MagroNego). Modelos, fontes e sons de terceiros, com as licenças de cada um: [créditos](assets/CREDITOS.md).
