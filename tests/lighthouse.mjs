// Lighthouse em celular simulado (4G lento, CPU 4x). Uso: node tests/lighthouse.mjs url [url...]
import { launch } from 'chrome-launcher'
import lighthouse, { desktopConfig } from 'lighthouse'
const run = async (url, cfg, tag) => {
  const chrome = await launch({ chromePath: '/opt/pw-browsers/chromium', chromeFlags: ['--headless', '--no-sandbox'] })
  const r = await lighthouse(url, { port: chrome.port, onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'] }, cfg)
  const a = r.lhr.audits
  console.log(tag, url, Object.values(r.lhr.categories).map((c) => `${c.id}=${Math.round(c.score * 100)}`).join(' '),
    ...['first-contentful-paint', 'largest-contentful-paint', 'total-blocking-time', 'cumulative-layout-shift'].map((k) => `${k}=${a[k].displayValue}`))
  for (const [k, v] of Object.entries(a)) if (v.score !== null && v.score < 0.9 && v.scoreDisplayMode !== 'informative') console.log('   -', k, v.displayValue ?? '')
  await chrome.kill()
}
// em sequência: medições simultâneas disputariam CPU e falseariam o resultado
for (const u of process.argv.slice(2)) { await run(u, undefined, 'celular'); await run(u, desktopConfig, 'desktop') }
