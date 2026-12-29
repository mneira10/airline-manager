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

describe('dispatch decisions across days', () => {
  const delivery: Request = { tail: 'HK-001', destination: 'EOH', start: 270 * minute, fare: 'standard', contract: 'coffee' }

  it('reserves room for one shipment and makes holding for the family a real trade-off', () => {
    const game = ready()
    expect(game.book({ ...delivery, destination: 'BOG' })).toBe(false)
    expect(game.book({ ...delivery, start: delivery.start + interval })).toBe(false)
    expect(game.book(delivery)).toBe(true)
    expect(game.book({ ...delivery, tail: 'HK-002' })).toBe(false)
    const before = game.getSnapshot()
    expect(before.trips[1]).toMatchObject({ out: 6, back: 9, delivery: 480, arrive: 310 * minute })
    const onTime = Airline.restore(JSON.parse(JSON.stringify(game.save())))
    onTime.dispatch(false)
    onTime.advance(9999)
    expect(onTime.getSnapshot().ledger.profit).toBe(before.ledger.projected)
    game.dispatch(true)
    game.advance(9999)
    expect(game.getSnapshot().trips[1]).toMatchObject({ delay: 10, delivery: 0 })
    expect(game.getSnapshot().ledger.profit).toBe(before.ledger.projected + 270 - 21 - 30 - 480)
  })

  it('lets the player reuse prior work without copying old contracts or replacing manual assignments', () => {
    const game = ready()
    game.book(delivery)
    game.book(extra)
    game.dispatch(false)
    game.advance(9999)
    game.nextDay()
    const restored = Airline.restore(game.save())
    const before = restored.getSnapshot()
    expect(before.yesterday).toHaveLength(2)
    expect(restored.repeatYesterday()).toBe(true)
    expect(restored.repeatYesterday()).toBe(false)
    const after = restored.getSnapshot()
    expect(after.trips.flatMap(t => t.contract ?? [])).toEqual([])
    expect(after.trips).toHaveLength(3)
    expect(after.ledger.cash).toBe(before.ledger.cash - airframes['HK-002'].lease)
    restored.shift.enqueue('pilot', 'boarding')
    restored.fillCrewPlan()
    expect(restored.shift.getSnapshot().queues.pilot).toEqual(['boarding'])
    restored.setPaused(false)
    restored.advance(9999)
    expect(restored.getSnapshot().ready).toBe(true)
  })

  it('stops the clock at the departure if the last order left work unassigned', () => {
    const game = new Airline()
    game.advance(departure / 30)
    expect(game.getSnapshot().paused).toBe(true)
    game.advance(9000)
    expect(game.getSnapshot().elapsed).toBe(departure)
  })
})

describe('moving a confirmed flight', () => {
  it('keeps issued tickets, returns an unused lease and blocks conflicting or undersized aircraft', () => {
    const game = ready()
    game.book(extra)
    const old = game.getSnapshot()
    expect(game.move(1, 'HK-002', 300 * minute)).toBe(false)
    expect(game.move(3, 'HK-001', earliest)).toBe(false)
    expect(game.getSnapshot()).toBe(old)
    expect(game.move(3, 'HK-001', 270 * minute)).toBe(true)
    const changed = game.getSnapshot()
    expect(changed.ledger.cash).toBe(old.ledger.cash + airframes['HK-002'].lease)
    expect(changed.trips[1]).toMatchObject({ number: 3, out: 6, back: 6, tail: 'HK-001', start: 270 * minute })
    game.book({ ...extra, tail: 'HK-003', destination: 'CTG' })
    expect(game.move(5, 'HK-002', earliest)).toBe(false)
    game.dispatch(false)
    game.nextEvent()
    expect(game.move(5, 'HK-003', 300 * minute)).toBe(false)
  })
})
