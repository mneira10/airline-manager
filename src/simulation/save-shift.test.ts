import { describe, expect, it } from 'vitest'
import { jobs, roles, Shift, type ShiftSave } from './shift'

function morning() {
  const shift = new Shift()
  shift.enqueue('founder', 'checkIn')
  shift.enqueue('founder', 'boarding')
  shift.enqueue('pilot', 'inspection')
  shift.enqueue('ramp', 'fuel')
  shift.enqueue('ramp', 'baggage')
  return shift
}

function roundTrip(shift: Shift) {
  const save = shift.save()
  const loaded = Shift.restore(JSON.parse(JSON.stringify(save)))
  expect(loaded.save()).toEqual(save)
  expect(loaded.getSnapshot().elapsed).toBe(save.elapsed)
  for (const role of roles) expect(loaded.pose(role)).toEqual(shift.pose(role))
  for (const job of jobs) expect(loaded.progress(job)).toBe(shift.progress(job))
  expect(loaded.forecast()).toEqual(shift.forecast())
  return loaded
}

describe('crew shift saves', () => {
  it('saves the live frame between minute ticks and preserves idle poses', () => {
    const shift = new Shift()
    shift.advance(3.125)
    shift.advance(0.05)
    expect(shift.getSnapshot().elapsed).not.toBe(shift.save().elapsed)
    roundTrip(shift)
  })

  it('resumes mid-walk, during a handoff, between jobs and after the last passenger boards', () => {
    const shift = morning()
    shift.advance(0.5)
    roundTrip(shift)
    shift.advance(25.125)
    shift.assign('founder', 'fuel')
    shift.setSpeed(3)
    shift.advance(1.5)
    shift.setPaused(true)
    const loaded = roundTrip(shift)
    loaded.advance(100)
    expect(loaded.save()).toEqual(shift.save())
    for (const run of [shift, loaded]) {
      run.setPaused(false)
      const finishFuel = run.forecast().fuel!.end
      run.advance((finishFuel - run.save().elapsed + 10) / 90)
      expect(run.getSnapshot().work.checkIn.status).toBe('walking')
      roundTrip(run)
      run.setSpeed(8)
      run.advance(60)
      expect(run.getSnapshot().done).toBe(true)
      roundTrip(run)
    }
    expect(loaded.save()).toEqual(shift.save())
  })

  it('keeps a return to the gate and a new assignment from that location continuous', () => {
    const shift = morning()
    shift.advance(8.75)
    shift.release('founder')
    shift.advance(0.15)
    expect(shift.pose('founder').moving).toBe(true)
    const loaded = roundTrip(shift)
    for (const run of [shift, loaded]) {
      run.assign('founder', 'baggage')
      run.advance(0.5)
      run.assign('founder', 'checkIn')
      run.advance(0.01)
      roundTrip(run)
    }
    expect(loaded.save()).toEqual(shift.save())
  })

  it('keeps saved and restored data independent from caller mutations', () => {
    const shift = morning()
    const data = shift.save()
    const loaded = Shift.restore(data)
    data.workers.ramp.queue.length = 0
    data.workers.founder.walk!.from.x = 123
    data.remaining.fuel = 0
    expect(loaded.save()).toEqual(shift.save())
    expect(loaded.save().workers.ramp.queue).toEqual(['baggage'])
    expect(shift.save().remaining.fuel).toBeGreaterThan(0)
    expect(loaded.pose('founder')).toEqual(shift.pose('founder'))
  })

  it('rejects invalid times, walks, incompatible versions and impossible plans', () => {
    const bad: ((save: ShiftSave) => void)[] = [
      data => { data.elapsed = NaN },
      data => { data.remaining.fuel = Infinity },
      data => { data.remaining.inspection = -5 },
      data => { data.remaining.boarding = 0 },
      data => { data.done = true },
      data => { data.workers.ramp.walk!.from.y = 999 },
      data => { data.workers.founder.walk!.start = 1 },
      data => { data.workers.founder.idleSince = 0 },
      data => { data.workers.ramp.queue.push('baggage') },
      data => { data.workers.founder.queue.unshift('baggage') },
      data => { data.workers.pilot.job = 'checkIn' },
      data => { data.workers.founder.job = 'boarding' },
      data => { data.workers.ramp.job = null },
      data => { data.workers.founder.queue.push(data.workers.ramp.queue.pop()!) },
    ]
    for (const mutate of bad) {
      const data = morning().save()
      mutate(data)
      expect(() => Shift.restore(data)).toThrow()
    }
    const save = morning().save()
    for (const invalid of [null, {}, { ...save, version: 2 }, { ...save, speed: 12 }]) {
      expect(() => Shift.restore(invalid)).toThrow()
    }
  })
})
