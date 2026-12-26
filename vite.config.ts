import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// A foto da capa é o maior elemento da primeira tela: o navegador precisa conhecê-la antes do JavaScript.
const preloadCapa = (arquivo: string) => ({
  name: 'preload-capa',
  transformIndexHtml() {
    const c = JSON.parse(readFileSync(arquivo, 'utf8')) as { heroProductId?: string; products: { id: string; cutout?: string }[] }
    const foto = c.products.find((p) => p.id === c.heroProductId)?.cutout
    return foto ? [{ tag: 'link', injectTo: 'head' as const, attrs: { rel: 'preload', as: 'image', type: 'image/avif', href: `./${foto.replace('.webp', '.avif')}`, fetchpriority: 'high' } }] : []
  },
})

// O modo "demo" troca o catálogo oficial pela massa de teste. Nunca publique esse build.
export default defineConfig(({ mode }) => {
  const catalogo = fileURLToPath(new URL(mode === 'demo' ? './tests/catalogo.demo.json' : './src/data/catalogo.json', import.meta.url))
  return {
    base: './',
    plugins: [react(), preloadCapa(catalogo)],
    resolve: { alias: { '#catalogo': catalogo } },
    test: { include: ['tests/*.test.ts'] },
  }
})
