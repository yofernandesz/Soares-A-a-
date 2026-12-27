import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// A foto da capa é o maior elemento da primeira tela: o navegador precisa conhecê-la antes do JavaScript.
const preloadCapa = (arquivo: string) => ({
  name: 'preload-capa',
  transformIndexHtml(_: string, { path }: { path: string }) {
    if (path.includes('/admin/')) return []
    const c = JSON.parse(readFileSync(arquivo, 'utf8')) as { heroProductId?: string; products: { id: string; cutout?: string }[] }
    const foto = c.products.find((p) => p.id === c.heroProductId)?.cutout
    return foto ? [{ tag: 'link', injectTo: 'head' as const, attrs: { rel: 'preload', as: 'image', type: 'image/avif', href: `./${foto.replace('.webp', '.avif')}`, fetchpriority: 'high' } }] : []
  },
})

// Pede as edições do painel junto com o HTML, para não atrasar a abertura.
const preloadEdicoes = (arquivo: string) => ({
  name: 'preload-edicoes',
  transformIndexHtml(_: string, { path }: { path: string }) {
    const c = JSON.parse(readFileSync(arquivo, 'utf8')) as { projectId: string; apiKey: string; emulador?: { firestore: string } }
    if (path.includes('/admin/') || !c.projectId) return []
    const href = `${c.emulador?.firestore ?? 'https://firestore.googleapis.com'}/v1/projects/${c.projectId}/databases/(default)/documents/cardapio/edicoes?key=${c.apiKey}`
    return [{ tag: 'link', injectTo: 'head' as const, attrs: { rel: 'preload', as: 'fetch', crossorigin: 'anonymous', href } }]
  },
})

// O modo "painel" usa o emulador do Firebase, só para testes.
// O modo "demo" troca o catálogo oficial pela massa de teste. Nunca publique esse build.
export default defineConfig(({ mode }) => {
  const catalogo = fileURLToPath(new URL(mode === 'demo' ? './tests/catalogo.demo.json' : './src/data/catalogo.json', import.meta.url))
  const vazio = mode === 'demo' ? './tests/firebase.vazio.json' : './src/data/firebase.json'
  const firebase = fileURLToPath(new URL(mode === 'painel' ? './tests/firebase.emulador.json' : vazio, import.meta.url))
  return {
    base: './',
    plugins: [react(), preloadCapa(catalogo), preloadEdicoes(firebase)],
    resolve: { alias: { '#catalogo': catalogo, '#firebase': firebase } },
    build: { rollupOptions: { input: ['index.html', 'admin/index.html'] } },
    test: { include: ['tests/*.test.ts'] },
  }
})
