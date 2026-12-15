import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
import { execFileSync } from 'node:child_process'
import { watch } from 'node:fs'

const dev = process.argv.includes('--dev')
const root = resolve('dist')
const types = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css',
  '.json':'application/manifest+json', '.svg':'image/svg+xml', '.woff2':'font/woff2',
  '.png':'image/png', '.webp':'image/webp', '.jpg':'image/jpeg', '.xml':'application/xml'
}

export function serve(port = 0) {
  return createServer(async (request,response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url,'http://localhost').pathname)
      const path = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname))
      if (!path.startsWith(root + sep)) throw new Error('Invalid path')
      let data = await readFile(path)
      if (dev && path.endsWith('.html')) data = data.toString().replace('<html ', '<html data-dev ')
      response.writeHead(200, {'Content-Type':types[extname(path)] || 'text/plain', 'Cache-Control':'no-cache'})
      response.end(data)
    } catch {
      response.writeHead(404)
      response.end('Page not found')
    }
  }).listen(port,'127.0.0.1')
}

if (import.meta.main) {
  if (dev) {
    const build = () => execFileSync(process.execPath, ['scripts/build.mjs'], {stdio:'inherit'})
    build()
    let timer
    for (const dir of ['src','assets','brand']) watch(dir,{recursive:true}, () => {
      clearTimeout(timer)
      timer = setTimeout(() => { try { build() } catch { console.warn('Waiting for changes') } },120)
    })
  }
  const server = serve(Number(process.env.PORT || (dev ? 5173 : 4173)))
  server.on('listening', () => console.log('Preview at http://127.0.0.1:' + server.address().port))
}
