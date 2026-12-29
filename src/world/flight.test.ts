import { Texture } from 'pixi.js'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createFlight, type ApronState } from './flight'

const parked: ApronState = { phase: 'parked', progress: 0, operating: true, paused: true, speed: 1 }
const stand = { x: 480, y: 290 }
const gate = { x: 267, y: 347, left: true, moving: false }
const ramp = { x: 772, y: 366, left: true, moving: false }

describe('HK-001 at the home stand', () => {
  let flight: ReturnType<typeof createFlight>

  beforeEach(() => { flight = createFlight(Texture.WHITE) })
  afterEach(() => {
    flight.apron.destroy({ children: true })
    flight.flyby.destroy({ children: true })
  })

  it('preserves crew positions before dispatch and restores the stand on return', () => {
    flight.update({ ...parked, operating: false }, 0, false)
    expect(flight.crewPose('founder', gate)).toEqual(gate)
    expect(flight.crewPose('ramp', ramp)).toEqual(ramp)
    expect(flight.hitTest(stand)).toBe(true)
    flight.update({ ...parked, phase: 'away' }, 1, false)
    expect(flight.hitTest(stand)).toBe(false)
    expect(flight.flyby.visible).toBe(false)
    expect(flight.crewPose('founder', gate).x).toBeLessThan(gate.x)
    expect(flight.crewPose('ramp', ramp).y).toBeGreaterThan(430)
    flight.update(parked, 2, false)
    expect(flight.hitTest(stand)).toBe(true)
    expect(flight.crewPose('founder', gate)).toEqual(gate)
    expect(flight.crewPose('ramp', ramp)).toEqual(ramp)
  })

  it('moves the aircraft tap target on taxi and retraces that path after a time jump', () => {
    const taxiway = { x: 680, y: 190 }
    for (const phase of ['departing', 'arriving'] as const) {
      flight.update({ ...parked, phase, progress: phase === 'departing' ? 0.37 : 0.63 }, 0, false)
      expect(flight.hitTest(stand)).toBe(false)
      expect(flight.hitTest(taxiway)).toBe(true)
    }
  })

  it('reverses the flyby on return and skips movement when reduced motion is requested', () => {
    for (const phase of ['departing', 'arriving'] as const) {
      const state = { ...parked, phase, progress: phase === 'departing' ? 0.8 : 0.2 }
      flight.update(state, 0, false)
      expect(flight.flyby.visible).toBe(true)
      expect(flight.flyby.scale.x > 0).toBe(phase === 'departing')
      expect(flight.hitTest(flight.flyby.position)).toBe(true)
      flight.update(state, 0, true)
      expect(flight.flyby.visible).toBe(false)
      expect(flight.hitTest(flight.flyby.position)).toBe(false)
      flight.update({ ...state, progress: 1 - state.progress }, 0, true)
      expect(flight.hitTest(stand)).toBe(false)
    }
  })
})
