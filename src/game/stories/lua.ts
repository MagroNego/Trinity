/**
 * O fio principal: a abertura e as cenas entre ele e a Lua, do lago ao alto da torre. Aqui se diz com todas as letras quem é quem, o que aconteceu e o que
 * fazer agora: quem só lesse este arquivo tem de entender a história inteira. O que está por trás dela está em `docs/historia.md`.
 */
import type { Journey } from '../journey';
import { type Beat, script } from '../talk';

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
/** Já se sabe o que ela é de verdade. */
export const told = (j: Journey): boolean => j.heard.includes('cena:lua:fogueira');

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
      Lua: Você corta trigo há nove anos. É o mesmo movimento. | You've been cutting wheat for nine years. It's the same swing.`) },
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
  'lua:fogueira': { when: (j: Journey) => has('neve')(j) || j.heard.includes('cena:lua:berta-antes') || (has('bosque', 'chuva')(j) && j.heard.includes('cena:celeste:segredo')), beats: script(`
    Ele: Eu preciso te perguntar uma coisa.
    Lua: Eu já imaginava. | [quietly] I thought you might.
    Ele: O que você é, de verdade?
    ...
    Lua: Eu sou um lampião. Um lampião de rua. | [softly] I'm a street lamp. Just a street lamp.
    Lua: No topo da torre tem uma cidade. Eu iluminava uma esquina de lá, e as pessoas achavam o caminho de casa. | There's a city at the top of the tower. I lit one of its corners, so people could find their way home.
    Lua: Um dia, um homem me tirou do poste para enxergar a escada. Aqui embaixo já era dia, e ele me largou na grama. | One day a man took me off my post so he could see the stairs. When he got down here it was daytime, so he left me in the grass.
    Ele: E você quer voltar para casa.
    Lua: Quero. Só que eu não tenho pernas. | I do. But I haven't got any legs.
    ? Por que você não me disse isso no começo?
      Lua: No começo eu dizia para todo mundo. As pessoas riam e iam embora. | I used to tell everyone, at first. They laughed, and they walked away.
      Lua: Ninguém sobe dez andares para devolver um lampião. Então eu passei a dizer o que cada um queria ouvir. | Nobody climbs ten floors to give back a street lamp. So I started telling people what they wanted to hear.
    ? O que você me disse que era mentira?
      Lua: Quase nada. No topo eu solto a sua mão, isso é verdade. As terras melhoram, isso também é verdade. | Hardly anything. I will let go of your hand at the top. That's true. The lands do get better. That's true as well.
      Lua: Eu só não contei que a viagem era para mim. | I just never told you the journey was for me.
      Ele: E o que você prometeu para os outros?
      Lua: Para a Mirela, um ducado. Para o Tobias, perdão. Para o Bastião, a melhor espada do mundo. | A duchy, for Mirela. Forgiveness, for Tobias. The finest sword in the world, for Bastião.
      Lua: Eu não tinha nada disso para dar. | [ashamed] I didn't have any of it to give.
    > Eu te levo para casa.
      Lua: Mesmo sabendo? | Even now that you know?
      Ele: Agora que eu sei, eu entendo. Eu também só quero voltar para casa.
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
    Lua: Um lampião de rua. Eu só quero voltar para casa. | A street lamp. I only want to go home.
    ...
    Berta: Sete anos. Eu lutei sete anos por causa de um lampião.
    Berta: Leva ela embora, ceifeiro. E não larga no caminho, como todo mundo fez.`) },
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
  /** No alto. A cidade está vazia, e ele escolhe. `fim-poste` e `fim-volta` ficam guardados na jornada. */
  'lua:topo': { beats: script(`
    Lua: É aqui. Depois daquela porta fica a minha rua. | [excited] This is it. My street's just through that door.
    Lua: Vira à esquerda na padaria. É a segunda esquina. | Left at the bakery. It's the second corner.
    ...
    Ele: Está tudo apagado, Lua.
    ...
    Lua: Achei que iam ter deixado uma acesa. | [very quietly] I thought they'd have left one on.
    Ele: Não tem ninguém aqui. Faz tempo que foram embora.
    Lua: Eu contava os passos de cada um. Eu conhecia todo mundo pelo barulho do sapato. | I used to count their footsteps. I knew everyone by the sound of their shoes.
    ...
    Lua: Ali. Aquele poste é o meu. Ainda está de pé. | There. That post is mine. It's still standing.
    Lua: Pode abrir a mão. Eu já soltei. Eu disse que soltava. | [gently] You can open your hand. I've let go. I said I would.
    > Vou te colocar no seu poste.
      + fim-poste
      Lua: Uma rua acesa. Já é alguma coisa. | One street with a light on. That's something.
      Ele: Se alguém passar, vai achar o caminho.
      Lua: Esse era o meu trabalho. Obrigada por me trazer. | [moved] That was my job. Thank you for bringing me.
      Lua: Agora vai. Tem trigo para cortar. | [softly] Go on, then. There's wheat to cut.
    > Vem embora comigo.
      + fim-volta
      Lua: Para onde? | Where to?
      Ele: Para o Refúgio. Lá tem gente, e de noite é escuro.
      Lua: E o que eu ia iluminar? | And what would I light?
      Ele: A porta. Para quem chega.
      ...
      Lua: Eu quero ficar perto da panela da Firmina. | [moved] I'd like to be near Firmina's cooking pot.
      Ele: Está bem.`) },
} as const satisfies Record<string, { readonly when?: (j: Journey) => boolean; readonly beats: readonly Beat[] }>;
export type MoonScene = keyof typeof MOON_SCENES;

/** O fim, contado por ela como a abertura, conforme o que ele escolheu. Nos dois ela volta: é o que ela sempre faz, e é por isso que se continua jogando. */
export const ENDINGS: Readonly<Record<'fim-poste' | 'fim-volta', readonly Shot[]>> = {
  'fim-poste': [
    shot('trigal', `
      Lua: Ele desceu a torre, voltou para o moinho e cortou trigo até o fim do verão. | [storytelling] He went down the tower, back to the mill, and cut wheat until the end of summer.
      Lua: Depois veio um outono normal, desses que acabam. | [warm] Then came an ordinary autumn. The kind that ends.`),
    shot('torre', `
      Lua: Lá no alto, uma rua ficou acesa. E a escada também, como eu prometi. | [storytelling] High up there, one street stayed lit. And the stairs did too, as I promised.
      Lua: Mas era uma rua muito quieta. | [softly] But it was a very quiet street.`),
    shot('refugio', `
      Lua: Três dias depois, tinha uma lanterna acesa em cima da mesa da Firmina. | [amused] Three days later, there was a lantern burning on Firmina's table.
      Lua: O que foi? Eu senti falta da sopa. | [innocently] What? I missed the soup.`),
  ],
  'fim-volta': [
    shot('torre', `
      Lua: A gente desceu os dez andares e deixou cada um deles aceso, como eu prometi. | [storytelling] We came down all ten floors, and we left a light on every one of them, as I promised.`),
    shot('trigal', `
      Lua: Ele voltou a cortar trigo. Agora ele volta para casa antes de escurecer. | [warm] He went back to cutting wheat. These days, he gets home before dark.`),
    shot('refugio', `
      Lua: E eu fico na porta do Refúgio, acesa a noite inteira, para quem estiver chegando. | [warm] And I hang by the door of the Refuge, lit all night, for whoever's on their way.
      Lua: Foi assim que um lampião de rua achou outra rua. | [softly] And that's how a street lamp found another street.`),
  ],
};
