import { land } from './land.js'
import { icon, read, write, t } from './ui.js'

const rad = Math.PI / 180
const points = []
function sphere(longitude, latitude) {
  const band = Math.cos(latitude * rad)
  return [Math.sin(longitude * rad) * band, Math.sin(latitude * rad), Math.cos(longitude * rad) * band]
}
land.forEach(([width, ...runs], i) => {
  const latitude = ((i + 0.5) / land.length) * 180 - 90
  for (let j = 0; j < runs.length; j += 2) {
    for (let k = runs[j]; k < runs[j + 1]; k++) points.push(sphere(((k + 0.5) / width) * 360 - 180, latitude))
  }
})

// Decorative connections between geographic points. No visitor locations or traffic data.
const cities = [
  [-74, 41],
  [-0.1, 51.5],
  [55, 25],
  [103.8, 1.3],
  [116.4, 39.9],
  [139.7, 35.7],
  [12.5, 41.9],
  [-46, -23],
  [77, 28],
  [151, -34],
  [-122, 37],
  [-99, 19],
  [18, -34],
  [-3, 40],
]
const nodes = cities.map(([lon, lat]) => sphere(lon, lat))
const routes = [
  [0, 1],
  [1, 4],
  [6, 2],
  [4, 5],
  [2, 8],
  [8, 3],
  [4, 3],
  [3, 9],
  [1, 7],
  [10, 0],
  [11, 7],
  [13, 12],
  [10, 5],
  [13, 8],
  [0, 6],
  [10, 9],
  [5, 9],
  [10, 11],
]
const grid = []
for (let lon = 0; lon < 360; lon += 30)
  grid.push(Array.from({ length: 61 }, (_, i) => sphere(lon, i * 3 - 90)))
for (let lat = -60; lat <= 60; lat += 30) grid.push(Array.from({ length: 121 }, (_, i) => sphere(i * 3, lat)))

export function mountGlobe(canvas) {
  const ctx = canvas?.getContext('2d')
  if (!ctx) return () => {}
  const toggle = canvas.nextElementSibling
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let paused = reduced.matches || read('motion') === 'off'
  let frame,
    visible = false,
    time = 0,
    last = 0,
    width,
    height,
    radius,
    cx,
    cy,
    fill,
    dots
  let aim = 0,
    offset = 0
  function measure() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    width = canvas.clientWidth
    height = canvas.clientHeight
    if (!width || !height) return
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    radius = Math.min(height * 0.89, width * 0.427)
    cx = width * 0.51
    cy = height * 0.13 + radius
    fill = ctx.createRadialGradient(cx - radius * 0.25, cy - radius * 0.42, 0, cx, cy, radius)
    fill.addColorStop(0, '#ffffff')
    fill.addColorStop(0.64, '#f4fffb')
    fill.addColorStop(0.95, '#ddf9f0')
    fill.addColorStop(1, '#c7f4e7')
    dots = ctx.createLinearGradient(cx - radius, 0, cx + radius, 0)
    dots.addColorStop(0, '#6ad8bd')
    dots.addColorStop(0.38, '#0da98b')
    dots.addColorStop(0.7, '#25b398')
    dots.addColorStop(1, '#89e9ce')
    draw()
  }
  function draw() {
    if (!radius) return
    const lon = (25 + time * 2.2 + offset) * rad
    const cos = Math.cos(lon),
      sin = Math.sin(lon)
    const tilt = rad * 9,
      a = Math.cos(tilt),
      b = Math.sin(tilt)
    const project = ([x, y, z]) => {
      const forward = z * cos + x * sin
      return [cx + radius * (x * cos - z * sin), cy - radius * (y * a - forward * b), forward * a + y * b]
    }
    ctx.clearRect(0, 0, width, height)
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, radius, 0, Math.PI * 2)
    ctx.fillStyle = fill
    ctx.fill()
    ctx.clip()
    ctx.beginPath()
    for (const line of grid) {
      let prev = false
      for (const point of line) {
        const [x, y, z] = project(point)
        if (z > 0) prev ? ctx.lineTo(x, y) : ctx.moveTo(x, y)
        prev = z > 0
      }
    }
    ctx.lineWidth = 0.65
    ctx.strokeStyle = 'rgba(32,166,135,.15)'
    ctx.stroke()
    const size = Math.max(0.75, radius * 0.0065)
    ctx.beginPath()
    for (const point of points) {
      const [x, y, z] = project(point)
      if (z < 0 || y > height + size) continue
      const dot = size * (0.43 + 0.57 * z)
      ctx.moveTo(x + dot, y)
      ctx.arc(x, y, dot, 0, Math.PI * 2)
    }
    ctx.fillStyle = dots
    ctx.fill()
    ctx.restore()
    const positions = nodes.map(project)
    const unit = Math.max(0.65, radius / 208)
    for (const [i, j] of routes) {
      const [x, y, z] = positions[i],
        [X, Y, Z] = positions[j]
      const opacity = Math.min(1, (Math.min(z, Z) + 0.08) * 4)
      if (opacity <= 0) continue
      ctx.globalAlpha = opacity
      const span = Math.hypot(x - X, y - Y)
      const mx = (x + X) / 2,
        my = (y + Y) / 2 - span * 0.56
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo(mx, my, X, Y)
      ctx.lineWidth = unit * 3
      ctx.strokeStyle = 'rgba(255,255,255,.82)'
      ctx.stroke()
      ctx.lineWidth = unit * 1.25
      ctx.strokeStyle = 'rgba(0,145,107,.7)'
      ctx.stroke()
      const u = (time * 0.21 + i * 0.321 + j * 0.047) % 1,
        v = 1 - u
      const dx = x * v * v + 2 * mx * u * v + X * u * u,
        dy = y * v * v + 2 * my * u * v + Y * u * u
      ctx.beginPath()
      ctx.arc(dx, dy, unit * 2.6, 0, Math.PI * 2)
      ctx.lineWidth = unit * 1.25
      ctx.strokeStyle = '#fff'
      ctx.stroke()
      ctx.fillStyle = '#00956c'
      ctx.fill()
    }
    for (const [index, [x, y, z]] of positions.entries()) {
      if (z <= 0 || y > height + 16) continue
      ctx.globalAlpha = Math.min(1, z * 5)
      const phase = (time * 0.5 + index * 0.17) % 1
      ctx.fillStyle = 'rgba(0,160,119,.16)'
      ctx.beginPath()
      ctx.arc(x, y, (7 + phase * 5) * unit, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(x, y, 4 * unit, 0, Math.PI * 2)
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = unit * 1.8
      ctx.fillStyle = '#008066'
      ctx.fill()
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }
  function animate(now) {
    frame = requestAnimationFrame(animate)
    if (now - last < 1000 / 30) return
    time += Math.min(now - last, 70) / 1000
    offset += (aim - offset) * 0.095
    last = now
    draw()
  }
  function sync() {
    cancelAnimationFrame(frame)
    if (visible && !paused && !document.hidden) frame = requestAnimationFrame(animate)
    const text = t(paused ? 'playMotion' : 'pauseMotion')
    toggle.innerHTML = icon(paused ? 'player-play' : 'player-pause', 15)
    toggle.setAttribute('aria-label', text)
    toggle.title = text
  }
  const stop = () => {
    paused = reduced.matches || read('motion') === 'off'
    sync()
  }
  const resize = new ResizeObserver(measure)
  const view = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    sync()
  })
  resize.observe(canvas)
  view.observe(canvas)
  canvas.onpointermove = (e) => {
    if (e.pointerType === 'mouse') aim = (e.offsetX / width - 0.5) * 28
  }
  canvas.onpointerleave = () => {
    aim = 0
  }
  toggle.onclick = () => {
    paused = !paused
    write('motion', paused ? 'off' : 'on')
    sync()
  }
  reduced.addEventListener('change', stop)
  document.addEventListener('visibilitychange', sync)
  measure()
  sync()
  return () => {
    resize.disconnect()
    view.disconnect()
    reduced.removeEventListener('change', stop)
    document.removeEventListener('visibilitychange', sync)
    cancelAnimationFrame(frame)
  }
}
