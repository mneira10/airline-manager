import { Container, Graphics, Sprite, type Texture } from 'pixi.js'
import type { Point } from '../simulation/routes'
import type { Role } from '../simulation/shift'
import { createApron } from './details'

export type ApronState = {
  phase: 'parked' | 'departing' | 'away' | 'arriving'
  progress: number
  operating: boolean
  paused: boolean
  speed: number
}

type Pose = Point & { moving: boolean; left: boolean }
const clamp = (t: number) => Math.max(0, Math.min(1, t))
const ink = 0x201c32
const white = 0xfff8ef
const teal = 0x00868a
const gold = 0xffbe29

// A low electric tug. The towbar meets the Caravan's nose gear at (391, 421).
function createTug() {
  const tug = new Container()
  const chassis = new Graphics()
    .ellipse(0, 1, 37, 7).fill({ color: 0x3c2545, alpha: 0.46 })
    .poly([20, -11, 67, -28, 69, -23, 20, -6]).fill(ink)
    .poly([21, -10, 66, -26, 67, -24, 21, -8]).fill(0xc5bbcf)
    .rect(-32, -18, 65, 16).rect(-22, -34, 29, 20).fill(ink)
    .rect(-19, -31, 23, 13).fill(0x184456)
    .rect(-17, -30, 9, 3).rect(-6, -30, 8, 3).fill(0x68cfd9)
    .rect(-9, -30, 3, 15).fill(ink)
    .rect(-24, -36, 33, 6).fill(ink)
    .rect(-22, -34, 29, 3).fill(gold)
    .rect(-7, -41, 7, 6).fill(ink)
    .rect(-5, -40, 3, 4).fill(0xff781f)
    .rect(-29, -16, 59, 11).fill(0xe07a21)
    .rect(-29, -16, 59, 8).fill(gold)
    .rect(-28, -16, 57, 2).fill(0xffe482)
    .rect(-5, -12, 11, 5).fill(teal)
    .rect(-28, -12, 5, 3).fill(0xeb4437)
    .rect(24, -13, 5, 4).fill(white)
  for (const x of [-18, 18]) {
    chassis.rect(x - 7, -8, 14, 11).rect(x - 5, -10, 10, 15).fill(ink)
      .rect(x - 3, -6, 6, 7).fill(0x93839f)
      .rect(x - 2, -5, 3, 3).fill(white)
  }
  const beacon = new Graphics().rect(-7, -42, 7, 6).fill(0xfff591)
    .circle(-4, -39, 9).fill({ color: gold, alpha: 0.35 })
  tug.addChild(chassis, beacon)
  return { tug, beacon }
}

// A separate side view for the pass above the field. This keeps the wing,
// fixed landing gear and spinning propeller readable at flying distance.
function createFlyby() {
  const flyby = new Container()
  const airframe = new Graphics()
    .poly([19, -1, 34, -19, 43, -19, 40, 1, 49, 1, 49, 5, 20, 6]).fill(ink)
    .poly([22, 0, 35, -17, 41, -17, 38, 1]).fill(gold)
    .circle(34, -5, 3).rect(29, -6, 10, 1).fill(teal)
    .rect(34, -13, 1, 3).rect(37, -11, 1, 2).rect(31, -10, 1, 1).fill(teal)
    .rect(28, 2, 19, 2).fill(white)
    .rect(-32, 6, 3, 7).rect(-9, 6, 3, 7).fill(ink)
    .circle(-31, 14, 2.5).circle(-8, 14, 3.5).fill(ink)
    .rect(-9, 13, 2, 2).fill(0xb6b1c5)
    .poly([-48, 0, -43, -3, -32, -4, -25, -11, 6, -11, 26, -4, 38, -4, 38, 3, 8, 10, -36, 10, -46, 6]).fill(ink)
    .poly([-44, 1, -41, -1, -31, -2, -24, -9, 6, -9, 26, -2, 36, -2, 36, 2, 8, 8, -35, 8, -44, 5]).fill(white)
    .poly([-43, 3, 4, 4, 36, -2, 36, 1, 6, 8, -35, 8, -43, 5]).fill(teal)
    .poly([-30, 0, -24, -8, -20, -8, -20, 0]).fill(0x214655)
    .rect(-28, -3, 4, 2).fill(0x7ed4d6)
  for (let x = -18; x < 10; x += 7) {
    airframe.rect(x, -6, 5, 6).fill(ink).rect(x + 1, -5, 3, 2).fill(0x5296b0)
  }
  airframe.poly([-20, -10, -11, 8, -9, 8, -17, -10]).fill(ink)
    .poly([-28, -12, -5, -13, 5, -9, 4, -6, -25, -6]).fill(ink)
    .rect(-25, -10, 22, 2).fill(white)
    .rect(-45, -1, 4, 6).fill(gold)
    .ellipse(-46, 2, 4, 17).fill({ color: white, alpha: 0.42 })
  // Project the three rotating blades almost edge-on to the viewer.
  const prop = new Container()
  prop.position.set(-46, 2)
  prop.scale.x = 0.21
  const rotor = new Container()
  for (let i = 0; i < 3; i++) {
    const blade = new Graphics().rect(-2, -16, 4, 16).fill(ink).rect(-2, -16, 4, 3).fill(white)
    blade.rotation = i * Math.PI * 2 / 3
    rotor.addChild(blade)
  }
  prop.addChild(rotor)
  const spinner = new Graphics().rect(-50, 0, 6, 4).fill(ink).rect(-50, 1, 4, 2).fill(white)
  flyby.addChild(airframe, prop, spinner)
  return { flyby, rotor }
}

export function createFlight(texture: Texture) {
  const apron = new Container()
  const { cones, shadow } = createApron()
  const { tug, beacon } = createTug()
  const { flyby, rotor } = createFlyby()
  const plane = new Sprite(texture)
  plane.position.set(281, 124)
  plane.setSize(558, 314)
  // Wheels, shadow, light and towbar share a rigid transform about the stand.
  const taxi = new Container()
  taxi.pivot.set(490, 416)
  taxi.addChild(shadow, plane, tug)
  const airShadow = new Graphics()
    .poly([-51, -1, -25, -5, -18, -27, -12, -27, -12, -5, 32, -3, 39, -10, 43, -10,
      43, 10, 39, 10, 32, 4, -10, 5, -4, 27, -11, 27, -23, 5, -51, 2]).fill(0x32274b)
  apron.addChild(cones, taxi, airShadow)
  let clear = 0
  let returning = false

  function update(state: ApronState, time: number, reducedMotion: boolean) {
    // A position on the same path is used in both directions. The controller
    // owns time, so pausing, loading a save and skipping ahead all agree.
    const parked = !state.operating || state.phase === 'parked'
    returning = state.phase === 'arriving'
    const stage = parked ? 0 : reducedMotion || state.phase === 'away' ? 1
      : clamp(returning ? 1 - state.progress : state.progress)
    clear = clamp(stage / 0.16)
    cones.visible = parked
    taxi.visible = stage < 0.65
    if (taxi.visible) {
      // Back out towards the yellow curve, then follow the taxiway northeast.
      // Perspective compresses distance towards the far edge of the apron.
      const u = clamp((stage - 0.16) / 0.49)
      const t = u * u * (2 - u)
      taxi.position.set(490 + 621 * t, 416 - 572 * t + 238 * t * t)
      taxi.scale.set(1 / (1 + 1.35 * t))
      tug.visible = !parked
      const approach = 1 - (1 - clear) ** 2
      tug.position.set(-80 + 404 * approach, 498 - 51 * approach)
      beacon.visible = Math.floor(time * 2) % 2 === 0
    }
    flyby.visible = airShadow.visible = stage > 0.66 && stage < 1
    if (flyby.visible) {
      const t = (stage - 0.66) / 0.34
      const x = 1080 - 1200 * t
      const y = 157 - 60 * t - 168 * t * t
      const scale = 2.2 - 0.65 * t
      const facing = returning ? -1 : 1
      flyby.position.set(x, y)
      flyby.scale.set(scale * facing, scale)
      flyby.rotation = 0.07 + 0.15 * t
      rotor.rotation = time * 23
      airShadow.position.set(x - 24, 220 + 135 * t)
      airShadow.scale.set(scale * facing, scale * 0.72)
      airShadow.alpha = 0.47 - 0.32 * t
    }
  }

  function crewPose(role: Role, pose: Pose): Pose {
    if (!clear || role === 'pilot') return pose
    // Keep clear of the pushback lane. The ramp marshal stays to the right
    // of the luggage cart while the founder heads back to the counter.
    const safe = role === 'founder' ? { x: 218, y: 294 } : { x: 774, y: 451 }
    return {
      x: pose.x + (safe.x - pose.x) * clear,
      y: pose.y + (safe.y - pose.y) * clear,
      left: role === 'ramp' || (!returning && clear < 1),
      moving: clear < 1,
    }
  }

  function hitTest(point: Point) {
    if (flyby.visible && Math.abs(point.x - flyby.x) < 50 * Math.abs(flyby.scale.x)
      && Math.abs(point.y - flyby.y) < 20 * flyby.scale.y) return true
    if (!taxi.visible) return false
    const x = (point.x - taxi.x) / taxi.scale.x + taxi.pivot.x
    const y = (point.y - taxi.y) / taxi.scale.y + taxi.pivot.y
    const body = x > 325 && x < 809 && Math.abs(y - (461 - 0.35 * x)) < 58
    const wing = x > 312 && x < 780 && Math.abs(y - (127 + 0.28 * x)) < 23
    const tail = x > 707 && x < 786 && y > 135 && y < 259
    return body || wing || tail
  }
  return { apron, flyby, update, crewPose, hitTest }
}
