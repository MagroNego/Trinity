/**
 * De que gravações cada som do jogo é feito, e quanto do sintetizado fica por baixo. E de que é feito quem apanha: a mesma foice soa de um jeito
 * na carne, de outro na placa e de outro na pedra, e é isso que diz, sem olhar para número nenhum, que o golpe entrou.
 */
import type { FoeKind } from '../rules';
import type { SoundName } from './effects';

/** Uma gravação do pacote, quanto dela, e em que altura (1 é como foi gravada). */
export type Layer = readonly [take: string, gain: number, rate?: number];
/** `synth` é quanto do som feito na hora toca junto. Sem gravação carregada, ele toca inteiro. */
export interface Mix { layers: readonly Layer[]; synth: number }
const mix = (synth: number, ...layers: readonly Layer[]): Mix => ({ synth, layers });

export const MIXES: Readonly<Partial<Record<SoundName, Mix>>> = {
  corte: mix(0.3, ['ar-leve', 0.9]), corteForte: mix(0.25, ['ar-pesado', 1], ['ar-leve', 0.55, 0.8]),
  critico: mix(0.3, ['critico', 1]), aparo: mix(0.5, ['aparo', 1]), guarda: mix(0.3, ['bloqueio', 0.9]), investida: mix(0.3, ['investida', 1]),
  giro: mix(0.12, ['giro', 1]), uivo: mix(0, ['lobo-uiva', 1]), rosna: mix(0, ['lobo-rosna', 1]), gole: mix(0.3, ['frasco', 1]), gela: mix(0.6, ['golpe-gelo', 0.7]),
  // Dedos de verdade, sem nada por baixo.
  estalo: mix(0, ['estalo', 1.25]),
  chute: mix(0.3, ['chute', 1]), quebra: mix(0.35, ['quebra', 1]), enche: mix(0.4, ['caca-carrega', 1]), noite: mix(0.3, ['caca-solta', 1.1]), rasteira: mix(0.3, ['rasteira', 1]),
  arrebenta: mix(0.25, ['preamar', 1]), colapso: mix(0.3, ['condensacao', 1]), crescente: mix(0.5, ['tiro-lua', 0.9]), baque: mix(0.3, ['baque', 1]),
  ferido: mix(0.4, ['heroi-ferido', 0.9], ['golpe-carne', 0.75, 0.86]), queda: mix(0.4, ['heroi-cai', 1]), morte: mix(0.35), revida: mix(0.6, ['armadura-ataca', 0.7, 1.1]),
  chefeBate: mix(0.25, ['chefe-bate', 1]), chefePousa: mix(0.3, ['chefe-bate', 1.1, 0.82], ['quebra', 0.4, 0.7]), joelhos: mix(0.6, ['quebra', 0.8, 0.8]),
  portao: mix(0.1, ['portao', 1]), porta: mix(0.1, ['porta', 1]), passagem: mix(0.45, ['teleporte', 0.9]), acende: mix(0.4, ['fogueira-acende', 1]), compra: mix(0.35, ['moedas', 1]), coleta: mix(0.9, ['moedas', 0.3, 1.15]),
};

/** Do que alguém é feito, para a lâmina. */
export type Matter = 'carne' | 'metal' | 'pelo' | 'madeira' | 'pedra' | 'cristal' | 'escama' | 'gelo';
export interface Body {
  matter: Matter;
  /** Uma segunda matéria por baixo da primeira: carne dentro da placa, gelo no pelo. */
  under?: Layer;
  /** O que se ouve quando dói, quando cai e quando vai atacar com tudo. */
  hurt?: Layer; dies?: Layer; roar?: Layer;
}
const SOLDIER: Body = { matter: 'carne', hurt: ['armadura-ataca', 0.4, 1.25], dies: ['armadura-cai', 0.9], roar: ['armadura-ataca', 0.8] };
const DEER: Body = { matter: 'pelo', hurt: ['cervo-brama', 0.35, 1.3], dies: ['cervo-brama', 0.8, 0.82], roar: ['cervo-brama', 0.85] };
const BEAR: Body = { matter: 'pelo', under: ['golpe-carne', 0.5, 0.75], hurt: ['urso-ruge', 0.4, 1.25], dies: ['urso-ruge', 1, 0.78], roar: ['urso-ruge', 1] };
export const FOE_BODIES: Readonly<Record<FoeKind, Body>> = {
  guerreiro: SOLDIER, lanceiro: { ...SOLDIER, hurt: ['armadura-ataca', 0.4, 1.4] },
  bruto: { matter: 'metal', under: ['golpe-carne', 0.5, 0.75], hurt: ['armadura-ataca', 0.55, 0.8], dies: ['armadura-cai', 1.1, 0.8], roar: ['armadura-ataca', 1, 0.72] },
  lobo: { matter: 'pelo', hurt: ['lobo-rosna', 0.45, 1.25], dies: ['lobo-morre', 0.9], roar: ['lobo-rosna', 0.9] },
  encharcado: { matter: 'pelo', hurt: ['lobo-rosna', 0.45, 1.15], dies: ['lobo-morre', 0.95, 0.93], roar: ['lobo-rosna', 0.95, 0.95] },
  cervo: DEER, 'cervo-chuva': DEER, 'cervo-neve': { ...DEER, under: ['golpe-gelo', 0.45] },
  'lobo-veio': { matter: 'cristal', under: ['golpe-carne', 0.4], hurt: ['lobo-rosna', 0.45, 1.1], dies: ['lobo-morre', 0.95, 0.9], roar: ['lobo-rosna', 0.95, 0.9] },
  'urso-veio': { ...BEAR, matter: 'cristal', under: ['golpe-carne', 0.5, 0.75] },
  dragao: { matter: 'escama', under: ['golpe-pedra', 0.5, 0.8], dies: ['dragao-ruge', 1.2, 0.72], roar: ['dragao-ruge', 1] },
  leviata: { matter: 'escama', under: ['golpe-carne', 0.6, 0.6], dies: ['dragao-ruge', 1.1, 0.62], roar: ['dragao-ruge', 0.95, 0.74] },
  druida: { matter: 'carne', hurt: ['druida-canta', 0.3, 1.5], dies: ['druida-canta', 0.8, 0.72], roar: ['druida-canta', 1] },
  atlante: { matter: 'escama', hurt: ['atlante-chia', 0.3, 1.25], dies: ['atlante-chia', 0.85, 0.8], roar: ['atlante-chia', 0.6, 1.1] },
  mareante: { matter: 'escama', hurt: ['atlante-chia', 0.32, 1.4], dies: ['atlante-chia', 0.9, 0.66], roar: ['atlante-chia', 0.8, 0.86] },
  gigante: { matter: 'pedra', under: ['golpe-carne', 0.4, 0.6], hurt: ['gigante-ruge', 0.4, 1.2], dies: ['gigante-ruge', 1.2, 0.72], roar: ['gigante-ruge', 1, 0.95] },
  pomareiro: { matter: 'pedra', under: ['golpe-pedra', 0.5, 0.7], dies: ['gigante-ruge', 1.4, 0.58], roar: ['gigante-ruge', 1.25, 0.72] },
  // Os de Montferraz. O javali ronca grosso; a máquina não sente dor, range; o porta-estandarte grita a ordem.
  javali: { matter: 'pelo', hurt: ['lobo-morre', 0.45, 1.35], dies: ['lobo-morre', 0.95, 0.72], roar: ['urso-ruge', 0.55, 1.5] },
  'javali-velho': { matter: 'pelo', under: ['golpe-carne', 0.5, 0.75], hurt: ['urso-ruge', 0.35, 1.5], dies: ['urso-ruge', 0.9, 1.1], roar: ['urso-ruge', 0.9, 1.35] },
  mula: { matter: 'metal', under: ['golpe-pedra', 0.4, 0.7], hurt: ['armadura-ataca', 0.5, 0.62], dies: ['armadura-cai', 1.2, 0.62], roar: ['teleporte', 0.5, 0.6] },
  guarda: { matter: 'metal', hurt: ['armadura-ataca', 0.4, 1.5], dies: ['armadura-cai', 0.9, 1.3], roar: ['armadura-ataca', 0.7, 1.55] },
  alferes: { ...SOLDIER, matter: 'metal', under: ['golpe-carne', 0.5, 0.85], roar: ['gigante-ruge', 0.6, 1.5] },
  // Os obscuros não têm garganta: o que se ouve é o estalo do gelo, a pedra ao contrário e o sopro do portal, fora de altura.
  mancha: { matter: 'cristal', hurt: ['golpe-gelo', 0.4, 0.55], dies: ['teleporte', 0.4, 0.53], roar: ['golpe-gelo', 0.6, 0.53] },
  vulto: { matter: 'cristal', hurt: ['golpe-gelo', 0.45, 0.7], dies: ['teleporte', 0.55, 0.53], roar: ['teleporte', 0.6, 1.55] },
  estaca: { matter: 'pedra', under: ['golpe-gelo', 0.5, 0.53], hurt: ['golpe-pedra', 0.4, 0.53], dies: ['teleporte', 0.7, 0.53], roar: ['druida-canta', 0.7, 0.53] },
  breu: { matter: 'pedra', under: ['golpe-carne', 0.5, 0.53], hurt: ['golpe-pedra', 0.5, 0.53], dies: ['gigante-ruge', 0.9, 0.53], roar: ['gigante-ruge', 0.9, 0.62] },
  apagador: { matter: 'metal', under: ['golpe-gelo', 0.5, 0.6], hurt: ['armadura-ataca', 0.4, 0.53], dies: ['teleporte', 1, 0.53], roar: ['druida-canta', 0.9, 0.53] },
  boneco: { matter: 'madeira', under: ['golpe-carne', 0.3, 1.5] },
  golem: { matter: 'gelo', under: ['golpe-pedra', 0.45, 0.8], hurt: ['golpe-pedra', 0.4, 0.9], dies: ['arvore-cai', 0.6, 0.9], roar: ['arvore-geme', 0.7, 0.7] }, nevao: { matter: 'gelo', under: ['golpe-carne', 0.3, 1.3], roar: ['arvore-geme', 0.45, 1.5] },
  malho: { matter: 'metal', hurt: ['armadura-ataca', 0.4, 0.85], dies: ['armadura-cai', 0.9, 0.85], roar: ['armadura-ataca', 0.8, 0.7] }, foleiro: { matter: 'carne', roar: ['armadura-ataca', 0.5, 1.2], hurt: ['armadura-ataca', 0.3, 1], dies: ['armadura-cai', 0.7, 1] },
  serpentario: { matter: 'carne', under: ['golpe-gelo', 0.45, 0.8], hurt: ['golpe-gelo', 0.4, 0.9], dies: ['druida-canta', 0.9, 0.55], roar: ['druida-canta', 0.8, 0.65] },
  gemeos: { matter: 'carne', under: ['golpe-gelo', 0.4, 0.8], roar: ['druida-canta', 0.5, 1.4] }, escorpiao: { matter: 'carne', under: ['golpe-gelo', 0.45, 0.6], roar: ['druida-canta', 0.6, 0.8] }, sagitario: { matter: 'carne', under: ['golpe-gelo', 0.4, 1], roar: ['druida-canta', 0.5, 1.55] },
  cientista: { matter: 'carne', under: ['golpe-gelo', 0.45, 0.6], hurt: ['golpe-gelo', 0.4, 0.62], dies: ['teleporte', 0.9, 0.55], roar: ['teleporte', 0.7, 0.8] },
  // Os herdeiros são gente: palha e lâmina no Simão, água na Lídia, gelo no Abel.
  'herdeiro-outono': { matter: 'carne', hurt: ['golpe-carne', 0.3, 1.2], dies: ['valquiria-grita', 0.4, 0.8], roar: ['ar-leve', 0.8, 0.85] }, 'herdeira-chuva': { matter: 'carne', hurt: ['valquiria-grita', 0.2, 1.3], dies: ['valquiria-grita', 0.5, 1.15], roar: ['ar-leve', 0.7, 1.25] }, 'herdeiro-neve': { matter: 'carne', under: ['golpe-gelo', 0.35, 0.8], hurt: ['golpe-carne', 0.4, 0.8], dies: ['valquiria-grita', 0.4, 0.62], roar: ['golpe-gelo', 0.7, 0.7] },
  // Os mestres da Torre são gente: pano e couro por cima de carne, e o ferro só em quem o veste.
  'mestre-lanca': { ...SOLDIER, roar: ['armadura-ataca', 0.7, 1.12] }, 'mestre-facas': { matter: 'carne', hurt: ['valquiria-grita', 0.22, 1.35], dies: ['valquiria-grita', 0.6, 1.05], roar: ['ar-leve', 0.7, 1.1] },
  'mestre-arco': { matter: 'carne', hurt: ['valquiria-grita', 0.22, 1.2], dies: ['valquiria-grita', 0.6, 0.92], roar: ['armadura-ataca', 0.4, 1.5] }, 'mestre-mangual': { matter: 'metal', under: ['golpe-carne', 0.5, 0.8], hurt: ['armadura-ataca', 0.45, 0.8], dies: ['armadura-cai', 1.1, 0.8], roar: ['armadura-ataca', 0.9, 0.78] },
  'mestre-montante': { matter: 'metal', under: ['golpe-carne', 0.5, 0.85], hurt: ['armadura-ataca', 0.4, 0.95], dies: ['armadura-cai', 1, 0.9], roar: ['armadura-ataca', 0.9, 0.9] },
  // Os da Derrubada: o machadeiro é lenha e escuro, e o toco geme fundo.
  lenhador: { matter: 'madeira', under: ['golpe-gelo', 0.4, 0.55], hurt: ['golpe-pedra', 0.36, 0.7], dies: ['arvore-cai', 0.7, 1.35], roar: ['druida-canta', 0.6, 0.6] },
  toco: { matter: 'madeira', under: ['golpe-pedra', 0.4, 0.6], dies: ['arvore-cai', 1.5, 0.6], roar: ['arvore-geme', 1.4, 0.52] },
  arvore: { matter: 'madeira', hurt: ['arvore-geme', 0.3, 1.3], dies: ['arvore-cai', 1], roar: ['arvore-geme', 0.95] },
  andarilho: { matter: 'madeira', hurt: ['arvore-geme', 0.32, 1.12], dies: ['arvore-cai', 1.1, 0.92], roar: ['arvore-geme', 1.05, 0.86] },
  anciao: { matter: 'madeira', under: ['golpe-pedra', 0.35, 0.7], hurt: ['arvore-geme', 0.36, 0.9], dies: ['arvore-cai', 1.3, 0.76], roar: ['arvore-geme', 1.25, 0.66] },
  urso: BEAR, 'urso-chuva': BEAR, 'urso-neve': { ...BEAR, under: ['golpe-gelo', 0.5] },
  glacial: { matter: 'pelo', under: ['golpe-gelo', 0.5], hurt: ['lobo-rosna', 0.5, 1.05], dies: ['lobo-morre', 1, 0.86], roar: ['lobo-rosna', 1, 0.86] },
};
/** O que se ouve quando ele arma o golpe `blow`: cada um com a própria voz. O druida canta inteiro quando é canto, e só uma nota curta quando chama a raiz. */
export const cryOf = (kind: FoeKind, blow = 0): Layer | null => { const { roar } = FOE_BODIES[kind]; return kind === 'druida' && blow !== 2 ? ['druida-canta', 0.5, 1.45] : roar ?? null; };
const LORD: Body = { matter: 'metal', under: ['golpe-carne', 0.5, 0.8], roar: ['armadura-ataca', 1.2, 0.6] };
/** Os chefes, pelo nome de quem guarda. Quem não está aqui é placa por cima de carne. */
export const BOSS_BODIES: Readonly<Record<string, Body>> = {
  valquiria: { ...LORD, hurt: ['valquiria-grita', 0.3, 1.18], dies: ['valquiria-grita', 0.9, 0.8], roar: ['valquiria-grita', 1] },
  porteiro: { ...LORD, matter: 'pedra' }, tecela: { ...LORD, matter: 'carne', roar: ['druida-canta', 1.2, 1.15] }, forneiro: { ...LORD, roar: ['gigante-ruge', 1, 1.12] },
  cisterna: { matter: 'escama', under: ['golpe-carne', 0.5, 0.85], hurt: ['atlante-chia', 0.35, 1.2], roar: ['atlante-chia', 1.1, 0.8] }, escriba: { ...LORD, matter: 'madeira', roar: ['druida-canta', 1.2, 0.8] },
  jardineira: { ...LORD, matter: 'madeira', roar: ['arvore-geme', 1.2, 1.1] }, sineiro: { ...LORD, roar: ['gigante-ruge', 1, 0.9] }, astronoma: { ...LORD, matter: 'cristal', roar: ['druida-canta', 1.2, 1] },
  espantalho: { ...LORD, matter: 'madeira', roar: ['arvore-geme', 1, 1.25] }, lavadeira: { ...LORD, matter: 'carne', under: ['golpe-carne', 0.5, 0.85], roar: ['druida-canta', 1.2, 0.7] }, cobrador: { ...LORD, matter: 'pelo', under: ['golpe-gelo', 0.5], roar: ['gigante-ruge', 1, 1] },
  rainha: { ...LORD, matter: 'carne', roar: ['valquiria-grita', 1, 0.78] }, arquiteto: { ...LORD, matter: 'pedra', roar: ['gigante-ruge', 1.2, 0.78] },
};
export const bossBody = (id: string): Body => BOSS_BODIES[id] ?? LORD;

/** A música gravada de cada lugar; as da luta mudam com quem se enfrenta. Numa sala, vale a do lugar de fora. */
export const songOf = (place: string): string => (place.startsWith('andar') || place === 'lua' || place === 'farol' ? 'musica-torre' : ({ vila: 'musica-vila', capela: 'musica-vila', passo: 'musica-passo', mina: 'musica-masmorra', cisterna: 'musica-masmorra', pomar: 'musica-ceu', refugio: 'musica-refugio', cidade: 'musica-cidade', amparo: 'musica-refugio' } as Record<string, string>)[place] ?? 'musica-bosque');
export const FIGHT_SONGS = { gente: 'musica-combate', bicho: 'musica-selvagem', chefe: 'musica-chefe', furia: 'musica-furia' } as const;
