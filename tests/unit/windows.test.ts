/** As ferramentas acham a pasta do projeto e o navegador no Windows e no Linux, sem precisar estar em um deles. */
import { describe, expect, it } from 'vitest';
// @ts-expect-error módulo .mjs de ferramenta, sem tipos
import { findBrowser, rootOf } from '../../tools/browser.mjs';

const ENV = { ProgramFiles: 'C:\\Program Files', 'ProgramFiles(x86)': 'C:\\Program Files (x86)', LOCALAPPDATA: 'C:\\Users\\ana\\AppData\\Local' };
const windows = (...files: string[]) => findBrowser({ platform: 'win32', env: ENV, exists: (p: string) => files.includes(p) }) as string;
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

describe('ferramentas no Windows', () => {
  it('a pasta do projeto vem com a letra do disco, sem barra na frente e com os espaços de volta', () => {
    expect(rootOf('file:///C:/Meus%20jogos/trinity/tools/browser.mjs', true)).toBe('C:\\Meus jogos\\trinity\\');
    expect(rootOf('file:///home/ana/trinity/tools/browser.mjs', false)).toBe('/home/ana/trinity/');
  });
  it('acha o Chrome, inclusive o instalado só para a pessoa, e na falta dele o Edge', () => {
    expect(windows(EDGE, CHROME)).toBe(CHROME);
    expect(windows(`${ENV.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`)).toBe(`${ENV.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`);
    expect(windows(EDGE)).toBe(EDGE);
  });
  it('CHROME_PATH manda; sem navegador nenhum, o erro diz o que fazer', () => {
    expect(findBrowser({ platform: 'win32', env: { ...ENV, CHROME_PATH: 'D:\\b.exe' }, exists: () => true })).toBe('D:\\b.exe');
    expect(() => windows()).toThrow(/CHROME_PATH/);
  });
});
