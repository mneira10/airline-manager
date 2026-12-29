import { describe, expect, it } from 'vitest'
import { route } from './routes'
import { Shift, clockText, departure, jobs, locked, staff, tasks } from './shift'

function startPrep(shift: Shift) {
  shift.assign('founder', 'checkIn')
  shift.assign('pilot', 'inspection')
  shift.assign('ramp', 'baggage')
}

describe('shift clock', () => {
  it('starts at 06:00, freezes during a pause and resumes at the selected speed', () => {
    const shift = new Shift()
    expect(clockText(shift.getSnapshot().elapsed)).toBe('06:00')
    shift.advance(3)
    shift.setPaused(true)
    expect(shift.pose('founder').moving).toBe(false)
    shift.setSpeed(3)
    shift.advance(100)
    expect(shift.getSnapshot().elapsed).toBe(90)
    shift.setPaused(false)
    shift.advance(1)
    expect(shift.getSnapshot().elapsed).toBe(180)
    expect(clockText(departure)).toBe('08:00')
  })

  it('publishes the same minute boundary at 75 fps as in one update', () => {
    const shift = new Shift()
    for (let i = 0; i < 150; i++) shift.advance(1 / 75)
    expect(clockText(shift.getSnapshot().elapsed)).toBe('06:01')
  })
})

describe('crew assignments', () => {
  it('lets eligible crew work concurrently, accounting for each walk before work starts', () => {
    const shift = new Shift(true)
    startPrep(shift)
    expect(shift.assign('pilot', 'fuel')).toBe(false)
    expect(shift.assign('ramp', 'checkIn')).toBe(false)
    expect(shift.assign('founder', 'checkIn')).toBe(false)
    expect(shift.getSnapshot().assigned).toEqual({ founder: 'checkIn', pilot: 'inspection', ramp: 'baggage' })
    shift.setPaused(false)
    shift.advance(2)
    const { work } = shift.getSnapshot()
    expect(work.baggage).toMatchObject({ status: 'walking', progress: 0 })
    expect(work.inspection.status).toBe('working')
    expect(work.checkIn.status).toBe('working')
    const walk = route(staff.founder, tasks.checkIn.station).duration
    expect(work.checkIn.remaining).toBeCloseTo(tasks.checkIn.minutes * 60 - (60 - walk))
  })

  it('retains partial work through release, reassignment mid-walk and handoff', () => {
    const shift = new Shift()
    shift.assign('ramp', 'baggage')
    shift.advance(20)
    const partial = shift.progress('baggage')
    expect(partial).toBeGreaterThan(0)
    shift.release('ramp')
    expect(shift.getSnapshot().work.baggage.status).toBe('waiting')
    shift.assign('founder', 'fuel')
    shift.advance(2)
    const { x, y } = shift.pose('founder')
    shift.assign('founder', 'baggage')
    expect(shift.pose('founder')).toMatchObject({ x, y })
    expect(shift.getSnapshot().work.fuel.owner).toBeNull()
    expect(shift.progress('baggage')).toBe(partial)
    shift.advance(20)
    const resumed = shift.progress('baggage')
    expect(resumed).toBeGreaterThan(partial)
    expect(shift.assign('ramp', 'baggage')).toBe(true)
    expect(shift.getSnapshot().assigned).toMatchObject({ founder: null, ramp: 'baggage' })
    expect(shift.progress('baggage')).toBe(resumed)
    shift.advance(60)
    expect(shift.progress('baggage')).toBe(1)
    expect(shift.assign('founder', 'baggage')).toBe(false)
  })
})

describe('departure readiness', () => {
  it.each([0, departure / 30])('finishes exactly at boarding completion after %i seconds idle', delay => {
    const shift = new Shift()
    shift.advance(delay)
    startPrep(shift)
    shift.advance(90)
    expect(locked('boarding', shift.getSnapshot().work)).toBe(true)
    expect(shift.assign('founder', 'boarding')).toBe(false)
    shift.assign('ramp', 'fuel')
    shift.advance(70)
    expect(shift.assign('ramp', 'boarding')).toBe(false)
    const walk = route(shift.pose('pilot'), tasks.boarding.station).duration
    const finish = (delay + 160) * 30 + walk + tasks.boarding.minutes * 60
    expect(shift.assign('pilot', 'boarding')).toBe(true)
    shift.setSpeed(8)
    shift.advance(100)
    const end = shift.getSnapshot()
    expect(end).toMatchObject({ done: true, paused: true })
    expect(end.elapsed).toBeCloseTo(finish)
    expect(jobs.every(job => end.work[job].status === 'done')).toBe(true)
    shift.setPaused(false)
    shift.advance(1)
    expect(shift.getSnapshot()).toEqual(end)
    shift.restart()
    expect(shift.getSnapshot()).toEqual(new Shift().getSnapshot())
  })

  it('produces the same final time in small frames and large steps', () => {
    function finish(frameCount: number) {
      const shift = new Shift()
      const advance = (seconds: number) => {
        for (let i = 0; i < frameCount; i++) shift.advance(seconds / frameCount)
      }
      startPrep(shift)
      advance(90)
      shift.assign('ramp', 'fuel')
      advance(70)
      shift.assign('founder', 'boarding')
      advance(60)
      expect(shift.getSnapshot().done).toBe(true)
      return shift.getSnapshot().elapsed
    }
    expect(finish(997)).toBeCloseTo(finish(1), 7)
  })
})
