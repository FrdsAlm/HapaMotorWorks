const nav = document.querySelector('#navigation')
const toggle = document.querySelector('.menu-toggle')
const links = [...nav.querySelectorAll('a')]
const sections = links.map(link => document.querySelector(link.hash))
const header = document.querySelector('.masthead')

function setMenu(open) {
  nav.classList.toggle('open', open)
  toggle.setAttribute('aria-expanded', String(open))
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu')
  if (open) links[0].focus()
}
toggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')))
nav.addEventListener('click', () => setMenu(false))
document.addEventListener('pointerdown', event => {
  if (!header.contains(event.target)) setMenu(false)
})
document.addEventListener('focusin', event => {
  if (!header.contains(event.target)) setMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false)
    toggle.focus()
  }
})

let active
function highlightSection() {
  const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2
  const target = sections.findIndex(section => '#' + section.id === location.hash)
  const atTarget = target >= 0 && sections[target].getBoundingClientRect().top >= header.offsetHeight - 2
  // A short final section can leave the previous heading in view after an anchor jump.
  const index = atEnd ? (atTarget ? target : sections.length - 1) :
    Math.max(0, sections.findLastIndex(section => section.getBoundingClientRect().top <= header.offsetHeight + 70))
  if (active === links[index]) return
  active?.removeAttribute('aria-current')
  active = links[index]
  active.setAttribute('aria-current', 'location')
}
highlightSection()
window.addEventListener('scroll', highlightSection, {passive: true})
window.addEventListener('resize', highlightSection)
window.addEventListener('hashchange', highlightSection)

// Manual gallery. No timer competes with the visitor's reading or phone actions.
const slides = document.querySelectorAll('.slide')
const steps = document.querySelectorAll('.indicators button')
const gallery = document.querySelector('.gallery')
let current = 0
function showPhoto(index) {
  current = (index + slides.length) % slides.length
  slides.forEach((slide, i) => {
    slide.classList.toggle('current', i === current)
    steps[i].setAttribute('aria-pressed', String(i === current))
  })
  gallery.querySelector('[role="status"]').textContent = steps[current].getAttribute('aria-label')
}
gallery.addEventListener('click', event => {
  const button = event.target.closest('button')
  if (!button) return
  const {index, step} = button.dataset
  showPhoto(index === undefined ? current + Number(step) : Number(index))
})
const hero = document.querySelector('.hero')
let touch
hero.addEventListener('touchstart', event => {
  touch = event.touches.length === 1 ? event.touches[0] : null
}, { passive: true })
hero.addEventListener('touchend', event => {
  if (!touch) return
  const end = event.changedTouches[0]
  const dx = touch.clientX - end.clientX
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(touch.clientY - end.clientY) * 2) showPhoto(current + Math.sign(dx))
  touch = null
})

const details = document.querySelector('#details')
const chat = details.querySelector('.whatsapp')
const chatBase = chat.href
document.querySelectorAll('[data-service]').forEach(button => {
  button.addEventListener('click', () => {
    const id = button.dataset.service
    const article = details.querySelector('#details-' + id)
    details.querySelector('#details-title').textContent = article?.querySelector('h3').textContent ?? 'All services'
    details.querySelectorAll('article').forEach(item => {
      item.hidden = !!article && item !== article
      item.querySelector('h3').hidden = !!article
    })
    chat.href = article ? chatBase + '?text=' + encodeURIComponent(article.dataset.enquiry) : chatBase
    details.showModal()
    details.scrollTop = 0
  })
})
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return
    const box = dialog.getBoundingClientRect()
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close()
  })
})

document.querySelectorAll('.shorts img').forEach(img => {
  const hide = () => { img.hidden = true }
  img.addEventListener('error', hide)
  if (img.complete && !img.naturalWidth) hide()
})

const installButtons = document.querySelectorAll('.install')
const installHelp = document.getElementById('install-help')
const standalone = matchMedia('(display-mode: standalone)')
const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
document.getElementById('install-apple').hidden = !iOS
document.getElementById('install-browser').hidden = iOS
let installEvent
let installed = false
function updateInstallButtons() {
  for (const button of installButtons) {
    button.hidden = installed || standalone.matches || !!navigator.standalone ||
      (button.closest('footer') && !iOS && !installEvent)
  }
}
updateInstallButtons()
standalone.addEventListener('change', updateInstallButtons)
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault()
  installEvent = event
  updateInstallButtons()
})
async function installApp() {
  setMenu(false)
  if (!installEvent) return installHelp.showModal()
  const prompt = installEvent
  installEvent = null
  try {
    await prompt.prompt()
  } catch {
    installHelp.showModal()
  }
  updateInstallButtons()
}
installButtons.forEach(button => button.addEventListener('click', installApp))
window.addEventListener('appinstalled', () => {
  installed = true
  installEvent = null
  installHelp.close()
  updateInstallButtons()
})
if ('serviceWorker' in navigator && !document.documentElement.hasAttribute('data-dev')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(error => console.warn('Offline mode unavailable', error))
  })
}
