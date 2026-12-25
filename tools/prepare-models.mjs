/**
 * Gera o humanoide de teste a partir do pacote original CC0.
 * Fontes, commits e licenças: assets/CREDITOS.md
 *
 * Uso: node tools/prepare-models.mjs <pasta-ual>
 *
 * O que muda: mantém só as animações pedidas e remove UVs sem uso (o modelo não tem textura).
 */
import { statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { prune, resample } from '@gltf-transform/functions';

const [ual] = process.argv.slice(2);
if (!ual) throw new Error('uso: node tools/prepare-models.mjs <pasta-ual>');
const outDir = fileURLToPath(new URL('../assets/models/', import.meta.url));
const KEEP = new Set(['Idle_Loop', 'Walk_Loop', 'Idle_Torch_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop', 'Sword_Idle', 'Sword_Attack', 'Hit_Chest', 'Death01']);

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
console.log('humanoide.glb', statSync(join(outDir, 'humanoide.glb')).size, 'bytes');
