import { useState } from 'react'
import {
  airframes, cities, dailyContract, fares, fareTypes, money, shippers, signed, tails, type Code, type Fare, type Tail,
} from '../data/network'
import type { Airline, Operations } from '../simulation/airline'
import {
  closeOfDay, earliest, firstSlot, flightNumber, flightStatus, interval, minute, opening, phase, quote, timetable,
} from '../simulation/network'
import { clockText } from '../simulation/shift'
import { Shipment } from './Shipment'
import { RouteMap } from './RouteMap'
import styles from './NetworkDesk.module.css'

const slots = Array.from({ length: (closeOfDay - earliest) / interval }, (_, i) => earliest + interval * i)

function Plane({ tail }: { tail: Tail }) {
  const small = tail === 'HK-002'
  return <svg viewBox="0 0 44 23" width="48" height="26" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="currentColor" d="M3 3h4v2h2v2h2v2h8V7h-2V5h-2V2h5v2h3v2h3v2h6v1h4v2h3v4H11v-1H5v-2H3z" />
    <path fill="#fffae3" d="M5 10h31v1h3v2H9v-1H5z"/>
    <path fill="#102734" d="M31 9h4v2h-4zm-5 1h2v2h-2zm-4 0h2v2h-2zM9 15h26v1H9z"/>
    {!small && <path fill="#102734" d="M18 10h2v2h-2zm-4 0h2v2h-2z"/>}
    <path fill="currentColor" d="M20 13h8v2h-3v2h-3v2h-3v2h-6v-2h2v-2h2v-2h3z" />
    {tail === 'HK-003' ? <path fill="#e5ebde" d="M23 15h7v3h-7zm1-10h6v2h-6z" />
      : <path fill="#cedbd6" d="M40 6h1v13h-1z"/>}
  </svg>
}

export function RoutePlanner({ day, airline, draft, booked, crew }: {
  day: Operations
  airline: Airline
  draft: { tail: Tail; destination: Code; first: boolean; shipment: boolean }
  booked: (number: number) => void
  crew: () => void
}) {
  const [first, setFirst] = useState(draft.first)
  const [destination, setDestination] = useState(draft.destination)
  const [tail, setTail] = useState(draft.tail)
  const [fare, setFare] = useState<Fare>('standard')
  const [shipment, setShipment] = useState(draft.shipment)
  const [slot, setSlot] = useState<number | null>(null)
  const suggested = firstSlot(tail, destination, day.trips, day.elapsed)
  const special = dailyContract(day.day)
  const shipper = shippers[special]
  const available = !day.bookings.some(b => b.contract) && day.elapsed < shipper.deadline * minute
  const canDeliver = available && !first && destination === shipper.destination
  const contract = canDeliver && shipment ? special : undefined
  const request = { tail, destination, start: slot ?? suggested, fare, contract }
  const offer = quote(day, request)
  const preview = timetable([opening(destination), ...day.bookings.slice(1)], day.release)
  const shifted = preview.slice(1).filter((t, i) => t.depart > day.trips[i + 1].depart)
  const trip = first ? preview[0] : offer.trip
  const cost = trip.cost + (first ? 0 : offer.lease)
  const net = trip.revenue - cost
  const city = cities[destination]
  const current = day.first.destination === destination
  const flights = day.operating ? day.trips.flatMap(t => {
    const status = phase(t, day.elapsed)
    if (status !== 'outbound' && status !== 'inbound') return []
    const returning = status === 'inbound'
    return [{
      id: flightNumber(t.number + (returning ? 1 : 0)), returning, destination: t.destination,
      progress: (day.elapsed - (returning ? t.inbound : t.depart)) / (t.arrive - t.depart),
      color: airframes[t.tail].color,
    }]
  }) : []
  function choosePlane(id: Tail) {
    setTail(id)
    setSlot(null)
    if (id !== 'HK-001') setFirst(false)
  }
  return <div className={styles.planner}>
    <div className={styles.atlas}>
      <div className={styles.chart}>
        <RouteMap selected={destination} onSelect={code => {
          if (code !== destination) setShipment(false)
          setDestination(code)
        }} flights={flights} />
      </div>
      <div className={styles.caption}><span>ARMENIA · AXM</span><span>{flights.length ? flights.length + ' airborne' : 'Pick a city on the map'}</span></div>
      <div className={styles.planes} role="group" aria-label="Select aircraft">
        {tails.map(id => {
          const type = airframes[id]
          const assigned = day.trips.filter(t => t.tail === id)
          const active = assigned.find(t => t.free > day.elapsed)
          return <button key={id} style={{ color: type.color }} aria-pressed={id === trip.tail} onClick={() => choosePlane(id)}>
            <span><Plane tail={id} />{id}</span>
            <strong>{type.model}</strong>
            <small>{type.seats} seats</small>
            <small>{!assigned.length ? money(type.lease) + ' / day'
              : day.operating ? active ? flightStatus(active, day.elapsed) : 'At AXM'
              : type.lease ? 'Leased today' : 'Owned'}</small>
          </button>
        })}
      </div>
    </div>
    <div className={styles.paper}>
      {!day.operating && <div className={styles.mode}>
        <button aria-pressed={first} onClick={() => { setFirst(true); setShipment(false); choosePlane('HK-001'); setDestination(day.first.destination) }}>AF001 · 08:00</button>
        <button aria-pressed={!first} onClick={() => setFirst(false)}>+ New trip</button>
      </div>}
      <div className={styles.ticket}>
        <div className={styles.caption}>
          <span>{flightNumber(trip.number)} / {flightNumber(trip.number + 1)}</span>
          <span>{trip.tail} · {airframes[trip.tail].seats} SEATS</span>
        </div>
        <h3>Armenia <span>⇄</span> {city.name}</h3>
        <p>{destination} · {city.airport} · {(trip.arrive - trip.depart) / minute} min each way</p>
        {first ? <p className={styles.notice}>Your opening flight has six passengers booked. Choose its destination before dispatch.</p>
          : <div className={styles.inputs}>
            <label>Depart AXM
              <select value={slot ?? ''} onChange={e => setSlot(e.target.value ? Number(e.target.value) : null)}>
                <option value="">{suggested >= closeOfDay ? 'No slot' : clockText(suggested) + ' · First free'}</option>
                {slots.map(time => <option key={time} value={time}>{clockText(time)}</option>)}
              </select>
            </label>
            <label>Fare per seat
              <select value={fare} onChange={e => setFare(e.target.value as Fare)}>
                {fareTypes.map(f => <option key={f} value={f}>{fares[f].label} · {money(Math.round(city.fare * fares[f].factor))}</option>)}
              </select>
            </label>
          </div>}
        {canDeliver && <Shipment day={day.day} active={shipment} choose={() => setShipment(!shipment)} />}
        <div className={styles.legs}>
          <div><span>AXM → {destination}</span><strong>{clockText(trip.depart)} – {clockText(trip.arrive)}</strong><span>{trip.out} pax</span></div>
          <div><span>{destination} → AXM</span><strong>{clockText(trip.inbound)} – {clockText(trip.land)}</strong><span>{trip.back} pax</span></div>
        </div>
        <p>30 min each stop · Free at {clockText(trip.free)}</p>
        <div className={styles.breakdown}>
          <div><span>{trip.out + trip.back} tickets × {money(trip.price)}</span>{money(trip.revenue - trip.delivery)}</div>
          {!!contract && <div><span>Delivery fee</span>{money(trip.delivery)}</div>}
          <div><span>Fuel, fees &amp; handling</span>{money(trip.penalty - trip.cost)}</div>
          {!!trip.penalty && <div><span>Delay costs</span>{money(-trip.penalty)}</div>}
          {!first && !!offer.lease && <div><span>Day lease · crew included</span>{money(-offer.lease)}</div>}
          <div className={styles.total}><span>Trip profit</span><strong data-loss={net < 0}>{signed(net)}</strong></div>
        </div>
        {first ? <>
          {shifted.some(t => t.contract && !t.delivery) && <p className={styles.alert}>This change misses the delivery deadline.</p>}
          {!!shifted.length && <p className={styles.alert}>{shifted.map(t => flightNumber(t.number) + ' moves to ' + clockText(t.depart)).join(' · ')}</p>}
          {current ? <button className={styles.action} onClick={crew}>{day.ready ? 'Dispatch AF001' : 'Open crew plan'} ▸</button>
            : <button className={styles.action} onClick={() => { if (airline.changeOpening(destination)) booked(1) }}>Set AF001 to {city.name}</button>}
          {available && <Shipment day={day.day} choose={() => {
            setFirst(false)
            setDestination(shipper.destination)
            setShipment(true)
            setSlot(null)
          }} />}
        </> : <>
          {offer.error && <p className={styles.alert} role="alert">{offer.error}</p>}
          <button className={styles.action} disabled={!!offer.error} onClick={() => { if (airline.book(request)) booked(trip.number) }}>
            {offer.lease ? 'Lease for ' + money(offer.lease) + ' & book trip' : 'Book round trip'}
          </button>
        </>}
      </div>
    </div>
  </div>
}
