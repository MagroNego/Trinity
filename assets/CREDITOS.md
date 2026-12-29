# Fontes e licenças

Nenhum código, arte ou asset veio de projetos anteriores do autor.

| Arquivo | Original | Autor | Licença | De onde foi baixado |
|---|---|---|---|---|
| `models/humanoide.glb` | Universal Animation Library (Standard), `AnimationLibrary_Godot_Standard.gltf` | Quaternius — <https://quaternius.com/packs/universalanimationlibrary.html> | CC0 1.0 (`licenses/humanoide-CC0-1.0.txt`) | espelho <https://github.com/j-ponzo/gltf-universal-animation-library>, commit `e24c23cf2a1323488a3faa226ea7ea21f644b73e` |
| `../src/engine/atlas/outlines.json` | JetBrains Mono, pesos 500 e 800 | The JetBrains Mono Project Authors | SIL OFL 1.1 (`licenses/JetBrainsMono-OFL.txt`) | npm `@fontsource/jetbrains-mono` 5.3.1 |
| `fonts/pirata-one-latin-400.woff2` | Pirata One, subconjunto latino, sem mudança; só na interface | Rodrigo Fuenzalida, Nicolas Massi | SIL OFL 1.1 (`licenses/PirataOne-OFL.txt`) | npm `@fontsource/pirata-one` 6.0.0 |
| `fonts/fondamento-latin-400.woff2` | Fondamento, subconjunto latino, sem mudança; só nas páginas do diário | Brian J. Bonislawsky (Astigmatic) | SIL OFL 1.1 (`licenses/Fondamento-OFL.txt`) | npm `@fontsource/fondamento` 6.0.0 |
| `fonts/jetbrains-mono-latin-500.woff2` | JetBrains Mono, subconjunto latino, sem mudança; textos da interface | The JetBrains Mono Project Authors | SIL OFL 1.1 (`licenses/JetBrainsMono-OFL.txt`) | npm `@fontsource/jetbrains-mono` 5.3.1 |
| `models/dragao.glb` | O Dragão de Adamantita, esculpido para o jogo: o desenho e a forma foram gerados no Higgsfield (Seedream 5.5 e Tripo H3.1) a partir de uma descrição escrita para ele | Higgsfield — <https://higgsfield.ai> | termos do Higgsfield, na conta de quem faz o jogo: conferir antes de vender | gerado; simplificado, repartido e preso ao esqueleto por `tools/rig-dragon.mjs` |
| `models/leviata.glb` | O leviatã da nascente, esculpido para o jogo: o desenho e a forma foram gerados no Higgsfield (Seedream 5.5 e Tripo H3.1) a partir de uma descrição escrita para ele | Higgsfield — <https://higgsfield.ai> | termos do Higgsfield, na conta de quem faz o jogo: conferir antes de vender | gerado; simplificado, repartido e preso ao esqueleto por `tools/rig-leviathan.mjs` |
| `som/trinity.som` | 51 sons com variações, 8 ambientes e 11 músicas, gerados para o jogo com o ElevenLabs a partir de descrições escritas para ele | ElevenLabs — <https://elevenlabs.io> | termos do ElevenLabs: uso dentro do jogo, nunca soltos (`licenses/ElevenLabs-uso.txt`) | gerado; cada trecho e o número dele estão em `som/receita.json` |
| `som/estalo.flac` | Um estalar de dedos | SoundCollectah — <https://www.freesound.org/people/SoundCollectah/sounds/109400/> | CC0 1.0, domínio público (`licenses/humanoide-CC0-1.0.txt` traz o texto) | pacote `sonic-pi-samples` 3.2.2 do Ubuntu (`perc_snap.flac`); passado para um canal, sem o grave e nivelado |
| `som/voz.som` | As falas da Lua, 251 ao todo, escritas para o jogo e ditas pela voz "Grace" da biblioteca do ElevenLabs | ElevenLabs — <https://elevenlabs.io> | termos do ElevenLabs: uso dentro do jogo, sem distribuir as gravações soltas | gerado; cortado, nivelado e empacotado por `tools/pack-voice.mjs` |

**Modificações.** Som: trechos cortados, nivelados e emendados (`tools/pack-sound.mjs`).  Humanoide: mantidas só as animações `Idle_Loop`, `Walk_Loop`, `Idle_Torch_Loop`,
`Jog_Fwd_Loop`, `Sprint_Loop`, `Sword_Idle`, `Sword_Attack`, `Hit_Chest` e `Death01`, UVs sem uso removidos (`tools/prepare-models.mjs`). Fonte: contornos dos 94 glifos ASCII convertidos em polígonos (`tools/extract-outlines.mjs`).

**Feito por código.** Os passos, a interface, os brilhos de magia e o baque grave dos golpes (`src/game/audio`), que também tocam no lugar das gravações se elas faltarem. Árvores, pedras, plantas, tochas, lampiões, cristal, cajado, lago, rio, cachoeira, ponte,
folhas, vagalume, arena, foice, machado, armaduras, elmos, capas, penacho, cabelo, golpes e efeitos de magia saem de
`src/models`, `src/game` e `src/demo/props.ts`; não há modelo de terceiros neles.

Bibliotecas: three.js (MIT) em execução; Vite, Vitest, TypeScript, Playwright, glTF-Transform e
opentype.js só no desenvolvimento.
