/**
 * O que a Lua diz pela lanterna, só em palavras. Cada fala sai uma vez por jornada, quando algo acontece. O tom está em `docs/lore.md`: curiosa,
 * meio debochada, frases curtas e concretas. Nada de profecia.
 */
export const MOON_SAYS = {
  // O Bosque.
  'bosque': ['Repara: a folha cai o tempo todo e a árvore nunca esvazia.', 'Uma família segurava o outono aqui, pra colheita não se perder. Morreu a última. O outono ficou.', 'Em algum lugar tem uma árvore pelada. Acha, que eu te digo o que fazer.'],
  'mapa': ['Tem um mapa aí com você. Não é meu, não reclama comigo se estiver torto.'],
  'marco:clareira': ['Aqui ninguém termina de cair.', 'Você derruba, e a terra os põe de pé outra vez.'],
  'marco:lago': ['Bonito. Não bebe.'],
  'marco:templo': ['Aqui rezavam pra colheita não acabar nunca. Olha no que deu.'],
  'marco:ponte-grande': ['Essa aguenta você. A de oeste não aguentou ninguém.'],
  'marco:ponte-caida': ['Caiu no meio. Você salta ou vai ficar olhando?'],
  'marco:ponte-torta': ['Mais uma que ninguém consertou. Quem conserta ponte em lugar parado?'],
  'marco:vau-pedras': ['Dá pra passar. Vai molhar a barra da capa, mas dá.'],
  'marco:moinho': ['O trigo está maduro faz vinte anos. Ninguém consegue terminar de ceifar.'],
  'marco:moinho-velho': ['Esse aí já tinha parado antes de tudo parar. Ninguém percebeu a diferença.'],
  'moinho': ['Sem vento, não gira. O vento parou junto com o resto.'],
  'moinho-solto': ['Ouviu? Voltou a ranger. Vinte anos de farinha atrasada.'],
  'marco:mina': ['Cavaram três anos atrás do dom. Só acharam raiz.'],
  'mina': ['Escuro. Por sorte alguém te deu uma lanterna.'],
  'raiz': ['Toda raiz daqui vai pro mesmo lado. Sul e oeste, do outro lado do riacho.', 'Marquei no teu mapa. De nada.'],
  'marco:pomar': ['Olha pra cima. Quando ela morreu, a força toda puxou pra lá. O pomar foi junto.'],
  'pomar': ['Andando você não cai. Saltando, aí é com você.'],
  'despenca': ['Eu avisei.'],
  'mirante': ['Agora sim. Dali de cima dá pra ver tudo que ela segurava.', 'Pus o resto no teu mapa.'],
  'marco:cisterna': ['Tem um riacho enterrado aí embaixo. Enterraram pra colheita nunca ter sede.'],
  'cisterna': ['Escuta. A água ainda está esperando alguém mandar parar.'],
  'roda': ['Desce a água, abre um caminho. Sobe a água, abre outro. Quem fez isso não confiava em ninguém.'],
  'fundo': ['Tinha gente no fundo. Tem, aliás.'],
  'marco:arvore': ['Olha ela. Pelada.', 'Foi embaixo dela que a última morreu, segurando tudo.'],
  'dom:bosque': ['Pronto. Pesa menos do que parece, né?', 'Agora as folhas podem terminar de cair.', 'Um. Ninguém nunca carregou mais de um. Vamos ver o que acontece.'],
  'marco:ponte-vila': ['Quarenta anos de chuva. Já foram nove. Trouxe capa?'],
  'marco:vila': ['Uma mulher segurou a água do céu por quarenta anos. Aí soltou.', 'Tem um lugar aqui que não molha. Acha.'],
  'marco:seco': ['Seco. Nem a poeira se mexeu.'],
  'dom:chuva': ['Dois.', 'Agora ela pode terminar de cair.', 'Escuta. Fazia tempo que ninguém ouvia isso aqui: nada.'],
  'passo': ['Cobravam calor de quem passava aqui. Só um pouquinho de cada um. Quando o último morreu, foi tudo com ele.', 'Tem um ponto onde a neve não pega. Acha.'],
  'dom:neve': ['Três.', 'Eu não achei que você fosse chegar no três.', 'Anda. Falta a parte difícil, e ela é pra cima.'],
  'marco:saida-vila': ['Depois do portal é subida. E neve. Não reclama que eu avisei.'],
  'marco:saida-refugio': ['Lá tem um sino que toca quando alguém volta. Não toca muito.'],
  'fogueiras': ['Dessa fogueira dá pra ver a outra. Sentado, abre o mapa e escolhe: eu te levo.'],
  'pouso': ['Senta. Eu fico acesa.'],
  'grupo': ['Vieram roubar o dom e ficaram presos no último minuto. Não terminam de morrer. Você termina.'],
  'queda': ['Levanta. Você ainda está com uma coisa minha.'],
  // A torre.
  'escada': ['Eles não falam a tua língua lá em cima. Eu traduzo. Confia.'],
} as const satisfies Record<string, readonly string[]>;
export type MoonLine = keyof typeof MOON_SAYS;
export const isLine = (id: string): id is MoonLine => id in MOON_SAYS;
