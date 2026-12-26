// Percorre TODOS os produtos do catálogo oficial no navegador: abre, faz as escolhas mínimas,
// adiciona à sacola e confere o valor contra um cálculo independente feito direto do JSON.
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
const { chromium } = createRequire(import.meta.url)('playwright')
const cat = JSON.parse(readFileSync(new URL('../src/data/catalogo.json', import.meta.url)))
const url = process.env.URL ?? 'http://localhost:4181/'
const G = Object.fromEntries(cat.groups.map((g) => [g.id, g]))
const brl = (c) => `R$ ${(c / 100).toFixed(2).replace('.', ',')}`
const b = await chromium.launch()
const falhas = []
let n = 0
const lote = cat.products.filter((p) => p.available)
await Promise.all(Array.from({ length: 6 }, async () => {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  const p = await c.newPage(); p.setDefaultTimeout(5000)
  p.on('pageerror', (e) => falhas.push(e.message))
  p.on('response', (r) => r.status() >= 400 && falhas.push(`${r.status()} ${r.url()}`))
  await p.goto(url)
  for (let x; (x = lote.shift()); ) {
    try {
      await p.evaluate(() => localStorage.clear()); await p.goto(url); await p.goto(`${url}#/produto/${x.id}`)
      const foot = p.locator('.cfg-foot .btn-green'); await foot.waitFor()
      let esperado = x.price
      for (let i = 0; i < 8; i++) {
        for (const id of x.groups) {
          const g = G[id]; const fs = p.locator(`[id="g-${id}"]`)
          if (g.min === 0 || !(await fs.count()) || (await fs.locator('input:checked').count())) continue
          let falta = g.min
          for (const o of g.options) {
            if (!falta || o.available === false) continue
            const linha = fs.locator('label', { has: p.getByText(o.name, { exact: true }) }).first()
            await linha.click(); esperado += o.price; falta--
            while (falta && (o.max ?? 1) > 1) { await fs.getByRole('button', { name: `Aumentar ${o.name}`, exact: true }).click(); esperado += o.price; falta-- ; if (o.max === 2) break }
          }
        }
        const ultimo = (await p.locator('.cfg.is-last').count()) > 0
        const etapa = await p.locator('.cfg-body > div').first().elementHandle()
        await foot.click()
        if (ultimo) break
        // espera a etapa anterior sair do DOM: sob carga, um tempo fixo lia a tela antiga
        await p.waitForFunction((e) => !e.isConnected, etapa)
      }
      await p.locator('dialog').waitFor({ state: 'detached' })
      const lido = (await p.locator('.cart-bar .money').innerText()).replace(/\s/g, ' ')
      if (lido !== brl(esperado)) falhas.push(`${x.name}: tela ${lido}, esperado ${brl(esperado)}`)
      n++
    } catch (e) { falhas.push(`${x.name}: ${e.message.split('\n').slice(0, 3).join(' ')}`) }
  }
  await c.close()
}))
await b.close()
console.log(`${n} produtos comprados até a sacola.`, falhas.length ? `\nFALHAS:\n${falhas.join('\n')}` : 'Todos os valores conferem.')
process.exitCode = falhas.length ? 1 : 0
