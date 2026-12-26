// Fluxo completo na massa de teste. Requer `npm run build:demo` e o preview em :4180.
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const require = createRequire(import.meta.url)
const { chromium, devices } = require('playwright')
const axe = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
const url = process.env.URL ?? 'http://localhost:4180/'
const b = await chromium.launch()
const results = []
const test = async (name, fn, ctx = {}) => {
  const { block, ...opts } = ctx
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, ...opts })
  const p = await c.newPage()
  p.setDefaultTimeout(8000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  try { if (ctx.block) await p.route(ctx.block, (r) => r.abort()); await p.goto(url); await fn(p, c); if (!ctx.block) assert.deepEqual(errors, []); results.push(`ok    ${name}`) }
  catch (e) { results.push(`FALHA ${name}\n      ${String(e.message).split('\n').slice(0, 9).join('\n      ')}`); process.exitCode = 1 }
  await c.close()
}
const violations = async (p, where) => {
  await p.waitForTimeout(700)
  await p.evaluate(axe)
  const v = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] })).violations.map((x) => `${x.id}: ${x.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`))
  assert.deepEqual(v, [], where)
}
const tile = (p, n) => p.locator('.opt', { hasText: n }).first()
const foot = (p) => p.locator('.cfg-foot .btn-green')
const step = async (p) => { await foot(p).click(); await p.waitForTimeout(320) }
const card = (p, n) => p.getByRole('button', { name: `Escolher ${n}` })
const addSimple = async (p, n) => { await card(p, n).click(); await foot(p).click(); await p.locator('dialog').waitFor({ state: 'detached' }) }

await Promise.all([
  test('monta, volta sem perder escolhas, soma e persiste', async (p) => {
    await p.getByRole('button', { name: 'Montar meu açaí' }).click()
    await p.locator('.size', { hasText: '500 ml' }).click()
    await step(p)
    await step(p) // sem base: não avança
    await p.getByText('Falta escolher 1 opção aqui.').waitFor()
    await tile(p, 'Creme de cupuaçu').locator('label').click()
    await step(p)
    for (const n of ['Morango', 'Banana', 'Uva', 'Creme de ninho', 'Granola']) await tile(p, n).locator('label').click()
    await tile(p, 'Paçoca').locator('label').click() // sexta: bloqueia
    await p.getByText('Você já escolheu 5').waitFor()
    assert.equal(await p.locator('.opt.is-on').count(), 5)
    assert.ok(await tile(p, 'Kiwi').locator('input').isDisabled())
    await tile(p, 'Morango extra').locator('label').click()
    await p.getByRole('button', { name: 'Aumentar Morango extra' }).click()
    assert.match(await p.locator('.foot-total .money').innerText(), /20,99/) // 1555+100+2*222
    await p.locator('.steps button').first().click(); await p.waitForTimeout(320)
    await p.locator('.size', { hasText: '700 ml' }).click()
    await p.locator('.steps button').nth(2).click(); await p.waitForTimeout(320)
    assert.equal(await p.locator('.opt.is-on').count(), 6, 'escolhas mantidas na troca de tamanho')
    await step(p)
    await p.getByLabel('Observações').fill('morango separado')
    await p.getByRole('button', { name: /Aumentar Açaí/ }).click()
    assert.match(await foot(p).innerText(), /50,86/) // (1999+100+444)*2
    await foot(p).click()
    await p.locator('dialog').waitFor({ state: 'detached' })
    await p.reload()
    await p.getByRole('button', { name: /Ver sacola/ }).click()
    await p.getByText('Obs.: morango separado').waitFor()
    assert.match(await p.locator('.bag-foot .money').innerText(), /50,86/)
    await p.getByRole('button', { name: /^Editar/ }).click(); await p.waitForTimeout(400)
    await p.getByRole('button', { name: 'Alterar Escolha a base' }).click(); await p.waitForTimeout(320)
    await tile(p, 'Açaí tradicional').locator('label').click()
    await p.locator('.steps button').last().click(); await p.waitForTimeout(320)
    await foot(p).click()
    await p.getByText('Escolha a base: Açaí tradicional').waitFor()
    assert.match(await p.locator('.bag-foot .money').innerText(), /48,86/)
  }),
  test('sacola: quantidade, remover, desfazer e sugestão', async (p) => {
    await addSimple(p, 'Copo de teste: morango')
    await p.getByRole('button', { name: /Ver sacola/ }).last().click()
    await p.getByRole('button', { name: 'Aumentar Copo de teste: morango' }).click()
    await p.getByRole('button', { name: 'Adicionar Água de teste, R$ 2,22' }).click()
    assert.match(await p.locator('.bag-foot .money').innerText(), /31,10/)
    await p.getByRole('button', { name: 'Remover Água de teste' }).click()
    await p.waitForTimeout(400)
    assert.equal(await p.locator('.line').count(), 1)
    await p.getByRole('button', { name: 'Desfazer' }).click()
    await p.waitForTimeout(300)
    assert.equal(await p.locator('.line').count(), 2)
  }),
  test('checkout: mínimo, erros e mensagem do WhatsApp', async (p) => {
    await p.addInitScript(() => { window.open = (u) => { window.__wa = u; return null } })
    await p.reload()
    await addSimple(p, 'Copo de teste: morango')
    await p.goto(`${url}#/pedido`)
    await p.getByText('Faltam R$ 7,78 para o pedido mínimo').waitFor()
    await p.getByRole('button', { name: 'Adicionar mais itens' }).click()
    await p.getByRole('button', { name: 'Aumentar Copo de teste: morango' }).click()
    await p.locator('.bag-foot .btn').click()
    await p.getByRole('button', { name: 'Enviar pedido pelo WhatsApp' }).click()
    await p.getByText('Informe seu nome.').waitFor()
    assert.equal(await p.evaluate(() => document.activeElement.id), 'f-name')
    assert.equal(await p.evaluate(() => window.__wa), undefined)
    for (const [l, v] of [['Nome', 'Ana'], ['Telefone com DDD', '11999998888'], ['Rua', 'Rua A'], ['Número', '10'], ['Bairro', 'Centro']]) await p.getByLabel(l, { exact: true }).fill(v)
    await p.locator('.pay label', { hasText: 'Dinheiro' }).click()
    await p.getByRole('button', { name: 'Enviar pedido pelo WhatsApp' }).click()
    await p.getByText('Falta enviar no WhatsApp').waitFor()
    const text = decodeURIComponent((await p.evaluate(() => window.__wa)).split('text=')[1])
    for (const s of ['2x Copo de teste: morango', '28,88', 'Rua A, 10, Centro', 'Entrega: a confirmar pela loja', 'Pagamento: Dinheiro']) assert.ok(text.includes(s), `falta "${s}" em:\n${text}`)
    assert.ok(await p.getByRole('button', { name: /Ver sacola/, includeHidden: true }).count(), 'sacola não some antes da confirmação')
  }),
  test('busca por ingrediente e resultado vazio', async (p) => {
    const s = p.getByRole('searchbox')
    await s.fill('PACOCA')
    await p.getByRole('heading', { name: 'Copo de teste: crocante' }).waitFor()
    await s.fill('pizza')
    await p.getByText('Nada encontrado').waitFor()
    await p.getByRole('button', { name: 'Ver cardápio inteiro' }).click()
    await p.getByRole('heading', { name: 'Bebidas' }).waitFor()
  }),
  test('esgotado não abre nem por link direto', async (p) => {
    assert.ok(await p.getByRole('button', { name: 'Copo de teste: tropical, esgotado' }).isDisabled())
    await p.goto(`${url}#/produto/c3p`); await p.reload(); await p.waitForTimeout(500)
    assert.equal(await p.locator('dialog').count(), 0)
  }),
  test('voltar do navegador e Esc fecham o painel; foco retorna', async (p) => {
    await card(p, 'Copo de teste: morango').click()
    await p.locator('dialog').waitFor()
    await p.goBack(); await p.locator('dialog').waitFor({ state: 'detached' })
    await card(p, 'Copo de teste: morango').focus(); await p.keyboard.press('Enter')
    await p.locator('dialog').waitFor(); await p.keyboard.press('Escape')
    await p.locator('dialog').waitFor({ state: 'detached' })
    assert.match(await p.evaluate(() => document.activeElement.getAttribute('aria-label')), /Copo de teste: morango/)
  }),
  test('navegação por categoria marca a seção certa', async (p) => {
    for (const n of ['Bebidas', 'Copos com complementos', 'Promoções']) {
      await p.locator('.rail button', { hasText: n }).click(); await p.waitForTimeout(1900)
      assert.equal(await p.locator('.rail [aria-current=true]').innerText(), n)
      const y = await p.locator('h2', { hasText: n }).first().evaluate((e) => e.getBoundingClientRect().top)
      assert.ok(y > 90 && y < 420, `${n} em y=${y}`)
    }
  }),
  test('primeira ida do produto direto à sacola remove o painel anterior', async (p) => {
    for (const r of ['#/monte', '#/sacola', '#/monte', '']) {
      await p.evaluate((x) => { location.hash = x }, r); await p.waitForTimeout(900)
      assert.equal(await p.locator('dialog').count(), r ? 1 : 0, `painéis em "${r}"`)
    }
  }),
  test('trocas rápidas de painel não deixam painel preso', async (p) => {
    for (let k = 0; k < 6; k++) {
      for (const [r, ms] of [['#/monte', 40], ['#/sacola', 90], ['#/monte', 160], ['#/pedido', 30], ['#/sacola', 10], ['#/monte', 200], ['#/sacola', 60 * k]]) { await p.evaluate((x) => { location.hash = x }, r); await p.waitForTimeout(ms) }
      await p.waitForFunction(() => document.querySelectorAll('dialog').length === 1)
      assert.equal(await p.locator('dialog').getAttribute('aria-label'), 'Sacola')
      assert.ok(await p.evaluate(() => { const r = document.querySelector('.sheet').getBoundingClientRect(); return r.bottom <= innerHeight + 1 || new Promise((ok) => setTimeout(() => ok(document.querySelector('.sheet').getBoundingClientRect().bottom <= innerHeight + 1), 600)) }))
      await p.evaluate(() => { location.hash = '' }); await p.locator('dialog').waitFor({ state: 'detached' })
    }
  }),
  test('todos os botões da home respondem', async (p) => {
    const names = await p.locator('main button:not(:disabled), header button, nav.tabs button').count()
    for (let i = 0; i < names; i++) {
      const x = p.locator('main button:not(:disabled), header button, nav.tabs button').nth(i)
      if (!(await x.isVisible())) continue
      await x.evaluate((e) => e.click()); await p.waitForTimeout(60)
      // o endereço muda na hora; o painel pode demorar mais (carregamento sob demanda)
      if (await p.evaluate(() => location.hash.startsWith('#/'))) { await p.locator('dialog[open]').waitFor(); await p.keyboard.press('Escape'); await p.locator('dialog').waitFor({ state: 'detached' }) }
    }
  }),
  test('acessibilidade: home, configurador, sacola e checkout (celular)', async (p) => {
    await p.evaluate(() => document.querySelectorAll('.reveal').forEach((e) => e.classList.add('in')))
    await violations(p, 'home')
    await card(p, 'Dupla promocional de teste').click(); await violations(p, 'complementos')
    await p.goto(`${url}#/monte`); await p.waitForTimeout(500); await violations(p, 'tamanho')
    await p.keyboard.press('Escape'); await p.locator('dialog').waitFor({ state: 'detached' })
    await addSimple(p, 'Copo de teste: morango'); await p.waitForTimeout(4200)
    await p.goto(`${url}#/sacola`); await violations(p, 'sacola')
    await p.goto(`${url}#/pedido`); await violations(p, 'checkout')
  }),
  test('acessibilidade: home no desktop', async (p) => {
    await p.evaluate(() => document.querySelectorAll('.reveal').forEach((e) => e.classList.add('in')))
    await violations(p, 'home')
  }, { viewport: { width: 1440, height: 900 } }),
  ...[[320, 568], [360, 740], [375, 667], [414, 896], [768, 1024], [844, 390], [1024, 768], [1366, 768], [1920, 1080], [2560, 1080], [3440, 1440]].map(([width, height]) =>
    test(`sem rolagem lateral e alvos de toque em ${width}x${height}`, async (p) => {
      const over = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      assert.ok((await over()) <= 0, `home sobra ${await over()}px`)
      const small = await p.evaluate(() => [...document.querySelectorAll('button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.height < 43.5 || r.width < 43.5) }).map((e) => e.className || e.textContent))
      assert.deepEqual(small, [])
      await p.goto(`${url}#/monte`); await foot(p).waitFor(); await p.waitForTimeout(600)
      const r = await foot(p).boundingBox()
      assert.ok(r.y + r.height <= height && r.x + r.width <= width, 'botão principal fora da tela')
      const body = await p.locator('.cfg-body').boundingBox()
      assert.ok(body.height > 90, `área útil do configurador com ${body.height}px`)
    }, { viewport: { width, height } })),
  test('movimento reduzido', async (p) => {
    const d = await p.locator('.hero-float').evaluate((e) => getComputedStyle(e).animationIterationCount)
    assert.equal(d, '1')
    await addSimple(p, 'Copo de teste: morango')
  }, { reducedMotion: 'reduce' }),
  test('sem o motor de animação a compra continua', async (p) => {
    await addSimple(p, 'Copo de teste: morango')
    await p.getByRole('button', { name: /Ver sacola/ }).last().click()
    await p.locator('.bag-foot .btn').click()
    await p.getByText('Faltam R$ 7,78').waitFor()
  }, { block: /motion-.*\.js/ }),
  test('iPhone: arrastar para baixo fecha o painel', async (p) => {
    await card(p, 'Copo de teste: morango').click(); await p.waitForTimeout(700)
    const g = await p.locator('.grab').boundingBox()
    await p.mouse.move(g.x + g.width / 2, g.y + 10); await p.mouse.down()
    await p.mouse.move(g.x + g.width / 2, g.y + 120, { steps: 6 }); await p.mouse.move(g.x + g.width / 2, g.y + 330, { steps: 6 }); await p.mouse.up()
    await p.locator('dialog').waitFor({ state: 'detached' })
  }, devices['iPhone 14']),
])
await b.close()
console.log(results.sort().join('\n'))
