// Produce the dark-background lockup from the same outlined shapes as the badge.
import { readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const badge = await readFile('brand/hmw.svg', 'utf8')
const digger = badge.slice(badge.indexOf('    <!-- Dipper'), badge.indexOf('    <!-- HAPA'))
const letters = badge.slice(badge.indexOf('    <!-- HAPA'), badge.indexOf('</svg>'))
  .replace(/(id="hapa"[^>]*transform=")[^"]+/, '$1matrix(1.17 0 -.25 1.74 1210 24)')
  .replace(/(id="motor-works"[^>]*transform=")[^"]+/, '$1matrix(1.35 0 -.29 2.51 1148 470)')

const horizontal = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2440 724" role="img" aria-labelledby="name">
  <title id="name">Hapa Motor Works</title>
  <g fill="#ffbf00" fill-rule="evenodd">
    <g transform="matrix(1.08 .088 0 1.08 -190 -132)">
${digger}
    </g>
    <rect x="356" y="613" width="649" height="77" rx="38.5" fill="none" stroke="#ffbf00" stroke-width="41"/>
${letters}</svg>
`
await writeFile('brand/hmw-horizontal.svg', horizontal)
await sharp(Buffer.from(badge), {density: 144}).resize(2048).png().toFile('brand/hmw.png')
