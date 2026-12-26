// Capturas do site oficial para revisão visual: node scripts/telas.mjs [url]
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
const { chromium } = createRequire(import.meta.url)('playwright')
const url = process.argv[2] ?? 'http://localhost:4181/'
mkdirSync('.shots', { recursive: true })
const b = await chromium.launch()
const flow = async (tag, w, h, touch) => {
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: !!touch, isMobile: !!touch })
  const p = await c.newPage()
  p.on('pageerror', (e) => console.log('ERRO', tag, e.message))
  p.on('requestfailed', (r) => console.log('FALHOU', r.url()))
  p.setDefaultTimeout(6000)
  await p.goto(url); await p.waitForTimeout(1200)
  await p.screenshot({ path: `.shots/${tag}-hero.png` })
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)) } scrollTo(0, 0) })
  await p.waitForTimeout(900)
  await p.screenshot({ path: `.shots/${tag}-full.png`, fullPage: true })
  const shot = async (n) => { await p.waitForTimeout(650); await p.screenshot({ path: `.shots/${tag}-${n}.png` }) }
  const next = async () => { await p.locator('.cfg-foot .btn-green').click(); await p.waitForTimeout(350) }
  const pick = (n) => p.locator('.opt', { hasText: n }).first().locator('label').click()
  await p.evaluate(() => { location.hash = '#/monte' }); await shot('c1')
  await p.locator('.size', { hasText: '500 ml' }).click(); await next()
  await pick('Açaí natural'); await next()
  await shot('c2')
  for (const n of ['Banana', 'Kiwi', 'Granola', 'Creme de Ninho', 'Leite condensado']) await pick(n)
  await p.locator('.jump button').first().click(); await shot('c3')
  await next(); await shot('c4')
  await p.locator('.review label', { hasText: 'Com Colher' }).first().click(); await next(); await p.waitForTimeout(500)
  await p.evaluate(() => { location.hash = '#/produto/kit-kat' }); await shot('kit')
  await p.locator('.size', { hasText: '500 ml' }).click(); await next(); await next(); await shot('kit2')
  await p.locator('.sheet-close').click(); await p.waitForTimeout(500)
  await p.evaluate(() => { location.hash = '#/sacola' }); await shot('bag')
  await p.locator('.bag-foot .btn').click(); await shot('checkout')
  await p.evaluate(() => document.querySelector('.bag-body').scrollTo(0, 9999)); await shot('checkout2')
}
await Promise.all([flow('m', 390, 844, true), flow('d', 1440, 900)])
await b.close()
