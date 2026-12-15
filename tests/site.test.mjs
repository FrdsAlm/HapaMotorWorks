import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { chromium, webkit } from 'playwright'
import sharp from 'sharp'
import { serve } from '../scripts/serve.mjs'

let server, browser, base
const useWebkit = process.env.ENGINE === 'webkit'
before(async () => {
  server = serve()
  await once(server, 'listening')
  base = 'http://127.0.0.1:' + server.address().port
  browser = useWebkit ? await webkit.launch() : await chromium.launch({channel: process.env.CHROME_CHANNEL || 'chrome'})
})
after(async () => {
  await browser?.close()
  server?.close()
})

async function open(t, width = 390, options = {}) {
  const page = await browser.newPage({viewport: {width, height: 844}, reducedMotion: 'reduce', ...options})
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  // Exercise thumbnail failure without contacting a social account in the test suite.
  await page.route('https://i.ytimg.com/**', route => route.abort())
  await page.goto(base)
  await page.evaluate(() => document.fonts.ready)
  page.setDefaultTimeout(4500)
  return page
}

test('workshop information, directions, contact targets and quote context', async t => {
  const page = await open(t)
  const schema = JSON.parse(await page.locator('[type="application/ld+json"]').textContent())
  assert.equal(schema['@type'], 'AutoRepair')
  assert.equal(schema.address.addressLocality, 'Nagaon')
  assert.equal(await page.locator('h1').count(), 1)
  const targets = await page.locator('a').evaluateAll(links => links.map(a => a.href))
  assert.ok(targets.includes('mailto:contact@hapamotorworks.com'))
  assert.ok(targets.includes('https://share.google/mLFKO3K1sOfokL2ZR'))
  assert.ok(targets.includes('https://www.facebook.com/HapaMotorWorks/'))
  assert.ok(targets.includes('https://www.instagram.com/hapamotorworks/'))
  assert.equal(targets.filter(url=>url.startsWith('https://www.youtube.com/shorts/')).length,3)
  const calls = targets.filter(url=>url.startsWith('tel:'))
  assert.ok(calls.length >= 6 && calls.every(url=>url === 'tel:+917002889908'))
  const chats = targets.filter(url=>url.startsWith('https://wa.me/'))
  assert.ok(chats.length >= 6 && chats.every(url=>new URL(url).pathname === '/917002889908'))
  const routes = targets.filter(url => url.startsWith('https://www.google.com/maps/dir/'))
  assert.equal(routes.length,2)
  for (const url of routes) {
    const params = new URL(url).searchParams
    assert.equal(params.get('api'), '1')
    assert.equal(params.get('destination'), '26.3410246,92.6678626')
    assert.equal(params.get('travelmode'), 'driving')
    assert.equal(params.has('origin'), false, 'Maps should use the visitor’s starting location')
  }
  for (const [idx, word] of ['digging','goods'].entries()) {
    const url = await page.locator('#bookings .whatsapp').nth(idx).getAttribute('href')
    assert.ok(new URL(url).searchParams.get('text').includes(word))
  }
  assert.match(await page.locator('#bookings').innerText(), /Subject to availability — call to check schedule/)
})

test('team portraits match their roles, with founder first and manager second', async t => {
  const page = await open(t)
  const roster = await page.locator('#team figure').evaluateAll(cards => cards.map(card => {
    const img = card.querySelector('img')
    return [card.querySelector('figcaption').textContent, img ? new URL(img.src).pathname : null]
  }))
  assert.deepEqual(roster, [
    ['Founder & Advisor', '/team/founder.webp'],
    ['Manager & Lead', '/team/manager.webp'],
    ['Senior Mechanic', '/team/senior.webp'],
    ['Specialist Mechanic', '/team/specialist.webp'],
    ['Team Member', null]
  ])
  assert.equal(await page.locator('#team .pending').count(), 1)
  const manager = await sharp('dist/team/manager.webp').metadata()
  assert.equal(manager.hasAlpha, true)
  assert.equal(manager.width, manager.height)
})

test('mobile navigation, swipe controls, service details, dismissal and focus', async t => {
  const page = await open(t)
  await page.locator('[data-step="1"]').click()
  assert.equal(await page.locator('.slide.current').getAttribute('src'),'machines/excavator.webp')
  await page.locator('[data-step="-1"]').click()
  await page.locator('[data-step="-1"]').click()
  assert.equal(await page.locator('.slide.current').getAttribute('src'),'machines/truck.webp')
  await page.locator('.hero').evaluate(hero => {
    const start = Object.assign(new Event('touchstart'), {touches:[{clientX:300,clientY:125}]})
    const end = Object.assign(new Event('touchend'), {changedTouches:[{clientX:45,clientY:130}]})
    hero.dispatchEvent(start)
    hero.dispatchEvent(end)
  })
  assert.equal(await page.locator('.slide.current').getAttribute('src'),'machines/hero.webp')
  const toggle = page.locator('.menu-toggle')
  await toggle.click()
  await page.keyboard.press('Escape')
  assert.equal(await toggle.getAttribute('aria-expanded'),'false')
  assert.ok(await toggle.evaluate(el=>el === document.activeElement))
  await toggle.click()
  await page.locator('nav a[href="#services"]').click()
  assert.ok(await page.locator('nav').isHidden())
  assert.equal(new URL(page.url()).hash,'#services')
  const dialog = page.locator('#details')
  for (const id of ['jcb','truck','hydraulic','engine','all']) {
    const button = page.locator('[data-service="'+id+'"]')
    await button.focus()
    await page.keyboard.press('Enter')
    assert.ok(await dialog.isVisible())
    const count = await dialog.locator('article:visible').count()
    assert.equal(count,id === 'all' ? 4 : 1)
    const message = new URL(await dialog.locator('.whatsapp').getAttribute('href')).searchParams.get('text')
    if (id === 'all') assert.equal(message,null)
    else assert.ok(message.toLowerCase().includes(id))
    await page.keyboard.press('Escape')
    assert.ok(await dialog.isHidden())
    assert.ok(await button.evaluate(el=>el === document.activeElement))
  }
})

test('no horizontal overflow, clipped controls or overlapping video tiles', async t => {
  const page = await open(t)
  for (const width of [320,360,375,390,412,540,600,720,721,768,900,992,993,1024,1169,1280,1440,1920]) {
    await page.setViewportSize({width,height:800})
    const issues = await page.evaluate(() => {
      const errors = []
      if (document.documentElement.scrollWidth > window.innerWidth) errors.push('document')
      for (const el of document.querySelectorAll('button, .caption, .service-card, .topbar, .actions, .networks, .reach, .dock, .shorts, h1, h2, figcaption')) {
        if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0) errors.push(el.className || el.tagName)
      }
      const frames = [...document.querySelectorAll('.shorts a')].map(el => el.getBoundingClientRect())
      if (frames[1].x < frames[0].right || frames[2].x < frames[1].right) errors.push('overlapping video tiles')
      return errors
    })
    assert.deepEqual(issues, [], 'Layout at ' + width + 'px ' + issues)
    assert.equal(await page.locator('.dock').isVisible(),width <= 720)
    assert.equal(await page.locator('.phone-link').isVisible(),width > 720)
  }
})

test('accessible controls and contrast on desktop and mobile', async t => {
  for (const width of [320,1440]) {
    const page = await open(t, width)
    await page.addScriptTag({path:'node_modules/axe-core/axe.min.js'})
    for (const view of ['page','dialog']) {
      if (view === 'dialog') await page.locator('[data-service="all"]').click()
      const errors = await page.evaluate(async () => {
        const result = await window.axe.run({runOnly:{type:'tag', values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})
        return result.violations.map(v=>[v.id, v.nodes.map(n=>[n.target,n.failureSummary])])
      })
      assert.deepEqual(errors,[],width + ' ' + view + ' ' + JSON.stringify(errors))
    }
  }
})

test('app icons, manifest, worker and full offline navigation', {timeout:25000}, async t => {
  const manifest = JSON.parse(await readFile('dist/manifest.json','utf8'))
  assert.equal(manifest.display,'standalone')
  for (const icon of manifest.icons) {
    const {width,height} = await sharp('dist/' + icon.src).metadata()
    assert.equal(icon.sizes,width + 'x' + height)
  }
  // A temporary, non-incognito profile allows the browser's installability check.
  const context = await (useWebkit ? webkit : chromium).launchPersistentContext('', {
    channel: useWebkit ? undefined : process.env.CHROME_CHANNEL || 'chrome',
    viewport: {width:390,height:844}, reducedMotion:'reduce'
  })
  t.after(() => context.close())
  const page = context.pages()[0] || await context.newPage()
  await page.route('https://i.ytimg.com/**', route => route.abort())
  await page.goto(base)
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  if (!useWebkit) {
    const session = await page.context().newCDPSession(page)
    const {installabilityErrors} = await session.send('Page.getInstallabilityErrors')
    assert.deepEqual(installabilityErrors,[])
  }
  await page.context().setOffline(true)
  await page.reload()
  assert.ok(await page.locator('.dock .primary').isVisible())
  await page.locator('[data-service="truck"]').click()
  assert.ok(await page.locator('#details-truck').isVisible())
  await page.keyboard.press('Escape')
  const missing = await page.evaluate(async () => {
    const images = [...document.images].filter(img=>img.src.startsWith(location.origin))
    for (const img of images) img.loading='eager'
    await Promise.allSettled(images.map(img=>img.decode()))
    return images.filter(img=>!img.naturalWidth).map(img=>img.src)
  })
  assert.deepEqual(missing,[])
})

test('section links, persistent actions and motion preference', async t => {
  const page = await open(t,1440)
  for (const hash of ['services','bookings','videos','team','contact','home']) {
    await page.locator('nav a[href="#'+hash+'"]').click()
    await page.waitForSelector('nav a[aria-current][href="#'+hash+'"]')
    const rect = await page.locator('#'+hash).boundingBox()
    assert.ok(rect.y >= 80 && rect.y <= 500,hash+' should be in view')
    assert.ok(await page.locator('.top-chat').isVisible())
    assert.ok(await page.locator('.phone-link').isVisible())
  }
  assert.equal(await page.locator('.slide').first().evaluate(el=>getComputedStyle(el).transitionDuration),'0s')
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.locator('[data-index="1"]').click()
  await page.locator('[data-index="0"]').click()
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.slide.current')).opacity === '1')
  assert.equal(await page.locator('.slide.current').getAttribute('src'),'machines/hero.webp')
})

test('header install action, manual fallback, native prompt and installed state', async t => {
  const page = await open(t,320)
  const install = page.locator('header .install')
  const menu = page.locator('.menu-toggle')
  const rect = await install.boundingBox()
  const hamburger = await menu.boundingBox()
  assert.ok(rect.height >= 44 && rect.x + rect.width < hamburger.x)
  await menu.click()
  await install.click()
  assert.equal(await menu.getAttribute('aria-expanded'), 'false')
  assert.ok(await page.locator('#install-browser').isVisible())
  await page.keyboard.press('Escape')
  await page.evaluate(() => {
    const event = new Event('beforeinstallprompt', {cancelable:true})
    event.prompt = () => { window.promptShown = true }
    window.dispatchEvent(event)
  })
  await install.click()
  assert.ok(await page.evaluate(() => window.promptShown))
  assert.ok(await page.locator('#install-help').isHidden())
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')))
  assert.equal(await page.locator('.install:visible').count(), 0)
})

test('iPhone home screen instructions and landscape controls', async t => {
  const page = await open(t,390,{isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'})
  await page.locator('header .install').tap()
  assert.ok(await page.locator('#install-apple').isVisible())
  await page.locator('#install-help button').tap()
  await page.setViewportSize({width:844,height:390})
  await page.locator('.menu-toggle').tap()
  await page.locator('nav a[href="#bookings"]').tap()
  const call = await page.locator('.phone-link').boundingBox()
  assert.ok(call.y >= 0 && call.y < 100)
})

test('keyboard focus is visible throughout the desktop page', async t => {
  const page = await open(t,1280)
  const total = await page.locator('a:visible,button:visible').count()
  for (let i=0;i<total;i++) {
    // macOS WebKit uses Option-Tab to include links under default system settings.
    await page.keyboard.press(useWebkit && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab')
    const state = await page.evaluate(() => {
      const el = document.activeElement
      const rect = el.getBoundingClientRect()
      return {
        name: el.getAttribute('aria-label') || el.innerText || el.querySelector('img')?.alt,
        outline: getComputedStyle(el).outlineStyle,
        visible: el.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2))
      }
    })
    assert.ok(state.name && state.visible && state.outline !== 'none', JSON.stringify(state))
  }
})
