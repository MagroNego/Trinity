/** A documentação confere com o código: nomes, padrões, limites e trechos que compilam. */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { MAX_CONTACT, MAX_DIRECTIONAL, MAX_POINT } from '../../src/engine';
import { NO_OPTICS } from '../../src/engine/ascii/optics';
import { MaterialLibrary } from '../../src/engine/materials/library';
import { PATTERN_KINDS } from '../../src/engine/materials/patterns';
import { SHADOW_HEIGHTS } from '../../src/engine/scene/shadow';
import { Weather } from '../../src/engine/scene/weather';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = (path: string) => readFileSync(root + path, 'utf8');
const doc = read('docs/api.md'), source = read('src/engine/engine.ts');

/** Valor da coluna "Padrão" na linha de `name`. */
function documented(name: string): string {
  const line = doc.split('\n').find((l) => l.startsWith(`| \`${name}\` |`));
  if (!line) throw new Error(`sem linha para ${name}`);
  return line.split('|')[2]!.replaceAll('`', '').trim();
}
/** Nomes dos campos de uma interface, escrita em uma ou em várias linhas. */
function fields(file: string, name: string): string[] {
  const body = new RegExp(`export interface ${name}[^{]*\\{(.*\\}$|[\\s\\S]*?\\n\\})`, 'm').exec(read(file))?.[1];
  if (!body) throw new Error(`interface ${name} não encontrada`);
  const plain = body.replace(/\/\*[\s\S]*?\*\//g, '');
  return [...plain.matchAll(/(?:^|[;\n]) *(\w+)\??:/g)].map((m) => m[1]!);
}

describe('docs/api.md', () => {
  it('fala de tudo que a engine exporta como valor', () => {
    const index = read('src/engine/index.ts');
    const names = [...index.matchAll(/^export \{(.*?)\}/gm)].flatMap((m) => m[1]!.split(',').map((n) => n.trim()).filter((n) => n && !n.startsWith('type ')));
    expect(names.length).toBeGreaterThan(8);
    expect(names.filter((n) => n !== 'GridCamera' && !doc.includes(n))).toEqual([]);
  });

  it.each([
    ['src/engine/engine.ts', 'AsciiEngineOptions'], ['src/engine/engine.ts', 'AddOptions'],
    ['src/engine/materials/library.ts', 'AsciiMaterialDef'], ['src/engine/materials/library.ts', 'SurfacePattern'],
    ['src/engine/materials/library.ts', 'SurfaceDetail'], ['src/engine/materials/library.ts', 'WaterDef'], ['src/engine/scene/loose-glyphs.ts', 'LooseGlyphsOptions'],
    ['src/engine/animation/walk-animator.ts', 'WalkAnimatorOptions'], ['src/engine/animation/walk-animator.ts', 'LegBones'],
  ])('%s: cita todo campo de %s', (file, name) => {
    const all = fields(file, name);
    expect(all.length).toBeGreaterThan(1);
    expect(all.filter((f) => !new RegExp(`\\b${f}\\b`).test(doc))).toEqual([]);
  });

  it('cita todo método e propriedade pública de AsciiEngine', () => {
    const body = source.slice(source.indexOf('export class AsciiEngine'));
    const lines = body.split('\n'), names: string[] = [];
    lines.forEach((l, i) => {
      const m = /^ {2}(?:readonly )?(\w+)!?(?:<[^>]*>)?(?:\(|[:=]| =)/.exec(l);
      if (!m || m[1] === 'constructor') return;
      let j = i - 1;
      while (/^ {3}\*/.test(lines[j]!)) j--;
      if (!lines.slice(j, i).some((c) => c.includes('@internal'))) names.push(m[1]!);
    });
    expect(names).toEqual(expect.arrayContaining(['scene', 'camera', 'materials', 'wash', 'add', 'contact', 'remove', 'render', 'dispose']));
    expect(names.filter((n) => !new RegExp(`\`${n}[\`(]`).test(doc))).toEqual([]);
  });

  it('os padrões dos materiais são os do código', () => {
    const plain = new MaterialLibrary().define('x', { glyphs: ' @', color: '#fff', pattern: { kind: 'cells', size: [1, 1] } });
    for (const name of ['gamma', 'variety', 'contour', 'crease', 'inner', 'hold', 'glow'] as const) expect(Number(documented(name)), name).toBe(plain[name]);
    expect(JSON.parse(documented('ink'))).toEqual(plain.ink);
    for (const name of ['strength', 'relief', 'grain'] as const) expect(Number(documented(name)), name).toBe(plain.pattern![name]);
    for (const kind of PATTERN_KINDS) expect(doc).toContain(`\`${kind}\``);
  });

  it('os padrões de profundidade e clima são os do código', () => {
    const depth = /readonly depth = \{(.*?)\}/.exec(source)![1]!;
    for (const [, name, value] of depth.matchAll(/(\w+): ([\d.]+)/g)) expect(documented(name!), name).toBe(value);
    expect(doc).toContain(`\`engine.wash\` (padrão \`${/ {2}wash = ([\d.]+)/.exec(source)![1]}\`)`);
    const w = new Weather();
    for (const name of ['density', 'height', 'base', 'patches'] as const) expect(Number(documented(`fog.${name}`)), name).toBe(w.fog[name]);
    for (const name of ['amount', 'speed', 'length'] as const) expect(Number(documented(`rain.${name}`)), name).toBe(w.rain[name]);
    expect(documented('fog.color')).toBe(`#${w.fog.color.getHexString()}`);
    expect(documented('rain.color')).toBe(`#${w.rain.color.getHexString()}`);
  });

  it('os padrões da luz e da lente são os do código', () => {
    for (const [name, value] of Object.entries(NO_OPTICS)) expect(Number(documented(name)), name).toBe(value);
    expect(Number(documented('wet'))).toBe(new Weather().wet);
  });

  it('os limites são os do código', () => {
    expect(doc).toContain(`${MAX_DIRECTIONAL} (\`MAX_DIRECTIONAL\`)`);
    expect(doc).toContain(`${MAX_POINT} na tela (\`MAX_POINT\`)`);
    expect(doc).toContain(`até ${MAX_CONTACT} na tela (\`MAX_CONTACT\`)`);
    expect(doc).toContain(`entre as alturas ${SHADOW_HEIGHTS[0]} e ${SHADOW_HEIGHTS[1]}`);
  });

  it('a quantidade de glifos e de materiais é a que a biblioteca aceita', () => {
    const [, low, high] = /De (\d+) a (\d+) caracteres ASCII/.exec(doc)!, most = Number(/Até (\d+) materiais/.exec(doc)![1]);
    const lib = new MaterialLibrary(), all = Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i)).filter((c) => !'/\\|-()'.includes(c)).join('');
    let made = 0;
    const accepts = (count: number) => { try { lib.define(`m${made}`, { glyphs: all.slice(0, count), color: '#fff' }); made++; return true; } catch { return false; } };
    expect([accepts(Number(low) - 1), accepts(Number(low)), accepts(Number(high)), accepts(Number(high) + 1)]).toEqual([false, true, true, false]);
    while (made < most) expect(accepts(2)).toBe(true);
    expect(accepts(2)).toBe(false);
  });

  it('as mensagens de erro citadas existem no código', () => {
    const code = ['engine.ts', 'materials/library.ts', 'scene/lights.ts', 'animation/walk-animator.ts'].map((f) => read(`src/engine/${f}`)).join('\n');
    const table = doc.slice(doc.indexOf('## Avisos e erros')).split('\n').filter((l) => l.startsWith('| `'));
    expect(table.length).toBeGreaterThan(4);
    for (const line of table) for (const part of /^\| `([^`]+)`/.exec(line)![1]!.split('"..."')) expect(code).toContain(part.trim().replace(/^osso$/, 'osso "'));
  });

  it('todos os trechos de TypeScript compilam', () => {
    const out = `${root}saida/docs`;
    rmSync(out, { recursive: true, force: true });
    mkdirSync(out, { recursive: true });
    // O que os trechos soltos supõem que o jogo já tem. Trecho completo, com a sua `engine`, não leva isto.
    const context = `import type { Object3D, Vector3 } from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import type { AsciiEngine as Engine } from 'glifo3d';
declare const engine: Engine, canvas: HTMLCanvasElement, hero: Object3D, rock: Object3D, house: Object3D, lamp: Object3D, torch: Object3D;
declare const direction: Vector3, right: number, up: number, speed: number, dt: number, gltf: GLTF;
`;
    const blocks = [...doc.matchAll(/```ts\n([\s\S]*?)```/g)].map((m) => m[1]!);
    expect(blocks.length).toBeGreaterThan(8);
    blocks.forEach((code, i) => {
      const own = [...code.matchAll(/^const (?:\{ )?(engine|hero|canvas)\b/gm)].map((m) => m[1]!);
      let before = own.includes('canvas') ? '' : context;
      for (const name of own) before = before.replace(new RegExp(`${name}: [^,;]+, |, ${name}: [^,;]+`), '');
      writeFileSync(`${out}/trecho-${i + 1}.ts`, `${before}${code}\nexport {};\n`);
    });
    writeFileSync(`${out}/tsconfig.json`, JSON.stringify({ extends: '../../tsconfig.json', compilerOptions: { noUnusedLocals: false, noUnusedParameters: false }, include: ['*.ts'] }));
    let errors = '';
    try { execFileSync(process.execPath, [`${root}node_modules/typescript/bin/tsc`, '--noEmit', '-p', out], { encoding: 'utf8' }); } catch (e) { errors = (e as { stdout: string }).stdout; }
    expect(errors).toBe('');
  }, 60_000);
});

it('o estilo da tela de carregamento não vale fora dela: ele fica na página o jogo inteiro', () => {
  const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8'), css = html.slice(html.indexOf('<style>') + 7, html.indexOf('</style>')).replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '').replace(/@media[^{]*\{/g, '');
  const loose = [...css.matchAll(/([^{}]+)\{[^{}]*\}/g)].flatMap((m) => m[1]!.split(',')).map((x) => x.trim()).filter((x) => x && !x.startsWith('#boot') && !/^(html|body)$/.test(x));
  expect(loose).toEqual([]);
});
