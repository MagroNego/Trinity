/**
 * Monta o programa: a página do jogo e a de entrada, cada uma num arquivo só, dentro de um Electron já pronto.
 *   npm run launcher                     → saida/programa/Trinity-win32-x64  (e o .zip dela)
 *   npm run launcher -- linux-x64        → o mesmo para Linux
 *   npm run launcher -- --so-paginas     → só as páginas, em saida/programa/app
 * O Electron vem da página de lançamentos do projeto e é conferido pela soma que ela publica.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, createReadStream, createWriteStream, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { rootOf } from './browser.mjs';

const ELECTRON = '45.8.2';
const root = rootOf(import.meta.url), args = process.argv.slice(2), target = args.find((a) => !a.startsWith('--')) ?? 'win32-x64', out = join(root, 'saida', 'programa'), app = join(out, 'app');
if (!/^(win32|linux)-(x64|arm64)$/.test(target)) throw new Error(`Alvo "${target}": use win32-x64, win32-arm64, linux-x64 ou linux-arm64`);

// 1. As páginas.
for (const page of ['', 'entrada.html']) execFileSync(process.execPath, [join(root, 'tools', 'build-single.mjs'), ...(page ? [page] : [])], { cwd: root, stdio: 'inherit' });
rmSync(app, { recursive: true, force: true });
mkdirSync(app, { recursive: true });
for (const f of ['package.json', 'main.cjs', 'preload.cjs', 'prova.cjs', 'icone.png']) cpSync(join(root, 'launcher', f), join(app, f));
cpSync(join(root, 'saida', 'glifo3d-jogo.html'), join(app, 'jogo.html'));
cpSync(join(root, 'saida', 'glifo3d-entrada.html'), join(app, 'entrada.html'));
cpSync(join(root, 'assets', 'CREDITOS.md'), join(app, 'CREDITOS.md'));
if (args.includes('--so-paginas')) { console.log(app); process.exit(0); }

// 2. O Electron, guardado entre uma vez e outra.
const cache = join(homedir(), '.cache', 'trinity-electron'), name = `electron-v${ELECTRON}-${target}.zip`, zip = join(cache, name), base = `https://github.com/electron/electron/releases/download/v${ELECTRON}`;
mkdirSync(cache, { recursive: true });
const get = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r; };
const sum = async (file) => { const h = createHash('sha256'); await pipeline(createReadStream(file), h); return h.digest('hex'); };
const right = (await (await get(`${base}/SHASUMS256.txt`)).text()).split('\n').map((l) => l.split(/\s+\*?/)).find(([, f]) => f === name)?.[0];
if (!right) throw new Error(`Não há ${name} na versão ${ELECTRON}`);
if (!existsSync(zip) || (await sum(zip)) !== right) {
  console.log(`baixando ${name}`);
  await pipeline(Readable.fromWeb((await get(`${base}/${name}`)).body), createWriteStream(zip));
  if ((await sum(zip)) !== right) { rmSync(zip); throw new Error('O arquivo baixado não confere com a soma publicada'); }
}

// 3. Junta tudo.
const dir = join(out, `Trinity-${target}`), windows = target.startsWith('win32'), exe = join(dir, windows ? 'Trinity.exe' : 'trinity');
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
if (process.platform === 'win32') execFileSync('tar', ['-xf', zip, '-C', dir]); else execFileSync('unzip', ['-q', zip, '-d', dir]);
rmSync(join(dir, 'resources', 'default_app.asar'), { force: true });
cpSync(app, join(dir, 'resources', 'app'), { recursive: true });
// Das línguas da interface do Chromium, só as que alguém aqui lê.
for (const f of readdirSync(join(dir, 'locales'))) if (!/^(pt-BR|en-US)/.test(f)) rmSync(join(dir, 'locales', f));
renameSync(join(dir, windows ? 'electron.exe' : 'electron'), exe);
if (windows) {
  const { NtExecutable, NtExecutableResource, Data, Resource } = await import('resedit'), file = NtExecutable.from(readFileSync(exe)), res = NtExecutableResource.from(file), icons = Data.IconFile.from(readFileSync(join(root, 'launcher', 'icone.ico')));
  for (const g of Resource.IconGroupEntry.fromEntries(res.entries)) Resource.IconGroupEntry.replaceIconsForResource(res.entries, g.id, g.lang, icons.icons.map((i) => i.data));
  const [info] = Resource.VersionInfo.fromEntries(res.entries), { version } = JSON.parse(readFileSync(join(root, 'launcher', 'package.json'), 'utf8'));
  info.setFileVersion(`${version}.0`);
  info.setProductVersion(`${version}.0`);
  info.setStringValues({ lang: 1033, codepage: 1200 }, { ProductName: 'Trinity', FileDescription: 'Trinity', InternalName: 'Trinity', OriginalFilename: 'Trinity.exe', CompanyName: 'MagroNego', LegalCopyright: '© 2026 MagroNego' });
  info.outputToResourceEntries(res.entries);
  res.outputResource(file);
  writeFileSync(exe, Buffer.from(file.generate()));
}
const packed = `${dir}.zip`;
rmSync(packed, { force: true });
if (process.platform === 'win32') execFileSync('tar', ['-a', '-cf', packed, '-C', out, `Trinity-${target}`]); else execFileSync('zip', ['-q', '-r', '-9', packed, `Trinity-${target}`], { cwd: out });
console.log(`${dir}\n${packed}  ${(statSync(packed).size / 1e6).toFixed(0)} MB`);
