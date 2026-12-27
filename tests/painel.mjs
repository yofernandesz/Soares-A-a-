// Painel administrativo de ponta a ponta, contra o emulador do Firebase (portas 9099 e 8080)
// e o build "painel" servido em :4184. Ver docs/painel.md.
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const { chromium } = createRequire(import.meta.url)('playwright')
const axe = readFileSync(new URL('../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8')
const SITE = process.env.URL ?? 'http://localhost:4184/'
const AUTH = 'http://127.0.0.1:9099', FS = 'http://127.0.0.1:8080/v1/projects/demo-soares/databases/(default)/documents'
const req = async (url, method = 'GET', body, token) => { const r = await fetch(url, { method, headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) }); return { s: r.status, b: await r.json().catch(() => ({})) } }

await fetch(`${AUTH}/emulator/v1/projects/demo-soares/accounts`, { method: 'DELETE', headers: { authorization: 'Bearer owner' } })
await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-soares/databases/(default)/documents', { method: 'DELETE' })
const conta = async (email) => (await req(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=x`, 'POST', { email, password: 'senha-forte-1', returnSecureToken: true })).b
const [ana, bia, intruso] = await Promise.all(['ana@teste.com', 'bia@teste.com', 'intruso@teste.com'].map(conta))
for (const u of [ana, bia]) assert.equal((await req(`${FS}/administradores/${u.localId}`, 'PATCH', { fields: { nome: { stringValue: 'x' } } }, 'owner')).s, 200)

let falhas = 0
const test = async (nome, f) => { try { await f(); console.log('ok   ', nome) } catch (e) { falhas++; console.log('FALHA', nome, '\n     ', e.message.split('\n').slice(0, 6).join('\n      ')) } }
const doc = `${FS}/cardapio/edicoes`
const corpo = (v = {}) => ({ fields: { valores: { mapValue: { fields: v } } } })

/* ---------- quem pode o quê, direto no servidor, sem passar pela tela ---------- */
await test('servidor recusa visitante, conta comum e token falso', async () => {
  for (const t of [undefined, intruso.idToken]) assert.equal((await req(doc, 'PATCH', corpo(), t)).s, 403)
  assert.ok((await req(doc, 'PATCH', corpo(), 'abc.def.ghi')).s >= 400) // o emulador responde diferente do serviço real a token malformado
  assert.equal((await req(doc)).s, 404, 'nada foi gravado')
})
await test('conta comum não consegue se tornar administradora nem ver a lista', async () => {
  assert.equal((await req(`${FS}/administradores/${intruso.localId}`, 'PATCH', { fields: {} }, intruso.idToken)).s, 403)
  assert.equal((await req(`${FS}/administradores/${ana.localId}`, 'GET', undefined, intruso.idToken)).s, 403)
  assert.equal((await req(`${FS}/administradores`, 'GET', undefined, intruso.idToken)).s, 403)
  assert.equal((await req(`${FS}/administradores`)).s, 403)
})
await test('administrador só grava edições: nada de campos extras, exclusão ou outras coleções', async () => {
  assert.equal((await req(doc, 'PATCH', { fields: { outro: { stringValue: 'x' } } }, ana.idToken)).s, 403)
  assert.equal((await req(doc, 'PATCH', { fields: { valores: { stringValue: 'x' } } }, ana.idToken)).s, 403)
  assert.equal((await req(`${FS}/cardapio/outro`, 'PATCH', corpo(), ana.idToken)).s, 403)
  assert.equal((await req(`${FS}/administradores/${intruso.localId}`, 'PATCH', { fields: {} }, ana.idToken)).s, 403)
  assert.equal((await req(doc, 'PATCH', corpo(), ana.idToken)).s, 200)
  assert.equal((await req(doc, 'DELETE', undefined, ana.idToken)).s, 403)
  assert.equal((await req(doc)).s, 200)
})

/* ---------- telas ---------- */
const b = await chromium.launch()
const pagina = async (w = 1280, h = 900) => { const p = await (await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' })).newPage(); p.setDefaultTimeout(7000); p.on('pageerror', (e) => { falhas++; console.log('ERRO', e.message) }); return p }
const entrar = async (p, email, senha = 'senha-forte-1') => { await p.goto(`${SITE}admin/`); await p.getByLabel('E-mail').fill(email); await p.getByLabel('Senha', { exact: true }).fill(senha); await p.getByRole('button', { name: 'Entrar' }).click() }
const abrir = async (p, id) => { await p.evaluate((x) => { location.hash = `#/${x}` }, id); await p.locator('.editor h2').waitFor() }
const salvar = async (p) => { await p.getByRole('button', { name: 'Salvar', exact: true }).click(); await p.getByText('Alterações publicadas').waitFor() }
const cartao = (p, nome) => p.locator('.card', { has: p.getByRole('heading', { name: nome, exact: true }) }).first()
const semViolacao = async (p, onde) => { await p.evaluate(axe); const v = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] })).violations.map((x) => `${x.id}: ${x.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`)); assert.deepEqual(v, [], onde) }

await test('senha errada e conta sem permissão não entram; não há tela de cadastro', async () => {
  const p = await pagina()
  await entrar(p, 'ana@teste.com', 'errada'); await p.getByText('E-mail ou senha incorretos.').waitFor()
  await semViolacao(p, 'entrada')
  assert.equal(await p.getByText(/cadastr|criar conta/i).count(), 0)
  await entrar(p, 'intruso@teste.com'); await p.getByText('não tem permissão de administrador').waitFor()
  assert.equal(await p.locator('.panel').count(), 0); assert.equal(await p.evaluate(() => sessionStorage.length), 0)
  await p.reload(); await p.getByLabel('E-mail').waitFor()
})
await test('esqueci a senha não revela quem é administrador', async () => {
  const p = await pagina(); await p.goto(`${SITE}admin/`)
  for (const e of ['ana@teste.com', 'ninguem@teste.com']) { await p.getByLabel('E-mail').fill(e); await p.getByRole('button', { name: 'Esqueci a senha' }).click(); await p.getByText('Se este e-mail for de um administrador').waitFor() }
})

const p = await pagina(); const site = await pagina(390, 844)
await test('edita descrição, observação e valor, e o site aberto mostra e cobra o novo preço', async () => {
  await site.goto(SITE); await cartao(site, 'Perfeição').getByText('R$ 23,00').waitFor()
  await entrar(p, 'ana@teste.com'); await p.getByText('Escolha um produto').waitFor()
  await abrir(p, 'perfeicao')
  await p.getByLabel('Descrição', { exact: true }).fill('Descrição do painel.'); await p.getByLabel('Observação', { exact: true }).fill('Hoje sem uva')
  await p.locator('.money-in-box input').first().fill('21,90')
  await p.getByText('3 alterações para salvar').waitFor(); await semViolacao(p, 'painel'); await salvar(p)
  // volta à aba depois de mais de um minuto
  await site.clock.install(); await site.evaluate(() => { const o = Date.now; Date.now = () => o() + 120000; document.dispatchEvent(new Event('visibilitychange')) })
  const c = cartao(site, 'Perfeição'); await c.getByText('R$ 21,90').waitFor(); await c.getByText('Hoje sem uva').waitFor(); await c.getByText('Descrição do painel.').waitFor()
})
await test('visita nova já abre com o preço editado e a sacola cobra esse valor', async () => {
  const s = await pagina(390, 844); const vistos = []
  await s.exposeFunction('viu', (t) => vistos.push(t))
  await s.addInitScript(() => new MutationObserver(() => { const e = [...document.querySelectorAll('.card h3')].find((x) => x.textContent === 'Perfeição'); if (e) window.viu(e.closest('.card').querySelector('.price b').textContent.replace(/\s/g, ' ')) }).observe(document, { childList: true, subtree: true, characterData: true }))
  await s.goto(SITE); await cartao(s, 'Perfeição').waitFor(); await s.waitForTimeout(600)
  assert.deepEqual([...new Set(vistos)], ['R$ 21,90'], 'preço antigo apareceu antes do novo')
  await s.goto(`${SITE}#/produto/perfeicao`); await s.locator('.size').first().click()
  const f = s.locator('.cfg-foot .btn-green'); await f.click(); await s.waitForTimeout(500); await f.click(); await s.waitForTimeout(500)
  if (await s.locator('.opt', { hasText: 'Sem colher' }).count()) await s.locator('.opt', { hasText: 'Sem colher' }).locator('label').click()
  await f.click(); await s.locator('.cart-bar').getByText('R$ 21,90').waitFor()
})
await test('valor inválido e de/por incoerente não são salvos', async () => {
  await abrir(p, 'perfeicao'); const i = p.locator('.money-in-box input').first()
  for (const [v, m] of [['abc', 'Digite um valor'], ['0', 'não pode ser zero'], ['5000', 'O máximo']]) { await i.fill(v); await p.getByText(m).waitFor() }
  await p.getByRole('button', { name: 'Salvar', exact: true }).click(); await p.waitForTimeout(200)
  assert.equal(await i.evaluate((e) => e === document.activeElement), true, 'foco no erro')
  await p.getByRole('button', { name: 'Descartar' }).click(); assert.equal(await i.inputValue(), '21,90')
})
await test('promoção: valor sem desconto menor que o atual é recusado', async () => {
  const id = JSON.parse(readFileSync(new URL('../src/data/catalogo.json', import.meta.url))).products.find((x) => x.price > 0 && x.originalPrice).id
  await abrir(p, id); await p.getByLabel('Valor sem desconto').fill('1,00'); await p.getByText('Precisa ser maior que o valor atual').waitFor()
  await p.getByRole('button', { name: 'Descartar' }).click()
})
await test('recarregar mantém o acesso; voltar ao original desfaz no site', async () => {
  await p.reload(); await abrir(p, 'perfeicao'); assert.equal(await p.getByLabel('Descrição', { exact: true }).inputValue(), 'Descrição do painel.')
  for (let n; (n = await p.locator('.undo').count()); ) { await p.locator('.undo').first().click(); await p.waitForTimeout(50); assert.ok((await p.locator('.undo').count()) < n) }
  await salvar(p); const s = await pagina(390, 844); await s.goto(SITE); await cartao(s, 'Perfeição').getByText('R$ 23,00').waitFor(); assert.equal(await s.getByText('Hoje sem uva').count(), 0)
  assert.deepEqual((await req(doc)).b.fields.valores.mapValue, {})
})
await test('dois administradores ao mesmo tempo não apagam o trabalho um do outro', async () => {
  const q = await pagina(); await entrar(q, 'bia@teste.com'); await abrir(q, 'kit-kat'); await abrir(p, 'ovomaltine')
  await q.getByLabel('Observação', { exact: true }).fill('da Bia'); await p.getByLabel('Observação', { exact: true }).fill('da Ana'); await salvar(q); await salvar(p)
  assert.deepEqual(Object.keys((await req(doc)).b.fields.valores.mapValue.fields).sort(), ['p:kit-kat:observacao', 'p:ovomaltine:observacao'])
})
await test('adicional compartilhado avisa onde mais vale', async () => {
  await abrir(p, 'perfeicao'); await p.locator('summary', { hasText: 'Frutas' }).click(); await p.getByText(/Vale também para outros \d+ produtos/).first().waitFor()
})
await test('texto com HTML aparece como texto', async () => {
  await abrir(p, 'perfeicao'); await p.getByLabel('Descrição', { exact: true }).fill('<img src=x onerror=alert(1)>'); await salvar(p)
  const s = await pagina(390, 844); let alerta = false; s.on('dialog', (d) => { alerta = true; void d.dismiss() }); await s.goto(SITE); await cartao(s, 'Perfeição').getByText('<img src=x').waitFor(); assert.equal(alerta, false)
})
await test('acesso retirado no meio do uso: o servidor recusa e o painel fecha', async () => {
  await req(`${FS}/administradores/${ana.localId}`, 'DELETE', undefined, 'owner')
  await p.getByLabel('Observação', { exact: true }).fill('não pode'); await p.getByRole('button', { name: 'Salvar', exact: true }).click()
  await p.getByText('não vale mais').waitFor(); assert.equal(await p.locator('.panel').count(), 0)
  assert.ok(!JSON.stringify((await req(doc)).b).includes('não pode'))
})
await test('sem o Firebase o cardápio abre assim mesmo', async () => {
  const s = await pagina(390, 844); await s.route('**://127.0.0.1:8080/**', (r) => r.abort()); await s.goto(SITE); await cartao(s, 'Perfeição').getByText('R$ 23,00').waitFor()
})
await test('painel sem rolagem lateral e com alvos de toque adequados', async () => {
  await Promise.all([[320, 568], [390, 844], [768, 1024], [1024, 768], [1920, 1080]].map(async ([w, h]) => {
    const q = await pagina(w, h); await entrar(q, 'bia@teste.com'); await q.locator('aside li').first().waitFor()
    for (const r of ['', '#/perfeicao']) {
      await q.evaluate((x) => { location.hash = x }, r); await q.waitForTimeout(150); if (r) await q.getByLabel('Descrição', { exact: true }).fill('x')
      const m = await q.evaluate(() => ({ sobra: document.documentElement.scrollWidth - innerWidth, pequenos: [...document.querySelectorAll('button:not(.undo),summary,aside a')].filter((e) => { const x = e.getBoundingClientRect(); return x.width && x.height && x.height < 43.5 }).map((e) => e.textContent) }))
      assert.ok(m.sobra <= 0, `${w} ${r} sobra ${m.sobra}`); assert.deepEqual(m.pequenos, [])
    }
    if (w === 390 || w === 1024) { await semViolacao(q, `painel ${w}`); await q.screenshot({ path: `.shots/painel-${w}.png` }); }
    if (w === 390) { await q.getByRole('button', { name: 'Descartar' }).click(); await q.evaluate(() => { location.hash = '' }); await q.waitForTimeout(150); await q.screenshot({ path: '.shots/painel-lista.png' }) }
  }))
})
await test('sair encerra o acesso nesta aba', async () => {
  const q = await pagina(); await entrar(q, 'bia@teste.com'); await q.getByRole('button', { name: 'Sair' }).click(); await q.getByLabel('E-mail').waitFor(); await q.screenshot({ path: '.shots/painel-login.png' }); await q.reload(); await q.getByLabel('E-mail').waitFor()
})
await b.close()
console.log(falhas ? `${falhas} falha(s)` : 'Tudo certo.')
process.exit(falhas ? 1 : 0)
