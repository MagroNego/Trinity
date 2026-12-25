/**
 * Gera uma página em um arquivo só, que abre com dois cliques.
 *   node tools/build-single.mjs                   → saida/glifo3d-jogo.html
 *   node tools/build-single.mjs demo.html         → saida/glifo3d-demo.html
 *   node tools/build-single.mjs examples/minimo   → saida/glifo3d-minimo.html
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { build } from 'vite';
import { rootOf } from './browser.mjs';

const root = rootOf(import.meta.url), folder = process.argv[2]?.replace(/\/+$/, '');
const page = !folder ? 'index.html' : folder.endsWith('.html') ? folder : `${folder}/index.html`, target = `saida/glifo3d-${folder ? basename(folder, '.html') : 'jogo'}.html`;
const { output } = await build({
  root, logLevel: 'warn',
  build: { write: false, assetsInlineLimit: () => true, modulePreload: false, rollupOptions: { input: join(root, page) } },
});
const html = output.find((o) => o.fileName === page).source;
const chunks = output.filter((o) => o.type === 'chunk');
if (chunks.length !== 1) throw new Error(`esperava 1 script, vieram ${chunks.length}`);
const code = chunks[0].code.replaceAll('</script', '<\\/script');
// O script vai para o fim do body; a função evita que "$&" no código seja interpretado.
const single = html.replace(/<script[^>]*src="[^"]*"[^>]*><\/script>/, '').replace('</body>', () => `<script type="module">${code}</script>\n</body>`);
mkdirSync(join(root, 'saida'), { recursive: true });
writeFileSync(join(root, target), single);
console.log(`${target}  ${(single.length / 1e6).toFixed(1)} MB`);
