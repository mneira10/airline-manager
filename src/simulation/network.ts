import { airframes, cities, dailyContract, fares, overhead, shippers, tails, type Contract, type Tail, type Fare, type Code } from '../data/network'
import { clockText, departure } from './shift'

// Slot times are simulation seconds after 06:00 at AXM. A booking always
// reserves both legs, the away turnaround and the next home service.
export const minute = 60
export const interval = 15 * minute
export const closeOfDay = 14 * 3600
export const turn = 30 * minute
export const earliest = departure + 2 * interval
export const slots = Array.from({ length: (closeOfDay - earliest) / interval }, (_, i) => earliest + interval * i)
export const roundSlot = (time: number) => Math.ceil(time / interval) * interval
export const flightNumber = (n: number) => 'AF' + String(n).padStart(3, '0')

export type Booking = {
  number: number
  tail: Tail
  destination: Code
  start: number
  fare: Fare
  out: number
  back: number
  contract?: Contract
}
export type Request = Pick<Booking, 'tail' | 'destination' | 'start' | 'fare' | 'contract'>
export type Trip = Booking & {
  depart: number
  arrive: number
  inbound: number
  land: number
  free: number
  delay: number
  price: number
  revenue: number
  delivery: number
  fuel: number
  airports: number
  service: number
  penalty: number
  cost: number
  profit: number
}

export function opening(destination: Code, hold = false): Booking {
  return {
    number: 1, tail: 'HK-001', destination, start: departure, fare: 'standard',
    out: hold ? 9 : 6, back: 7,
  }
}

export function flightTime(tail: Tail, destination: Code) {
  return Math.round(cities[destination].minutes * airframes[tail].time / 5) * 5 * minute
}

export function tripDetails(booking: Booking, depart: number): Trip {
  const { tail, destination, start, fare, out, back } = booking
  const type = airframes[tail]
  const city = cities[destination]
  const duration = flightTime(tail, destination)
  const arrive = depart + duration
  const inbound = arrive + turn
  const land = inbound + duration
  const free = land + turn
  const price = Math.round(city.fare * fares[fare].factor)
  const freight = booking.contract && shippers[booking.contract]
  const delivery = freight && arrive <= freight.deadline * minute ? freight.payment : 0
  const revenue = (out + back) * price + delivery
  const fuel = 2 * duration / minute * type.fuel
  const airports = city.fee + 65
  const service = type.service * (out + back)
  const delay = Math.round((depart - start) / minute)
  const penalty = Math.max(0, delay - 10) * 3
  const cost = fuel + airports + service + penalty
  return { ...booking, depart, arrive, inbound, land, free, price, revenue, delivery, fuel, airports, service, delay, penalty, cost, profit: revenue - cost }
}

// Propagate the founder's actual release time through each aircraft's day.
// A longer first route or a late departure consumes real gaps in its schedule.
export function timetable(bookings: readonly Booking[], release: number): Trip[] {
  const available = new Map<Tail, number>()
  return [...bookings].sort((a, b) => a.start - b.start || a.number - b.number).map(booking => {
    const depart = Math.max(booking.start, available.get(booking.tail) ?? release)
    const trip = tripDetails(booking, depart)
    available.set(trip.tail, trip.free)
    return trip
  })
}

// Day and destination determine passengers looking to travel. Issued tickets
// keep their price and seat counts when another service is added or cancelled.
export function loads(day: number, request: Request, booked: readonly Booking[]) {
  const { tail, destination, fare } = request
  const city = cities[destination]
  const taken = booked.filter(b => b.destination === destination)
  const [out, back] = city.demand.map((demand, direction) => {
    const variation = day === 1 ? 0 : ((day * 7 + city.fee + 3 * direction) % 9) - 4
    const market = Math.round((demand + variation) * fares[fare].demand)
    const sold = taken.reduce((n, b) => n + (direction ? b.back : b.out), 0)
    return Math.min(airframes[tail].seats, Math.max(0, market - sold))
  })
  return { out, back }
}

export function firstSlot(tail: Tail, destination: Code, trips: readonly Trip[], now: number) {
  const length = 2 * (flightTime(tail, destination) + turn)
  let slot = Math.max(earliest, roundSlot(now + interval), roundSlot(trips[0]?.depart ?? 0))
  for (const trip of trips) {
    if (trip.tail !== tail || trip.free <= slot) continue
    if (slot + length <= trip.depart) break
    slot = roundSlot(trip.free)
  }
  return slot
}

export function dayLedger(trips: readonly Trip[], now: number, openingCash: number) {
  const leases = tails.reduce((cost, id) => cost + (trips.some(t => t.tail === id) ? airframes[id].lease : 0), 0)
  let revenue = 0, cost = 0, projected = 0, passengers = 0, completed = 0
  for (const trip of trips) {
    projected += trip.profit
    if (trip.land > now) continue
    completed++
    passengers += trip.out + trip.back
    revenue += trip.revenue
    cost += trip.cost
  }
  const profit = revenue - cost - leases - overhead
  return { leases, revenue, cost, passengers, profit, completed, cash: openingCash + profit, projected: projected - leases - overhead }
}

export type Day = {
  day: number
  openingCash: number
  nextNumber: number
  bookings: readonly Booking[]
  trips: readonly Trip[]
  elapsed: number
  operating: boolean
  ledger: ReturnType<typeof dayLedger>
}

function timingError(day: Day, trip: Trip) {
  const { tail, start } = trip
  const conflict = day.trips.find(t => t.tail === tail && t.depart < trip.free && t.free > start)
  return !Number.isSafeInteger(start) || start % interval ? 'Choose a 15-minute slot.'
    : start < earliest ? 'Extra trips start at 08:30.'
    : start < day.elapsed + interval ? 'Allow 15 minutes for dispatch.'
    : start < day.trips[0].depart ? 'AF001 needs to depart first.'
    : trip.free > closeOfDay ? 'Finish the home turnaround by 20:00.'
    : conflict ? tail + ' is booked on ' + flightNumber(conflict.number) + ' from ' + clockText(conflict.depart) + ' to ' + clockText(conflict.free) + '.'
    : null
}

// Keep the passengers, fare, shipment and both flight numbers. Removing the
// old reservation first lets a later service recover time lost to that trip.
export function moveQuote(day: Day, booking: Booking, tail: Tail, start: number) {
  const release = day.trips[0].depart
  const others = day.bookings.filter(b => b.number !== booking.number)
  const remaining = timetable(others, release)
  const changed = { ...booking, tail, start }
  const bookings = day.bookings.map(b => b.number === booking.number ? changed : b)
  const trips = timetable(bookings, release)
  const now = day.operating ? day.elapsed : -1
  const next = dayLedger(trips, now, day.openingCash)
  const adjustment = next.leases - day.ledger.leases
  const net = next.projected - day.ledger.projected
  const trip = tripDetails(changed, start)
  const need = Math.max(trip.back, trip.out + (trip.contract ? shippers[trip.contract].crates : 0))
  const current = day.trips.find(t => t.number === booking.number)
  const error = !current || current.number === 1 || current.depart <= now ? 'This flight cannot move.'
    : start === current.start && tail === current.tail ? 'Choose another departure or aircraft.'
    : need > airframes[tail].seats ? 'This booking needs at least ' + need + ' seats.'
    : adjustment > 0 && next.cash < 0 ? 'Not enough cash for the day lease.'
    : trip.contract && !trip.delivery ? 'Choose an earlier slot to meet the delivery deadline.'
    : timingError({ ...day, trips: remaining }, trip)
  return { bookings, adjustment, net, trip, error }
}

export function quote(day: Day, request: Request) {
  const { tail, start, contract } = request
  const shipper = contract && shippers[contract]
  const seats = loads(day.day, request, day.bookings)
  if (shipper) seats.out = Math.min(seats.out, airframes[tail].seats - shipper.crates)
  const booking = { ...request, ...seats, number: day.nextNumber }
  const trip = tripDetails(booking, start)
  const lease = day.trips.some(t => t.tail === tail) ? 0 : airframes[tail].lease
  const error = timingError(day, trip) ?? (
    contract && (contract !== dailyContract(day.day) || shipper?.destination !== request.destination) ? 'This shipment needs a different route.'
    : contract && day.bookings.some(b => b.contract) ? 'Shipment already assigned.'
    : shipper && !trip.delivery ? 'Deliver by ' + clockText(shipper.deadline * minute) + ' to earn the fee.'
    : !contract && !seats.out && !seats.back ? 'No more demand at this fare today.'
    : lease > 0 && day.ledger.cash < lease ? 'Not enough cash for the day lease.'
    : null)
  return { booking, trip, lease, error, net: trip.profit - lease }
}

export function phase(trip: Trip, time: number) {
  if (time < trip.depart) return 'scheduled'
  if (time < trip.arrive) return 'outbound'
  if (time < trip.inbound) return 'turnaround'
  if (time < trip.land) return 'inbound'
  if (time < trip.free) return 'servicing'
  return 'complete'
}

export function flightStatus(trip: Trip, time: number) {
  const code = trip.destination
  switch (phase(trip, time)) {
    case 'scheduled': return 'To ' + code + ' · ' + clockText(trip.depart)
    case 'outbound': return 'To ' + code + ' · ETA ' + clockText(trip.arrive)
    case 'turnaround': return 'At ' + code + ' · Turns until ' + clockText(trip.inbound)
    case 'inbound': return 'To AXM · ETA ' + clockText(trip.land)
    case 'servicing': return 'At AXM · Ready ' + clockText(trip.free)
    case 'complete': return 'Back at AXM'
  }
}

// Rebuild yesterday's passenger services in booking order. Daily contracts
// expire, seat counts change, and a previously profitable lease may lose money.
export function repeatPlan(day: Day, previous: readonly Request[]) {
  const draft = { ...day }
  const skipped: Request[] = []
  for (const request of previous) {
    const offer = quote(draft, request)
    if (offer.error) {
      skipped.push(request)
      continue
    }
    draft.nextNumber += 2
    draft.bookings = [...draft.bookings, offer.booking]
    draft.trips = timetable(draft.bookings, day.trips[0].depart)
    draft.ledger = dayLedger(draft.trips, -1, draft.openingCash)
  }
  return {
    draft, skipped,
    count: draft.bookings.length - day.bookings.length,
    leases: draft.ledger.leases - day.ledger.leases,
    net: draft.ledger.projected - day.ledger.projected,
  }
}
