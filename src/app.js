import { initLanguage, translate } from './language.js'

const nav = document.querySelector('#navigation')
const toggle = document.querySelector('.menu-toggle')
const links = [...nav.querySelectorAll('a')]
const sections = links.map(link => document.querySelector(link.hash))
const header = document.querySelector('.masthead')
const appLayout = matchMedia(document.querySelector('#mobile-css').media)

function setMenu(open) {
  nav.classList.toggle('open', open)
  toggle.setAttribute('aria-expanded', String(open))
  toggle.setAttribute('aria-label', translate(open ? 'Close menu' : 'Open menu'))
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
  if (appLayout.matches) return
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
  hero.classList.toggle('photo', current !== 0)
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
const canvas = hero.querySelector('canvas')
const loadScene = new IntersectionObserver(async ([entry]) => {
  if (!entry.isIntersecting) return
  loadScene.disconnect()
  try {
    const lowPower = navigator.hardwareConcurrency<=4 || navigator.deviceMemory<=4 || navigator.connection?.saveData
    const context = canvas.getContext('webgl2', {alpha: true, antialias: !lowPower, powerPreference: 'low-power'})
    if (!context) return
    const { mount } = await import(canvas.dataset.module)
    mount(canvas, context, lowPower)
  } catch (error) {
    console.warn('Using the equipment photo', error)
  }
})
loadScene.observe(hero)
let touch
hero.addEventListener('touchstart', event => {
  touch = !appLayout.matches && !event.target.closest('.machine') && event.touches.length === 1 ? event.touches[0] : null
}, { passive: true })
hero.addEventListener('touchend', event => {
  if (!touch) return
  const end = event.changedTouches[0]
  const dx = touch.clientX - end.clientX
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(touch.clientY - end.clientY) * 2) showPhoto(current + Math.sign(dx))
  touch = null
})

// Use the existing section URLs for standalone shortcuts and desktop links.
const screens = [...document.querySelectorAll('main > *')]
const titles = {home: 'Hapa Motor Works', videos: 'Follow us', team: 'Our team', contact: 'Navigate'}
const screenTitle = document.querySelector('.screen-title')
const tabLinks = document.querySelectorAll('.app-bar a[href^="#"]')
const positions = new Map()
let currentScreen

// Load the third-party map only when the visitor opens Navigate.
const mapFrame = document.querySelector('.map-preview iframe')
const mapFallback = document.querySelector('.map-offline')
const mapMessage = mapFallback.querySelector('strong')
const retryMap = mapFallback.querySelector('button')
let checkingMap = false
let mapStatus = 'Map offline'
function reportMap(status) {
  mapStatus = status
  mapMessage.textContent = translate(status)
}

async function updateMap() {
  if (!navigator.onLine) {
    mapFrame.hidden = true
    mapFrame.removeAttribute('src')
    mapFallback.hidden = false
    reportMap('Map offline')
    retryMap.hidden = true
    return
  }
  if (currentScreen?.id !== 'contact' || checkingMap || !mapFrame.hidden) return
  checkingMap = true
  retryMap.hidden = true
  reportMap('Loading map…')
  try {
    // A cached PWA can report "online" without a route to Maps. Cross-origin
    // iframes also fire load on network failures, so check reachability first.
    await fetch(mapFrame.dataset.src, {
      method: 'HEAD', mode: 'no-cors', credentials: 'omit', cache: 'no-store',
      signal: AbortSignal.timeout(6000)
    })
    if (!navigator.onLine || currentScreen?.id !== 'contact') return
    mapFrame.src = mapFrame.dataset.src
    mapFrame.hidden = false
    mapFallback.hidden = true
  } catch {
    if (navigator.onLine) {
      reportMap('Map unavailable')
      retryMap.hidden = false
    }
  } finally {
    checkingMap = false
  }
}
retryMap.addEventListener('click', updateMap)
window.addEventListener('online', updateMap)
window.addEventListener('offline', updateMap)

const shareLocation = document.querySelector('.share-location')
const locationStatus = document.querySelector('.location-status')
const locationLink = document.querySelector('#contact .profile')
shareLocation.hidden = !(navigator.share || navigator.clipboard?.writeText)
function localizeScreen() {
  setMenu(false)
  if (currentScreen) screenTitle.textContent = translate(titles[currentScreen.id])
  if (!navigator.share) shareLocation.setAttribute('aria-label', translate('Copy location link'))
  reportMap(mapStatus)
  locationStatus.textContent = ''
  gallery.querySelector('[role="status"]').textContent = ''
}
initLanguage(localizeScreen)
localizeScreen()
shareLocation.addEventListener('click', async () => {
  locationStatus.textContent = ''
  const url = locationLink.href
  try {
    if (navigator.share) {
      const title = document.querySelector('#contact address strong').textContent
      await navigator.share({title, text: title, url})
    } else {
      await navigator.clipboard.writeText(url)
      locationStatus.textContent = translate('Location link copied')
    }
  } catch (error) {
    if (error.name !== 'AbortError') locationStatus.textContent = translate('Open the Google Business Profile to share the location.')
  }
})

function renderScreen() {
  const target = sections.find(section => '#' + section.id === location.hash)
  if (!appLayout.matches) {
    if (currentScreen) {
      currentScreen.classList.remove('current-screen')
      currentScreen = null
      delete document.body.dataset.screen
      target?.scrollIntoView({behavior: 'instant'})
      highlightSection()
    }
    return
  }
  const next = target?.closest('main > *') || screens[0]
  if (currentScreen !== next) {
    if (currentScreen) {
      positions.set(currentScreen, currentScreen.scrollTop)
      currentScreen.classList.remove('current-screen')
    }
    next.classList.add('current-screen')
    document.body.dataset.screen = next.id
    screenTitle.textContent = translate(titles[next.id])
    for (const link of tabLinks) {
      if (link.hash === '#' + next.id) link.setAttribute('aria-current', 'page')
      else link.removeAttribute('aria-current')
    }
    next.scrollTop = positions.get(next) || 0
    if (currentScreen) {
      const focusTarget = next.id === 'home' ? document.querySelector('.logo') : screenTitle
      focusTarget.focus({preventScroll: true})
    }
    currentScreen = next
    locationStatus.textContent = ''
    updateMap()
  }
  if (target && target !== next && !history.state?.sheet) target.scrollIntoView({block: 'start'})
}

document.querySelectorAll('.logo, .back-home, .workshop-location, .workshop-links a[href^="#"], .app-bar a[href^="#"], .skip').forEach(link => {
  link.addEventListener('click', event => {
    if (!appLayout.matches || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    if (link.classList.contains('back-home') && history.state?.fromHome) {
      history.back()
    } else if (link.hash === '#' + currentScreen.id) {
      if (location.hash && location.hash !== link.hash) history.replaceState(null, '', link.hash)
      currentScreen.scrollTop = 0
    } else {
      history.pushState({fromHome: currentScreen.id === 'home'}, '', link.hash)
      renderScreen()
    }
    if (link.classList.contains('skip')) document.querySelector('#headline').focus()
  })
})

const details = document.querySelector('#details')
const enquiry = document.querySelector('#enquiry')
const chatBase = details.querySelector('.whatsapp').href
function openSheet(sheet, id) {
  const article = document.getElementById(sheet.id + '-' + id)
  const title = article?.dataset.title || article?.querySelector('h3')?.textContent || translate('All services')
  sheet.querySelector('h2').textContent = title
  for (const item of sheet.querySelectorAll('article')) {
    item.hidden = !!article && item !== article
    if (sheet === details) item.querySelector('h3').hidden = !!article
  }
  sheet.querySelector('.whatsapp').href = article ? chatBase + '?text=' + encodeURIComponent(article.dataset.enquiry) : chatBase
  sheet.showModal()
  sheet.scrollTop = 0
}

document.querySelectorAll('[data-service], [data-enquiry-id]').forEach(button => {
  button.addEventListener('click', () => {
    const sheet = button.dataset.service ? details : enquiry
    const id = button.dataset.service || button.dataset.enquiryId
    if (appLayout.matches) history.pushState({sheet: sheet.id, id}, '')
    openSheet(sheet, id)
  })
})

// Keep Back/Forward in sync with sheets as well as screen navigation.
function restoreView() {
  const {sheet, id} = history.state || {}
  const open = document.querySelector('dialog[open]')
  if (open && open.id !== sheet) open.close()
  renderScreen()
  if (appLayout.matches && sheet && open?.id !== sheet) {
    openSheet(sheet === details.id ? details : enquiry, id)
  }
}
restoreView()
window.addEventListener('popstate', restoreView)
window.addEventListener('hashchange', renderScreen)
appLayout.addEventListener('change', () => {
  if (appLayout.matches && current) showPhoto(0)
  setMenu(false)
  restoreView()
})

// Limit dragging to the sheet header so lists inside the sheet scroll normally.
function enableSwipeDismiss(dialog) {
  const handle = dialog.querySelector('.sheet-title')
  let start
  handle.addEventListener('pointerdown', event => {
    if (!appLayout.matches || !event.isPrimary || event.button !== 0 || event.target.closest('button')) return
    start = event.clientY
    handle.setPointerCapture(event.pointerId)
  })
  handle.addEventListener('pointermove', event => {
    if (start === undefined || !handle.hasPointerCapture(event.pointerId)) return
    dialog.style.translate = '0 ' + Math.max(0, event.clientY - start) + 'px'
  })
  handle.addEventListener('pointerup', event => {
    if (start !== undefined && event.isPrimary && event.clientY - start >= Math.min(85, dialog.offsetHeight * .25)) dialog.close()
  })
  handle.addEventListener('lostpointercapture', () => {
    start = undefined
    dialog.style.translate = ''
  })
}

document.querySelectorAll('dialog').forEach(dialog => {
  enableSwipeDismiss(dialog)
  dialog.addEventListener('close', () => {
    if (history.state?.sheet === dialog.id && !dialog.open) history.back()
  })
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
