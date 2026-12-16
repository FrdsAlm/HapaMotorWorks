import { assamese } from './assamese.mjs'

const switcher = document.querySelector('.language')
const label = switcher.querySelector('span')
const map = document.querySelector('.map-preview iframe')
const schema = document.querySelector('script[type="application/ld+json"]')
const englishSchema = schema.textContent
const bindings = []
let language = 'en'
export const translate = text => language === 'as' ? assamese[text] ?? text : text

// Capture original strings once. Updating text nodes keeps navigation, dialogs,
// the install prompt and the active 3D scene alive during a language change.
function bind(value, apply) {
  const key = value.trim()
  if (Object.hasOwn(assamese, key)) bindings.push(() => apply(value.replace(key, translate(key))))
}

const walker = document.createTreeWalker(document, NodeFilter.SHOW_TEXT)
while (walker.nextNode()) {
  const node = walker.currentNode
  bind(node.data, text => { node.data = text })
}
for (const attr of ['aria-label', 'alt', 'title', 'data-title', 'data-enquiry', 'content']) {
  for (const element of document.querySelectorAll('[' + attr + ']')) {
    bind(element.getAttribute(attr), value => element.setAttribute(attr, value))
  }
}
for (const link of document.querySelectorAll('a[href^="https://wa.me/"][href*="?text="]')) {
  const url = new URL(link.href)
  bind(url.searchParams.get('text'), message => {
    url.searchParams.set('text', message)
    link.href = url.href
  })
}

function display(next) {
  language = next
  const local = language === 'as'
  document.documentElement.lang = language + '-IN'
  document.querySelector('[property="og:locale"]').content = language + '_IN'
  document.querySelector('link[rel="manifest"]').href = local ? 'manifest-as.json' : 'manifest.json'
  schema.textContent = local ? JSON.stringify(JSON.parse(englishSchema, (_, value) =>
    typeof value === 'string' ? translate(value) : value)) : englishSchema
  for (const refresh of bindings) refresh()
  label.lang = local ? 'en' : 'as'
  label.textContent = local ? 'English' : 'অসমীয়া'
  switcher.setAttribute('aria-label', translate(local ? 'Switch to English' : 'Switch to Assamese') + ' · ' + label.textContent)
  const url = new URL(map.dataset.src)
  url.searchParams.set('hl', language)
  map.dataset.src = url.href
  if (map.hasAttribute('src')) map.src = url.href
}
export function initLanguage(onChange) {
  let stored
  try { stored = localStorage.getItem('hmw-language') } catch { /* Storage may be blocked. */ }
  display(stored === 'as' ? 'as' : 'en')
  switcher.addEventListener('click', () => {
    display(language === 'as' ? 'en' : 'as')
    try { localStorage.setItem('hmw-language', language) } catch { /* Keep this session usable. */ }
    onChange()
  })
}
