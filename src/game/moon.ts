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
  'comeco': historia(`
    Lua: Ah, que bom. Você tem pernas. | [curious] Oh, good. You've got legs.
    Ele: Tenho.
    Lua: É sério. É a única coisa que eu nunca consegui. | I'm quite serious. It's the one thing I've never managed.
    Ele: A lanterna falou.
    Lua: Falo desde ontem. Você é que ronca. | I've been talking since yesterday. [dry] You snore.
    Ele: Eu vou te deixar onde te achei.
    Lua: Pode tentar. Isso pega na mão. Só sai lá em cima, na torre. | [amused] You can try. It rather sticks to the hand. Only comes off up there, at the tower.
    Ele: Foi por isso que o trigo murchou?
    Lua: Foi. Me leva até lá, eu pego de volta, e você volta a cortar trigo. | Afraid so. Take me up, I'll have it back, and you go home to your wheat.
    Ele: Aquela ali?
    Lua: Aquilo é uma árvore. A torre fica a oeste. Tem um sino no caminho. | [patient] That's a tree. The tower is west. There's a bell on the way.`),
  'mapa': lugar(`Lua: Tem um mapa aí com você. Quem desenhou não fui eu, então não reclama comigo se estiver torto. | You've got a map there. I didn't draw it, so don't come to me if it's crooked.`),
  'grupo': historia(`
    Lua: Vieram roubar o dom e ficaram presos no último minuto. Não terminam de morrer. | They came to steal the gift, and got stuck in the last minute of it. They can't finish dying.
    Ele: E eu termino?
    Lua: Alguém tem que fazer o serviço. | [gently] Somebody has to do the job.`),
  'queda': historia(`Lua: Levanta. Eu não tenho como te carregar. | [gently] Up you get. I can't exactly carry you.`),
  'pouso': historia(`Lua: Senta. Eu fico acesa. | [softly] Sit down. I'll stay lit.`),
  'fogueiras': historia(`
    Lua: Dessa fogueira dá para ver a outra. Abre o mapa e escolhe, que eu te levo. | From this fire I can see the next one. Open your map and pick. I'll take you.
    Ele: Você vai de uma fogueira a outra?
    Lua: Luz anda depressa. Quem me atrasa é você. | Light travels fast. You're the one slowing me down.
    Ele: Então por que não vai sozinha até a torre?
    ...
    Lua: Lá em cima não tem fogueira acesa. | [quietly] There's no fire lit up there.`),
  // -------------------------------------------------------------------------------------------------------------------------------- o Bosque
  'bosque': lugar(`
    Lua: Repara: a folha cai o tempo todo, e a árvore nunca esvazia. | Look at that. The leaves never stop falling, and the trees never run out.
    Lua: Uma família segurava o outono aqui, para a colheita não se perder. Morreu a última, e o outono ficou. | A family used to hold the autumn here, so the harvest wouldn't spoil. The last of them died. The autumn stayed.
    Lua: Em algum lugar tem uma árvore pelada. Acha, que eu te digo o que fazer. | Somewhere there's one bare tree. Find it, and I'll tell you what to do.`),
  'marco:clareira': lugar(`
    Lua: Aqui ninguém termina de cair. | Nobody finishes falling here.
    Lua: Você derruba, e a terra põe de pé outra vez. | You knock them down, and the ground stands them up again.`),
  'marco:pasto': lugar(`
    Lua: Cervo larga a galhada todo outono, e cresce outra. | Deer drop their antlers every autumn, and grow new ones.
    Lua: Aqui o outono não acaba. Olha o tamanho. | The autumn here doesn't end. Look at the size of them.`),
  'marco:barranca': lugar(`Lua: Eles iam dormir no inverno. Ninguém avisou que o inverno não vem. | They were going to sleep when winter came. Nobody told them it isn't coming.`),
  'marco:coro': lugar(`
    Lua: Cantam para a mata dormir. Vinte anos de cantiga, e ela só acordou mais. | They're singing the wood to sleep. Twenty years of lullaby, and it's never been more awake.
    Lua: Repara em quem canta. O resto é lenha. | Mind the ones who sing. The rest is firewood.`),
  'marco:coracao': lugar(`
    Lua: Estas cansaram de esperar o coro acabar. Foram embora a pé. | These got tired of waiting for the choir to finish. They walked out.
    Lua: Se uma delas estiver parada, conta as pernas. | If one's standing still, count the legs.`),
  'marco:vigilia': lugar(`
    Lua: Juraram vigiar até o sino tocar. | They swore to keep watch until the bell rang.
    Lua: Eu já estive aqui. | [quietly] I've been here before.
    Ele: Quando?
    Lua: Fala baixo. | [low] Keep your voice down.`),
  'marco:lago': lugar(`Lua: Bonito. Não bebe. | Pretty. Don't drink it.`),
  'marco:templo': lugar(`Lua: Aqui rezavam para a colheita não acabar nunca. Funcionou. | They used to pray here that the harvest would never end. [dry] Well. It worked.`),
  'marco:ponte-grande': lugar(`Lua: Essa aguenta você. A de oeste não aguentou ninguém. | This one will hold you. The west one couldn't hold anybody.`),
  'marco:ponte-caida': lugar(`
    Lua: Foi bem aqui que a Firmina me largou. Eu sei até a tábua. | [sniffs] This is where Firmina put me down. I could show you the plank.
    Ele: A tábua caiu.
    Lua: Bem feito. | Serves it right.`),
  'marco:ponte-torta': lugar(`Lua: Mais uma que ninguém consertou. Quem conserta ponte num lugar parado? | Another one nobody mended. Who mends a bridge in a place that's stopped?`),
  'marco:ponte-branca': lugar(`Lua: Do lado de cá, outono. Do lado de lá, ninguém foi ver. | This side, autumn. That side, nobody's been to look.`),
  'marco:vau-pedras': lugar(`Lua: Dá para passar. Vai molhar a barra da capa, mas dá. | You can cross here. You'll wet your hem, but you can cross.`),
  'marco:moinho': lugar(`
    Lua: O trigo está maduro faz vinte anos. Ninguém consegue terminar de ceifar. | That wheat's been ripe for twenty years. No one can finish cutting it.
    Ele: Foi por esse trigo que eu vim.
    Lua: Eu sei. Desculpa. | [awkward] I know. Sorry.`),
  'marco:moinho-velho': lugar(`Lua: Esse aí já tinha parado antes de tudo parar. Ninguém percebeu a diferença. | That one had stopped before everything else did. No one noticed the difference.`),
  'moinho': lugar(`Lua: Sem vento, não gira. O vento parou junto com o resto. | No wind, no turning. The wind stopped with everything else.`),
  'moinho-solto': lugar(`Lua: Ouviu? Voltou a ranger. Vinte anos de farinha atrasada. | [pleased] Hear that? It's creaking again. Twenty years behind on the flour.`),
  'marco:covil': lugar(`Lua: Eles sentem o cheiro do Refúgio daqui, e não chegam mais perto. Alguns tinham nome. | They can smell the Refuge from here, and they won't come any closer. Some of them had names.`),
  'marco:eira': lugar(`Lua: Ceifaram, bateram, ensacaram. Ninguém veio buscar. Ainda estão em fila, que educação. | Reaped it, threshed it, bagged it. Nobody came to fetch it. They're still queueing. Such manners.`),
  'marco:arvore': lugar(`
    Lua: Olha ela. Pelada. | There she is. Bare.
    Lua: Foi embaixo dela que a última morreu, segurando tudo. | The last of them died right under it, holding on to everything.`),
  'dom:bosque': historia(`
    Lua: Pronto. Pesa menos do que parece, não pesa? | There. Lighter than it looks, isn't it?
    Lua: Isso dá para uns três andares. | [satisfied] That'll do about three floors.
    Ele: Dá o quê?
    Lua: Nada. Olha, as folhas estão terminando de cair. | [quickly] Nothing. Oh look, the leaves are finishing.`),
  // --------------------------------------------------------------------------------------------------------------------- mina, cisterna, pomar
  'marco:mina': lugar(`Lua: Cavaram três anos atrás do dom. Só acharam raiz. | Three years digging for the gift. All they found was root.`),
  'mina': lugar(`Lua: Escuro. Que sorte a sua, ter uma lanterna. | Dark. [smug] How lucky that you've got a lantern.`),
  'mina-funda': lugar(`Lua: Os outros viram uma raiz tapando o caminho e voltaram para casa. Ela secou. Dá para descer. | Everyone else saw a root in the way and went home. It's dried out now. We can go down.`),
  'raiz': historia(`
    Lua: Toda raiz daqui vai para o mesmo lado. Sul e oeste, do outro lado do riacho. | All the roots run the same way. South and west, past the brook.
    Lua: Marquei no teu mapa. De nada. | I've marked your map. You're welcome.`),
  'parede': lugar(`Lua: Alguém tapou isso de noite, com pressa. Olha a massa. | Someone walled that up at night, in a hurry. Look at the mortar.`),
  'ninho': luta(`Lua: Vai pelas pedras. São elas que seguram ele inteiro. | [urgent] Go for the stones. They're what's holding him together.`),
  'marco:cisterna': lugar(`Lua: Tem um riacho enterrado aí embaixo. Enterraram para a colheita nunca ter sede. | There's a brook buried under there. They buried it so the harvest would never go thirsty.`),
  'cisterna': lugar(`Lua: Escuta. A água ainda está esperando alguém mandar parar. | Listen. The water's still waiting for someone to tell it to stop.`),
  'roda': lugar(`Lua: Desce a água, abre um caminho. Sobe a água, abre outro. Quem fez isso não confiava em ninguém. | Water down, one way opens. Water up, another. Whoever built this didn't trust a soul.`),
  'fundo': lugar(`Lua: Tinha gente no fundo. Tem, aliás. | There were people at the bottom. [short pause] Are, in fact.`),
  'mare': luta(`Lua: O de cabeça acesa segura a maré. Ele primeiro. | [urgent] The one with the glowing head holds the tide. Him first.`),
  'ralo': lugar(`Lua: Eles moravam aqui. Ninguém perguntou nada antes de enterrar o riacho. | They lived down here. Nobody asked them before burying the brook.`),
  'nascente': luta(`Lua: É daqui que a água vem. E ela não vem sozinha. | This is where the water comes from. [low] And it doesn't come alone.`),
  'abafou': luta(`Lua: A água leva o golpe embora. As comportas, uma de cada lado. | [urgent] The water's taking the blow. The sluices! One on each side.`),
  'marco:pomar': lugar(`Lua: Olha para cima. Quando ela morreu, a força toda puxou para lá, e o pomar foi junto. | Look up. When she died, all that strength pulled upwards, and the orchard went with it.`),
  'pomar': lugar(`Lua: Andando você não cai. Saltando, aí é com você. | Walk, and you won't fall. Jump, and you're on your own.`),
  'despenca': historia(`Lua: Eu avisei. | [dry] I did say.`),
  'mirante': historia(`
    Lua: Dá para ver a torre daqui. | You can see the tower from here.
    Ele: Está tudo apagado lá em cima.
    ...
    Lua: É longe. Daqui não dá para saber. | [quietly] It's far. You can't really tell from here.
    Lua: Pus o resto no teu mapa. | [brisk] I've put the rest on your map.`),
  'terracos': lugar(`Lua: Eles plantaram isso. Quando o chão subiu, subiram junto. Ninguém largou o serviço. | They planted all this. When the ground went up, they went with it. Nobody downed tools.`),
  'no': lugar(`Lua: Era só bater? Vinte anos, e ninguém bateu. | That's all it took? Twenty years, and nobody thought to hit it.`),
  'copa': luta(`Lua: Ele não tem raiva. Só não parou. | He isn't angry. He just hasn't stopped.`),
  'casca': luta(`Lua: É pedra, o teu corte escorrega. Espera ele errar. | [urgent] It's stone, you'll slide right off. Wait for him to miss.`),
  'desaba': luta(`Lua: O chão. Olha o chão! | [alarmed] The floor. Mind the floor!`),
  // ---------------------------------------------------------------------------------------------------------------------------------- a Vila
  'marco:ponte-vila': lugar(`Lua: Quarenta anos de chuva. Já foram nove. Trouxe capa? | Forty years of rain. Nine down. Did you bring a coat?`),
  'marco:vila': lugar(`
    Lua: Uma mulher segurou a água do céu por quarenta anos. Aí soltou. | A woman held back the sky's water for forty years. Then she let go.
    Lua: Tem um lugar aqui que não molha. Acha logo, que vidro molhado me dá aflição. | There's one spot here that stays dry. Find it quickly, would you? I can't bear wet glass.`),
  'marco:varzea': lugar(`Lua: Nove anos molhados. Até o pelo desistiu de secar. | Nine years soaked. Even the fur's given up.`),
  'marco:seco': lugar(`Lua: Seco. Nem a poeira se mexeu. | Dry. Not even the dust has moved.`),
  'dom:chuva': historia(`
    Lua: Dois. | [pleased] Two.
    Lua: Agora ela pode terminar de cair. | It can finish falling now.
    ...
    Lua: Escuta. Nada. Que coisa boa. | [softly] Listen. Nothing. Isn't that lovely.`),
  // --------------------------------------------------------------------------------------------------------------------------------- o Passo
  'marco:portao-sul': lugar(`Lua: Daqui para a frente é subida, e neve. E aquela ali ainda está lavando. | It's uphill from here, and snow. And that one is still doing the washing.`),
  'passo': lugar(`
    Lua: Cobravam calor de quem passava. Um pouquinho de cada um. Quando o último morreu, foi tudo com ele. | They charged warmth to cross. Just a little from each. When the last one died, it all went with him.
    Lua: Tem um ponto em que a neve não pega. Acha. | There's one spot where the snow won't settle. Find it.`),
  'marco:passo': lugar(`Lua: Tem uma cabana. Tem lenha. Não tem ninguém. Usa. | There's a hut. There's firewood. There's nobody. Help yourself.`),
  'marco:branco': lugar(`Lua: Não olha para o chão. Olha para o que se mexe nele. | Don't look at the snow. Look at what's moving in it.`),
  'marco:toca': lugar(`Lua: Dormem um em cima do outro. O de baixo é sempre o maior. | They sleep in a pile. The bottom one's always the biggest.`),
  'marco:degelo': lugar(`Lua: Põe a mão. Está quente. É o calor de todo mundo. | Put your hand there. It's warm. That's everyone's.`),
  'marco:lago-gelado': lugar(`Lua: Era aqui que pagavam. O gelo é grosso porque foi muita gente. | This is where they paid. The ice is thick. There were a lot of them.`),
  'marco:escadaria': lugar(`
    Lua: Lá em cima tem uma pessoa que não gosta de mim. | There's someone up there who doesn't like me.
    Ele: O que você fez?
    Lua: Eu disse uma coisa bonita para ela. | [small voice] I told her something nice.`),
  'dom:neve': historia(`
    Lua: Três. | Three.
    Lua: Eu não achei que você fosse chegar no três. | I didn't think you'd get to three.
    Ele: Por quê?
    Lua: Porque ninguém chegou. | [softly] Because nobody has.`),
  // --------------------------------------------------------------------------------------------------------------------- o Refúgio e a torre
  'marco:refugio': lugar(`
    Lua: Escuta o sino. Toca quando alguém volta. Não toca muito. | Hear the bell? It rings when someone comes back. It doesn't ring much.
    Lua: Se alguém aí disser que me conhece, é engano. | [airily] If anyone in there says they know me, they're mistaken.`),
  'arena': lugar(`Lua: Pronto. Agora pode passar por aí quando quiser. | There. You can walk through whenever you like now.`),
  'escada': lugar(`
    Lua: Eles não falam a tua língua lá em cima. Eu traduzo. | They don't speak your language up there. I'll translate.
    Ele: E o que eles dizem?
    Lua: Que vão te matar. Mais ou menos. | [breezily] That they're going to kill you. Broadly.`),
  // ------------------------------------------------------------------------------------------------------------------------------------ à toa
  'toa:nome': toa(`
    Lua: Você não perguntou o meu nome. | You never asked my name.
    Ele: Qual é?
    Lua: Lua. | Moon.
    Ele: Igual àquela?
    Lua: Aquela me copiou. | [haughty] That one copied me.`),
  'toa:esquina': toa(`
    Lua: À esquerda na árvore torta. | Left at the crooked tree.
    Ele: Eu não perguntei.
    Lua: Força do hábito. | [caught out] Force of habit.`),
  'toa:ronco': toa(`
    Ele: Eu ronco mesmo?
    Lua: Ontem eu contei as horas por você. | I told the time by you last night.`),
  'toa:pano': toa(`
    Lua: Você tem um pano limpo? | Have you got a clean cloth?
    Ele: Para quê?
    Lua: Tem um dedo no meu vidro desde terça-feira. | There's been a thumbprint on my glass since Tuesday.
    Ele: É meu.
    Lua: Eu sei de quem é. | [icy] I know whose it is.`),
  'toa:andar': toa(`
    Lua: Como é andar? | [wistful] What's it like, walking?
    Ele: Cansa.
    Lua: Que desperdício, vocês. | [sighs] Wasted on you lot.`),
  'toa:quantos': toa(`
    Ele: Quantos já te carregaram?
    Lua: Alguns. | A few.
    Ele: Quantos é alguns?
    Lua: Olha, um esquilo. | [brightly] Oh look, a squirrel.`, met),
  'toa:meses': toa(`
    Lua: Não acredita em tudo o que a Firmina fala. | Don't believe everything Firmina tells you.
    Ele: No que eu não devo acreditar?
    Lua: Em onze meses. | [firmly] Eleven months.`, met),
  'toa:medo': toa(`
    Ele: Você tem medo de alguma coisa?
    Lua: De vento. | Wind.
    ...
    Lua: E de gente que sai e apaga a luz. | [quietly] And people who leave and turn the light off.`, carries(1)),
  'toa:trigo': toa(`
    Lua: Qual é a graça de cortar trigo? | What's the appeal of cutting wheat?
    Ele: No fim do dia dá para ver o que você fez.
    ...
    Lua: É uma boa resposta. | [grudging] That's a good answer.`, carries(1)),
  'toa:luzes': toa(`
    Lua: Quantas luzes dá para ver daqui, de noite? | How many lights can you see from here, at night?
    Ele: Umas seis.
    Lua: De onde eu vim eram mais de mil. | [softly] Where I come from, there were more than a thousand.`, carries(2)),
} as const satisfies Record<string, Said>;
export type MoonLine = keyof typeof MOON_SAYS;
export const isLine = (id: string): id is MoonLine => id in MOON_SAYS;
/** As conversas à toa, na ordem em que saem. */
export const IDLE = (Object.keys(MOON_SAYS) as MoonLine[]).filter((id) => MOON_SAYS[id].kind === 'toa');
