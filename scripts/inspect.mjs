import { chromium } from 'playwright'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const out = await mkdtemp(join(tmpdir(),'hmw-preview-'))
console.log(out)
const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'})
try {
  const page = await browser.newPage({reducedMotion:'reduce'})
  page.on('pageerror', e => console.log(e))
  page.on('requestfailed', req => console.warn(req.url(),req.failure().errorText))
  page.on('response', r => { if (r.status() >= 400) console.warn(r.status(),r.url()) })
  await page.goto('http://127.0.0.1:5173/')
  await page.evaluate(() => document.fonts.ready)
  const sizes = process.argv.slice(2).map(Number)
  for(const width of sizes.length ? sizes : [1440, 390, 768, 1024, 320]){
    await page.setViewportSize({width, height: width > 1000 ? 960 : 844})
    await page.evaluate(async () => {
      document.querySelectorAll('img').forEach(img => img.loading = 'eager')
      await Promise.allSettled([...document.images].map(img => img.decode()))
    })
    await page.screenshot({path:join(out, width+'.png')})
    if (width === 390 || width === 320) {
      for (const id of ['services','bookings','videos','team']) {
        await page.locator('#'+id).evaluate(section => section.scrollIntoView({behavior:'instant'}))
        await page.screenshot({path:join(out, width+'-'+id+'.png')})
      }
      await page.evaluate(()=>window.scrollTo(0,0))
    }
  }
  await page.getByRole('button',{name:'Hydraulic Repairs'}).click()
  await page.screenshot({path:join(out,'details.png')})
} finally { await browser.close() }
