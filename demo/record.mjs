// Record the real production app. Virtual time keeps playback and spoken cues
// aligned even on a slow runner. Only the pointer and captions are overlays.
import { chromium } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { preview } from 'vite'

const script = JSON.parse(await readFile('artifacts/timing.json', 'utf8'))
const fps = 15
const width = 1600
const height = 900
const server = await preview({ preview: { host: '127.0.0.1', port: 4173, strictPort: true } })
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width, height } })
page.setDefaultTimeout(9000)
const errors = []
page.on('pageerror', error => errors.push(error.message))
await page.clock.install({ time: new Date('2026-12-20T08:00:00Z') })
await page.clock.pauseAt(new Date('2026-12-20T08:01:00Z'))
await page.goto('http://127.0.0.1:4173/')
await page.locator('h1').waitFor()
await page.evaluate(() => document.fonts.ready)
await page.addStyleTag({ content: `
  html { scrollbar-width: none }
  body { padding-bottom: 108px }
  #subtitle, #pointer { position: fixed; pointer-events: none; z-index: 9999; }
  #subtitle {
    inset: auto 0 0; height: 92px; background: #0e2236; border-top: 3px solid #fdac50;
    display: flex; align-items: center; color: white; padding: 0 55px;
    font: 530 25px/1.35 "Inter Variable",sans-serif; gap: 34px;
  }
  #subtitle strong { color: #ffc27e; font-size: 17px; letter-spacing: 1.7px; min-width: 197px; }
  #pointer {
    left: 0; top: 0; width: 30px; height: 30px; margin-left: -15px; margin-top: -15px;
    background: #f59c2630; border: 3px solid #f29524; border-radius: 50%;
    box-shadow: 0 0 0 2px #fff, 0 2px 8px #0d2d5559;
  }
  #pointer.pressed { background: #fb941a80; }
  dialog { transform: translateY(-46px) }
  dialog::backdrop { background: linear-gradient(to top, transparent 92px, #0c213b91 92px); }
` })
await page.evaluate(() => {
  const captions = document.createElement('aside')
  captions.id = 'subtitle'
  captions.append(document.createElement('strong'), document.createElement('span'))
  const pointer = document.createElement('div')
  pointer.id = 'pointer'
  document.body.append(captions, pointer)
})

const video = spawn('ffmpeg', [
  '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-vcodec', 'mjpeg', '-i', '-',
  '-i', 'artifacts/voice.wav', '-c:v', 'libx264', '-threads', '3', '-preset', 'veryfast', '-crf', '17',
  '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart',
  '-metadata', 'title=AfterPlow | The road is clear. Is the route?', 'artifacts/AfterPlow.mp4',
], { stdio: ['pipe', 'ignore', 'inherit'] })
const done = once(video, 'close')
let frame = 0
let x = 1460
let y = 130
let pressed = 0
let chapter = 'AFTERPLOW'
let scroll = 0
let stopAt = null
const slider = page.getByRole('slider')
const button = name => page.getByRole('button', { name, exact: true })
const coords = async locator => {
  const bounds = await locator.boundingBox()
  assert.ok(bounds, 'Missing control ' + locator)
  return [bounds.x + bounds.width / 2, bounds.y + bounds.height / 2]
}

async function capture() {
  const now = Math.round(frame * 1000 / fps)
  await page.clock.runFor(Math.round((frame + 1) * 1000 / fps) - now)
  if (stopAt !== null && Number(await slider.inputValue()) >= stopAt) {
    await button('Pause').click({ force: true })
    stopAt = null
  }
  await page.evaluate(({ x, y, pressed, now }) => {
    const pointer = document.getElementById('pointer')
    pointer.style.transform = 'translate(' + x + 'px,' + y + 'px)'
    pointer.classList.toggle('pressed', pressed)
    for (const animation of document.getAnimations()) {
      if (animation.effect?.target?.classList.contains('tracer')) {
        animation.pause()
        animation.currentTime = now
      }
    }
  }, { x, y, pressed: frame < pressed, now })
  const buffer = await page.screenshot({ type: 'jpeg', quality: 95 })
  if (!video.stdin.write(buffer)) await once(video.stdin, 'drain')
  frame++
}

async function pan(target) {
  const start = scroll
  for (let step = 1; step <= 12; step++) {
    scroll = start + (target - start) * (.5 - .5 * Math.cos(Math.PI * step / 12))
    await page.evaluate(top => window.scrollTo(0, top), scroll)
    await capture()
  }
  scroll = await page.evaluate(() => window.scrollY)
}

async function point(locator) {
  const [tx, ty] = await coords(locator)
  const [fromX, fromY] = [x, y]
  for (let step = 1; step <= 9; step++) {
    const f = .5 - .5 * Math.cos(Math.PI * step / 9)
    x = fromX + (tx - fromX) * f
    y = fromY + (ty - fromY) * f
    await capture()
  }
  await page.mouse.move(x, y)
}

async function click(locator) {
  await point(locator)
  pressed = frame + 5
  await locator.click({ force: true })
}

async function choose(locator, value) {
  await point(locator)
  pressed = frame + 5
  await locator.selectOption(value, { force: true })
}

async function playTo(minute) {
  await click(button('Play'))
  stopAt = minute
}

const chapters = {
  start: 'THE SCENARIO', warning: 'THE CONFLICT', follow: 'FOLLOW MAYA',
  metric: 'THE TRADE-OFF', manual: 'TRY AN EDIT', west: 'CHANGE THE STORM',
  tech: 'UNDER THE HOOD', credits: 'PROJECT CREDITS', close: 'AFTERPLOW',
}

async function caption(part) {
  chapter = chapters[part.cue] || chapter
  await page.evaluate(({ chapter, text }) => {
    const bar = document.getElementById('subtitle')
    bar.firstElementChild.textContent = chapter
    bar.lastElementChild.textContent = text
  }, { chapter, text: part.caption })
}
const original = page.getByRole('article', { name: 'Original schedule' })
const revised = page.getByRole('article', { name: 'Revised schedule' })
const speed = page.getByRole('combobox', { name: 'Playback speed' })
const landing = page.locator('#landing')
const changes = {
  intro: () => point(original.locator('.center')),
  who: () => point(original.locator('.origin.east')),
  why: () => point(original.locator('.map-ramp.east')),
  start: () => click(button('Reset simulation')),
  plan: () => point(page.locator('.pass')),
  orig: async () => { await choose(speed, '2'); await playTo(10) },
  first: async () => {
    assert.equal(await slider.inputValue(), '10')
    await point(original.locator('.map-ramp.east'))
    await point(revised.locator('.map-ramp.west'))
  },
  warning: async () => {
    await point(original.locator('.conflict'))
    await choose(speed, '1')
  },
  plow: () => playTo(15),
  reblocked: async () => {
    assert.equal(await slider.inputValue(), '15')
    await point(original.locator('.map-ramp.east'))
    await point(revised.locator('.map-ramp.west'))
  },
  follow: () => click(button('Follow Maya')),
  schedule: async () => { await choose(speed, '2'); await playTo(25) },
  restore: async () => {
    assert.equal(await slider.inputValue(), '25')
    await point(revised.locator('.map-ramp.east'))
  },
  history: async () => { await pan(405); await point(page.locator('.history .strip').first()) },
  trade: () => point(page.locator('.history .strip').last()),
  finish: async () => {
    await pan(0)
    await click(button('Following Maya'))
    await click(button('08:40'))
  },
  metric: async () => { await pan(645); await point(page.locator('.metric')) },
  difference: () => point(page.locator('.outcomes tbody tr').last()),
  improvement: () => point(page.locator('.total .better')),
  manual: () => choose(page.getByRole('combobox', { name: 'Crew job at 08:15' }), ''),
  cost: async () => {
    assert.equal(await page.locator('.outcomes tbody tr').nth(1).locator('td').last().innerText(), '1/2')
    await point(page.locator('.outcomes tbody tr').nth(1).locator('td').last())
  },
  suggest: () => click(button('Suggest schedule')),
  apply: () => click(button('Apply to schedule B')),
  west: async () => { await choose(landing, 'west'); await point(page.locator('.total .tie')) },
  both: async () => { await choose(landing, 'both'); await point(page.locator('.takeaway h2')) },
  reset: async () => { await pan(0); await click(button('Reset simulation')); await playTo(15) },
  tech: () => click(button('How it works')),
  graph: async () => { await page.keyboard.press('Escape'); await point(original.locator('.center')) },
  assumptions: async () => { await pan(645); await point(landing) },
  credits: async () => { await pan(0); await point(page.locator('.brand')) },
  close: async () => {
    await choose(speed, '4')
    await playTo(25)
    await point(revised.locator('.origin.east'))
  },
}

try {
  for (const part of script) {
    console.log('Recording', part.cue, frame / fps)
    await caption(part)
    await changes[part.cue]()
    const until = Math.round(part.end * fps)
    assert.ok(frame < until, 'Cue overrun ' + part.cue)
    while (frame < until) await capture()
  }
  assert.deepEqual(errors, [])
  assert.equal(await slider.inputValue(), '25')
  console.log('Finished', frame, 'frames')
} finally {
  video.stdin.end()
  const [code] = await done
  await browser.close()
  await server.close()
  assert.equal(code, 0, 'FFmpeg failed')
}
