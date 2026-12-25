# Fontes e licenças

Nenhum código, arte ou asset veio de projetos anteriores do autor.

| Arquivo | Original | Autor | Licença | De onde foi baixado |
|---|---|---|---|---|
| `models/humanoide.glb` | Universal Animation Library (Standard), `AnimationLibrary_Godot_Standard.gltf` | Quaternius — <https://quaternius.com/packs/universalanimationlibrary.html> | CC0 1.0 (`licenses/humanoide-CC0-1.0.txt`) | espelho <https://github.com/j-ponzo/gltf-universal-animation-library>, commit `e24c23cf2a1323488a3faa226ea7ea21f644b73e` |
| `models/arvore.glb` | Nature Kit, `tree_detailed.glb` | Kenney — <https://kenney.nl/assets/nature-kit> | CC0 1.0 (`licenses/kenney-CC0.txt`) | espelho <https://github.com/shorepine/kenney>, commit `3694c6879e487c108f55677be7dd2ca75b07cc3b` |
| `models/pedra.glb` | Nature Kit, `rock_largeC.glb` | Kenney | CC0 1.0 | mesmo commit |
| `../src/engine/atlas/outlines.json` | JetBrains Mono, pesos 500 e 800 | The JetBrains Mono Project Authors | SIL OFL 1.1 (`licenses/JetBrainsMono-OFL.txt`) | npm `@fontsource/jetbrains-mono` 5.3.1 |

**Modificações.** Humanoide: mantidas só as animações `Idle_Loop` e `Walk_Loop`, UVs sem uso
removidos (`tools/prepare-models.mjs`). Árvore e pedra: cópia idêntica, só com outro nome. Fonte:
contornos dos 94 glifos ASCII convertidos em polígonos (`tools/extract-outlines.mjs`).

**Feito por código.** Lago, lâmpadas e vagalume do demo saem de `src/demo/props.ts`; não há modelo de
terceiros neles.

**Observação.** O arquivo de licença do espelho do Kenney traz o cabeçalho de outro kit do mesmo
autor (Castle Kit). A licença CC0 do Nature Kit consta na página oficial dele, no link acima.

Bibliotecas: three.js (MIT) em execução; Vite, Vitest, TypeScript, Playwright, glTF-Transform e
opentype.js só no desenvolvimento.
