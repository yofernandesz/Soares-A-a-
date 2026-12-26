// Servidor estático com gzip, como uma hospedagem comum. Uso: node tests/servidor.mjs dist 4182
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
const [dir = 'dist', port = '4182'] = process.argv.slice(2)
const raiz = resolve(dir)
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.avif': 'image/avif', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain' }
createServer(async (q, r) => {
  const caminho = decodeURIComponent(new URL(q.url, 'http://x').pathname)
  const arq = join(raiz, caminho.endsWith('/') ? `${caminho}index.html` : caminho)
  try {
    if (!arq.startsWith(raiz)) throw 0
    const ext = extname(arq); let corpo = await readFile(arq)
    const h = { 'content-type': tipos[ext] ?? 'application/octet-stream', 'cache-control': caminho.includes('/assets/') ? 'public, max-age=31536000, immutable' : 'public, max-age=3600' }
    if (/html|js|css|svg|txt/.test(ext) && /gzip/.test(q.headers['accept-encoding'] ?? '')) { corpo = gzipSync(corpo); h['content-encoding'] = 'gzip' }
    r.writeHead(200, h).end(corpo)
  } catch { r.writeHead(404).end() }
}).listen(+port, '127.0.0.1', () => console.log(`http://localhost:${port}/`))
