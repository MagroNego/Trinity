# Etapa 4 — API documentada e exemplo jogável

## Implementado

- **Referência da API** em [api.md](api.md): instalação, um jogo inteiro em um arquivo, e tudo que sai de
  `'glifo3d'`, com padrões, limites e o que fazer em cada erro.
- **Exemplo jogável** em `examples/minimo`: um personagem anda por uma clareira à noite, com uma tocha na mão. Só
  movimento. São 130 linhas, contando a montagem da cena.
- **Pacote para outro projeto.** `npm pack` leva só a engine, a referência e a licença da fonte: 106 KB, contra
  1,3 MB antes.
- **Páginas em um arquivo só:** `npm run example:single` e `npm run demo:single`.
- **Três pontos fracos do refino corrigidos:** terra perto do fogo, lado da casa e pinheiros. Veja
  [refino-visual.md](refino-visual.md#pontos-fracos-da-entrega-corrigidos-depois).

## Mudou na API

- O **Three.js agora é do jogo** (`peerDependencies`). Com uma cópia dentro da engine e outra no jogo, os
  objetos de uma podem falhar na outra.
- `MAX_CONTACT` e o tipo `PatternKind` passaram a ser exportados. Nada foi removido nem trocou de nome.
- `WalkAnimator.reset()` também volta ao começo os clipes de `addOverlay`.

## Decisões e porquê

- **A documentação é testada.** `tests/unit/docs.test.ts` compara a referência com o código: todo campo e método
  público precisa estar nela, padrões e limites têm de bater, e todos os trechos têm de compilar. Ela não
  envelhece em silêncio.
- **O exemplo é jogado pelo teste.** `tests/gpu/example.test.ts` abre a página, aperta as teclas e confere para onde
  o personagem foi. O relógio da página fica parado e só anda quando o teste manda, então o resultado não depende da
  velocidade da máquina.
- **O exemplo só importa de `'glifo3d'`** o que é da engine. Árvores, lampiões e roupa vêm de `src/models`, que são
  modelos da demo e não fazem parte da API nem do pacote.
- **O pacote traz TypeScript.** Quem usa Vite não precisa de um passo de compilação a mais. Um projeto sem Vite
  precisaria de um; isso não foi feito.

## Corrigido no caminho

As imagens das câmeras fixas dependiam do que a página tinha desenhado antes: à noite, parte dos caracteres vinha da
captura de dia, e o braço da tocha começava em outro ponto. Agora toda captura parte do zero, e a mesma câmera dá a
mesma imagem em qualquer ordem.

## Medido

Sem GPU (SwiftShader), em 1080p. Serve só para comparar antes e depois. Tempo por quadro, média de duas rodadas
alternadas (p50 de 6 quadros em cada), entre a entrega do refino e esta:

| Câmera | Dia, antes | Dia, agora | Noite, antes | Noite, agora |
|---|---|---|---|---|
| perto | 297 ms | 293 ms | 416 ms | 419 ms |
| jogo | 331 ms | 335 ms | 489 ms | 485 ms |
| construcao | 342 ms | 346 ms | 495 ms | 491 ms |
| ampla | 327 ms | 333 ms | 453 ms | 464 ms |

A maior diferença é de 2,2%, menor que a variação entre rodadas. As correções visuais não custaram tempo.

Troca de caractere com a câmera andando e o relógio parado, em 12 quadros, dia e noite: zero nas três grades, em
`jogo`, `construcao` e `ampla`. Em `perto`, zero no cenário, 0,37% na grade de detalhes (o mesmo capim fino de antes) e
até 0,013% no personagem.

## Limitações

- O exemplo não tem colisão. O personagem é mantido dentro de um círculo sem obstáculos.
- Duas teclas na diagonal da tela andam ao longo dos eixos do mundo, porque a câmera é isométrica.
- A engine só foi testada no Chromium. Firefox e Safari não foram testados.
- A API está na versão 0.1.0: ainda pode mudar, mas agora o teste obriga a referência a mudar junto.
- Os limites da engine estão em [api.md](api.md#limites).
- **60 FPS em 1080p na RX 6650 XT: não medido.** O ambiente de desenvolvimento não tem placa de vídeo.

## Planejado, ainda não existe

Nada. Esta era a última etapa do plano original.
