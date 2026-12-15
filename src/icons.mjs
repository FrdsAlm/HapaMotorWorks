import { readFileSync } from 'node:fs'
import { siFacebook, siInstagram, siWhatsapp, siYoutube } from 'simple-icons'

const brands = {facebook: siFacebook, instagram: siInstagram, whatsapp: siWhatsapp, youtube: siYoutube}
const used = new Map()

export function icon(name) {
  if (!used.has(name)) {
    const brand = brands[name]
    const paths = brand
      ? `<path fill="currentColor" stroke="none" d="${brand.path}"/>`
      : readFileSync(`node_modules/lucide-static/icons/${name}.svg`, 'utf8').split(/<svg[^>]*>|<\/svg>/)[1].trim()
    used.set(name, `<symbol id="icon-${name}" viewBox="0 0 24 24">${paths}</symbol>`)
  }
  return `<svg class="icon i-${name}" aria-hidden="true" width="24" height="24"><use href="#icon-${name}"/></svg>`
}

export function sprite() {
  return `<svg width="0" height="0" aria-hidden="true" style="position:absolute" xmlns="http://www.w3.org/2000/svg">${[...used.values()].join('')}</svg>`
}
