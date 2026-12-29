import { describe, expect, it } from 'vitest'
import { createCamera, type CameraView } from './camera'

function setup() {
  const picks: Array<{ x: number; y: number }> = []
  const canvas = Object.assign(new EventTarget(), {
    style: {},
    getAttribute: () => null,
    removeAttribute() {},
    focus() {},
    setPointerCapture() {},
    getBoundingClientRect: () => ({ width: 960, height: 540, left: 30, top: 20 }),
  }) as unknown as HTMLCanvasElement
  let view: CameraView
  const camera = createCamera(canvas, (next) => { view = next }, point => picks.push(point))
  const at = (x: number, y: number) => ({
    x: (x - view.x) / view.scale,
    y: (y - view.y) / view.scale,
  })
  const send = (event: string, fields: object) =>
    canvas.dispatchEvent(Object.assign(new Event(event, { cancelable: true }), fields))
  return { camera, at, send, picks, read: () => view }
}

describe('airfield camera', () => {
  it('preserves the world point at the center on resize and recenters on reset', () => {
    const { camera, read, at } = setup()
    camera.zoomBy(1.5)
    camera.panBy(75, -30)
    const focus = at(480, 270)
    camera.resize(360, 780)
    expect(at(180, 390).x).toBeCloseTo(focus.x)
    expect(at(180, 390).y).toBeCloseTo(focus.y)
    camera.reset()
    expect(read().zoom).toBe(1)
    expect(at(180, 390).x).toBeCloseTo(507)
    expect(at(180, 390).y).toBeCloseTo(320)
    expect(at(0, 0).x).toBeLessThan(205)
    expect(at(360, 780).x).toBeGreaterThan(820)
  })

  it.each([[1920, 840], [360, 800], [960, 540]])('keeps the viewport covered at %dx%d', (w, h) => {
    const { camera, read, at } = setup()
    camera.resize(w, h)
    camera.zoomBy(50)
    expect(read().zoom).toBe(3)
    camera.panBy(1e6, 1e6)
    expect(read().x).toBeCloseTo(0)
    expect(at(0, 0).y).toBeCloseTo(-400)
    camera.zoomBy(0.001)
    expect(read().zoom).toBe(1)
    camera.panBy(-1e6, -1e6)
    expect(at(w, h).x).toBeCloseTo(960)
    expect(at(w, h).y).toBeCloseTo(1040)
  })

  it('anchors wheel zoom at the pointer within an offset canvas and removes listeners', () => {
    const { camera, send, read, at } = setup()
    const focus = at(250, 375)
    const scroll = () => send('wheel', { clientX: 280, clientY: 395, deltaY: -100, deltaMode: 0 })
    scroll()
    expect(read().zoom).toBeGreaterThan(1.12)
    expect(at(250, 375).x).toBeCloseTo(focus.x)
    expect(at(250, 375).y).toBeCloseTo(focus.y)
    const before = read()
    camera.destroy()
    scroll()
    expect(read()).toBe(before)
  })

  it('picks in world coordinates after zoom and ignores drags and cancelled touches', () => {
    const { camera, at, send, picks } = setup()
    camera.zoomBy(1.8)
    const pointer = (name: string, clientX: number) =>
      send(name, { pointerId: 1, clientX, clientY: 200, button: 0 })
    pointer('pointerdown', 300)
    pointer('pointermove', 360)
    pointer('pointerup', 300)
    pointer('pointerdown', 300)
    pointer('pointercancel', 300)
    const before = at(272, 180)
    pointer('pointerdown', 300)
    pointer('pointermove', 302)
    pointer('pointerup', 302)
    expect(picks).toEqual([before])
  })

  it('keeps the stationary finger anchored and resumes dragging when the other lifts', () => {
    const { send, at, read, picks } = setup()
    const pointer = (name: string, pointerId: number, clientX: number) =>
      send(name, { pointerId, clientX, clientY: 250, button: 0 })
    const anchor = at(370, 230)
    pointer('pointerdown', 1, 400)
    pointer('pointerdown', 2, 600)
    pointer('pointermove', 2, 700)
    expect(read().zoom).toBeCloseTo(1.12 * 1.5)
    expect(at(370, 230).x).toBeCloseTo(anchor.x)
    expect(at(370, 230).y).toBeCloseTo(anchor.y)
    pointer('pointerup', 2, 700)
    pointer('pointermove', 1, 410)
    expect(at(380, 230).x).toBeCloseTo(anchor.x)
    pointer('pointerup', 1, 410)
    expect(picks).toHaveLength(0)
  })
})
