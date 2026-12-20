import { clock, crewAt, frameAt, plow, type Ramp, type Result } from './simulation'

type Point = [number, number]
type Context = CanvasRenderingContext2D
export const width = 660
export const height = 356
export const crossings = { west: 176, east: 484 }

function line(c: Context, path: Point[], color: string, size: number, dash: number[] = []) {
  c.lineJoin = 'round'
  c.lineCap = 'round'
  c.beginPath()
  c.moveTo(...path[0])
  for (const point of path.slice(1)) c.lineTo(...point)
  c.strokeStyle = color
  c.lineWidth = size
  c.setLineDash(dash)
  c.stroke()
  c.setLineDash([])
}

function shape(c: Context, points: Point[], color: string) {
  c.beginPath()
  c.moveTo(...points[0])
  for (const point of points.slice(1)) c.lineTo(...point)
  c.closePath()
  c.fillStyle = color
  c.fill()
}

function box(c: Context, x: number, y: number, w: number, h: number, color: string, radius = 0) {
  c.beginPath()
  c.roundRect(x, y, w, h, radius)
  c.fillStyle = color
  c.fill()
}

function circle(c: Context, x: number, y: number, r: number, color: string) {
  c.beginPath()
  c.arc(x, y, r, 0, 2 * Math.PI)
  c.fillStyle = color
  c.fill()
}

function tree(c: Context, x: number, y: number, scale: number) {
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  shape(c, [[-6, 0], [4, 1], [19, -6], [11, -9]], '#afc7d988')
  box(c, -1.5, -8, 3, 8, '#617d8b')
  for (let i = 0; i < 3; i++) {
    const r = 11 - 2 * i
    const top = -22 - i * 8
    const b = -5 - i * 7
    shape(c, [[0, top], [r, b], [0, b + 3], [-r, b]], '#467975')
    shape(c, [[0, top], [r, b], [0, b + 3]], '#326162')
    shape(c, [[0, top - 2], [r * .86, b - 3], [r * .4, b - 5], [0, b - 2], [-r * .87, b - 4]], '#f9fdff')
    shape(c, [[0, top - 2], [r * .86, b - 3], [r * .4, b - 5], [0, b - 2]], '#b9d6df')
  }
  c.restore()
}

function house(c: Context, x: number, y: number, w: number, wall: string) {
  c.save()
  c.translate(x, y)
  const half = w / 2
  shape(c, [[-half, 0], [half, 0], [half + 19, -12], [half + 15, -32], [-half, -20]], '#b1c9dc')
  box(c, -half, -24, w, 24, wall, 1)
  box(c, -half, -24, w, 10, '#233e5944')
  for (const side of [-1, 1]) {
    const left = side * w * .29 - 4
    box(c, left, -14, 8, 9, '#374b60', 1)
    box(c, left + 1, -13, 6, 6, '#ffe3a0')
    box(c, left - 1, -6, 10, 1.5, '#f2faff')
  }
  box(c, -4, -13, 8, 13, '#445b6d', 1)
  box(c, -half - 3, -24, w + 6, 4, '#596e7d', 2)
  shape(c, [[-half - 3, -23], [-half + 5, -42], [half - 4, -42], [half + 3, -23]], '#a8bdce')
  shape(c, [[-half - 4, -25], [-half + 4, -43], [half - 5, -43], [half + 3, -25]], '#fff')
  shape(c, [[half - 5, -43], [half + 3, -25], [half - 3, -25], [half - 10, -43]], '#e6f1fa')
  box(c, -half + 10, -48, 6, 11, '#8298a8')
  box(c, -half + 9, -49, 8, 3, '#f7fbff', 1)
  c.restore()
}

function shelter(c: Context) {
  box(c, 296, 58, 88, 41, '#afc7db', 4)
  box(c, 286, 57, 88, 38, '#d97848', 2)
  for (let x = 293; x < 369; x += 12) {
    box(c, x, 74, 8, 15, '#734939', 1)
    box(c, x + 1, 75, 6, 12, '#ffdf8d')
  }
  box(c, 318, 69, 24, 26, '#823c28')
  box(c, 322, 76, 16, 19, '#ffe2a2')
  box(c, 329, 76, 2, 19, '#a95432')
  box(c, 281, 63, 98, 6, '#934829', 2)
  shape(c, [[281, 64], [291, 40], [369, 40], [379, 64]], '#ffffff')
  shape(c, [[308, 68], [330, 50], [352, 68]], '#ad4d2a')
  line(c, [[307, 68], [330, 49], [353, 68]], '#ffffff', 5)
  box(c, 315, 95, 30, 5, '#9fb4c3', 2)
}

function drawTown(c: Context) {
  box(c, 0, 0, width, height, '#e0edf6')
  // The side streets, snowbanks and buildings stay fixed between the two scenarios.
  for (const x of [-30, 221, 434, 676]) {
    line(c, [[x - 50, 0], [x - 38, 113], [x + 10, 188], [x + 36, 370]], '#f6fcff', 28)
    line(c, [[x - 50, 0], [x - 38, 113], [x + 10, 188], [x + 36, 370]], '#c6d8e6', 20)
  }
  for (const y of [64, 297]) {
    line(c, [[0, y - 18], [177, y - 1], [400, y + 6], [660, y + 2]], '#f9fdff', 25)
    line(c, [[0, y - 18], [177, y - 1], [400, y + 6], [660, y + 2]], '#ccdce7', 17)
  }
  const homes: [number, number, number, string][] = [
    [28, 34, 47, '#7094a9'], [112, 41, 56, '#b8927c'], [230, 32, 52, '#618395'],
    [480, 45, 52, '#b79178'], [607, 44, 55, '#73959f'], [68, 122, 52, '#b08b78'],
    [249, 102, 38, '#89a5b8'], [567, 136, 48, '#899cad'],
    [30, 257, 39, '#86a3b0'], [215, 277, 39, '#bd8769'],
    [310, 273, 53, '#6a92ad'], [378, 271, 43, '#be9482'], [554, 272, 49, '#678ca8'],
    [82, 371, 46, '#af846c'], [288, 362, 52, '#cc9479'], [470, 372, 47, '#8ea2b2'],
  ]
  for (const home of homes) house(c, ...home)
  const groves = [[5, 117], [122, 111], [269, 45], [413, 51], [524, 61], [617, 125],
    [2, 326], [72, 257], [295, 225], [389, 235], [604, 265], [196, 356], [346, 358], [590, 350]]
  for (const [x, y] of groves) {
    tree(c, x + 17, y - 15, .74)
    tree(c, x + 26, y + 5, .9)
    tree(c, x, y + 8, 1.06)
  }
  shelter(c)
  // Bus shelter on the west side.
  box(c, 94, 244, 45, 27, '#66889d', 3)
  box(c, 97, 247, 39, 18, '#b7d8e8')
  box(c, 90, 240, 53, 7, '#48637d', 2)
  box(c, 90, 237, 53, 5, 'white', 2)
  box(c, 102, 260, 26, 5, '#df9a60', 1)
  line(c, [[116, 246], [116, 269]], '#507487', 3)
  box(c, 0, 143, width, 74, '#f8fcff')
  box(c, 0, 151, width, 58, '#a3b9ca')
  box(c, 0, 153, width, 54, '#b7c9d7')
}

function truck(c: Context, x: number) {
  c.save()
  c.translate(x, 180)
  box(c, -35, -8, 76, 30, '#263b5266', 11)
  for (const dx of [-22, 11]) {
    for (const dy of [-17, 10]) box(c, dx - 5, dy, 12, 7, '#233648', 2)
  }
  box(c, -31, -13, 55, 26, '#943b0d', 4)
  box(c, -30, -13, 32, 24, '#fb8a1b', 4)
  box(c, -26, -10, 24, 18, '#c25815', 3)
  for (const dx of [-22, -16, -10]) line(c, [[dx, -8], [dx, 6]], '#fda137', 2)
  box(c, 3, -14, 22, 27, '#f98214', 4)
  box(c, 15, -11, 8, 21, '#25445c', 2)
  box(c, 5, -10, 9, 18, '#ffb538', 1)
  box(c, 24, -12, 3, 6, '#fff1b9')
  box(c, 24, 6, 3, 6, '#fff1b9')
  line(c, [[26, 0], [33, 0]], '#20354a', 4)
  line(c, [[37, -18], [29, 18]], '#834720', 8)
  line(c, [[38, -18], [30, 18]], '#ffb33b', 5)
  c.restore()
}

function worker(c: Context, x: number, y: number) {
  circle(c, x, y + 4, 13, '#36445a44')
  circle(c, x, y, 12, '#fff')
  circle(c, x, y, 10, '#344963')
  box(c, x - 6, y - 1, 12, 8, '#ff9e29', 3)
  box(c, x - 6, y + 2, 12, 2, '#ffed90')
  circle(c, x, y - 4, 4, '#ffdca6')
  box(c, x - 5, y - 8, 10, 5, '#ffa535', 2)
  line(c, [[x + 5, y + 1], [x + 14, y + 9]], '#405b75', 2)
  box(c, x + 11, y + 6, 7, 6, '#455c74', 2)
}

const staticLayer = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>()

export function renderScene(canvas: HTMLCanvasElement, result: Result, time: number, follow: boolean) {
  const c = canvas.getContext('2d')
  if (!c) return
  if (!staticLayer.has(canvas)) {
    const layer = document.createElement('canvas')
    canvas.width = layer.width = width * 2
    canvas.height = layer.height = height * 2
    const base = layer.getContext('2d')!
    base.scale(2, 2)
    drawTown(base)
    staticLayer.set(canvas, layer)
  }
  c.setTransform(2, 0, 0, 2, 0, 0)
  c.drawImage(staticLayer.get(canvas)!, 0, 0, width, height)
  const state = frameAt(result, time)
  const active = crewAt(result, time)
  const crossing = result.deposit === 'west' ? crossings.west : crossings.east
  const x = time <= plow
    ? 38 + time / plow * (crossing - 38)
    : crossing + (time - plow) * 32
  if (state.road) box(c, 0, 153, width, 54, '#637788')
  else box(c, 0, 153, x, 54, '#8195a6')
  line(c, [[0, 180], [660, 180]], '#ffedb8', 2, [13, 11])
  for (const side of ['west', 'east'] as Ramp[]) {
    const cx = crossings[side]
    for (let y = 156; y < 207; y += 8) box(c, cx - 16, y, 32, 4, '#eef5f9')
    const left = side === 'west'
    const open = state.connected[side]
    const origin = left ? 116 : 554
    const path: Point[] = [[origin, 276], [cx, 276], [cx, 122], [330, 122]]
    if (follow && left) c.globalAlpha = .22
    line(c, path, '#ffffff', 11)
    line(c, path, open ? '#008772' : '#ce423b', 6, open ? [] : [8, 7])
    circle(c, origin, 276, 8, '#ffffff')
    circle(c, origin, 276, 5, open ? '#008772' : '#ce423b')
    if (!open) {
      for (let j = -3; j <= 3; j++) {
        const y = 214 + 3 * Math.cos(j * 3)
        circle(c, cx + j * 7, y + 3, 8, '#98b2c9')
        circle(c, cx + j * 7, y, 8, '#fff')
      }
    }
    circle(c, cx, 213, 14, 'white')
    circle(c, cx, 213, 11.5, open ? '#00846a' : '#c93634')
    if (open) line(c, [[cx - 5, 213], [cx - 1, 217], [cx + 6, 209]], '#fff', 3)
    else {
      line(c, [[cx - 4, 209], [cx + 4, 217]], '#fff', 3)
      line(c, [[cx - 4, 217], [cx + 4, 209]], '#fff', 3)
    }
    c.globalAlpha = 1
    if (active?.ramp === side) worker(c, cx + (left ? 30 : -30), 230)
  }
  line(c, [[330, 122], [330, 101]], '#fff', 11)
  line(c, [[330, 122], [330, 101]], '#008772', 6)
  if (x < width + 40) {
    truck(c, x)
    for (let i = 0; i < 22; i++) {
      const t = (time * 2 + i / 22) % 1
      const drift = 14 + 10 * Math.sin(i * 8)
      circle(c, x + 37 - t * drift, 187 + t * 26, 1.3 + (i % 3) * .65, '#f7fbff')
    }
  }
  const message = 'Northfield at ' + clock(time) + '. ' + state.message
  canvas.setAttribute('aria-label', message)
}
