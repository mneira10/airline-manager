// Coordinates on the apron stay the same across orientations. The mountains
// and foreground extend the original 960 × 540 composition above and below.
export const map = { width: 960, height: 1440, top: -400 }

type Point = { x: number; y: number }
export type CameraView = Point & { scale: number; zoom: number }

function midpoint(a: Point, b: Point) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}

function distance(a: Point, b: Point) {
  return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
}

export function createCamera(
  canvas: HTMLCanvasElement,
  apply: (view: CameraView) => void,
  tap?: (point: Point) => void,
) {
  let width = 960
  let height = 540
  let view = { x: 0, y: 0, scale: 1, zoom: 1 }
  let atHome = true

  const center = () => ({ x: width / 2, y: height / 2 })
  const worldAt = (p: Point) => ({
    x: (p.x - view.x) / view.scale,
    y: (p.y - view.y) / view.scale,
  })

  // Place one world point at a given CSS pixel, unless that would reveal an edge.
  function place(world: Point, screen: Point, requestedZoom: number) {
    const zoom = Math.min(3, Math.max(1, requestedZoom))
    const scale = zoom * Math.max(width / map.width, height / map.height)
    const x = Math.min(0, Math.max(width - map.width * scale, screen.x - world.x * scale))
    const minY = height - (map.top + map.height) * scale
    const y = Math.min(-map.top * scale, Math.max(minY, screen.y - world.y * scale))
    view = { x, y, scale, zoom }
    apply(view)
  }

  function resize(w: number, h: number) {
    if (w <= 0 || h <= 0) return
    const focus = worldAt(center())
    width = w
    height = h
    if (atHome) reset()
    else place(focus, center(), view.zoom)
  }

  function reset() {
    atHome = true
    const aspect = width / height
    if (aspect < 0.8) place({ x: 507, y: 230 }, center(), 1)
    else if (aspect > 2) place({ x: 480, y: 249 }, center(), 1)
    else place({ x: 480, y: 270 }, center(), 1.12)
  }

  function zoomBy(factor: number, anchor = center()) {
    atHome = false
    place(worldAt(anchor), anchor, view.zoom * factor)
  }

  function panBy(dx: number, dy: number) {
    atHome = false
    place(worldAt({ x: 0, y: 0 }), { x: dx, y: dy }, view.zoom)
  }

  function position(event: MouseEvent) {
    const { left, top } = canvas.getBoundingClientRect()
    return { x: event.clientX - left, y: event.clientY - top }
  }

  const pointers = new Map<number, Point>()
  let tapStart: Point | null = null
  const listeners = new AbortController()
  const { signal } = listeners
  const touchAction = canvas.style.touchAction
  const tabIndex = canvas.getAttribute('tabindex')
  canvas.style.touchAction = 'none'
  canvas.tabIndex = 0

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || pointers.size >= 2) return
    canvas.focus({ preventScroll: true })
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, position(e))
    tapStart = pointers.size === 1 ? position(e) : null
  }, { signal })

  canvas.addEventListener('pointermove', (e) => {
    const previous = pointers.get(e.pointerId)
    if (!previous) return
    const next = position(e)
    if (tap && tapStart && distance(tapStart, next) < 5) return
    tapStart = null
    pointers.set(e.pointerId, next)
    const other = [...pointers].find(([id]) => id !== e.pointerId)?.[1]
    if (!other) return panBy(next.x - previous.x, next.y - previous.y)

    atHome = false
    const factor = distance(other, next) / distance(other, previous)
    place(worldAt(midpoint(other, previous)), midpoint(other, next), view.zoom * factor)
  }, { signal })

  const forget = (e: PointerEvent) => {
    if (!pointers.delete(e.pointerId)) return
    const point = position(e)
    if (e.type === 'pointerup' && tapStart && distance(tapStart, point) < 5) tap?.(worldAt(point))
    tapStart = null
  }
  canvas.addEventListener('pointerup', forget, { signal })
  canvas.addEventListener('pointercancel', forget, { signal })
  canvas.addEventListener('lostpointercapture', forget, { signal })

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault()
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? height : 1
    zoomBy(Math.exp(-e.deltaY * unit * 0.0018), position(e))
  }, { signal, passive: false })

  canvas.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    switch (e.key) {
      case 'ArrowLeft': panBy(48, 0); break
      case 'ArrowRight': panBy(-48, 0); break
      case 'ArrowUp': panBy(0, 48); break
      case 'ArrowDown': panBy(0, -48); break
      case '=':
      case '+': zoomBy(1.2); break
      case '-': zoomBy(1 / 1.2); break
      case '0': reset(); break
      default: return
    }
    e.preventDefault()
  }, { signal })

  function destroy() {
    listeners.abort()
    for (const id of pointers.keys()) {
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
    }
    pointers.clear()
    canvas.style.touchAction = touchAction
    if (tabIndex === null) canvas.removeAttribute('tabindex')
    else canvas.setAttribute('tabindex', tabIndex)
  }

  const rect = canvas.getBoundingClientRect()
  resize(rect.width, rect.height)
  return { resize, zoomBy, panBy, reset, destroy }
}
