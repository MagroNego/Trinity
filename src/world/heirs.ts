/** Os três que sobraram das famílias: onde cada um fica, e o que há em volta. A luta é numa roda em volta de `at`, que tem de ter chão livre. */
import { PASS, DRY } from './bosque';
import type { HeirKind } from '../game/duelists';

type Uv = readonly [u: number, v: number];
export type HeirId = 'simao' | 'lidia' | 'abel';
/** `spot` é o lugar de falar com ele, que já existia: é onde a força da terra está presa. */
export interface Stand { readonly id: HeirId; readonly kind: HeirKind; readonly spot: 'arvore' | 'seco' | 'degelo'; readonly gift: 'bosque' | 'chuva' | 'neve'; readonly name: string; readonly task: string; readonly at: Uv }
export const STANDS: readonly Stand[] = [
  { id: 'simao', kind: 'herdeiro-outono', spot: 'arvore', gift: 'bosque', name: 'Simão', task: 'A última colheita', at: [-97.4, 187.6] },
  { id: 'lidia', kind: 'herdeira-chuva', spot: 'seco', gift: 'chuva', name: 'Lídia', task: 'As três comportas', at: [DRY.at[0], DRY.at[1]] },
  { id: 'abel', kind: 'herdeiro-neve', spot: 'degelo', gift: 'neve', name: 'Abel', task: 'Uma brasa', at: [PASS.thaw[0], PASS.thaw[1]] },
];

/** O trigo da última colheita: oito fileiras tortas em volta de onde os dois estão, com um corredor no meio. Medido a partir de `at`. */
export const HARVEST: readonly Uv[] = [-6.5, -5, -3.5, -2, 2, 3.5, 5, 6.5].flatMap((v, r) => Array.from({ length: 8 }, (_, i): Uv => [(i - 3.5) * 1.4 + 0.35 * Math.sin(r * 2.1), v + 0.35 * Math.sin(i * 1.7 + r)]));
/** As três comportas da Vila da Chuva, cada uma de um lado. */
export const GATES: readonly { readonly id: string; readonly at: Uv }[] = [{ id: 'registro:0', at: [119.5, 283] }, { id: 'registro:1', at: [84.6, 283] }, { id: 'registro:2', at: [86, 264] }];
/** Os braseiros por onde a brasa passa, do que está sempre aceso, na curva da estrada, até os pés do Abel. */
export const EMBERS: readonly Uv[] = [[118.6, 371.5], [118.4, 382], [116.6, 392.2], [109.4, 397.4], [103.6, 399.6]];
/** As fogueiras em volta dele, na luta. */
export const HEARTHS: readonly Uv[] = [[2.2, 5.6], [-5.9, -1], [3.6, -5]];
