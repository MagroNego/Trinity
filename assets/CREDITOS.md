# Fontes e licenças

Nenhum código, arte ou asset veio de projetos anteriores do autor.

| Arquivo | Original | Autor | Licença | De onde foi baixado |
|---|---|---|---|---|
| `models/humanoide.glb` | Universal Animation Library (Standard), `AnimationLibrary_Godot_Standard.gltf` | Quaternius — <https://quaternius.com/packs/universalanimationlibrary.html> | CC0 1.0 (`licenses/humanoide-CC0-1.0.txt`) | espelho <https://github.com/j-ponzo/gltf-universal-animation-library>, commit `e24c23cf2a1323488a3faa226ea7ea21f644b73e` |
| `../src/engine/atlas/outlines.json` | JetBrains Mono, pesos 500 e 800 | The JetBrains Mono Project Authors | SIL OFL 1.1 (`licenses/JetBrainsMono-OFL.txt`) | npm `@fontsource/jetbrains-mono` 5.3.1 |
| `fonts/pirata-one-latin-400.woff2` | Pirata One, subconjunto latino, sem mudança; só na interface | Rodrigo Fuenzalida, Nicolas Massi | SIL OFL 1.1 (`licenses/PirataOne-OFL.txt`) | npm `@fontsource/pirata-one` 6.0.0 |
| `fonts/jetbrains-mono-latin-500.woff2` | JetBrains Mono, subconjunto latino, sem mudança; textos da interface | The JetBrains Mono Project Authors | SIL OFL 1.1 (`licenses/JetBrainsMono-OFL.txt`) | npm `@fontsource/jetbrains-mono` 5.3.1 |

**Modificações.** Humanoide: mantidas só as animações `Idle_Loop`, `Walk_Loop`, `Idle_Torch_Loop`,
`Jog_Fwd_Loop`, `Sprint_Loop`, `Sword_Idle`, `Sword_Attack`, `Hit_Chest` e `Death01`, UVs sem uso removidos (`tools/prepare-models.mjs`). Fonte: contornos dos 94 glifos ASCII convertidos em polígonos (`tools/extract-outlines.mjs`).

**Feito por código.** Árvores, pedras, plantas, tochas, lampiões, cristal, cajado, lago, rio, cachoeira, ponte,
folhas, vagalume, arena, foice, machado, armaduras, elmos, capas, penacho, cabelo, golpes e efeitos de magia saem de
`src/models`, `src/game` e `src/demo/props.ts`; não há modelo de terceiros neles. O retrato da tela de início
(`retrato.webp`) também: é uma escultura descrita em `tools/retrato/retrato.glsl`, sem foto nem imagem de ninguém.

Bibliotecas: three.js (MIT) em execução; Vite, Vitest, TypeScript, Playwright, glTF-Transform e
opentype.js só no desenvolvimento.
