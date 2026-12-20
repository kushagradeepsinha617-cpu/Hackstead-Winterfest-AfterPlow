// Capture gallery images from the built offline simulator with the same fonts,
// canvas renderer, labels and controls that visitors see on GitHub Pages.
import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { preview } from 'vite'

const output = 'artifacts/gallery'
await mkdir(output, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 4173, strictPort: true } })
const browser = await chromium.launch(process.env.CI ? { channel: 'chrome' } : {})
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1600 }, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('http://127.0.0.1:4173/')
  const button = name => page.getByRole('button', { name, exact: true })
  await page.locator('h1').waitFor()
  await page.evaluate(() => document.fonts.ready)
  const save = async (name, top, bottom) => {
    await page.mouse.move(0, 0)
    const clip = await page.evaluate(([top, bottom]) => {
      const start = Math.max(0, Math.floor(document.querySelector(top).getBoundingClientRect().top) - 16)
      const end = Math.ceil(document.querySelector(bottom).getBoundingClientRect().bottom) + 16
      return { x: 0, y: start, width: innerWidth, height: end - start }
    }, [top, bottom])
    assert.ok(clip.y + clip.height <= 1600)
    const data = await page.screenshot({ type: 'jpeg', path: output + '/' + name + '.jpg', quality: 94, clip })
    assert.ok(data.length < 5e6)
    console.log(name, clip.width, clip.height, data.length, 'bytes')
  }
  await button('08:15 plow pass').click()
  await page.getByText(/East Ramp blocked again/).waitFor()
  await save('01-plow-pass', '.topbar', '.timeline')
  await button('Follow Maya').click()
  const slider = page.getByRole('slider')
  await slider.press('Home')
  for (let minute = 0; minute < 25; minute++) await slider.press('ArrowRight')
  assert.equal(await slider.inputValue(), '25')
  await page.mouse.click(5, 5)
  await save('02-mayas-route', '.maps', '.follow')
  await button('Following Maya').click()
  await button('08:40').click()
  await save('03-results', '.timeline', '.takeaway')

  // The 3:2 title card uses the actual revised map when the plow reaches East Ramp.
  await button('08:15 plow pass').click()
  await page.setViewportSize({ width: 1500, height: 1000 })
  await page.evaluate(() => {
    const brand = document.querySelector('.brand')
    const map = document.querySelectorAll('.terrain')[1]
    const header = document.createElement('header')
    const tagline = document.createElement('p')
    tagline.textContent = 'The road is clear. Is the route?'
    header.append(brand, tagline)
    document.body.replaceChildren(header, map)
  })
  await page.addStyleTag({ content: `
    body { height: 1000px; overflow: hidden; background: #e0edf6; }
    header {
      position: relative; z-index: 2; padding: 32px 0; text-align: center;
      background: #122c43; border-bottom: 9px solid #ffae50; height: 250px;
    }
    .brand { font: 700 111px/1 var(--heading); color: white; letter-spacing: -6px; gap: 22px; }
    .brand .mark { width: 104px; height: 104px; border-radius: 27px; background: #1665cf; }
    .brand .mark svg { width: 80px; height: 80px; }
    header p { color: #f5faff; font-weight: 520; font-size: 45px; letter-spacing: -1px; margin-top: 6px; }
    .terrain { margin-top: -19px; }
    .poi, .map-ramp span { font-size: 29px; border-radius: 14px; padding: 9px 16px; gap: 10px; }
    .poi.center { top: 9%; }
    .origin { top: 86%; }
    .street { font-size: 22px; padding: 4px 9px; border-radius: 6px; }
  ` })
  await page.evaluate(() => document.fonts.ready)
  await page.mouse.move(0, 0)
  const cover = await page.screenshot({ type: 'jpeg', quality: 95, path: output + '/afterplow.jpg' })
  assert.ok(cover.length < 5e6)
  assert.deepEqual(errors, [])
  console.log('afterplow', 1500, 1000, cover.length, 'bytes')
} finally {
  await browser.close()
  await server.close()
}
