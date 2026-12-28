// Edge profile adapted from Jared Bixler's Liquid Glass. MIT, see licenses/Liquid-Glass.txt.
// https://github.com/jbbixler/liquid-glass/blob/c32a649024b1de44952c024ab14776a19a8abd9f/src/liquid-glass.js
// One pass displaces the backdrop only. Text, icons and controls stay sharp.

function displacement(width, height, radius) {
  // Bound the cost of resizing wide panels. Sample the distance field in CSS pixels.
  const step = Math.max(1, Math.sqrt((width * height) / 32768), width / 1024, height / 1024)
  const canvas = document.createElement('canvas')
  const w = (canvas.width = Math.ceil(width / step))
  const h = (canvas.height = Math.ceil(height / step))
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const image = ctx.createImageData(w, h)
  const band = Math.min(24, Math.max(12, radius * 0.9), width / 2, height / 2)
  let i = 0
  for (let y = 0; y < h; y++) {
    const cy = ((y + 0.5) / h - 0.5) * height
    const dy = Math.abs(cy) - height / 2 + radius
    for (let x = 0; x < w; x++) {
      const cx = ((x + 0.5) / w - 0.5) * width
      const dx = Math.abs(cx) - width / 2 + radius
      // The normal points along one axis on a straight side, radially in a corner.
      const corner = dx > 0 && dy > 0
      const distance = corner ? Math.hypot(dx, dy) : Math.max(dx, dy)
      const edge = Math.max(0, radius - distance)
      const strength = edge < band ? 127 * (1 - edge / band) ** 2.2 : 0
      const nx = corner ? dx / distance : Number(dx > dy)
      const ny = corner ? dy / distance : Number(dy >= dx)
      image.data[i++] = 128 - Math.sign(cx) * nx * strength
      image.data[i++] = 128 - Math.sign(cy) * ny * strength
      image.data[i++] = 128
      image.data[i++] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  return canvas.toDataURL()
}

function svg(tag, attrs) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value)
  return node
}

let sequence = 0
function lens(el) {
  const width = el.offsetWidth,
    height = el.offsetHeight
  if (!width || !height) return
  const radius = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, width / 2, height / 2)
  const href = displacement(width, height, radius)
  if (!href) return
  const bounds = { x: 0, y: 0, width, height }
  const filter = svg('filter', {
    ...bounds,
    id: 'starmint-lens-' + ++sequence,
    filterUnits: 'userSpaceOnUse',
    'color-interpolation-filters': 'sRGB',
  })
  filter.append(
    svg('feImage', { ...bounds, href, preserveAspectRatio: 'none', result: 'lens' }),
    svg('feDisplacementMap', {
      in: 'SourceGraphic',
      in2: 'lens',
      scale: Math.min(25, width / 2, height / 2),
      xChannelSelector: 'R',
      yChannelSelector: 'G',
    }),
  )
  return filter
}

export function mountGlass(root = document) {
  const surfaces = root.querySelectorAll('[data-glass]')
  // WebKit and Gecko accept the syntax without reliably painting the SVG effect.
  if (
    !surfaces.length ||
    !/Chrom(e|ium)\//.test(navigator.userAgent) ||
    !CSS.supports('backdrop-filter', 'url(#glass)') ||
    !window.ResizeObserver
  )
    return () => {}
  const reduced = matchMedia('(prefers-reduced-transparency: reduce)')
  const defs = svg('svg', { width: 0, height: 0, 'aria-hidden': 'true' })
  defs.style.position = 'absolute'
  const filters = new Map()
  const changed = new Set()
  let timer
  function redraw() {
    for (const el of changed) {
      const filter = lens(el)
      filters.get(el)?.remove()
      if (filter) {
        filters.set(el, filter)
        defs.append(filter)
        el.style.setProperty('--refraction', 'url(#' + filter.id + ')')
      } else {
        filters.delete(el)
        el.style.removeProperty('--refraction')
      }
    }
    changed.clear()
  }
  const observer = new ResizeObserver((entries) => {
    for (const { target } of entries) changed.add(target)
    clearTimeout(timer)
    timer = setTimeout(redraw, filters.size ? 100 : 0)
  })
  function clear() {
    clearTimeout(timer)
    observer.disconnect()
    changed.clear()
    for (const el of filters.keys()) el.style.removeProperty('--refraction')
    filters.clear()
    defs.replaceChildren()
    defs.remove()
  }
  function sync() {
    if (reduced.matches) return clear()
    document.body.append(defs)
    for (const el of surfaces) observer.observe(el, { box: 'border-box' })
  }
  reduced.addEventListener('change', sync)
  sync()
  return () => {
    reduced.removeEventListener('change', sync)
    clear()
  }
}
