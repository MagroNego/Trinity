/** Gera saida/glifo3d-etapa3.html: demo em um arquivo só, abre com dois cliques. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { build } from 'vite';

const root = new URL('..', import.meta.url).pathname;
const { output } = await build({ root, logLevel: 'warn', build: { write: false, assetsInlineLimit: () => true, modulePreload: false } });
const html = output.find((o) => o.fileName === 'index.html').source;
const chunks = output.filter((o) => o.type === 'chunk');
if (chunks.length !== 1) throw new Error(`esperava 1 script, vieram ${chunks.length}`);
const code = chunks[0].code.replaceAll('</script', '<\\/script');
// O script vai para o fim do body; a função evita que "$&" no código seja interpretado.
const single = html.replace(/<script[^>]*src="[^"]*"[^>]*><\/script>/, '').replace('</body>', () => `<script type="module">${code}</script>\n</body>`);
mkdirSync(`${root}saida`, { recursive: true });
writeFileSync(`${root}saida/glifo3d-etapa3.html`, single);
console.log(`saida/glifo3d-etapa3.html  ${(single.length / 1e6).toFixed(1)} MB`);
