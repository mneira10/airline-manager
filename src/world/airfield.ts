import { Application, Assets, Container, Sprite, type Texture } from 'pixi.js'
import { createCamera, map } from './camera'
import { createCrew } from './crew'
import { createApron, createGlints, createWindsock } from './details'
import { walk } from './walk'

export type Field = Awaited<ReturnType<typeof mountAirfield>>

export async function mountAirfield(canvas: HTMLCanvasElement, onZoom: (value: number) => void) {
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
  const plane = new Sprite(caravan)
  plane.position.set(281, 124)
  plane.setSize(558, 314)
  const windsock = createWindsock()
  const glints = createGlints()
  world.addChild(ground, windsock.mast, glints.group, createApron(), plane)

  const characters = [
    { crew: createCrew('pilot'), path: walk([[453, 425, 3], [543, 409, 2]], 33) },
    { crew: createCrew('founder'), path: walk([[205, 292, 2], [274, 319, 0], [311, 353, 1], [249, 320, 0]], 36) },
    { crew: createCrew('ramp'), path: walk([[790, 368, 1], [741, 394, 0], [635, 419, 2], [752, 395, 0]], 39) },
  ]
  for (const { crew } of characters) {
    crew.sprite.scale.set(2)
    world.addChild(crew.sprite)
  }
  function animate(time: number) {
    windsock.update(time)
    glints.update(time)
    for (const { crew, path } of characters) {
      const { x, y, moving, facing } = path(time)
      crew.sprite.position.set(x, y)
      crew.update(time, moving, facing)
    }
  }
  // This is ambient scene time only. No schedules or business rules depend on frames.
  let time = 0
  animate(time)
  app.ticker.add(tick => {
    time += tick.deltaMS / 1000
    animate(time)
  })
  const camera = createCamera(canvas, ({ x, y, scale, zoom }) => {
    world.position.set(x, y)
    world.scale.set(scale)
    onZoom(zoom)
    if (!app.ticker.started) app.render()
  })
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    app.renderer.resize(w, h)
    camera.resize(w, h)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  return {
    camera,
    pause(paused: boolean) {
      if (paused) app.stop()
      else app.start()
    },
    destroy() {
      observer.disconnect()
      camera.destroy()
      characters.forEach(({ crew }) => crew.destroy())
      app.destroy({ removeView: false }, { children: true })
    },
  }
}
