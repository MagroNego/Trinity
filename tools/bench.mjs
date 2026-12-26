/**
 * Mede o tempo de quadro em 1920x1080, sem limite de vsync, com a câmera andando.
 *
 * Uso: npm run bench                     (janela visível, GPU de verdade)
 *      npm run bench -- --seconds 30     (padrão: 15 s)
 *      npm run bench -- --sizes p,m,g    (padrão: só o M, o tamanho escolhido)
 *      npm run bench -- --moods "fog;rain" (padrão: limpo;tudo;luta;luta:equilibrado;passeio: o quintal sem e com os
 *                                     efeitos, e a arena com ondas e valquíria nos perfis Cinema, o do jogo, e Equilibrado;
 *                                     `passeio` corre pelo Bosque aberto, com o terreno sendo montado; `luta:leve` mede o perfil Leve, e `luta:cinema:andar9`, outro lugar)
 *      npm run bench -- --headless       (só para conferir que o script roda)
 *      CHROME_PATH=/usr/bin/brave npm run bench
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { open } from './browser.mjs';

const args = process.argv.slice(2);
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const seconds = Number(opt('--seconds', 15)), warmup = Number(opt('--warmup', 3));
const TARGET = 1000 / 60;

const s = await open({
  headless: args.includes('--headless'),
  args: ['--disable-frame-rate-limit', '--disable-gpu-vsync', '--ignore-gpu-blocklist', '--window-size=1920,1080',
    '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'],
});
try {
  const page = await (await s.browser.newContext({ viewport: null })).newPage();
  await page.goto(`${s.url}bench.html`);
  await page.waitForFunction(() => window.benchInfo, null, { timeout: 60_000 });
  const info = await page.evaluate(() => window.benchInfo);
  const software = /swiftshader|llvmpipe|softpipe|software/i.test(info.gpu);
  console.log(`GPU: ${info.gpu}\nImagem: ${info.width}x${info.height}   ${seconds} s por medição\n`);
  if (software) console.log('ATENÇÃO: desenho por CPU, sem GPU. Os números abaixo NÃO valem para a meta.\n');
  else if (!/6650/.test(info.gpu)) console.log('Aviso: a GPU detectada não parece ser a RX 6650 XT da meta.\n');

  const f = (x) => x.toFixed(2).padStart(7);
  const line = (name, m) => console.log(`  ${name.padEnd(9)} p50 ${f(m.p50)}   p95 ${f(m.p95)}   p99 ${f(m.p99)}   máx ${f(m.max)} ms   (${m.count} quadros)`);
  const results = [];
  for (const key of opt('--sizes', 'm').split(',')) for (const mood of opt('--moods', 'limpo;tudo;luta;luta:equilibrado;passeio').split(';')) {
    const r = await page.evaluate(([k, m, n, w]) => window.bench(k, m, n, w), [key, mood, seconds, warmup]);
    results.push(r);
    console.log(`Célula ${r.cell}, cena ${r.mood}`);
    line('quadro', r.interval);
    line('CPU', r.cpu);
    if (r.gpu) line('GPU', r.gpu); else console.log('  GPU       o navegador não expôs o cronômetro da GPU');
    if (!software) console.log(`  60 FPS:   ${r.interval.p99 <= TARGET ? 'ATINGIDO (p99' : 'NÃO ATINGIDO (p99'} ${r.interval.p99 <= TARGET ? '<=' : '>'} 16,67 ms)`);
    console.log();
  }
  mkdirSync('saida', { recursive: true });
  const file = `saida/medicao-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
  writeFileSync(file, JSON.stringify({ ...info, software, seconds, results }, null, 2));
  console.log(`Gravado em ${file}`);
} finally {
  await s.close();
}
