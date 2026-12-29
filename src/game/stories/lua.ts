/**
 * O fio principal: a abertura e as cenas entre ele e a Lua, do lago ao farol, onde o primeiro ato acaba. Aqui se diz com todas as letras quem é quem, o que aconteceu e o que
 * fazer agora: quem só lesse este arquivo tem de entender a história inteira. O que está por trás dela está em `docs/historia.md`.
 */
import type { Journey } from '../journey';
import { type Beat, script } from '../talk';
import { HEIR_SCENES } from './herdeiros';

/** Uma vista da abertura: a tomada que aparece (`film.ts`), e o que a Lua conta enquanto isso. */
export interface Shot { readonly at: 'trigal' | 'bosque' | 'vila' | 'passo' | 'torre' | 'volta' | 'estrada' | 'seca' | 'lanterna' | 'refugio'; readonly beats: readonly Beat[] }
const shot = (at: Shot['at'], text: string): Shot => ({ at, beats: script(text) });

/** A abertura: um minuto, contado por ela, antes de o jogo começar. */
export const OPENING: readonly Shot[] = [
  shot('trigal', `
    Lua: Esta é a história de um homem que cortava trigo. | [warm, storytelling] This is the story of a man who cut wheat for a living.`),
  shot('bosque', `
    Lua: Na terra dele, o outono não acaba. As folhas caem há vinte anos, e nunca param. | [storytelling] In his land, autumn never ends. The leaves have been falling for twenty years, and they never stop.`),
  shot('vila', `
    Lua: Na vila do sul, chove há nove anos. | [storytelling] In the village to the south, it has been raining for nine years.`),
  shot('passo', `
    Lua: E no alto da serra, o frio nunca vai embora. | [storytelling] And up in the mountains, the cold never leaves.
    Lua: Cada um desses lugares tinha uma família que cuidava do tempo. As famílias morreram, e o tempo travou. | [storytelling] Each of those places had a family who looked after the weather. The families died, and the weather got stuck.`),
  shot('torre', `
    Lua: E tem a torre. São dez andares. Quase ninguém que sobe volta. | [storytelling] And then there's the tower. Ten floors. Hardly anyone who climbs it comes back.`),
  shot('volta', `
    Lua: Mas o homem não queria saber de torre. Ele trabalhava, recebia no fim do dia e ia dormir. | [warm] But the man didn't care about towers. He worked, got paid at the end of the day, and went to sleep.`),
  shot('estrada', `
    Lua: Até que uma noite, voltando no escuro, ele achou uma lanterna acesa no meio da estrada. | [storytelling] Until one night, walking home in the dark, he found a lantern burning in the middle of the road.
    Lua: Estava escuro, então ele pegou. Qualquer um pegaria. | [gently] It was dark, so he picked it up. Anyone would have.`),
  shot('seca', `
    Lua: No dia seguinte, o trigo morria antes de ele cortar. E a lanterna não saía mais da mão dele. | [storytelling] The next day, the wheat died before he could cut it. And the lantern wouldn't come off his hand.`),
  shot('lanterna', `
    Lua: A lanterna, no caso, sou eu. | [amused] The lantern, by the way, is me.`),
];

const has = (...gifts: string[]) => (j: Journey): boolean => gifts.every((g) => j.gifts.includes(g));
/** A passagem do alto da torre para a cidade da Lua já se fechou: o primeiro ato acabou. */
export const sealed = (j: Journey): boolean => j.found.includes('passagem-selada');
/** Já se sabe o que ela é de verdade. */
export const told = (j: Journey): boolean => j.heard.includes('cena:lua:chama');

/** As cenas dela, pelo nome do que as provoca (`main.ts`). `when` diz se já cabem; cada uma acontece uma vez. */
export const MOON_SCENES = {
  'lua:comeco': { beats: script(`
    Lua: Bom dia! Dormiu bem? | [cheerful] Good morning! Sleep well?
    Ele: Quem está falando?
    Lua: Aqui embaixo. Na sua mão. | Down here. In your hand.
    Ele: A lanterna fala.
    Lua: Falo. Meu nome é Lua. E nem tenta me jogar no lago: eu já grudei. | It does. My name's Moon. And don't bother throwing me in the lake. I'm rather stuck to you.
    Ele: O que você fez comigo? Ontem o trigo virou pó na minha frente.
    Lua: A minha luz passou para a sua foice. Agora ela corta quase tudo. Só que o trigo não aguenta. | My light got into your scythe. It can cut nearly anything now. The trouble is, wheat can't take it.
    Ele: Eu vivo de cortar trigo.
    Lua: Eu sei. Por isso eu tenho uma proposta. | I know. That's why I've got an offer for you.
    Lua: Está vendo aquela torre, a oeste? Lá no topo eu solto a sua mão, e a foice volta ao normal. | See that tower, to the west? At the very top, I'll let go of your hand, and your scythe goes back to normal.
    Ele: Então é só subir.
    Lua: Quase. A escada é escura demais, e a minha luz sozinha não chega até o alto. | Almost. The stairs are far too dark, and my light can't make it to the top on its own.
    Lua: Antes, a gente precisa pegar três forças: a do outono, a da chuva e a do calor. | First, we need to collect three powers. Autumn, rain, and warmth.
    ? O que são essas forças?
      Lua: Cada família daqui cuidava de uma parte do tempo. Uma segurava o outono, outra a chuva, outra o calor. | Each family here looked after one part of the weather. One held autumn, one held the rain, one held the warmth.
      Lua: Quando a última pessoa da família morreu, a força ficou sem dono, e o lugar travou. | When the last of a family died, the power had no owner, and the whole place got stuck.
    ? O que acontece com as terras, se a gente pegar?
      Lua: Elas destravam. O outono acaba, a chuva para, a neve derrete. | They come unstuck. Autumn ends, the rain stops, the snow melts.
      Ele: Então é bom para todo mundo.
      Lua: É. Eu ganho luz, eles ganham a vida de volta, e você ganha o seu emprego. | It is. I get light, they get their lives back, and you get your job.
    ? Por que eu?
      Lua: Porque foi você que passou na estrada. | Because you're the one who came down the road.
      Ele: Só isso?
      Lua: Só. Se fosse outra pessoa, eu estaria falando com outra pessoa. | That's all. If it had been somebody else, I'd be talking to somebody else.
    > Está bem. Por onde a gente começa?
      Lua: Pelo Refúgio, no fim da estrada do oeste. As pessoas de lá conhecem estas terras. | At the Refuge, at the end of the west road. The people there know these lands.
      Lua: No caminho tem soldado. Eles já morreram, mas aqui nada termina. Vai ter que lutar. | There are soldiers along the way. They're already dead, but nothing ends here. You'll have to fight.
      Ele: Eu nunca lutei com ninguém.
      Lua: Você corta trigo há nove anos. É o mesmo movimento. | You've been cutting wheat for nine years. It's the same swing.
    Ele: Tem um espantalho ali na estrada. Vou treinar nele primeiro.`) },
  'lua:outono': { beats: script(`
    Lua: A gente conseguiu! Olha em volta: as últimas folhas estão caindo. | [delighted] We did it! Look around. The last leaves are coming down.
    Ele: O outono acabou?
    Lua: Acabou. O vento voltou, o moinho voltou a girar. Amanhã vai ser inverno, como devia. | It's over. The wind's back, the mill's turning. Tomorrow it'll be winter, as it should be.
    Ele: E você está mais forte.
    Lua: Estou. Com uma força destas, a gente sobe uns três andares da torre. Faltam duas. | I am. One of these will get us up about three floors of the tower. Two more to go.
    ? Qual é a próxima?
      Lua: A chuva. Na vila do sul chove há nove anos. A força está no único lugar que não molha. | The rain. It's been raining in the south village for nine years. The power is in the only spot that stays dry.
    ? Por que a torre gasta a sua luz?
      Lua: Porque a escada é comprida e não tem janela. Cada degrau come um pouco de mim. | Because the stairs are long, and there are no windows. Every step eats a little of me.
      Ele: Como óleo de lampião.
      Lua: Que comparação esquisita. De onde você tirou isso? | [caught out] What a peculiar comparison. Where did you get that?
    > Vamos embora daqui.
      Lua: Passa no Refúgio primeiro. Eles esperaram vinte anos por isto. Merecem saber. | Stop by the Refuge first. They've waited twenty years for this. They deserve to know.`) },
  'lua:chuva': { beats: script(`
    Lua: Escuta. | [softly] Listen.
    ...
    Ele: Parou de chover.
    Lua: Nove anos. Agora a vila vai secar, e as pessoas podem voltar para casa. | Nine years. The village can dry out now, and people can come home.
    Ele: Aquele poste caído, na praça. Você ficou quieta quando viu.
    Lua: Fiquei? | [too lightly] Did I?
    Ele: Ficou. Você nunca fica quieta.
    ...
    Lua: Outra hora a gente conversa sobre isso. Só falta uma força: a do calor, no alto da serra. | [quietly] We'll talk about it another time. There's only one power left. The warmth, up in the mountains.
    Lua: Antes, fala com o pessoal do Refúgio. A Mirela deve estar com saudade de falar mal de mim. | [brisk] Talk to the people at the Refuge first. I expect Mirela misses complaining about me.`) },
  /** A verdade, pedida numa fogueira. É o meio da história: depois dela, tudo o que se faz é por outro motivo. */
  'lua:chama': { when: (j: Journey) => has('neve')(j) || j.heard.includes('cena:lua:berta-antes') || (has('bosque', 'chuva')(j) && j.heard.includes('cena:celeste:segredo')), beats: script(`
    Ele: Eu preciso te perguntar uma coisa.
    Lua: Eu já imaginava. | [quietly] I thought you might.
    Ele: O que você é, de verdade?
    ...
    Lua: Eu sou uma chama. O último pedaço de uma chama. | [softly] I'm a flame. The last piece of one.
    Lua: No alto da torre tem uma cidade. Ela tinha um farol de fogo azul. | There's a city at the top of the tower. It had a lighthouse that burned blue.
    Lua: A luz do farol protegia todo mundo. No escuro, as pessoas viram obscuros. | Its light kept everyone safe. In the dark, people turn into those shadows.
    Ele: Os obscuros eram gente?
    Lua: Eu contava os passos de cada um. Eu conhecia todo mundo pelo barulho do sapato. | I used to count their footsteps. I knew everyone by the sound of their shoes.
    ...
    Ele: E quem apagou o farol?
    Lua: A ganância. Cortavam pedaços da chama para fazer lanternas, e depois máquinas. | [quietly] Greed. They cut pieces off the flame to make lanterns, and then machines.
    Lua: Aí quiseram uma energia que nunca acabasse. O farol explodiu, e tudo se apagou. | Then they wanted power that never ran out. The lighthouse blew up, and it all went dark.
    Ele: Quando foi isso?
    Lua: Há trinta anos. Eu estava numa lanterna, longe dali. Só sobrei eu. | Thirty years ago. I was in a lantern, far away. I'm all that's left.
    ? Por que você não me disse isso no começo?
      Lua: No começo eu dizia para todo mundo. As pessoas riam e iam embora. | I used to tell everyone, at first. They laughed, and they walked away.
      Ele: Aí você passou a dizer o que cada um queria ouvir.
      Lua: Para a Mirela, um ducado. Para o Tobias, perdão. Para o Bastião, a melhor espada do mundo. | A duchy, for Mirela. Forgiveness, for Tobias. The finest sword in the world, for Bastião.
      Lua: Eu não tinha nada disso para dar. | [ashamed] I didn't have any of it to give.
      Ele: E o que você disse para mim?
      Lua: Quase nada. No topo eu solto a sua mão, isso é verdade. As terras melhoram, isso também é verdade. | Hardly anything. I will let go of your hand at the top. That's true. The lands do get better. That's true as well.
      Lua: Eu só não contei que a viagem era para mim. | I just never told you the journey was for me.
    ? E se a gente acender o farol de novo?
      Lua: O escuro acaba. Ninguém mais se perde nele. | The dark ends. Nobody else gets lost in it.
      Ele: E quem já virou obscuro volta a ser gente?
      Lua: Eu não sei. Eu queria que sim. | [quietly] I don't know. I'd like to think so.
    > Então a gente vai acender esse farol.
      Lua: Mesmo sabendo? | Even now that you know?
      Ele: Agora que eu sei, não é mais só pelo meu trigo.
      ...
      Lua: Obrigada. Ninguém nunca tinha dito sim depois de ouvir a verdade. | [moved] Thank you. Nobody's ever said yes after hearing the truth.
    > Eu preciso pensar.
      Lua: Está bem. Eu espero. É o que eu faço de melhor. | [gently] All right. I'll wait. It's what I'm best at.
      Ele: Eu não disse que não.
      Lua: Eu sei. Eu ouvi. | [softly] I know. I heard.`) },
  /** Vencida a guerreira da escadaria, antes de ele saber: ela o manda perguntar. */
  'lua:berta-antes': { when: (j: Journey) => !told(j), beats: script(`
    Berta: Chega. Eu perdi.
    Ele: Por que você guarda esta escada?
    Berta: Para ninguém mais seguir essa lanterna. Ela mente.
    Berta: Ela me disse que eu era a escolhida. Que o mundo inteiro dependia de mim.
    Berta: Eu larguei tudo por causa disso. A minha casa, o meu nome, tudo.
    Ele: Para mim ela disse que estava escuro.
    Berta: Só isso?
    Ele: Só isso.
    ...
    Lua: Berta, me perdoa. Você queria tanto que fosse verdade, e eu deixei. | [ashamed] Berta, forgive me. You wanted it to be true so badly, and I let you.
    Berta: Então fala para ele o que você é.
    ...
    Lua: Aqui não. Numa fogueira, com calma. | [very quietly] Not here. By a fire, when it's quiet.
    Berta: Você ouviu, ceifeiro. Senta numa fogueira e pergunta. E não levanta sem a resposta.`) },
  /** A mesma luta, para quem já sabe. */
  'lua:berta': { when: told, beats: script(`
    Berta: Chega. Eu perdi.
    Ele: Por que você guarda esta escada?
    Berta: Para ninguém mais seguir essa lanterna. Ela mente.
    Berta: Ela me disse que eu era a escolhida. Que o mundo inteiro dependia de mim.
    Berta: Eu larguei tudo por causa disso. A minha casa, o meu nome, tudo.
    Ele: Para mim ela disse que estava escuro.
    Berta: Só isso?
    Ele: Só isso.
    ...
    Lua: Berta, me perdoa. Você queria tanto que fosse verdade, e eu deixei. | [ashamed] Berta, forgive me. You wanted it to be true so badly, and I let you.
    Berta: Então me responde uma coisa. O que você é?
    Ele: O último pedaço do farol que segurava o escuro. A gente vai acender ele de novo.
    ...
    Berta: Então foi isso. Eu passei sete anos barrando quem podia acabar com o escuro.
    Ele: Você não sabia.
    Berta: Agora eu sei. Leva ela, ceifeiro. E não larga no caminho, como todo mundo fez.`) },
  'lua:calor': { beats: script(`
    Lua: As três. A gente tem as três! | [amazed] All three. We've got all three!
    Ele: Está ficando quente.
    Lua: É o calor voltando para quem pagou. Olha a neve derretendo no caminho. | That's the warmth going back to the people who paid it. Look, the snow's melting on the path.
    Lua: Ninguém nunca chegou até aqui comigo. | [softly] Nobody's ever made it this far with me.
    Ele: Agora só falta a torre.
    Lua: Agora só falta a torre. Fala com o Tobias, no Refúgio. É ele que abre a porta. | Now there's only the tower left. Talk to Tobias, at the Refuge. He's the one who opens the door.`) },
  /** Vencido o Escriba, no quinto andar: ele entende uma palavra do que os guardiões dizem. */
  'lua:escriba': { beats: script(`
    Ele: Eu entendi uma palavra do que ele falou.
    Lua: Qual? | [nervous] Which one?
    Ele: Luz. Ele estava pedindo luz.
    ...
    Ele: Você disse que eles queriam me matar.
    Lua: Eles vivem no escuro há muito tempo. Eles querem a luz da escada de volta. | They've been living in the dark for a very long time. They want the light of the stairs back.
    Lua: A luz da escada sou eu. | [quietly] I'm the light of the stairs.
    ? Por que você não me contou?
      Lua: Porque eu fiquei com medo de você me entregar para eles. | Because I was afraid you'd hand me over to them.
      Lua: Seria o certo a fazer. E aí eu nunca mais ia ver a minha rua. | It would've been the right thing to do. And then I'd never see my street again.
    > A gente sobe, e depois resolve isso.
      Lua: Depois a gente deixa a escada acesa. Eu prometo. E desta vez é de verdade. | We'll leave the stairs lit, afterwards. I promise. And this time I mean it.`) },
  /** Vencido o último guardião. Do outro lado da porta está a cidade dela. */
  'lua:topo': { when: (j: Journey) => !sealed(j), beats: script(`
    Lua: É aqui. Depois daquela porta fica a minha rua. | [excited] This is it. My street's just through that door.
    Ele: E o farol?
    Lua: Também. É só encostar a minha chama nele. | It's there too. Just touch my flame to it.
    Ele: Então vamos.`) },
  /** A cidade da Lua, apagada. */
  'lua:cidade': { beats: script(`
    ...
    Ele: Está tudo apagado, Lua.
    ...
    Lua: Achei que iam ter deixado uma acesa. | [very quietly] I thought they'd have left one on.
    Ele: O farol é aquele, no fim da rua?`) },
  /** Diante do farol, antes da luta: quem fez a experiência ainda está aqui. */
  'lua:lazaro': { beats: script(`
    Ele: É só encostar a chama.
    Lázaro: Não encosta.
    Lua: Quem está aí? | [alarmed] Who's there?
    Lázaro: Meu nome é Lázaro. Eu era o cientista deste farol. A experiência que apagou ele foi minha.
    Ele: Então foi você.
    Lázaro: Fui eu. Eu estava do lado da chama quando ela explodiu. Um pedaço entrou no meu peito.
    Lázaro: Metade de mim virou obscuro naquela noite. A outra metade, a chama segura.
    Lua: Não pode ser. Eu achei que era a última. | [shaken] That can't be. I thought I was the last.
    Lázaro: Ela me deu o mesmo poder que você tem, ceifeiro. A diferença é que eu uso há trinta anos.
    ? Por que você não acende o farol?
      Lázaro: Porque o farol puxa de volta cada pedaço da chama. Ele ia tirar o meu.
      Lázaro: E sem ele eu viro obscuro por inteiro.
    ? Tem gente sofrendo lá embaixo por sua causa.
      Lázaro: Eu sei quantos são. Eu contava, no começo.
      Lázaro: Uma vez eu tentei dar luz para todo mundo. Olha em volta e me diz se eu devia tentar de novo.
    > Sai da frente do farol.
      Lázaro: Não. Vai embora enquanto dá para andar.
    > Eu não quero lutar com você.
      Lázaro: Então dá meia-volta. O farol fica apagado.`) },
  /** Depois do golpe que ninguém apara: ele não pode matar quem carrega a chama, e fecha a porta. */
  'lua:selo': { beats: script(`
    Lázaro: Fica no chão. Acabou.
    Lázaro: Enquanto ela estiver acesa, você não morre. Eu sei, porque comigo é igual.
    Lázaro: Então eu não vou te matar. Eu vou te jogar para fora e fechar a passagem.
    Lua: Lázaro, espera! Tem gente lá embaixo! | [desperate] Lázaro, wait! There are people down there!
    Lázaro: Sempre teve.`) },
  /** De volta ao Refúgio: o primeiro ato acabou, e o mundo continua. */
  'lua:depois': { beats: script(`
    Lua: Levanta. Enquanto eu estiver acesa, você não morre aqui. | [gently] Up you get. As long as I'm lit, you don't die here.
    Ele: Ele me derrubou com um golpe só.
    Lua: Com uma luz igual à minha. Eu não sou a última. | [quietly] With a light like mine. I'm not the last one.
    Ele: E a passagem do topo?
    Lua: Fechada. Por ali a gente não entra mais. | Sealed. We won't get in that way again.
    Ele: Então a gente acha outro caminho. E eu fico mais forte até lá.
    Lua: Você ainda quer ir? | [surprised] You still want to go?
    Ele: Agora mais do que antes.`) },
  ...HEIR_SCENES,
} as const satisfies Record<string, { readonly when?: (j: Journey) => boolean; readonly beats: readonly Beat[] }>;
export type MoonScene = keyof typeof MOON_SCENES;

/** O fim do primeiro ato, contado por ela como a abertura: ele é jogado para fora, e a passagem do alto da torre se fecha. */
export const SEALED: readonly Shot[] = [
  shot('torre', `
    Lua: Ele jogou a gente escada abaixo, e fechou a passagem do topo da torre. | [sadly] He threw us down the stairs, and sealed the way at the top of the tower.`),
];
