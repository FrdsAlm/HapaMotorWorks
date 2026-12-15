import { mkdir, cp, writeFile, readFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import { renderPage } from '../src/page.mjs'

const base = new URL(process.env.SITE_URL || 'https://hapamotors.com/')
if (!base.pathname.endsWith('/')) base.pathname += '/'
await mkdir('dist/icons', { recursive: true })
await mkdir('dist/licenses', { recursive: true })
const sources = {
  'brand/hmw.svg': 'hmw.svg',
  'brand/hmw-horizontal.svg': 'hmw-horizontal.svg',
  'src/manifest.json': 'manifest.json',
  'src/site.css': 'site.css',
  'src/mobile.css': 'mobile.css',
  'src/app.js': 'app.js',
  'node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2': 'anton.woff2',
  'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2': 'inter.woff2',
  'node_modules/@fontsource/anton/LICENSE': 'licenses/anton.txt',
  'node_modules/@fontsource-variable/inter/LICENSE': 'licenses/inter.txt',
  'node_modules/lucide-static/LICENSE': 'licenses/lucide.txt',
  'node_modules/simple-icons/LICENSE.md': 'licenses/simple-icons.txt'
}
for (const [file, destination] of Object.entries(sources)) {
  await cp(file, 'dist/' + destination)
}
await cp('assets', 'dist', {recursive:true})
const images = (await readdir('assets',{recursive:true})).filter(name => name.endsWith('.webp')).sort()
// Existing tabs can still be controlled by the previous cache-first worker.
const assets = {}
for (const name of ['app.js','site.css','mobile.css', ...images.filter(name => name.startsWith('team/'))]) {
  const digest = createHash('sha256').update(await readFile('dist/' + name)).digest('hex').slice(0,12)
  assets[name] = name + '?v=' + digest
}
await writeFile('dist/index.html', renderPage(base.href, assets))
await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${base}sitemap.xml\n`)
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${base}</loc></url></urlset>`)
await sharp('brand/banner.png').resize(1200,630).jpeg({quality:86}).toFile('dist/workshop.jpg')
for (const size of [192,512]) {
  await sharp('brand/hmw.svg').resize(size).png().toFile(`dist/icons/${size}.png`)
}
for (const [name, size, padding] of [['maskable',512,60],['apple',180,15]]) {
  await sharp('brand/hmw.svg').resize(size - padding*2)
    .extend({top:padding, bottom:padding, left:padding, right:padding, background:'#0b1120'})
    .flatten({background:'#0b1120'}).png().toFile(`dist/icons/${name}.png`)
}

const files = ['index.html', 'icons/192.png', 'icons/512.png', 'icons/maskable.png', 'icons/apple.png',
  ...Object.values(sources).filter(name => !name.startsWith('licenses/')),
  ...images]
const hash = createHash('sha256')
for (const path of files) hash.update(path).update(await readFile('dist/' + path))
const worker = await readFile('src/sw.js','utf8')
const version = hash.update(worker).digest('hex').slice(0,12)
const precache = files.map(path => assets[path] ?? path)
await writeFile('dist/sw.js', worker.replace('__VERSION__',version).replace('__FILES__',JSON.stringify(precache)))
console.log(`Built Hapa Motor Works · ${base} · ${version}`)
