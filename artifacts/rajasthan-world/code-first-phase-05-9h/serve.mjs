// Loopback, built files only. The source checkout and private controls are never served.
import { createServer } from 'node:http'
import { readFileSync, existsSync, statSync } from 'node:fs'
import { resolve, extname } from 'node:path'
import { gzipSync } from 'node:zlib'
const root = resolve(import.meta.dirname, 'dist')
const cache = new Map()
const types = {
  html: 'text/html; charset=utf-8',
  css: 'text/css',
  js: 'text/javascript',
  json: 'application/json',
  webp: 'image/webp',
  jpg: 'image/jpeg',
  png: 'image/png',
  glb: 'model/gltf-binary',
  mp4: 'video/mp4',
  webm: 'video/webm',
  svg: 'image/svg+xml',
  woff2: 'font/woff2',
}
const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1')
  if (
    !/^(127\.0\.0\.1|localhost):4116$/.test(req.headers.host) ||
    !['GET', 'HEAD'].includes(req.method)
  )
    return res.writeHead(403).end()
  const p = decodeURI(url.pathname).replace(/\/$/, '/index.html'),
    marker = /^\/lod\/[0-3]-[01234]\.(?:pack|bin)$/.test(p)
  let file = resolve(marker ? resolve(import.meta.dirname,'../code-first-phase-05-8f-9') : root, '.' + p)
  if(!existsSync(file)&&/^\/(assets|media)\//.test(p))file=resolve(import.meta.dirname,"../code-first-phase-05-9b/dist/page01","."+p)
  const shared=resolve(import.meta.dirname,'../code-first-phase-05-9a/dist')
  if(!existsSync(file)&&/^\/(assets|regional)\/[A-Za-z0-9_.-]+\.(bin|jpg|webp|glb|png)$/.test(p))file=resolve(shared,'.'+p)
  if ((!marker && !file.startsWith(resolve(import.meta.dirname,"../code-first-phase-05-9b/dist/page01")+"/") && !file.startsWith(shared+'/') && !file.startsWith(root + '/')) || !existsSync(file) || !statSync(file).isFile())
    return res.writeHead(404).end()
  const ext = extname(file).slice(1),
    gzip =
      ['bin', 'pack', 'js', 'css', 'glb', 'json', 'html'].includes(ext) &&
      /gzip/.test(req.headers['accept-encoding'] || '')
  const br=marker && /\bbr\b/.test(req.headers['accept-encoding']||'') &&
    existsSync(file+'.br') && statSync(file+'.br').mtimeMs>=statSync(file).mtimeMs
  let bytes
  if(br)bytes=readFileSync(file+'.br')
  else if (gzip) {
    if (ext === 'html' || marker || !cache.has(file))
      cache.set(file, gzipSync(readFileSync(file), { level: 6 }))
    bytes = cache.get(file)
  } else bytes = readFileSync(file)
  const headers = {
    'Content-Type': types[ext] || 'application/octet-stream',
    'Cache-Control':
      ext === 'html'
        ? 'no-store'
        : /[-.][\w-]{8}\./.test(p)
          ? 'public,max-age=31536000,immutable'
          : 'private,max-age=600',
    Vary: 'Accept-Encoding',
  }
  if(br) headers['Content-Encoding']='br'
  else if (gzip) headers['Content-Encoding'] = 'gzip'
  let status = 200
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '')
  if (!br && !gzip && range) {
    const start = +range[1],
      end = Math.min(bytes.length - 1, Number(range[2] || bytes.length - 1))
    if (start > end) return res.writeHead(416).end()
    headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + bytes.length
    bytes = bytes.subarray(start, end + 1)
    status = 206
  }
  res
    .writeHead(status, { ...headers, 'Content-Length': bytes.length, 'Accept-Ranges': 'bytes' })
    .end(req.method === 'HEAD' ? undefined : bytes)
})
server.on('clientError', (_, socket) => socket.end('HTTP/1.1 400 Bad Request\r\n\r\n'))
server.listen(4116, '127.0.0.1', () => console.log('http://127.0.0.1:4116/'))
process.on('SIGTERM', () => {
  server.close()
  server.closeAllConnections()
})
