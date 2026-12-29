import { airframes, codes, dailyContract, fareTypes, shippers, startingCash, tails, type Code, type Tail } from '../data/network'
import { Shift, departure, type Job, type Role, type Speed } from './shift'
import {
  closeOfDay, dayLedger, earliest, interval, minute, moveQuote, opening, quote, repeatPlan, timetable,
  type Day, type Request, type Trip,
} from './network'

export type Operations = Day & {
  paused: boolean
  speed: Speed
  ready: boolean
  finished: boolean
  first: Trip
  release: number
  yesterday: readonly Request[]
  totalTrips: number
  totalPassengers: number
  bestDay: number | null
}

const ceilMinute = (seconds: number) => Math.ceil(seconds / minute) * minute
const lastEvent = (trips: readonly Trip[]) => Math.max(...trips.map(trip => trip.free))

function valid(ok: unknown): asserts ok {
  if (!ok) throw new Error('Invalid company save')
}

// The crew and the dispatch desk share one clock. The opening service waits
// for the founder. Later services use the contracted handling at both ends.
export class Airline {
  readonly shift: Shift
  private day = 1
  private openingCash = startingCash
  private yesterday: Request[] = []
  private totalTrips = 0
  private totalPassengers = 0
  private bestDay: number | null = null
  private bookings = [opening('EOH')]
  private nextNumber = 3
  private releasedAt: number | null = null
  private time = 0
  private speed: Speed = 1
  private paused = false
  private listeners = new Set<() => void>()
  private snapshot: Operations

  constructor(shift = new Shift()) {
    this.shift = shift
    this.snapshot = this.read()
    shift.subscribe(() => this.publish())
  }

  getSnapshot = () => this.snapshot
  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  private read(): Operations {
    const crew = this.shift.getSnapshot()
    const operating = this.releasedAt !== null
    const elapsed = operating ? this.time : crew.elapsed
    const estimate = operating ? 0 : this.shift.forecast().boarding?.end ?? crew.elapsed
    const release = this.releasedAt ?? Math.max(departure, ceilMinute(estimate))
    const trips = timetable(this.bookings, release)
    const finished = operating && elapsed >= lastEvent(trips)
    return {
      day: this.day, openingCash: this.openingCash, nextNumber: this.nextNumber, bookings: this.bookings,
      operating, release, ready: crew.done && !operating, finished, elapsed, trips, first: trips[0],
      speed: operating ? this.speed : crew.speed, paused: operating ? this.paused : crew.paused,
      ledger: dayLedger(trips, operating ? elapsed : -1, this.openingCash),
      yesterday: this.yesterday, totalTrips: this.totalTrips, totalPassengers: this.totalPassengers, bestDay: this.bestDay,
    }
  }

  private publish() {
    this.snapshot = this.read()
    this.listeners.forEach(notify => notify())
  }

  setPaused(value: boolean) {
    if (this.releasedAt === null) return this.shift.setPaused(value)
    if (this.snapshot.finished) return
    this.paused = value
    this.publish()
  }

  setSpeed(speed: Speed) {
    if (this.releasedAt === null) return this.shift.setSpeed(speed)
    this.speed = speed
    this.publish()
  }

  changeOpening(destination: Code) {
    if (this.releasedAt !== null || !codes.includes(destination)) return false
    this.bookings = [opening(destination), ...this.bookings.slice(1)]
    this.publish()
    return true
  }

  book(request: Request) {
    if (!tails.includes(request.tail) || !codes.includes(request.destination) || !fareTypes.includes(request.fare)) return false
    const offer = quote(this.snapshot, request)
    if (offer.error) return false
    this.bookings = [...this.bookings, offer.booking]
    this.nextNumber += 2
    this.publish()
    return true
  }

  fillCrewPlan() {
    if (this.day < 2 || this.snapshot.operating || this.snapshot.ready) return
    const checklist: [Role, Job][] = [
      ['founder', 'checkIn'], ['pilot', 'inspection'], ['ramp', 'baggage'], ['ramp', 'fuel'], ['founder', 'boarding'],
    ]
    for (const [role, job] of checklist) {
      const task = this.shift.getSnapshot().work[job]
      if (!task.owner && !task.queuedBy && task.status !== 'done') this.shift.enqueue(role, job)
    }
  }

  repeatYesterday() {
    if (this.snapshot.operating || this.bookings.length > 1) return false
    const { draft, count } = repeatPlan(this.snapshot, this.yesterday)
    if (!count) return false
    this.bookings = [...draft.bookings]
    this.nextNumber = draft.nextNumber
    this.publish()
    return true
  }

  move(number: number, tail: Tail, start: number) {
    const booking = this.bookings.find(t => t.number === number)
    if (!booking || !tails.includes(tail)) return false
    const offer = moveQuote(this.snapshot, booking, tail, start)
    if (offer.error) return false
    this.bookings = offer.bookings
    this.publish()
    return true
  }

  cancel(number: number) {
    const trip = this.snapshot.trips.find(t => t.number === number)
    if (!trip || number === 1 || (this.snapshot.operating && trip.depart <= this.time)) return false
    this.bookings = this.bookings.filter(b => b.number !== number)
    if (this.releasedAt !== null && this.time >= lastEvent(this.snapshot.trips.filter(t => t !== trip))) this.paused = true
    this.publish()
    return true
  }

  dispatch(hold: boolean) {
    if (!this.snapshot.ready) return false
    this.releasedAt = this.snapshot.release + (hold ? 20 * minute : 0)
    this.time = this.releasedAt
    this.bookings = [opening(this.snapshot.first.destination, hold), ...this.bookings.slice(1)]
    this.speed = 1
    this.paused = false
    this.publish()
    return true
  }

  advance(seconds: number) {
    if (this.releasedAt === null) {
      this.shift.advance(seconds)
      // Wait for orders instead of running out the day with no crew assigned.
      const crew = this.shift.getSnapshot()
      if (crew.elapsed >= departure && !Object.values(crew.assigned).some(Boolean)) this.shift.setPaused(true)
      return
    }
    if (this.paused || seconds <= 0 || !Number.isFinite(seconds)) return
    const end = lastEvent(this.snapshot.trips)
    this.time = Math.min(end, this.time + seconds * 30 * this.speed)
    if (this.time >= end) this.paused = true
    if (this.paused || Math.floor(this.time / minute) !== Math.floor(this.snapshot.elapsed / minute)) this.publish()
  }

  nextEvent() {
    if (!this.snapshot.operating || this.snapshot.finished) return
    const events = this.snapshot.trips.flatMap(t => [t.depart, t.arrive, t.inbound, t.land, t.free])
    this.time = Math.min(...events.filter(t => t > this.time))
    this.paused = true
    this.publish()
  }

  nextDay() {
    if (!this.snapshot.finished) return false
    const { ledger, first } = this.snapshot
    this.openingCash = ledger.cash
    this.totalPassengers += ledger.passengers
    this.totalTrips += ledger.completed
    this.bestDay = Math.max(this.bestDay ?? ledger.profit, ledger.profit)
    this.yesterday = this.bookings.slice(1).map(({ tail, destination, start, fare }) => ({ tail, destination, start, fare }))
    this.day++
    this.bookings = [opening(first.destination)]
    this.nextNumber = 3
    this.releasedAt = null
    this.time = 0
    this.shift.restart(true)
    return true
  }

  // Frame-accurate motion for the home stand. A leased aircraft has a crew
  // and stand of its own, visible in the schedule and regional map.
  getApron = () => {
    const { operating, speed, paused, trips } = this.snapshot
    const trip = operating && trips.find(t => t.tail === 'HK-001' && this.time >= t.depart && this.time < t.land)
    const base = { operating, speed, paused }
    const taxi = 5 * minute
    if (!trip) return { ...base, phase: 'parked' as const, progress: 0 }
    if (this.time < trip.depart + taxi) return { ...base, phase: 'departing' as const, progress: (this.time - trip.depart) / taxi }
    if (this.time > trip.land - taxi) return { ...base, phase: 'arriving' as const, progress: 1 - (trip.land - this.time) / taxi }
    return { ...base, phase: 'away' as const, progress: 0 }
  }

  save() {
    return {
      version: 1, shift: this.shift.save(), day: this.day, openingCash: this.openingCash, totalTrips: this.totalTrips,
      yesterday: this.yesterday.map(r => ({ ...r })), totalPassengers: this.totalPassengers, bestDay: this.bestDay, bookings: this.bookings.map(b => ({ ...b })),
      nextNumber: this.nextNumber, releasedAt: this.releasedAt, time: this.time, speed: this.speed,
    }
  }

  static restore(data: unknown) {
    valid(data && typeof data === 'object')
    const value = data as ReturnType<Airline['save']>
    valid(value.version === 1 && [value.day, value.openingCash, value.totalTrips, value.totalPassengers, value.nextNumber].every(Number.isSafeInteger))
    valid(value.day >= 1 && value.nextNumber >= 3 && value.nextNumber % 2 === 1 && value.totalTrips >= 0 && value.totalPassengers >= 0)
    valid(value.bestDay === null || Number.isSafeInteger(value.bestDay))
    const crew = Shift.restore(value.shift)
    crew.setPaused(true)
    const released = value.releasedAt
    valid(value.speed === 1 || value.speed === 3 || value.speed === 8)
    valid(released === null ? value.time === 0 : crew.getSnapshot().done && Number.isSafeInteger(released)
      && released >= Math.max(departure, crew.getSnapshot().elapsed) && released % minute === 0
      && Number.isFinite(value.time) && value.time >= released)
    valid(Array.isArray(value.bookings) && value.bookings.length > 0 && value.bookings.length <= 40)
    const yesterday = value.yesterday ?? []
    valid(Array.isArray(yesterday) && yesterday.length <= 39)
    for (const r of yesterday) {
      valid(r && codes.includes(r.destination) && tails.includes(r.tail) && fareTypes.includes(r.fare) && !r.contract)
      valid(Number.isSafeInteger(r.start) && r.start % interval === 0 && r.start >= earliest && r.start < closeOfDay)
    }
    let assigned = false
    let previous = -1
    for (const b of value.bookings) {
      valid(b && Number.isSafeInteger(b.number) && b.number > previous && b.number < value.nextNumber && b.number % 2 === 1)
      valid(codes.includes(b.destination) && tails.includes(b.tail) && fareTypes.includes(b.fare))
      valid([b.out, b.back].every(n => Number.isInteger(n) && n >= 0 && n <= airframes[b.tail].seats))
      valid(Number.isSafeInteger(b.start) && b.start % interval === 0 && b.start <= closeOfDay)
      if (b.contract !== undefined) {
        valid(!assigned && b.number !== 1 && b.contract === dailyContract(value.day))
        const offer = shippers[b.contract]
        valid(offer.destination === b.destination && b.out + offer.crates <= airframes[b.tail].seats)
        assigned = true
      }
      if (previous === -1) {
        valid(b.number === 1 && b.start === departure && b.tail === 'HK-001' && b.fare === 'standard'
          && (b.out === 6 || (released !== null && b.out === 9)) && b.back === 7)
      } else valid(b.start >= earliest)
      previous = b.number
    }
    const game = new Airline(crew)
    game.yesterday = yesterday.map(r => ({ ...r }))
    game.day = value.day
    game.openingCash = value.openingCash
    game.totalTrips = value.totalTrips
    game.totalPassengers = value.totalPassengers
    game.bestDay = value.bestDay
    game.bookings = value.bookings.map(b => ({ ...b }))
    game.nextNumber = value.nextNumber
    game.releasedAt = released
    game.time = value.time
    game.paused = true
    game.speed = value.speed
    game.publish()
    return game
  }
}
