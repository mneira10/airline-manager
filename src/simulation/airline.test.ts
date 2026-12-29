import { describe, expect, it } from 'vitest'
import { Airline } from './airline'
import { airframes, cities, overhead, startingCash } from '../data/network'
import { Shift, departure } from './shift'
import { closeOfDay, earliest, firstSlot, interval, minute, phase, quote, type Request } from './network'

function ready() {
  const game = new Airline()
  game.shift.enqueue('founder', 'checkIn')
  game.shift.enqueue('pilot', 'inspection')
  game.shift.enqueue('ramp', 'fuel')
  game.shift.enqueue('ramp', 'baggage')
  game.shift.enqueue('founder', 'boarding')
  game.advance(200)
  expect(game.getSnapshot().ready).toBe(true)
  return game
}
const extra: Request = { tail: 'HK-002', destination: 'BOG', start: earliest, fare: 'standard' }

describe('opening departure', () => {
  it('requires boarding, then takes the extra fares and pushes the next departure', () => {
    expect(new Airline().dispatch(false)).toBe(false)
    const game = ready()
    const before = game.getSnapshot()
    const start = firstSlot('HK-001', 'CLO', before.trips, 0)
    expect(start).toBe(270 * minute)
    expect(game.book({ ...extra, tail: 'HK-001', destination: 'CLO', start })).toBe(true)
    expect(game.dispatch(true)).toBe(true)
    expect(game.dispatch(true)).toBe(false)
    const { trips, elapsed } = game.getSnapshot()
    expect(elapsed).toBe(departure + 20 * minute)
    expect(trips[0].revenue - before.first.revenue).toBe(3 * cities.EOH.fare)
    expect(trips[1].depart).toBe(trips[0].free)
    expect(trips[1].delay).toBe(10)
    expect(game.changeOpening('BOG')).toBe(false)
  })

  it('tracks outbound, away turn, inbound, home service and the end of day exactly', () => {
    const game = ready()
    game.changeOpening('PSO')
    game.dispatch(false)
    expect(game.getApron().phase).toBe('departing')
    game.advance(3)
    expect(game.getApron().progress).toBeCloseTo(0.3)
    game.advance(10)
    expect(game.getApron().phase).toBe('away')
    const first = game.getSnapshot().first
    for (const expected of ['turnaround', 'inbound', 'servicing', 'complete']) {
      game.nextEvent()
      const state = game.getSnapshot()
      expect(state.paused).toBe(true)
      expect(phase(first, state.elapsed)).toBe(expected)
      if (expected === 'inbound') {
        game.setPaused(false)
        game.advance((first.land - state.elapsed - 2 * minute) / 30)
        expect(game.getApron().phase).toBe('arriving')
      }
    }
    expect(game.getApron().phase).toBe('parked')
    expect(game.getSnapshot().finished).toBe(true)
  })
})

describe('timetable and finances', () => {
  it('blocks ground-service conflicts and late returns, allows overlapping aircraft and refunds unused leases', () => {
    const game = new Airline(new Shift(true))
    const initial = game.getSnapshot()
    expect(game.book({ ...extra, tail: 'HK-001' })).toBe(false)
    expect(game.book({ ...extra, start: closeOfDay - interval })).toBe(false)
    expect(game.book(extra)).toBe(true)
    expect(game.book({ ...extra, start: extra.start + interval })).toBe(false)
    expect(game.getSnapshot().ledger.cash).toBe(initial.ledger.cash - airframes['HK-002'].lease)
    const slot = firstSlot(extra.tail, extra.destination, game.getSnapshot().trips, 0)
    expect(game.book({ ...extra, start: slot })).toBe(true)
    expect(game.getSnapshot().ledger.leases).toBe(airframes['HK-002'].lease)
    expect(game.cancel(3)).toBe(true)
    expect(game.cancel(5)).toBe(true)
    expect(game.getSnapshot().ledger).toEqual(initial.ledger)
    expect(game.cancel(1)).toBe(false)
  })

  it('charges the lease once, accounts for actual seats, and only credits completed returns', () => {
    const game = ready()
    const cheap = quote(game.getSnapshot(), { ...extra, tail: 'HK-003', fare: 'saver' })
    const flex = quote(game.getSnapshot(), { ...extra, tail: 'HK-003', fare: 'flex' })
    expect(cheap.trip.back).toBeGreaterThan(flex.trip.back)
    expect(cheap.trip.price).toBeLessThan(flex.trip.price)
    game.book(extra)
    game.book({ ...extra, tail: 'HK-003', destination: 'CTG' })
    game.dispatch(false)
    const planned = game.getSnapshot()
    expect(planned.ledger.completed).toBe(0)
    expect(planned.ledger.cash).toBe(startingCash - overhead - planned.ledger.leases)
    expect(game.nextDay()).toBe(false)
    game.advance(70)
    expect(game.cancel(3)).toBe(false)
    game.advance(99999)
    const end = game.getSnapshot()
    expect(end.elapsed).toBe(Math.max(...end.trips.map(t => t.free)))
    expect(end.ledger.completed).toBe(3)
    expect(end.ledger.profit).toBe(planned.ledger.projected)
    expect(game.nextDay()).toBe(true)
    expect(game.getSnapshot()).toMatchObject({ day: 2, totalTrips: 3, openingCash: end.ledger.cash, operating: false, paused: true })
    expect(game.getSnapshot().ledger.leases).toBe(0)
  })

  it('restores an active airline paused with identical future results', () => {
    const game = ready()
    game.book(extra)
    game.dispatch(true)
    game.setSpeed(8)
    game.advance(12.4567)
    const data = JSON.parse(JSON.stringify(game.save()))
    const copy = Airline.restore(data)
    expect(copy.getSnapshot().paused).toBe(true)
    expect(copy.save()).toEqual(game.save())
    copy.setPaused(false)
    copy.advance(1000)
    game.advance(1000)
    expect(copy.getSnapshot()).toEqual(game.getSnapshot())
    data.bookings[1].out = 9999
    expect(() => Airline.restore(data)).toThrow()
  })
})
