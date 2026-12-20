import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

async function openApp(page: Page) {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'Compare clearing schedules' })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  await expect(page.locator('canvas')).toHaveCount(2)
  expect(errors).toEqual([])
}

test('inspect, compare, follow and reverse the plow pass', async ({ page }) => {
  await openApp(page)
  const original = page.getByRole('article', { name: 'Original schedule' })
  const revised = page.getByRole('article', { name: 'Revised schedule' })
  await expect(original.getByRole('button', { name: 'Maya Open' })).toBeVisible()
  await expect(original.getByRole('button', { name: 'Closes at 08:15' })).toBeVisible()
  await expect(revised.getByRole('button', { name: 'West Stop Open' })).toBeVisible()
  await page.getByRole('button', { name: '08:15 plow pass' }).click()
  await expect(original).toContainText('East Ramp blocked again')
  await page.getByRole('button', { name: 'Follow Maya' }).click()
  await expect(page.locator('.follow')).toContainText('08:35')
  await expect(page.locator('.follow')).toContainText('08:25')
  await expect(page.locator('.to-crossing')).toHaveCount(2)
  await page.screenshot({ path: 'artifacts/view-follow.jpg', type: 'jpeg', quality: 84, fullPage: true })
  const range = page.getByRole('slider')
  await range.press('ArrowLeft')
  await expect(original.getByRole('button', { name: 'Maya Open' })).toBeVisible()
  await revised.getByRole('button', { name: /^East Ramp Blocked/ }).click()
  await expect(page.getByRole('dialog')).toContainText('Maya’s journey')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await original.getByRole('button', { name: 'Zoom in', exact: true }).click()
  await original.getByRole('button', { name: 'Reset zoom' }).click()
  await range.press('End')
  await expect(original.getByText('2/2 open')).toBeVisible()
  await expect(revised.getByText('2/2 open')).toBeVisible()
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect.poll(async () => Number(await range.inputValue())).toBeGreaterThanOrEqual(1)
  await page.getByRole('button', { name: 'Pause' }).click()
  await page.getByRole('button', { name: 'Reset simulation' }).click()
  await expect(range).toHaveValue('0')
  await expect(page.getByRole('button', { name: 'Follow Maya' })).toHaveAttribute('aria-pressed', 'false')
})

test('custom schedules and storm settings produce computed outcomes', async ({ page }) => {
  await openApp(page)
  for (const job of await page.getByRole('combobox', { name: /Crew job/ }).all()) await job.selectOption('')
  await expect(page.locator('.total')).toContainText('80')
  await page.getByRole('button', { name: 'Suggest schedule' }).click()
  await expect(page.getByRole('dialog')).toContainText('20 fewer')
  await page.getByRole('button', { name: 'Apply to schedule B' }).click()
  await expect(page.locator('.total')).toContainText('35')
  await page.locator('#landing').selectOption('both')
  await expect(page.locator('.total')).toContainText('No change')
  await page.locator('#landing').selectOption('west')
  await expect(page.locator('.takeaway')).toContainText('Clear East Ramp at 08:00')
  await page.getByRole('button', { name: 'Reset simulation' }).click()
  await expect(page.locator('#landing')).toHaveValue('east')
  await expect(page.locator('.total')).toContainText('20 fewer')
})

test('keyboard dialogs, accessibility checks and reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openApp(page)
  const help = page.getByRole('button', { name: 'How it works' })
  await help.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(help).toBeFocused()
  const report = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(report.violations.map(v => [v.id, v.nodes.map(n => [n.target, n.failureSummary])])).toEqual([])
})

for (const width of [320, 390, 768, 1440]) {
  test('responsive layout at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width > 900 ? 1000 : 844 })
    await openApp(page)
    const size = await page.evaluate(() => ({ content: document.documentElement.scrollWidth, view: innerWidth }))
    expect(size.content).toBeLessThanOrEqual(size.view)
    const contained = await page.locator('.timeline').evaluate(timeline => {
      const box = timeline.getBoundingClientRect()
      return [...timeline.querySelectorAll('input, button, select')].every(control => {
        const bounds = control.getBoundingClientRect()
        return bounds.left >= box.left && bounds.right <= box.right
      })
    })
    expect(contained).toBeTruthy()
    await page.screenshot({ path: 'artifacts/view-' + width + '.jpg', type: 'jpeg', quality: 84, fullPage: true })
    await page.getByRole('button', { name: 'Edit schedule' }).click()
    await expect(page.locator('#edit-title')).toBeInViewport()
    await page.getByRole('button', { name: 'Suggest schedule' }).click()
    await expect(page.getByRole('dialog')).toBeInViewport()
  })
}

for (const [label, file, seconds] of [
  ['Watch demo', 'AfterPlow.mp4', 235],
  ['Under 3 min for judges (2:52)', 'AfterPlow-Judges-Under-3-Min.mp4', 172.13],
] as const) {
  test(file + ' matches the reviewed video and supports playback', async ({ page, request, browserName }) => {
    await openApp(page)
    const demo = page.getByRole('link', { name: label, exact: true })
    await expect(demo).toHaveAttribute('href', './' + file)
    const url = await demo.evaluate((link: HTMLAnchorElement) => link.href)
    const response = await request.get(url)
    expect(response.ok()).toBeTruthy()
    expect(response.headers()['content-type']).toContain('video/mp4')
    const digest = (data: Buffer) => createHash('sha256').update(data).digest('hex')
    expect(digest(await response.body())).toBe(digest(readFileSync('public/' + file)))

    // GitHub's Chrome has the H.264 decoder. Other Playwright builds may lack this codec.
    if (browserName !== 'chromium' || !process.env.CI) return
    const playback = await page.evaluate(async src => {
      const video = document.createElement('video')
      video.muted = true
      video.playsInline = true
      document.body.append(video)
      video.src = src
      await video.play()
      await new Promise<void>((resolve, reject) => {
        video.onseeked = () => resolve()
        video.onerror = () => reject(new Error('Demo seek failed'))
        video.currentTime = 60
      })
      video.pause()
      return { width: video.videoWidth, height: video.videoHeight, duration: video.duration, time: video.currentTime }
    }, url)
    expect([playback.width, playback.height]).toEqual([1600, 900])
    expect(playback.time).toBeGreaterThanOrEqual(59.9)
    expect(playback.duration).toBeCloseTo(seconds, 0)
  })
}
