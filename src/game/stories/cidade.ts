/**
 * As conversas da Cidade do Vapor. É uma história à parte, que não depende da torre nem ela dele: aqui a família ainda está viva, e o problema não é uma força
 * presa, é uma pessoa cansada. O enredo inteiro, com o que cada um esconde, está em `docs/historia.md`. Aqui fica o primeiro ato: ele chega, conhece quatro
 * pessoas e descobre que alguma coisa não vai bem.
 */
import type { NeighborId } from '../folk';
import type { Journey } from '../journey';
import { type Scene, script } from '../talk';

const closed = (...pages: string[]) => (j: Journey): boolean => pages.every((p) => j.diary.done.includes(p)), open = (page: string) => (j: Journey): boolean => j.diary.open.includes(page), knows = (scene: string) => (j: Journey): boolean => j.heard.includes(`cena:${scene}`);
const tale = (id: string, who: NeighborId, when: ((j: Journey) => boolean) | null, text: string): Scene => ({ id, who, ...(when && { when }), beats: script(text) });
const asked = (page: string, who: NeighborId, ask: string, give: string): Scene[] => [{ id: `${page}:pede`, who, opens: page, beats: script(ask) }, { id: `${page}:recebe`, who, closes: page, beats: script(give) }];

export const CITY_SCENES: readonly Scene[] = [
  // ------------------------------------------------------------------------------------------------------------------------------- Zulmira
  tale('zulmira', 'zulmira', null, `
    Zulmira: Jornal! Olha o jornal de hoje! Vai levar... Espera. Eu não conheço você.
    Ele: Eu acabei de chegar. Vim pela estrada do oeste.
    Zulmira: Ninguém chega por aquela estrada há trinta anos. Tem um cerco lá fora.
    Ele: Eu passei por ele.
    Zulmira: Passou? Isso é primeira página!
    Zulmira: Eu sou a Zulmira. Escrevo o jornal, imprimo o jornal e vendo o jornal.
    ? Que lugar é este?
      Zulmira: A Cidade do Vapor. Aqui tudo funciona com água fervendo: as máquinas, os fogões, o relógio da torre.
      Zulmira: Quem ferve a água é a dona Ofélia Ferraz, com a mão. É a força da família dela.
      Ele: Então essa família ainda está viva.
      Zulmira: Vivíssima. Por isso a cidade está de pé.
    ? Que cerco é esse?
      Zulmira: Um exército. Vieram roubar a força da dona Ofélia, há trinta anos, e morreram do lado de fora.
      Zulmira: Só que lá fora ninguém termina de morrer. Então eles continuam cercando.
      Zulmira: Ninguém entra e ninguém sai. A gente se acostumou.
    > Eu não quero sair no jornal.
      Zulmira: Tarde demais. Eu já escolhi o título.
    > Pode escrever que eu só estou de passagem.
      Zulmira: "Homem com foice diz que só está de passagem." Vai vender muito.
    Zulmira: Fala com o Quim, que acende os lampiões, e com a Dalva, que conserta as máquinas. Eles vão querer te conhecer.`),
  // A irmã de Mirela: as duas ficaram uma de cada lado do cerco.
  tale('zulmira:carta', 'zulmira', open('carta'), `
    Ele: Eu trouxe uma carta para você. É da Mirela, do Refúgio.
    ...
    Zulmira: A Mirela está viva?
    Ele: Está. Vende amuleto e reclama do preço de tudo.
    Zulmira: Então é ela mesmo.
    Zulmira: Nós somos irmãs. Ela saiu para uma feira, e naquela semana o cerco fechou.
    > Quer mandar um recado?
      Zulmira: Diz que eu casei, que fiquei viúva e que o jornal vai bem. Nessa ordem.
    > Você podia ir até lá. A estrada está mais livre.
      Zulmira: Um dia eu vou. Hoje eu vou ler esta carta umas dez vezes.
    Zulmira: Obrigada. De verdade.`),
  // ---------------------------------------------------------------------------------------------------------------------------------- Quim
  tale('quim', 'quim', null, `
    Quim: Boa noite. Dá licença, que eu preciso acender este aqui.
    ...
    Quim: Pronto. Agora só faltam trinta.
    Ele: Você acende todos sozinho?
    Quim: Todos. Toda noite, há quarenta anos. Eu sou o Quim.
    Quim: Que lanterna bonita. Posso olhar de perto?
    Quim: Engraçado. Este encaixe de baixo é de poste.
    Lua: Não é, não. | [too quickly] No, it isn't.
    Quim: Ela fala!
    ? Você já viu uma igual?
      Quim: Igual, não. O vidro é muito mais velho que os meus. Mas quem fez entendia do serviço.
      Lua: Você ouviu? Entendia do serviço. | [pleased] Did you hear that? They knew their trade.
    ? Por que acender, se ninguém chega de fora?
      Quim: Por causa de quem está dentro. Tem gente que sai tarde do trabalho.
    > Boa sorte com os trinta.
      Quim: Obrigado. Se passar por um apagado, me avisa.`),
  ...asked('lampioes', 'quim', `
    Quim: A estrada do oeste tem nove lampiões. Faz trinta anos que eu não consigo acender nenhum.
    Ele: Por causa do cerco?
    Quim: É. Eu chego com esta vara, e eles pensam que é uma lança.
    Quim: Você derruba quinze para mim? O acampamento fica ao norte da estrada. É só para dar tempo de eu ir e voltar.
    > Não é melhor deixar a estrada no escuro?
      Quim: E se alguém estiver vindo? Você veio.
    > Eu vou. Deixa o óleo pronto.
      Quim: Está pronto faz trinta anos.`, `
    Ele: Derrubei os quinze. Dá para passar.
    Quim: Eu vi. Fui lá e acendi os nove, um por um.
    Quim: Eu nem lembrava que aquela estrada fazia uma curva.
    > Ficou bonita.
      Quim: Ficou. Hoje eu volto para casa pelo caminho mais comprido.
    > E se eles levantarem de novo?
      Quim: Aí eu já sei quem chamar.
    Quim: Toma. É o que eu guardei esse tempo todo para comprar óleo. Já não preciso.`),
  // Depois que ele sabe o que ela é, o acendedor também descobre.
  tale('quim:poste', 'quim', (j) => knows('lua:fogueira')(j) && closed('lampioes')(j), `
    Quim: Eu fiquei pensando na sua lanterna. Ela é de poste, não é?
    ...
    Lua: Sou. | [quietly] I am.
    Quim: De que rua?
    Lua: De uma esquina. Eu não lembro o nome da rua. Eu lembro de quem passava. | [softly] From a corner. I don't remember the name of the street. I remember who used to walk by.
    Quim: Comigo é igual. Eu não sei o nome das ruas daqui. Sei quem chega tarde.
    Quim: Na ponte tem um poste vazio. Se um dia você quiser ficar, eu acendo toda noite.
    ...
    Lua: Obrigada, Quim. Ninguém nunca me ofereceu um poste. | [moved] Thank you, Quim. Nobody's ever offered me a post.`),
  // --------------------------------------------------------------------------------------------------------------------------------- Dalva
  tale('dalva', 'dalva', null, `
    Dalva: Não encosta nesse cano. Está fervendo.
    Ele: Desculpa. Boa noite.
    Dalva: Boa noite. Eu sou a Dalva. Conserto as máquinas da cidade. Todas.
    ? Para que servem esses canos?
      Dalva: Levam o vapor. Ele sai da Casa das Caldeiras, aquele prédio com o relógio, e faz tudo funcionar.
      Dalva: Se o vapor para, para tudo. O hospital também.
    ? É verdade que uma pessoa ferve tudo com a mão?
      Dalva: É. São oito caldeiras. Quatro vezes por dia, a dona Ofélia encosta a mão em cada uma.
      Dalva: Ela tem setenta e um anos. Faz isso desde os dezenove, e nunca tirou um dia de folga.
    > E se ela ficar doente?
      ...
      Dalva: Você é a primeira pessoa que me pergunta isso em voz alta.
    > Ela deve estar cansada.
      Dalva: Deve. Mas aqui ninguém fala disso.
    Dalva: Passa aqui depois. Talvez eu precise de alguém que entre e saia da cidade.`),
  ...asked('caldeira', 'dalva', `
    Dalva: Preciso de ferro grosso. Aqui dentro acabou, e com o cerco não chega mais.
    Dalva: Os soldados grandes usam umas placas que servem. Traz cinco para mim, mesmo rachadas.
    Ele: É para consertar uma caldeira?
    Dalva: É para construir uma.
    Ele: Mas a cidade já tem oito.
    Dalva: Esta vai ser diferente. E não conta para o Caetano.
    > Quem é o Caetano?
      Dalva: O sobrinho da dona Ofélia. Fica na porta da casa, de cartola. É ele quem manda.
    > Eu não gosto de segredo.
      Dalva: Nem eu. Traz as placas, e eu te conto.`, `
    Ele: Aqui estão as cinco placas. Agora me conta.
    Dalva: Esta caldeira funciona com carvão. Não precisa da mão de ninguém.
    Ele: Então a dona Ofélia poderia parar.
    Dalva: Poderia dormir uma noite inteira. Há dois anos a água demora mais para ferver, e só eu e o Caetano sabemos.
    ...
    > Por que ele não conta para a cidade?
      Dalva: Tem medo. Se souberem lá fora que ela está fraca, vem outro exército. Um vivo.
    > E ela, o que acha?
      Dalva: Eu não sei. Ninguém perguntou para ela.
    Dalva: Ainda falta muito para ficar pronta. Quando ficar, eu te chamo.`),
  // ------------------------------------------------------------------------------------------------------------------------------- Caetano
  tale('caetano', 'caetano', null, `
    Caetano: Boa noite. Caetano Ferraz. Eu respondo por esta casa.
    Caetano: E sei quem o senhor é. Uma terra atrás da outra, o senhor leva as forças embora.
    Ele: Só de onde não sobrou ninguém da família.
    Caetano: Aqui sobrou. A dona Ofélia é minha tia, e está muito bem de saúde.
    ? Eu posso falar com ela?
      Caetano: Não pode. Ela está trabalhando.
    ? O que acontece com a força se ela morrer?
      Caetano: Passa na mesma hora para outra pessoa da família. Pode ser eu. Pode ser uma criança.
      Caetano: É por isso que cercaram a cidade. Queriam estar perto nesse dia.
    > Eu não vim levar nada.
      Caetano: Espero que não. Aproveite a cidade, e faça uma boa viagem.
    > A sua tia sabe que o senhor responde por ela?
      ...
      Caetano: Boa noite.`),
  tale('caetano:desconfia', 'caetano', closed('caldeira'), `
    Caetano: A Dalva anda comprando carvão. O senhor sabe alguma coisa sobre isso?
    > Não sei de nada.
      Caetano: O senhor mente mal. Eu também mentia mal, no começo.
    > Pergunta para ela.
      Caetano: Eu perguntei. Ela disse que é para o fogão.
    Caetano: Eu não sou o vilão desta história. Eu só não posso errar.
    Caetano: Se eu errar, tem uma cidade inteira do lado errado do muro.`),
];

type Chat = readonly { readonly when?: (j: Journey) => boolean; readonly beats: ReturnType<typeof script> }[];
const chat = (text: string, when?: (j: Journey) => boolean): Chat[number] => ({ ...(when && { when }), beats: script(text) });
export const CITY_CHAT: Readonly<Partial<Record<NeighborId, Chat>>> = {
  zulmira: [
    chat(`Zulmira: A manchete de amanhã é "Foice continua na cidade". Não aconteceu mais nada.`),
    chat(`
      Zulmira: A água do chafariz é morna porque vem das caldeiras. No frio, a praça enche.
      Zulmira: A estátua é da primeira Ferraz. Dizem que ela fervia chá na palma da mão.`),
    chat(`
      Zulmira: Você sabe andar no riacho? Ao lado da ponte tem uma escada, e ali a água bate na canela.
      Zulmira: A gente ia muito lá quando era criança. Eu e a minha irmã.`),
  ],
  quim: [
    chat(`
      Quim: Este aqui apaga com vento do norte. Aquele ali, só quando chove.
      Quim: Lampião é igual gente. Cada um tem o seu motivo.`),
    chat(`Quim: De noite, do coreto, dá para contar quinze acesos. Se você contar catorze, me chama.`),
    chat(`
      Quim: O pessoal lá da estrada levantou de novo. Mas os lampiões continuam acesos.
      Quim: Acho que eles gostaram.`, closed('lampioes')),
  ],
  dalva: [
    chat(`
      Dalva: Está vendo aquele carro? Eu que fiz. Anda a quinze por hora e assusta cachorro.
      Dalva: Só não tem para onde ir.`),
    chat(`
      Dalva: Eu fiz uma lança com um foguete atrás, para abrir pedra.
      Ele: E funciona?
      Dalva: Funciona. Já quebrou o meu braço duas vezes.`),
    chat(`Dalva: O relógio da torre atrasa um minuto por mês. Ninguém repara. Eu reparo.`),
  ],
  caetano: [
    chat(`Caetano: As visitas à casa estão suspensas.`), chat(`Caetano: O senhor ainda está aqui.`),
    chat(`
      Caetano: Soube que os lampiões da estrada estão acesos.
      Caetano: Ficou bonito. Eu só preferia que ninguém visse a cidade de longe.`, closed('lampioes')),
  ],
};
