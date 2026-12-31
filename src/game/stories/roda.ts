/**
 * O que eles dizem uns aos outros enquanto ele passa. Ninguém fala com ele e não há o que responder: ouve-se andando, na legenda. Cada conversa cabe em poucas
 * falas e vale para um pedaço da história; quando a história anda, o assunto muda. Quem escolhe a hora é `src/game/overheard.ts`.
 *
 * Uma conversa daqui nunca traz o que é preciso saber: quem passar depressa não perde nada do enredo.
 */
import type { Journey } from '../journey';
import { type Beat, script } from '../talk';

type When = (j: Journey) => boolean;
export interface Round { readonly id: string; readonly when: When; readonly beats: readonly Beat[] }

const done = (page: string): When => (j) => j.diary.done.includes(page), heard = (scene: string): When => (j) => j.heard.includes(`cena:${scene}`), not = (w: When): When => (j) => !w(j), both = (...all: When[]): When => (j) => all.every((w) => w(j));
const round = (id: string, when: When, text: string): Round => ({ id, when, beats: script(text) });

/** Os pedaços da história do Amparo, na ordem. Cada conversa de lá vale para um deles, e só para ele. */
export const STAGES = {
  /** Vive-se de vender folha, e não se conhece outro jeito. */ chegada: not(done('balsamo')),
  /** Há um pote sem ninguém dentro. */ planta: both(done('balsamo'), not(done('lascas'))),
  /** Sabem que é uma árvore só, e já votaram. */ espera: both(done('lascas'), not(done('toco'))),
  /** A madeira começou a soltar. */ cura: both(done('toco'), not(done('portao'))),
  /** O portão abriu. */ porta: both(done('portao'), not(done('registro'))),
  /** Os onze têm página. */ registro: done('registro'),
} as const satisfies Record<string, When>;
const { chegada, planta, espera, cura, porta, registro } = STAGES;

export const AMPARO_ROUNDS: readonly Round[] = [
  // ---------------------------------------------------------------------------------------------------------------------------- a chegada
  round('pano', chegada, `
    Dita: Anselmo, ontem o pano do poste estava mais baixo!
    Anselmo: Pano encolhe.
    Dita: Encolhe para cima?
    Anselmo: Quando chove, encolhe.`),
  round('sopa', chegada, `
    Vera: Quem comeu a minha sopa?
    Anselmo: Ela estava na sua mesa desde ontem.
    Vera: Então era a de ontem, que eu ia tomar hoje.`),
  round('espirro', chegada, `
    Horácio: Anselmo, de quem é a vez hoje?
    Anselmo: Da dona Lia.
    Horácio: Ela espirrou de manhã. Então é a minha.`),
  round('ninho', chegada, `
    Inês: Bom dia, passarinho. Neste galho pode.
    Inês: No do lado, não. Aquele é de sexta-feira.`),
  // -------------------------------------------------------------------------------------------------------------------- o pote de planta
  round('tres-noites', planta, `
    Vera: Três noites, e a queimadura fechou.
    Anselmo: E ninguém precisou sentar na cadeira.
    Vera: Não fala alto. Dá azar.`),
  round('sem-motivo', planta, `
    Dita: Seu Horácio, hoje o senhor não cantou.
    Horácio: Não houve motivo, senhorita.
    Dita: Então canta sem motivo!`),
  round('varas', both(planta, done('licenca')), `
    Horácio: E o rapaz da foice, leva jeito?
    Anselmo: Dez varas, e nenhum salgueiro morto. A mão dele treme um pouco.
    Horácio: Isso é ruim?
    Anselmo: Não. Eu desconfio é de quem não treme.`),
  round('meio-dedo', both(planta, done('canteiro')), `
    Dita: Vera! A hortelã cresceu meio dedo!
    Vera: Dedo de quem?
    Dita: Meu. O seu é muito grande.`),
  round('trinta', planta, `
    Inês: Anselmo! Ontem eu contei os trinta!
    Anselmo: Todos no lugar?
    Inês: Todos. Um deles estava com o vidro sujo.`),
  // --------------------------------------------------------------------------------------------------------------------------- a espera
  round('jantar', espera, `
    Vera: Você não jantou, Anselmo.
    Anselmo: Estou sem fome.
    Vera: Toda vez que eu falo daquele toco, você fica sem fome.`),
  round('voto', espera, `
    Horácio: Doutora, na votação eu levantei a mão direita ou a esquerda?
    Vera: As duas.
    Horácio: Então votei duas vezes. Pode contar.`),
  round('farinha', espera, `
    Dita: Se a árvore parar, o bálsamo acaba?
    Horácio: Acaba.
    Dita: E a sopa?
    Horácio: Já dançamos com fome antes. Só é preciso escolher músicas curtas.`),
  round('machado', espera, `
    Inês: Anselmo! Você ouviu o machado, de noite?
    Anselmo: Ouvi.
    Inês: Ele nunca para para descansar?
    Anselmo: Em trinta anos, nunca parou.`),
  // ------------------------------------------------------------------------------------------------------------------------------ a cura
  round('cadeira', cura, `
    Dita: Anselmo, faz três dias que o pano não sai do lugar!
    Anselmo: Eu cansei de subir na cadeira.
    Dita: Eu sabia! Eu sabia!
    Anselmo: Eu sei que você sabia.`),
  round('para-a-frente', cura, `
    Horácio: Anselmo, eu disse um passo para a frente.
    Anselmo: Eu fui para a frente.
    Horácio: Foi para cima de mim. Mas já é um começo.`),
  round('joelho', cura, `
    Vera: Horácio, devagar com esse joelho.
    Horácio: Doutora, há três anos ele só vai devagar.`),
  round('mindinho', cura, `
    Inês: Mexeu! Anselmo, mexeu!
    Anselmo: Qual?
    Inês: O mindinho!
    Anselmo: Que bom. Amanhã você já acena para mim.`),
  round('valsa', cura, `
    Horácio: Um, dois, três. Um, dois, três.
    Lua: Hum-hum. | [humming two notes] Hm-hmm.
    Dita: Seu Horácio! A lanterna sabe a música!
    Horácio: Então são dois alunos. Queixo para cima, minha senhora.`),
  // ------------------------------------------------------------------------------------------------------------------------ o portão aberto
  round('bacia', porta, `
    Vera: O Caetano veio ontem?
    Anselmo: Veio. Ficou a tarde inteira de pé, sem saber onde pôr a mão.
    Vera: E o que você fez?
    Anselmo: Dei uma bacia para ele segurar.`),
  round('de-dia', porta, `
    Dita: Chegou uma menina no barco! De dia!
    Horácio: E de que altura?
    Dita: Um metro e vinte. Eu ganhei.`),
  round('bolinho', porta, `
    Inês: Hoje o Quim traz bolinho!
    Anselmo: Ontem ele também trouxe, e eu não vi nenhum.
    Inês: Foi o passarinho.`),
  round('salgueiro', porta, `
    Vera: Dita, o que é isto que você riscou no fundo?
    Dita: É "sálvia", e o lugar de onde ela veio.
    Vera: Só "sálvia" já bastava.
    Dita: O Anselmo disse que nome a gente risca inteiro.`),
  // --------------------------------------------------------------------------------------------------------------------------- o registro
  round('dez-horas', both(registro, heard('vera:cadeira')), `
    Vera: Que horas são?
    Anselmo: Dez da manhã.
    Vera: E ninguém bateu na minha porta?
    Anselmo: Bateram. Eu disse que a senhora estava ocupada.`),
  round('desmaio', both(registro, heard('vera:cadeira')), `
    Anselmo: Doutora, um dos aprendizes desmaiou.
    Vera: E o outro?
    Anselmo: Segurou a bacia.
    Vera: Então os dois servem. Eu também desmaiei na primeira.`),
  round('fita-nova', registro, `
    Dita: Anselmo! Amarraram uma fita na árvore da Rosália!
    Anselmo: De que cor?
    Dita: Da cor do casaco do Quim.`),
  round('alunos', registro, `
    Horácio: Quantos alunos temos hoje?
    Dita: Nove, com o Anselmo.
    Horácio: Então são oito e meio.`),
  round('bom-dia', registro, `
    Inês: Bom dia, Rosália! Bom dia, Aurora! Bom dia, Jonas!
    Anselmo: Bom dia, Inês!
    Inês: Você espera a sua vez. Eu estou indo por ordem de chegada.`),
];

export const CITY_ROUNDS: readonly Round[] = [
  round('seis-e-quatro', not(done('fita')), `
    Isaura: Seis e quatro, Quim.
    Quim: Hoje eu vim devagar.
    Isaura: Devagar também é seis e quatro.`),
  round('balsamo-barato', not(done('toco')), `
    Benta: Queimou a mão de novo? Passa bálsamo.
    Dalva: O meu acabou.
    Benta: Leva o meu. Lá no Amparo eles fazem aos montes.`),
  round('ganso', both(heard('quim:trigesimo'), not(heard('quim:aprendiz'))), `
    Zulmira: Quim, ontem tinha um ganso na parede da rua de baixo.
    Quim: Era um cavalo.
    Zulmira: Vou publicar que era um ganso.`),
  round('vira-o-pote', both(done('fita'), not(done('leitura')), not(done('toco'))), `
    Quim: Zulmira, você já virou um pote daqueles?
    Zulmira: Para quê?
    Quim: Vira. Mas espera ficar sozinha.`),
  round('meia-pagina', both(done('leitura'), not(done('toco'))), `
    Quim: Esta semana o jornal veio menor.
    Zulmira: Ficou sem anúncio.
    Quim: E faz falta?
    Zulmira: O dinheiro faz.`),
  round('agua', both(done('toco'), not(done('portao'))), `
    Benta: Dalva, o meu bálsamo virou água!
    Dalva: O pote inteiro?
    Benta: Os quatro. E a cozinha ficou com cheiro de flor.`),
  round('desculpa', both(done('portao'), not(done('registro'))), `
    Zulmira: Senhor Caetano! Uma palavra para o jornal?
    Caetano: Desculpa.
    Zulmira: Pelo quê?
    Caetano: Essa é a palavra.`),
  round('seis-e-cinco', done('portao'), `
    Isaura: Seis e cinco. Você se atrasou.
    Quim: Parei para ler uma fita.
    Isaura: Está bem. Então eu atraso o relógio.`),
  round('doze-segundos', heard('quim:aprendiz'), `
    Isaura: O trinta acendeu doze segundos antes da hora.
    Quim: Foi a Bia.
    Isaura: Ela tem pressa.
    Quim: Tem. Depois ela aprende a demorar.`),
  round('barra', done('registro'), `
    Benta: Olha a barra desta toalha. Só uma pessoa virava o pano assim.
    Dalva: A Rosália.
    Benta: Eu dizia "a moça da toalha". Que vergonha.
    Dalva: Agora você já sabe o nome.`),
];
export const ROUNDS: readonly Round[] = [...AMPARO_ROUNDS, ...CITY_ROUNDS];
