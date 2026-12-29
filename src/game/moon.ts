/**
 * O que a Lua diz pela lanterna enquanto ele anda. Cada conversa sai uma vez por jornada, e quem escolhe a hora é `lantern.ts`. Depois da barra vem a mesma
 * fala em inglês, como a atriz a grava: entre colchetes, o jeito de dizer. O tom está em `docs/historia.md`.
 */
import type { Journey } from './journey';
import { type Beat, script } from './talk';

/**
 * De que tipo é uma fala, porque é isso que diz quando ela cabe. `luta`: curta, no meio da briga, serve agora ou não serve. `historia`: espera a calma e, se
 * for cortada, continua depois. `lugar`: comenta onde ele está; se ele já foi embora, fica para a próxima. `toa`: só quando não acontece nada há um bom tempo.
 */
export type Kind = 'luta' | 'historia' | 'lugar' | 'toa';
interface Said { readonly kind: Kind; readonly beats: readonly Beat[]; readonly when?: (j: Journey) => boolean }
const say = (kind: Kind) => (text: string, when?: (j: Journey) => boolean): Said => ({ kind, beats: script(text), ...(when && { when }) });
const luta = say('luta'), historia = say('historia'), lugar = say('lugar'), toa = say('toa');
const carries = (n: number) => (j: Journey): boolean => j.gifts.length >= n, met = (j: Journey): boolean => j.heard.includes('cena:firmina');

export const MOON_SAYS = {
  // -------------------------------------------------------------------------------------------------------------------------------- o começo
  'mapa': lugar(`Lua: Abre o mapa. Eu já marquei o Refúgio para você. | Open the map. I've already marked the Refuge for you.`),
  'grupo': historia(`
    Lua: Cuidado. São os caídos: soldados que morreram aqui e não param de levantar. | [low] Careful. Those are the fallen. Soldiers who died here and keep getting back up.
    Ele: Por que eles levantam?
    Lua: Porque o tempo travou. Aqui nada termina, nem morrer. Mas a sua foice agora consegue terminar. | Because time is stuck. Nothing ends here, not even dying. But your scythe can end it now.`),
  'queda': historia(`Lua: Levanta. Enquanto eu estiver acesa, você não morre aqui. | [gently] Up you get. As long as I'm lit, you don't die here.`),
  'pouso': historia(`Lua: Descansa. O fogo cura as suas feridas, e eu fico de guarda. | [softly] Get some rest. The fire will heal you, and I'll keep watch.`),
  'fogueiras': historia(`
    Lua: Esta fogueira agora está acesa. De qualquer lugar, é só escolher ela no mapa, e eu trago você para cá. | This fire is lit now. Wherever you are, just pick it on the map and I'll bring you here.
    Ele: Como?
    Lua: Eu sou luz. Vou de um fogo para outro num instante, e levo você junto. | I'm light. I can go from one fire to another in an instant, and I'll take you with me.`),
  // -------------------------------------------------------------------------------------------------------------------------------- o Bosque
  'bosque': lugar(`
    Lua: Este é o Bosque. Uma família segurava o outono aqui, para a colheita não estragar. | This is the Wood. A family held on to autumn here, so the harvest wouldn't spoil.
    Lua: A última pessoa da família morreu faz vinte anos. Desde então, o outono não acaba. | The last of them died twenty years ago. Autumn hasn't ended since.
    Lua: A força dela ficou presa numa árvore, a única sem folhas. É essa árvore que a gente procura. | Her power got trapped in a tree, the only one with no leaves. That's the tree we're looking for.`),
  'marco:clareira': lugar(`
    Lua: Estes soldados vieram roubar a força do outono, e morreram nesta clareira. | These soldiers came to steal the power of autumn, and died in this clearing.
    Lua: Eles sempre levantam de novo. É um bom lugar para você treinar. | They always get back up. It's a good place for you to practise.`),
  'marco:pasto': lugar(`
    Lua: Os cervos trocam de chifre todo outono. | Deer drop their antlers every autumn and grow new ones.
    Lua: Como o outono não acaba, os chifres não param de crescer. | And since autumn never ends, the antlers never stop growing.`),
  'marco:barranca': lugar(`Lua: Estes ursos deviam dormir no inverno, e o inverno nunca chega. Estão acordados há vinte anos. | These bears should sleep through winter, but winter never comes. They've been awake for twenty years.`),
  'marco:coro': lugar(`
    Lua: Está ouvindo? São os druidas. Eles cantam para as árvores dormirem no fim do outono. | Can you hear that? Those are the druids. They sing the trees to sleep when autumn ends.
    Lua: Como o outono não acabava, cantaram vinte anos sem parar, e as árvores enlouqueceram. | But autumn never ended. They sang for twenty years without stopping, and it drove the trees mad.
    Lua: Derruba o druida primeiro. É ele que cura os outros. | Take the druid down first. He's the one healing the others.`),
  'marco:coracao': lugar(`
    Lua: Aqui as árvores criaram pernas e fugiram da música. | The trees here grew legs and ran away from the singing.
    Lua: São as criaturas mais fortes do Bosque. Se ficar difícil, a gente volta depois. | They're the strongest creatures in the Wood. If it gets too hard, we'll come back later.`),
  'marco:vigilia': lugar(`
    Lua: Trinta soldados juraram vigiar este cemitério até um sino tocar. O sino nunca tocou. | Thirty soldiers swore to guard this graveyard until a bell rang. The bell never rang.
    Ele: Como você sabe?
    Lua: Eu já estive aqui, com o Tobias. Pergunta para ele. Não sou eu que tenho que contar. | [quietly] I've been here before, with Tobias. Ask him. It isn't my story to tell.`),
  'marco:lago': lugar(`Lua: Este é o Lago da Queda. A gente acampou aqui. Se você se perder, volta para cá. | This is Fall Lake. It's where we camped. If you ever get lost, come back here.`),
  'marco:templo': lugar(`
    Lua: Neste templo a família rezava para a colheita nunca acabar. | The family used to pray in this temple for the harvest to never end.
    Lua: Tem um espantalho aí dentro que acha que ainda está de guarda. Ele é forte. | There's a scarecrow in there who thinks he's still on guard. He's strong.`),
  'marco:ponte-grande': lugar(`Lua: Esta ponte leva para o sul: o trigal, a mina e a estrada da vila. | This bridge goes south, to the wheat fields, the mine and the village road.`),
  'marco:ponte-caida': lugar(`
    Lua: Falta um pedaço desta ponte. Investe por cima do buraco. | There's a piece missing from this bridge. Dash across the gap.
    Lua: Foi aqui que a Firmina desistiu de me carregar. Você vai conhecer a Firmina no Refúgio. | [sniffs] This is where Firmina gave up carrying me. You'll meet her at the Refuge.`),
  'marco:ponte-torta': lugar(`Lua: Outra ponte quebrada. É só investir por cima do buraco. | Another broken bridge. Just dash across the gap.`),
  'marco:ponte-branca': lugar(`Lua: Do outro lado desta ponte começa a neve. | The snow starts on the other side of this bridge.`),
  'marco:vau-pedras': lugar(`Lua: O rio é raso aqui. Dá para atravessar andando. | The river's shallow here. You can walk across.`),
  'marco:moinho': lugar(`
    Lua: Era para este moinho que você vinha trabalhar, não era? | This is the mill you were coming to work for, isn't it?
    Ele: Era. Pagavam bem.
    Lua: Quando a gente terminar, você volta para cá. Eu prometo. | [gently] When we're done, you'll come back here. I promise.`),
  'marco:moinho-velho': lugar(`Lua: Este moinho já estava quebrado antes de o outono travar. | This mill was broken long before autumn got stuck.`),
  'moinho': lugar(`Lua: O moinho não gira porque não tem vento. O vento travou junto com o outono. | The mill won't turn because there's no wind. The wind got stuck along with autumn.`),
  'moinho-solto': lugar(`Lua: Olha, o moinho voltou a girar! O vento está de volta. Fomos nós que fizemos isso. | [delighted] Look, the mill is turning again! The wind is back. We did that.`),
  'marco:covil': lugar(`Lua: Estes lobos eram os cachorros do Refúgio. Fugiram para o mato e ficaram selvagens. | These wolves used to be the Refuge's dogs. They ran off into the woods and went wild.`),
  'marco:eira': lugar(`
    Lua: Estes homens foram pagos para fazer uma colheita. Ensacaram tudo, e a carroça nunca veio buscar. | These men were paid to bring in a harvest. They bagged it all, and the cart never came for it.
    Lua: Morreram esperando. Ainda estão esperando. | [softly] They died waiting. They're still waiting.`),
  'marco:arvore': lugar(`
    Lua: É ela! A única árvore sem folhas do Bosque. | [excited] There it is! The only tree in the Wood with no leaves.
    Lua: Chega perto e me levanta. Eu guardo a força do outono, e o outono acaba. | Go up to it and lift me. I'll take in the power of autumn, and autumn will end.`),
  // --------------------------------------------------------------------------------------------------------------------- mina, cisterna, pomar
  'marco:mina': lugar(`Lua: Esta é a Mina das Raízes. Os mineiros procuravam a árvore do outono cavando por baixo. | This is the Root Mine. The miners were digging underneath, looking for the autumn tree.`),
  'mina': lugar(`Lua: Segue as raízes. Elas apontam para a árvore que a gente procura. | Follow the roots. They point to the tree we're looking for.`),
  'mina-funda': lugar(`Lua: A raiz que fechava este caminho secou quando o outono acabou. Agora dá para descer. | The root blocking this way dried up when autumn ended. We can go down now.`),
  'raiz': historia(`
    Lua: As raízes vão todas para o mesmo lado: sul e oeste, depois do riacho. A árvore está lá. | The roots all run the same way, south and west, past the brook. That's where the tree is.
    Lua: Marquei no seu mapa. | I've marked it on your map.`),
  'parede': lugar(`Lua: Esta parede é falsa. Alguém escondeu alguma coisa aqui atrás. | This wall is fake. Someone hid something behind it.`),
  'ninho': luta(`Lua: As pedras no corpo dele são a armadura! Quebra as pedras primeiro! | [urgent] The stones on his body are his armour! Break the stones first!`),
  'marco:cisterna': lugar(`Lua: Esta é a Cisterna. Tem um riacho enterrado aí embaixo, que a família usava para regar a colheita. | This is the Cistern. There's a brook buried down there. The family used it to water the harvest.`),
  'cisterna': lugar(`Lua: A água está bloqueando o caminho. Procura uma roda: ela sobe e desce a água. | The water's blocking the way. Look for a wheel. It raises and lowers the water.`),
  'roda': lugar(`Lua: Com a água baixa abre um caminho. Com a água alta abre outro. Se travar, gira a roda de novo. | Low water opens one path. High water opens another. If you get stuck, turn the wheel again.`),
  'fundo': lugar(`Lua: Estes são os atlantes. Moravam no riacho, antes de alguém enterrar o riacho com eles dentro. | Those are the Atlanteans. They lived in the brook, until someone buried it with them inside.`),
  'mare': luta(`Lua: O da cabeça acesa atrasa os seus golpes. Derruba ele primeiro! | [urgent] The one with the glowing head slows your attacks. Take him down first!`),
  'ralo': lugar(`Lua: Aqui era a casa dos atlantes. Ninguém avisou que a casa ia ser enterrada. | This was the Atlanteans' home. Nobody told them it was going to be buried.`),
  'nascente': luta(`Lua: Cuidado! Tem alguma coisa muito grande nesta água! | [urgent] Look out! There's something very big in this water!`),
  'abafou': luta(`Lua: A água protege ele! Gira as comportas, uma de cada lado, para secar a bacia! | [urgent] The water's protecting him! Turn the sluices, one on each side, and drain the basin!`),
  'marco:pomar': lugar(`Lua: Este é o Pomar Suspenso. Quando a família morreu, a força dela puxou este chão para o céu. Sobe pela corda. | This is the Hanging Orchard. When the family died, their power pulled this ground into the sky. Climb the rope.`),
  'pomar': lugar(`Lua: Andando, você não cai da beira. Mas se investir para o vazio, cai. | You won't fall off the edge if you walk. But if you dash into thin air, you will.`),
  'despenca': historia(`Lua: Eu avisei. | [dry] I did say.`),
  'mirante': historia(`
    Lua: Daqui dá para ver a torre inteira. | You can see the whole tower from here.
    Ele: O topo está todo apagado.
    ...
    Lua: É longe. Deve ser por isso. | [quietly] It's far away. That must be why.
    Lua: Olha, marquei o resto da região no seu mapa. | [brisk] Look, I've marked the rest of the region on your map.`),
  'terracos': lugar(`Lua: Estes gigantes cuidavam do pomar. O chão subiu, eles subiram junto e nunca pararam de trabalhar. | These giants looked after the orchard. The ground went up, they went with it, and they never stopped working.`),
  'no': lugar(`Lua: A raiz se soltou e virou ponte. Dá para passar. | The root came loose and made a bridge. You can cross now.`),
  'copa': luta(`Lua: É o Pomareiro, o mais velho dos gigantes. Ninguém disse a ele que o trabalho acabou. | It's the Orchardman, the oldest of the giants. Nobody ever told him the work was done.`),
  'casca': luta(`Lua: Ele é de pedra! Espera a marreta dele prender no chão, e aí ataca! | [urgent] He's made of stone! Wait until his hammer gets stuck in the ground, then strike!`),
  'desaba': luta(`Lua: O chão está rachando! Sai daí! | [alarmed] The floor's cracking! Get off it!`),
  // ---------------------------------------------------------------------------------------------------------------------------------- a Vila
  'marco:ponte-vila': lugar(`Lua: Depois desta ponte começa a chuva. | The rain starts after this bridge.`),
  'marco:vila': lugar(`
    Lua: Esta é a Vila da Chuva. Uma mulher segurou a chuva no céu por quarenta anos, para não alagar a vila. | This is the Village of Rain. A woman held the rain up in the sky for forty years, so the village wouldn't flood.
    Lua: Quando ela morreu, a água toda começou a cair. Já são nove anos. | When she died, all that water started to fall. It's been nine years.
    Lua: A força dela está no único lugar seco daqui. Vamos achar. | Her power is in the only dry spot here. Let's find it.`),
  'marco:varzea': lugar(`Lua: Estes bichos tomam chuva há nove anos. Cuidado: os golpes deles molham o meu vidro, e eu fico mais fraca. | These animals have been in the rain for nine years. Careful: their blows wet my glass, and that makes me weaker.`),
  'marco:seco': lugar(`Lua: Olha o chão. Está seco! É aqui. Me levanta. | [excited] Look at the ground. It's dry! This is it. Lift me up.`),
  'poste': historia(`
    Ele: Tem um poste de luz caído aqui.
    ...
    Ele: Lua?
    Lua: Eu vi. | [very quietly] I saw it.
    Ele: O que foi?
    Lua: Nada. Limpa o meu vidro, por favor. | [quietly] Nothing. Clean my glass, would you? Please.`),
  // ------------------------------------------------------------------------------------------------------------------------ Montferraz
  'marco:cidade': lugar(`
    Lua: Esta é Montferraz. Aqui a família ainda está viva. | This is Montferraz. The family here is still alive.
    Ele: Então você não vai pegar a força dela.
    Lua: Não. De gente viva eu não pego nada. | No. I don't take anything from the living.`),
  'marco:ponte-ferro': lugar(`Lua: Olha quantos lampiões. Todos acesos. | [softly] Look at all those street lamps. Every one of them lit.`),
  'marco:brejo': lugar(`Lua: Esta água é morna. Ela sai da cidade, e os javalis adoraram. | This water's warm. It runs out from the city, and the boars simply love it.`),
  'marco:ferro': lugar(`Lua: Ninguém desligou estas máquinas. Elas ainda esperam o fim do trabalho. | [softly] Nobody ever switched these machines off. They're still waiting for the working day to end.`),
  'marco:linha': lugar(`Lua: As casas estão inteiras. Naquela ali, a mesa ainda está posta. | [softly] The houses are all still standing. There's a table laid in that one.`),
  'marco:praca': lugar(`Lua: Quatro postes. Se ele apagar algum, me encosta nele, que eu acendo de novo. | Four lamp posts. If he puts one out, hold me up to it and I'll light it again.`),
  'seara': lugar(`Lua: Alguém plantou, e ninguém voltou para ceifar. É o seu ofício. Antes que o vento feche! | [lively] Someone planted this and never came back to reap it. It's your trade. Quick, before the wind turns!`),
  'seara-pronta': lugar(`Lua: Você estava sorrindo. Não adianta negar, eu vi. | [warm, teasing] You were smiling just now. Don't deny it, I saw you.`),
  'poste-fugiu': lugar(`Lua: Este ainda tem uma chama. Ela fugiu de medo! Corre atrás dela! | [excited] This one's still got a flame. It got scared and ran! Go after it!`),
  'poste-aceso': lugar(`Lua: Pronto. Fica aí, e não foge mais. | [tender] There. Stay put, and no more running.`),
  'cerca': lugar(`Lua: Esta é a cerca deles. Pode passar. Eu estou acesa. | [low] This is their fence. Go on through. I'm lit.`),
  'obscuro': luta(`Lua: Eu conheço isso. É o que fica no lugar, quando alguém leva a luz embora. | [uneasy] I know what this is. It's what stays behind when someone takes the light away.`),
  'escuro': luta(`Lua: No escuro ele quase não sente! Acende um poste! | [urgent] He hardly feels it in the dark! Light a lamp!`),
  'marco:cerco': lugar(`Lua: Olha quantas malas. Estas pessoas só queriam sair. | [quietly] Look at all the suitcases. They only wanted to leave.`),
  // ---------------------------------------------------------------------------------------------------------------------------------- Amparo
  'marco:amparo': lugar(`Lua: Que lugar quieto. Ninguém aqui está com pressa. | [softly] What a quiet place. Nobody here is in a hurry.`),
  'marco:derrubada': lugar(`Lua: Tem alguma coisa batendo debaixo da terra. Devagar. | [uneasy] Something's beating under the ground. Slowly.`),
  'toco': luta(`Lua: A árvore ainda está viva aí dentro. É o escuro que não deixa ela terminar. | [low] The tree's still alive in there. It's the dark that won't let it finish.`),
  'toco:fim': historia(`
    Lua: Pronto. Agora você pode descansar. | [gently] There. You can rest now.
    ...
    Ele: Parou de bater.`),
  // --------------------------------------------------------------------------------------------------------------------------------- o Passo
  'marco:portao-sul': lugar(`Lua: Depois deste portão é só subida e neve. Mas tem uma mulher lavando roupa no meio do caminho. | After this gate it's all uphill, and snow. But there's a woman doing laundry right in our way.`),
  'passo': lugar(`
    Lua: Este é o Passo da Nevasca. Para atravessar, cada pessoa pagava com um pouco do calor do corpo. | This is Blizzard Pass. To cross it, people paid with a little of their body heat.
    Lua: A família que cobrava morreu, e o calor de todo mundo ficou preso aqui. | The family who collected it died, and everyone's warmth got trapped here.
    Lua: Tem um ponto só onde a neve derrete. A força está lá. | There's just one spot where the snow melts. That's where the power is.`),
  'marco:passo': lugar(`Lua: Uma cabana vazia, e com lenha. Dá para descansar aqui. | An empty hut, with firewood. We can rest here.`),
  'marco:branco': lugar(`Lua: Aqui é campo aberto, e os lobos brancos cercam. Não fica parado. | It's open ground, and the white wolves will surround you. Don't stand still.`),
  'marco:toca': lugar(`Lua: É aqui que os ursos brancos dormem. Eles são bem mais fortes que os do Bosque. | This is where the white bears sleep. They're much stronger than the ones in the Wood.`),
  'marco:degelo': lugar(`Lua: A neve derreteu aqui. Põe a mão no chão: está quente. É o calor de todo mundo que passou. | The snow's melted here. Put your hand on the ground. It's warm. That's the warmth of everyone who ever crossed.`),
  'marco:lago-gelado': lugar(`Lua: Era neste lago que se pagava para passar. O Cobrador ainda está aí, cobrando. | This lake is where people paid to cross. The Collector is still there, still collecting.`),
  'marco:escadaria': lugar(`
    Lua: Lá em cima mora a Valquíria. O nome dela de verdade é Berta, e ela me carregou antes de você. | The Valkyrie lives up there. Her real name is Berta, and she carried me before you did.
    Ele: E por que ela quer lutar com a gente?
    Lua: Porque eu menti para ela. | [small voice] Because I lied to her.`),
  // --------------------------------------------------------------------------------------------------------------------- o Refúgio e a torre
  'marco:refugio': lugar(`
    Lua: Chegamos. Este é o Refúgio. O sino toca sempre que chega alguém. | Here we are. This is the Refuge. The bell rings whenever someone arrives.
    Lua: Um aviso: o pessoal daqui me conhece. Se falarem mal de mim, escuta os dois lados. | [airily] A word of warning. The people here know me. If they say anything nasty, do hear both sides.`),
  'arena': lugar(`Lua: Você venceu! Agora este caminho fica aberto. | You won! This way is open now.`),
  'escada': luta(`
    Lua: Daqui para cima, ninguém fala a sua língua. Eu traduzo. | From here on up, nobody speaks your language. I'll translate.
    Ele: O que ele está dizendo?
    Lua: Nada de bom. Se prepara. | [too quickly] Nothing nice. Get ready.`),
  'puxa': luta(`Lua: Ele está puxando a minha luz! Corre! | [urgent] He's pulling at my light! Run!`),
  // ------------------------------------------------------------------------------------------------------------------------------------ à toa
  'toa:nome': toa(`
    Lua: Sabe por que eu me chamo Lua? | Do you know why I'm called Moon?
    Ele: Porque você brilha?
    Lua: Porque um dia me perguntaram o meu nome. Eu olhei para o céu e disse a primeira coisa que vi. | Because someone asked me my name once. I looked up at the sky and said the first thing I saw.`),
  'toa:esquina': toa(`
    Lua: Vira à esquerda na próxima árvore. | Turn left at the next tree.
    Ele: Eu não perguntei o caminho.
    Lua: Desculpa. É costume. | [caught out] Sorry. Force of habit.`),
  'toa:ronco': toa(`
    Ele: É verdade que eu ronco?
    Lua: É. Mas eu gosto. Quando você ronca, eu sei que não estou sozinha. | [softly] You do. But I like it. When you snore, I know I'm not alone.`),
  'toa:pano': toa(`
    Lua: Você tem um pano limpo? | Have you got a clean cloth?
    Ele: Para quê?
    Lua: Tem uma marca de dedo no meu vidro desde terça-feira. | There's been a thumbprint on my glass since Tuesday.
    Ele: É minha.
    Lua: Eu sei de quem é. | [icy] I know whose it is.`),
  'toa:andar': toa(`
    Lua: Como é andar? | [wistful] What's it like, walking?
    Ele: Cansa.
    Lua: Vocês não sabem a sorte que têm. | [sighs] Wasted on you lot.`),
  'toa:quantos': toa(`
    Ele: Quantas pessoas já te carregaram?
    Lua: Algumas. | A few.
    Ele: Quantas é algumas?
    Lua: Olha, um esquilo! | [brightly] Oh look, a squirrel.`, met),
  'toa:meses': toa(`
    Lua: Não acredita em tudo o que a Firmina fala. | Don't believe everything Firmina tells you.
    Ele: No que eu não devo acreditar?
    Lua: Nos onze meses. Foram dez. | [firmly] The eleven months. It was ten.`, met),
  'toa:medo': toa(`
    Ele: Você tem medo de alguma coisa?
    Lua: De vento. | Wind.
    ...
    Lua: E de gente que sai e apaga a luz. | [quietly] And people who leave and turn the light off.`, carries(1)),
  'toa:trigo': toa(`
    Lua: Por que você gosta de cortar trigo? | What's the appeal of cutting wheat?
    Ele: Porque no fim do dia dá para ver o que eu fiz.
    ...
    Lua: É uma boa resposta. | [grudging] That's a good answer.`, carries(1)),
  'toa:luzes': toa(`
    Lua: Quantas luzes dá para ver daqui, de noite? | How many lights can you see from here, at night?
    Ele: Umas seis.
    Lua: No lugar de onde eu vim eram mais de mil. | [softly] Where I come from, there were more than a thousand.`, carries(2)),
} as const satisfies Record<string, Said>;
export type MoonLine = keyof typeof MOON_SAYS;
export const isLine = (id: string): id is MoonLine => id in MOON_SAYS;
/** As conversas à toa, na ordem em que saem. */
export const IDLE = (Object.keys(MOON_SAYS) as MoonLine[]).filter((id) => MOON_SAYS[id].kind === 'toa');
