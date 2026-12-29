import { Application, Assets, Container, Graphics, Sprite, type Texture } from 'pixi.js'
import { roles, type Job, type Role, type Shift } from '../simulation/shift'
import type { Point } from '../simulation/routes'
import { createCamera, map, type CameraView } from './camera'
import { createCrew, portrait } from './crew'
import { createGlints, createWindsock } from './details'
import { createEquipment } from './equipment'
import { createFlight, type ApronState } from './flight'
import { createPassengers } from './passengers'

export type ApronController = {
  advance: (seconds: number) => void
  getApron: () => ApronState
  subscribe: (callback: () => void) => () => void
}

export type Field = Awaited<ReturnType<typeof mountAirfield>>
export type Target = Role | 'aircraft' | { job: Job } | null

function createWorker(role: Role) {
  const crew = createCrew(role)
  crew.sprite.scale.set(2)
  const meter = new Graphics().rect(-13, -40, 26, 4).fill(0x102734)
  const fill = new Graphics().rect(0, 0, 24, 2).fill(0x74ecaf)
  fill.position.set(-12, -39)
  const selection = new Graphics()
    .poly([-7, -49, 7, -49, 7, -46, 0, -40, -7, -46]).fill(0x102734)
    .poly([-5, -48, 5, -48, 5, -47, 0, -43, -5, -47]).fill(0xffcd4a)
  const clipboard = new Graphics()
    .rect(-13, -22, 10, 12).fill(0x19142b)
    .rect(-12, -21, 8, 10).fill(0xffefcb)
    .rect(-10, -22, 4, 2).fill(0x696480)
    .rect(-11, -18, 6, 1).rect(-11, -16, 5, 1).rect(-11, -14, 6, 1).fill(0x267275)
  crew.sprite.addChild(meter, fill, selection, clipboard)
  return { role, crew, meter, fill, selection, clipboard }
}

export async function mountAirfield(
  canvas: HTMLCanvasElement, shift: Shift,
  onZoom: (value: number) => void, onPick: (target: Target) => void,
  ops: ApronController,
) {
  const [valley, aircraft] = ['/airport/valley.png', '/airport/caravan.png']
  const textures = await Assets.load<Texture>([valley, aircraft], {
    strategy: 'retry',
    retryCount: 2,
    retryDelay: 500,
  })
  const scenery = textures[valley]
  const caravan = textures[aircraft]
  scenery.source.scaleMode = caravan.source.scaleMode = 'nearest'
  const app = new Application()
  await app.init({
    canvas,
    autoStart: false,
    resolution: Math.min(devicePixelRatio, 2),
    antialias: false,
    background: 0x12343e,
    preference: ['webgl', 'canvas'],
  })
  app.ticker.maxFPS = 30
  const world = new Container()
  world.eventMode = 'none'
  app.stage.addChild(world)
  const ground = new Sprite(scenery)
  ground.setSize(map.width, map.height)
  ground.y = map.top
  const flight = createFlight(caravan)
  const windsock = createWindsock()
  const glints = createGlints()
  const passengers = createPassengers()
  const equipment = createEquipment()
  const characters = roles.map(createWorker)
  const team = new Container()
  team.sortableChildren = true
  for (const { crew } of characters) team.addChild(crew.sprite)
  world.addChild(ground, windsock.mast, glints.group, flight.apron, passengers.sprite, equipment.sprite, team, flight.flyby)

  let selected: Role | null = null
  let view: CameraView
  let time = 0
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  function draw(apron = ops.getApron()) {
    const { assigned, work } = shift.getSnapshot()
    flight.update(apron, time, reducedMotion.matches)
    windsock.update(time)
    glints.update(time)
    passengers.update(shift.progress('checkIn'), shift.progress('boarding'), time)
    equipment.update(shift.progress('baggage'), work.fuel.status === 'working', time)
    for (const { role, crew, selection, meter, fill, clipboard } of characters) {
      crew.sprite.visible = role !== 'pilot' || !apron.operating || apron.phase === 'parked'
      const { x, y, moving, left } = flight.crewPose(role, shift.pose(role))
      const job = assigned[role]
      crew.sprite.position.set(x, y)
      crew.sprite.zIndex = y
      crew.update(time, moving, left ? -1 : 1)
      clipboard.visible = (job === 'inspection' || job === 'boarding' || job === 'checkIn')
        && work[job].status === 'working'
      clipboard.y = Math.sin(time * 4) > 0 ? 1 : 0
      selection.visible = role === selected
      meter.visible = fill.visible = !!job
      fill.scale.x = job ? Math.max(0.04, shift.progress(job)) : 0
    }
  }

  function pick(point: Point): Target {
    // Use the closest crew member when mobile touch targets overlap.
    let distance = Infinity
    let picked: Target = null
    for (const { role, crew } of characters) {
      if (!crew.sprite.visible) continue
      const dx = Math.abs(crew.sprite.x - point.x)
      const dy = Math.abs(crew.sprite.y - 35 - point.y)
      if (dx > Math.max(22, 21 / view.scale) || dy > Math.max(40, 21 / view.scale)) continue
      const d = dx * dx + dy * dy
      if (d < distance) { distance = d; picked = role }
    }
    if (picked) return picked
    const { x, y } = point
    const { work } = shift.getSnapshot()
    if (x > 137 && x < 258 && y > 180 && y < 277) {
      return { job: 'checkIn' }
    }
    if (x > 670 && x < 754 && y > 380 && y < 434) {
      return { job: 'baggage' }
    }
    if (x > 480 && x < 564 && y > 396 && y < 452 && work.fuel.status === 'working') return { job: 'fuel' }
    return flight.hitTest(point) ? 'aircraft' : null
  }

  const hover = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return
    const point = { x: (event.offsetX - view.x) / view.scale, y: (event.offsetY - view.y) / view.scale }
    canvas.style.cursor = !event.buttons && pick(point) ? 'pointer' : ''
  }
  canvas.addEventListener('pointermove', hover)
  draw()
  const camera = createCamera(canvas, next => {
    view = next
    world.position.set(next.x, next.y)
    world.scale.set(next.scale)
    onZoom(next.zoom)
    if (!app.ticker.started) app.render()
  }, point => onPick(pick(point)))
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    app.renderer.resize(w, h)
    camera.resize(w, h)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()

  app.ticker.add(tick => {
    const dt = tick.elapsedMS / 1000
    ops.advance(dt)
    const apron = ops.getApron()
    if (!reducedMotion.matches) time += Math.min(dt, 0.1) * Math.sqrt(apron.speed)
    draw(apron)
  })
  // Time spent in another tab never costs the player a departure.
  function syncClock() {
    if (ops.getApron().paused || document.hidden) {
      app.stop()
      draw()
      app.render()
    } else if (!app.ticker.started) {
      app.start()
    }
  }
  const unsubscribe = ops.subscribe(syncClock)
  document.addEventListener('visibilitychange', syncClock)
  reducedMotion.addEventListener('change', syncClock)
  syncClock()

  return {
    camera,
    portraits: { founder: portrait('founder'), ramp: portrait('ramp'), pilot: portrait('pilot') },
    select(role: Role | null) {
      selected = role
      draw()
      app.render()
    },
    destroy() {
      unsubscribe()
      document.removeEventListener('visibilitychange', syncClock)
      reducedMotion.removeEventListener('change', syncClock)
      canvas.removeEventListener('pointermove', hover)
      observer.disconnect()
      camera.destroy()
      passengers.destroy()
      equipment.destroy()
      characters.forEach(({ crew }) => crew.destroy())
      app.destroy({ removeView: false }, { children: true })
    },
  }
}
