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
  page.on('console', message => {
    if (/THREE.WebGLProgram: Shader Error|THREE.WebGLRenderer:.*failed/i.test(message.text())) errors.push(message.text())
  })
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  // Keep the tests local. Verify the embedded map request separately from Google’s UI.
  await page.route('https://i.ytimg.com/**', route => route.abort())
  await page.route('https://www.google.com/maps?*', route => route.fulfill({contentType:'text/html',body:'<!doctype html><title>Map</title>'}))
  await page.goto(base)
  await page.evaluate(() => document.fonts.ready)
  page.setDefaultTimeout(4500)
  return page
}

test('link previews expose the workshop banner without JavaScript', async t => {
  const page = await open(t, 390, {javaScriptEnabled:false})
  const site = new URL(process.env.SITE_URL || 'https://hapamotorworks.com/')
  if (!site.pathname.endsWith('/')) site.pathname += '/'
  const banner = new URL('workshop.jpg', site).href
  const meta = key => page.locator(`head meta:is([property="${key}"], [name="${key}"])`).getAttribute('content')
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), site.href)
  assert.equal(await meta('og:url'), site.href)
  assert.equal(await meta('og:image'), banner)
  if (site.protocol === 'https:') assert.equal(await meta('og:image:secure_url'), banner)
  assert.equal(await meta('twitter:card'), 'summary_large_image')
  assert.equal(await meta('twitter:image'), banner)
  assert.match(await meta('og:image:alt'), /Hapa Motor Works/)
  for (const key of ['title','description','image:alt']) {
    assert.equal(await meta('twitter:'+key), await meta('og:'+key))
  }
  const schema = JSON.parse(await page.locator('[type="application/ld+json"]').textContent())
  assert.equal(schema.image, banner)

  const response = await page.request.get(base+'/workshop.jpg')
  assert.equal(response.status(), 200)
  assert.equal(response.headers()['content-type'], 'image/jpeg')
  assert.equal(await meta('og:image:type'), 'image/jpeg')
  const {format,width,height} = await sharp(await response.body()).metadata()
  assert.deepEqual([format,width,height], ['jpeg',1200,630])
  assert.equal(await meta('og:image:width'), String(width))
  assert.equal(await meta('og:image:height'), String(height))
})

test('workshop information, directions, contact targets and quote context', async t => {
  const page = await open(t, 1280)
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
  assert.equal(routes.length,3)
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
  await page.locator('.workshop-links a[href="#team"]').click()
  assert.ok(await page.locator('#team').isVisible())
  const roster = await page.locator('#team figure').evaluateAll(cards => cards.map(card => {
    const img = card.querySelector('img')
    return [card.querySelector('figcaption').textContent, img ? new URL(img.src).pathname : null]
  }))
  assert.deepEqual(roster, [
    ['Founder & Advisor', '/team/founder.webp'],
    ['Manager & Lead', '/team/manager.webp'],
    ['Senior Mechanic', '/team/senior.webp'],
    ['Senior Mechanic', '/team/specialist.webp'],
    ['Associate Mechanic', '/team/associate.webp']
  ])
  assert.equal(await page.locator('#team .pending').count(), 0)
  for (const [, path] of roster) {
    const {width, height, hasAlpha} = await sharp('dist' + path).metadata()
    assert.deepEqual([width, height, hasAlpha], [500, 500, true], path)
  }
})

test('tablet navigation, gallery controls and swipe gestures', async t => {
  const page = await open(t, 820)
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
  assert.ok(await page.locator('#navigation').isHidden())
  assert.equal(new URL(page.url()).hash,'#services')
})

test('keyboard access to repair sheets, contextual messages and focus restoration', async t => {
  const page = await open(t)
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
    await page.waitForFunction(() => !history.state?.sheet)
    assert.ok(await dialog.isHidden())
    assert.ok(await button.evaluate(el=>el === document.activeElement))
  }
})

test('five mobile actions in order, follow screen, social links, Back and scroll position', async t => {
  const page = await open(t, 375, {viewport:{width:375, height:660}, isMobile:true, hasTouch:true})
  const bar = page.locator('.app-bar')
  const items = bar.locator('a')
  assert.deepEqual(await items.allTextContents(), ['Home','Call','Follow us','WhatsApp','Navigate'])
  assert.ok(await bar.getByRole('link', {name:'Follow us on social media'}).isVisible())
  assert.ok(await bar.getByRole('link', {name:'Navigate'}).locator('.i-navigation').isVisible())
  assert.deepEqual(await items.evaluateAll(links => links.map(a => a.getAttribute('href'))), [
    '#home', 'tel:+917002889908', '#videos', 'https://wa.me/917002889908', '#contact'
  ])
  assert.ok((await page.locator('.hero').boundingBox()).height >= 330)
  assert.ok(await page.locator('.menu-toggle').isHidden())
  assert.ok(await page.locator('footer').isHidden())
  const middle = await bar.locator('.follow span').boundingBox()
  assert.ok(Math.abs(middle.x + middle.width / 2 - 375 / 2) < 1)
  assert.ok(middle.y < (await bar.boundingBox()).y)
  const top = await page.locator('#home').evaluate(el => {el.scrollTop = 150; return el.scrollTop})
  assert.ok(top > 0)
  await items.nth(2).tap()
  assert.equal(await bar.locator('[aria-current]').textContent(), 'Follow us')
  assert.equal(await page.locator('.screen-title').textContent(), 'Follow us')
  assert.ok(await page.locator('#home').isHidden())
  assert.deepEqual(await page.locator('.profiles strong').allTextContents(), ['Facebook', 'Instagram', 'YouTube'])
  assert.deepEqual(await page.locator('.profiles b').allTextContents(), ['Follow', 'Follow', 'Subscribe'])
  assert.deepEqual(await page.locator('.profiles a, .reels a').evaluateAll(links => links.map(a => a.href)), [
    'https://www.facebook.com/HapaMotorWorks/', 'https://www.instagram.com/hapamotorworks/',
    'https://www.youtube.com/@hapamotorworks?sub_confirmation=1',
    'https://www.facebook.com/HapaMotorWorks/reels/', 'https://www.instagram.com/hapamotorworks/reels/'
  ])
  assert.equal(await page.locator('.shorts a:visible').count(), 3)
  await page.goBack()
  assert.equal(await bar.locator('[aria-current]').textContent(), 'Home')
  assert.equal(await page.locator('#home').evaluate(el => el.scrollTop), top)
  await page.goForward()
  await page.locator('.back-home').tap()
  await page.waitForSelector('#home.current-screen')
  await page.locator('.workshop-location').tap()
  assert.ok(await page.locator('#contact address').isVisible())
  assert.equal(await bar.locator('[aria-current]').textContent(), 'Navigate')
  await items.first().tap()
  assert.ok(await page.locator('.hero').isVisible())
})

test('Navigate loads the workshop map on demand, uses the driving destination and shares the profile', async t => {
  const page = await open(t, 390, {isMobile:true,hasTouch:true})
  const map = page.locator('.map-preview iframe')
  assert.equal(await map.getAttribute('src'), null)
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'share', {value: async data => { window.sharedLocation = data }})
  })
  const request = page.waitForRequest(req => req.resourceType() === 'document' && req.url().startsWith('https://www.google.com/maps?'))
  await page.locator('.app-bar a[href="#contact"]').tap()
  const url = new URL((await request).url())
  assert.equal(url.searchParams.get('output'), 'embed')
  assert.equal(url.searchParams.get('q'), '26.3410246,92.6678626')
  assert.equal(await page.locator('.screen-title').textContent(), 'Navigate')
  assert.equal(await page.locator('.app-bar [aria-current]').textContent(), 'Navigate')
  assert.ok(await map.isVisible())
  assert.ok(await page.locator('.map-offline').isHidden())
  assert.ok(await page.locator('#contact a[href="mailto:contact@hapamotorworks.com"]').isVisible())
  const directions = page.locator('#contact .directions')
  assert.ok(await directions.isVisible())
  const destination = new URL(await directions.getAttribute('href')).searchParams
  assert.equal(destination.get('destination'), url.searchParams.get('q'))
  assert.equal(destination.get('travelmode'), 'driving')
  await page.locator('.share-location').tap()
  assert.equal(await page.evaluate(() => window.sharedLocation.url), 'https://share.google/mLFKO3K1sOfokL2ZR')
  await page.goBack()
  await page.waitForSelector('#home.current-screen')
  assert.ok(await map.isHidden())
})

test('a blocked map retains directions and supports retry without leaving Navigate', async t => {
  const page = await open(t, 320)
  // WebKit may bypass Playwright routing for the no-cors HEAD request.
  // Reject that probe specifically, keeping the iframe request independent.
  if (useWebkit) {
    await page.evaluate(() => {
      const original = window.fetch
      window.fetch = (url,options) => {
        if (options?.method === 'HEAD' && new URL(url,location.href).origin === 'https://www.google.com') {
          window.fetch = original
          return Promise.reject(new TypeError('Map host unavailable'))
        }
        return original(url,options)
      }
    })
  } else {
    await page.route('https://www.google.com/maps?*', route => route.abort(), {times:1})
  }
  await page.locator('.app-bar a[href="#contact"]').click()
  const retry = page.getByRole('button', {name:'Retry map'})
  await retry.waitFor()
  assert.ok(await page.locator('#contact .directions').isVisible())
  assert.ok(await page.locator('#contact address').isVisible())
  await retry.click()
  await page.waitForSelector('.map-preview iframe:visible')
  assert.ok(await retry.isHidden())
})

test('only hire enquiries remain, system Back, Forward and drag-to-dismiss', async t => {
  const page = await open(t)
  assert.equal(await page.locator('.breakdown,.rescue,[data-enquiry-id="breakdown"]').count(),0)
  assert.doesNotMatch(await page.locator('body').textContent(), /breakdown help|broken down on site/i)
  for (const [id, word] of [['digging','digging'],['transport','goods']]) {
    await page.locator('[data-enquiry-id="' + id + '"]').click()
    const dialog = page.locator('#enquiry')
    assert.ok(await dialog.locator('#enquiry-' + id).isVisible())
    assert.equal(await dialog.locator('article:visible').count(), 1)
    const wa = new URL(await dialog.locator('.whatsapp').getAttribute('href'))
    assert.ok(wa.searchParams.get('text').includes(word))
    assert.equal(await dialog.locator('[href^="tel:"]').getAttribute('href'),'tel:+917002889908')
    await page.goBack()
    assert.ok(await dialog.isHidden())
  }
  await page.goForward()
  const handle = await page.locator('#enquiry .sheet-title').boundingBox()
  await page.mouse.move(120,handle.y + 12)
  await page.mouse.down()
  await page.mouse.move(120,handle.y + 130, {steps:5})
  await page.mouse.up()
  await page.waitForFunction(() => !history.state?.sheet)
  assert.ok(await page.locator('#enquiry').isHidden())
  await page.locator('[data-service="engine"]').click()
  await page.goBack()
  assert.ok(await page.locator('#details').isHidden())
})

test('standalone mode, deep links and return to desktop navigation', async t => {
  const page = await open(t, 390)
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', {value:true}))
  await page.goto(base + '/#videos')
  await page.reload()
  assert.ok(await page.locator('#videos').isVisible())
  await page.locator('.back-home').click()
  assert.ok(await page.locator('header .install').isHidden())
  for (const id of ['bookings','services','contact']) {
    await page.goto(base + '/#' + id)
    await page.waitForSelector('#' + id + ':visible')
    const box = await page.locator('#' + id).boundingBox()
    assert.ok(box.y >= 0 && box.y < 760)
  }
  await page.setViewportSize({width:1280,height:800})
  await page.waitForSelector('.hero:visible')
  assert.ok(await page.locator('#navigation').isVisible())
  assert.ok(await page.locator('.app-bar').isHidden())
})

test('no horizontal overflow, clipped controls or overlapping video tiles', async t => {
  const page = await open(t)
  for (const language of ['en', 'as']) {
    if (language === 'as') await page.locator('.language').click()
    await page.evaluate(() => document.fonts.ready)
    for (const width of [320,360,375,390,412,540,600,720,721,768,900,992,993,1024,1169,1217,1233,1280,1440,1920]) {
      await page.setViewportSize({width,height:800})
      const issues = await page.evaluate(() => {
        const errors = []
        if (document.documentElement.scrollWidth > window.innerWidth) errors.push('document')
        for (const el of document.querySelectorAll('button, .caption, .service-card, .topbar, .actions, .networks, .reach, .app-bar a, .current-screen, .shorts, h1, h2, figcaption')) {
          if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0) errors.push(el.className || el.tagName)
        }
        const buttons = document.querySelector('.playback').getBoundingClientRect()
        const links = document.querySelector('.intro .actions').getBoundingClientRect()
        if (links.right > buttons.left && links.bottom > buttons.top && buttons.bottom > links.top) errors.push('overlapping actions')
        const frames = [...document.querySelectorAll('.shorts a')].map(el => el.getBoundingClientRect())
        if (frames[1].x < frames[0].right || frames[2].x < frames[1].right) errors.push('overlapping video tiles')
        return errors
      })
      assert.deepEqual(issues, [], language + ' layout at ' + width + 'px ' + issues)
      assert.equal(await page.locator('.app-bar').isVisible(),width <= 720)
      assert.equal(await page.locator('.phone-link').isVisible(),width > 720)
    }
  }
})

test('accessible controls and contrast on desktop and mobile', async t => {
  for (const width of [320,1440]) {
    const page = await open(t, width)
    await page.addScriptTag({path:'node_modules/axe-core/axe.min.js'})
    for (const view of (width < 720 ? ['page','videos','contact','team','dialog'] : ['page','dialog'])) {
      if (['videos','contact','team'].includes(view)) {
        await page.goto(base + '/#' + view)
        await page.waitForSelector('#' + view + '.current-screen')
      }
      if (view === 'dialog' && width < 720) await page.locator('.app-bar a[href="#home"]').click()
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
  assert.ok(await page.locator('.app-bar a[href^="tel:"]').isVisible())
  await page.locator('.workshop-location').click()
  assert.ok(await page.locator('#contact .reach').isVisible())
  assert.ok(await page.locator('#contact .directions').isVisible())
  assert.ok(await page.locator('.map-preview iframe').isHidden())
  assert.match(await page.locator('.map-offline').innerText(), /26\.3410246° N · 92\.6678626° E/)
  await page.route('https://www.google.com/maps?*', route => route.fulfill({contentType:'text/html',body:'<!doctype html><title>Map</title>'}))
  await page.context().setOffline(false)
  // Chromium may report online on a cached reload. Ensure a real offline →
  // online transition even if its initial connectivity state was stale.
  await page.context().setOffline(true)
  await page.waitForFunction(() => !navigator.onLine)
  await page.context().setOffline(false)
  await page.waitForSelector('.map-preview iframe:visible')
  await page.context().setOffline(true)
  await page.waitForSelector('.map-offline:visible')
  await page.locator('.app-bar a[href="#home"]').click()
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
  await page.locator('.language').click()
  await page.reload()
  assert.equal(await page.locator('html').getAttribute('lang'), 'as-IN')
  assert.match(await page.locator('h1').innerText(),/মেৰামতি/)
  assert.ok(await page.evaluate(async () => (await fetch('assamese.woff2')).ok))
  assert.ok(await page.evaluate(async () => (await fetch(document.querySelector('canvas').dataset.module)).ok))
})

test('section links, persistent actions and motion preference', async t => {
  const page = await open(t,1440)
  for (const hash of ['services','bookings','videos','team','contact','home']) {
    await page.locator('#navigation a[href="#'+hash+'"]').click()
    await page.waitForSelector('#navigation a[aria-current][href="#'+hash+'"]')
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
  const rect = await install.boundingBox()
  const language = await page.locator('header .language').boundingBox()
  assert.ok(rect.height >= 44 && language.height >= 44 && rect.x >= language.x + language.width && rect.x + rect.width <= 320)
  assert.ok(Math.abs(rect.y-language.y) <= 1)
  await install.click()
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
  await page.locator('.app-bar .follow').tap()
  assert.ok(await page.locator('.profiles').isVisible())
  const call = await page.locator('.app-bar a[href^="tel:"]').boundingBox()
  assert.ok(call.y > 290 && call.y + call.height <= 390)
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

test('language switch localizes the page, numbers, messages and mobile screens', async t => {
  const page = await open(t,390)
  const language = page.locator('.language')
  const original = await page.locator('h1').innerText()
  assert.match(await language.innerText(), /অসমীয়া/)
  await language.click()
  assert.equal(await page.locator('html').getAttribute('lang'),'as-IN')
  assert.match(await page.title(), /নগাঁও|নগাঁৱ/)
  assert.equal(await language.innerText(),'English')
  assert.equal(await page.locator('link[rel=manifest]').getAttribute('href'),'manifest-as.json')
  assert.match(await page.locator('.app-bar').innerText(),/ফোন/)
  assert.match(await page.locator('#contact address').innerText(),/782002/)
  assert.equal(await page.locator('.reach bdi').innerText(),'+91 70028 89908')
  assert.doesNotMatch(await page.locator('body').textContent(), /[০-৯]/)
  const untranslated = await page.evaluate(() => {
    const walker = document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
    const result = []
    while (walker.nextNode()) {
      const key = walker.currentNode.data.trim()
      if (/[a-z]/i.test(key) && !['English','HapaMotorWorks','@hapamotorworks','contact@hapamotorworks.com'].includes(key)) result.push(key)
    }
    for (const attribute of ['aria-label','data-enquiry','alt','title','data-title']) {
      for (const element of document.querySelectorAll('['+attribute+']')) {
        const value = element.getAttribute(attribute)
        if (!element.matches('.language') && /[a-z]/i.test(value)) result.push(value)
      }
    }
    return result
  })
  assert.deepEqual(untranslated,[])
  for (const [target,dialog] of [['[data-service="jcb"]','#details'],['[data-enquiry-id="digging"]','#enquiry']]) {
    await page.locator(target).click()
    assert.match(await page.locator(dialog+' h2').innerText(),/জেচিবি/)
    const message = new URL(await page.locator(dialog+' .whatsapp').getAttribute('href')).searchParams.get('text')
    assert.match(message,/জেচিবি/)
    await page.goBack()
  }
  await page.locator('.app-bar [href="#contact"]').click()
  assert.equal(await page.locator('.screen-title').innerText(),'বাট চাওক')
  assert.match(await page.locator('.map-preview iframe').getAttribute('data-src'), /hl=as/)
  await page.reload()
  assert.equal(await page.locator('.screen-title').innerText(),'বাট চাওক')
  await language.click()
  assert.equal(await page.locator('.screen-title').innerText(),'Navigate')
  await page.locator('.app-bar [href="#home"]').click()
  assert.equal(await page.locator('h1').innerText(),original)
})

test('three taps interrupt digging, reduced motion waits, and the call follows the language', async t => {
  const page = await open(t,390,{hasTouch:true,isMobile:true,deviceScaleFactor:3})
  await page.addInitScript(() => {
    Object.defineProperty(navigator,'hardwareConcurrency',{value:2})
  })
  await page.reload()
  const canvas = page.locator('.machine canvas')
  const player = page.locator('.machine')
  await page.waitForSelector('.hero.interactive')
  assert.ok(await canvas.evaluate(el => el.width*el.height<=135000 && el.width<=el.clientWidth))
  assert.ok(await page.getByRole('button',{name:'Play',exact:true}).isVisible())
  assert.equal(await player.getAttribute('data-stage'),'dig')
  assert.equal(await page.locator('.machine-controls,.trigger,.captions,.hits').count(),0)
  assert.doesNotMatch(await player.innerText(),/tap 3 times/i)
  await page.locator('.playback').click()
  await canvas.tap()
  await canvas.tap()
  assert.equal(await player.getAttribute('data-stage'),'dig')
  await page.locator('.stage').press('Enter')
  await page.waitForSelector('[data-stage=fault]')
  assert.equal(await player.locator('.leak-alert').innerText(),'Hydraulic leak')
  await page.locator('.playback').press('Enter')
  assert.ok(await page.locator('[data-action=play]').isVisible())
  await page.locator('.playback').press('Enter')
  await page.waitForSelector('.call-bubble:visible',{timeout:6500})
  await page.locator('.playback').click()
  assert.match(await page.locator('.call-bubble').innerText(), /Hapa Motor Works/)
  await page.locator('.language').click()
  assert.match(await page.locator('.call-bubble').innerText(), /হাপা মটৰ ৱৰ্কছ/)
  assert.equal(await page.locator('.call-bubble bdi').innerText(),'+91 70028 89908')
  assert.equal(await player.getAttribute('data-stage'),'call')
  assert.ok(await player.locator('.leak-alert').isHidden())
  assert.match(await player.locator('.leak-alert').textContent(),/হাইড্ৰলিক/)
})

test('automatic JCB story completes in under 30 seconds and can replay', {timeout:40000}, async t => {
  const page = await open(t,390,{reducedMotion:'no-preference'})
  const machine = page.locator('.machine')
  await page.waitForSelector('.hero.interactive')
  const start = Date.now()
  for (const stage of ['dig','fault','call','arrival','repair','happy','end']) {
    await page.waitForSelector('.machine[data-stage="'+stage+'"]',{timeout:10000})
    assert.equal(await page.locator('.call-bubble').isVisible(),stage==='call')
  }
  assert.ok(Date.now()-start<30000)
  await page.getByRole('button',{name:'Replay'}).click()
  assert.equal(await machine.getAttribute('data-stage'),'dig')
  assert.ok(await page.locator('.stage').isVisible())
})

test('equipment photo stays available if WebGL is disabled', async t => {
  const page = await open(t)
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null })
  await page.reload()
  assert.ok(await page.locator('.playback').isHidden())
  assert.ok(await page.locator('.slide.current').isVisible())
  assert.ok(await page.locator('.slide.current').evaluate(el => el.naturalWidth>0))
  await page.locator('.language').click()
  assert.match(await page.locator('h1').innerText(),/মেৰামতি/)
})
