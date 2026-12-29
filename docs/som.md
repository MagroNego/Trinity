# Som

O estado do som na versão 0.7.0. Voltar atrás: `git revert` do commit do som; os sons sintetizados continuam no código e tocam sozinhos se o arquivo faltar.

## O que se ouve num golpe

Cada golpe que entra soa em camadas (`hit` em `src/game/audio/sound.ts`):

1. **A lâmina no ar**, leve ou pesada.
2. **A matéria de quem apanhou.** Carne, placa, pelo, madeira, pedra, cristal, escama ou gelo. Quem é de quê está em `src/game/audio/layers.ts`.
3. **Um baque grave**, curto, feito na hora: 118 a 36 Hz nos pesados, 150 a 58 Hz nos leves.
4. **O estalo do crítico**, e um corte mais fundo pelas costas.
5. **A voz dele**, às vezes: no máximo uma a cada 0,42 s, para um giro no meio de oito não virar gritaria.

No golpe pesado a música cai para 60%, no crítico para 42%, e volta em meio segundo. Num giro que pega muita gente, só os três primeiros impactos dentro
de 50 ms soam; os outros só engrossariam o ruído. Abaixo de 28% da vida ouve-se o coração do herói, mais depressa quanto menos resta.

Cada som tem de uma a seis tomadas, nunca a mesma duas vezes seguidas, e a altura varia 6% para cima ou para baixo.

Os passos são gravados, sete tomadas de cada chão (`passo-folha`, `passo-relva`, `passo-pedra`, `passo-madeira`, `passo-neve`, `passo-agua`). No Bosque o chão é o que está
debaixo do pé (`Land.underfoot`): folha na mata, terra na estrada, pedra na calçada da vila, tábua nas pontes. Tocam abafados e uns 17 dB abaixo de um golpe.
O passo sai quando o pé bate, e não por metro andado: o animador mede nos clipes a hora em que o calcanhar ou a ponta chega ao chão, e avisa (`onStep`,
em `src/engine/animation/walk-animator.ts`).

## O Ashband

Os sons do anel são feitos na hora, em `src/game/audio/effects.ts`, menos o principal: o estalo é uma gravação de dedos de verdade, de domínio público (`assets/som/estalo.flac`). Tentar
fazê-lo na hora não convenceu: soava como batida em madeira. Um estalo tem quase toda a força entre 2 e 6 mil hertz, e são duas batidas coladas. A música some no mesmo instante (`still`, em `sound.ts`), e a explosão vem 0,14 s depois, para o estalo se ouvir inteiro.

## Música

| Onde | Faixa |
|---|---|
| Refúgio | jazz hip-hop morno, clarinete |
| Bosque | jazz hip-hop, trompete com surdina |
| Vila, Capela | lento, saxofone ao longe |
| Passo | gelado, flauta e vibrafone |
| Mina, Cisterna | jazz tenso, contrabaixo e clarone |
| Pomar | leve, harpa e flugelhorn |
| Torre e Praça da Lua | órgão e coro baixo |
| Luta com gente, com bichos | duas faixas rápidas, a 164 por minuto |
| Chefe, chefe em fúria | orquestra e coro |

A da luta entra em 0,35 s e fica 6 s depois que o último cai. Quem volta a uma faixa em menos de 90 s a encontra onde a deixou. Toda faixa dá a volta
num número inteiro de compassos.

## Trocar ou acrescentar um som

`assets/som/receita.json` diz, de cada som, que tomadas ele tem, onde cada uma começa (`de`) e acaba (`ate`) e quanto sobe (`db`); das músicas e dos
fundos, onde a volta recomeça (`a`), onde acaba (`b`) e quanto dura a mistura (`x`). Com os originais numa pasta, cada um chamado `<id>.mp3`:

    node tools/pack-sound.mjs <pasta>

gera `assets/som/trinity.som`. Precisa do ffmpeg. Os originais não estão no repositório, e o arquivo não se abre num tocador: a licença deixa usar os sons
no jogo, e não distribuí-los soltos (`assets/licenses/ElevenLabs-uso.txt`).

## Medido

- 170 trechos em 13,8 MB. Os sons curtos abrem todos no começo, fora do caminho do jogo; das músicas ficam abertas as três últimas.
- Emendas das 11 músicas: o que vem depois do fim do laço é igual ao começo dele, com atraso de zero amostras e semelhança de 0,98 a 1.
- Numa luta gravada do próprio jogo, os golpes ficam de 13 a 18 dB acima da música, sem uma amostra no teto e sem silêncio no meio.

## Limites

- Tudo foi escolhido e nivelado por medida, sem ninguém ouvir. Quem joga é quem diz o que soa mal.
- Os passos, a interface e parte dos brilhos de magia continuam sintetizados.
- Uma faixa por lugar: a torre inteira divide a mesma, e a Mina e a Cisterna também.

## A voz da Lua

São 168 falas gravadas, em inglês britânico, num arquivo próprio: `assets/som/voz.som`, de 2,3 MB. A legenda é a fala em português. Só ela tem voz; os outros só têm texto.

- **O texto e a gravação moram juntos.** Em `src/game/moon.ts` e `src/game/stories/`, depois da barra vem a fala em inglês, com o jeito de dizer entre colchetes. O nome da gravação sai desse texto (`voiceKey`, em
  `src/game/talk.ts`): mudou o texto, a gravação antiga já não vale, e o teste avisa.
- **A legenda anda com a voz.** A duração de cada gravação está no índice do arquivo, e a letra acaba um pouco antes dela.
- **Quando ela fala** é com `src/game/lantern.ts`. No meio da briga, só aviso curto. História espera a calma e, se for cortada, continua depois. Comentário de lugar perde a vez se ele já foi embora, e volta na próxima
  passada. Conversa à toa só andando, com 26 s de sossego e 95 s desde a última fala.
- **O som sai de dentro da lanterna**: menos grave, um brilho de vidro e um eco curto de metal (`wire`, em `src/game/audio/sound.ts`). Enquanto ela fala, a música baixa para 55%.
- Nas opções há o volume dela. No zero, fica só a legenda.

Para gravar de novo: `node tools/pack-voice.mjs <pasta dos originais>`, com um `cortes.json` que diz onde cada fala começa e acaba.
