/**
 * Gera os .glb de teste a partir dos pacotes originais CC0.
 * Fontes, commits e licenças: assets/CREDITOS.md
 *
 * Uso: node tools/prepare-models.mjs <pasta-ual> <pasta-kenney>
 *
 * O que muda no humanoide: mantém só as animações pedidas e remove UVs sem uso
 * (o modelo não tem textura). Pedra e árvore são copiadas byte a byte.
 */
import { copyFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { prune, resample } from '@gltf-transform/functions';

const [ual, kenney] = process.argv.slice(2);
if (!ual || !kenney) throw new Error('uso: node tools/prepare-models.mjs <pasta-ual> <pasta-kenney>');
const outDir = new URL('../assets/models/', import.meta.url).pathname;
const KEEP = new Set(['Idle_Loop', 'Walk_Loop']);

const io = new NodeIO();
const doc = await io.read(join(ual, 'glTF/AnimationLibrary_Godot_Standard.gltf'));
for (const anim of doc.getRoot().listAnimations()) if (!KEEP.has(anim.getName())) anim.dispose();
for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) {
  p.setAttribute('TEXCOORD_0', null);
  p.setAttribute('TEXCOORD_1', null);
}
await doc.transform(resample(), prune());
// GLB exige um único buffer.
const [mainBuffer, ...extraBuffers] = doc.getRoot().listBuffers();
for (const a of doc.getRoot().listAccessors()) a.setBuffer(mainBuffer);
for (const b of extraBuffers) b.dispose();
await io.write(join(outDir, 'humanoide.glb'), doc);
copyFileSync(join(kenney, '3d/nature/rock_largeC.glb'), join(outDir, 'pedra.glb'));
copyFileSync(join(kenney, '3d/nature/tree_detailed.glb'), join(outDir, 'arvore.glb'));
for (const f of ['humanoide.glb', 'pedra.glb', 'arvore.glb']) console.log(f, statSync(join(outDir, f)).size, 'bytes');
