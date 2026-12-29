import { useState } from 'react'
import { airframes, money, signed, tails, type Tail } from '../data/network'
import type { Airline, Operations } from '../simulation/airline'
import { moveQuote, slots, type Trip } from '../simulation/network'
import { clockText } from '../simulation/shift'
import styles from './NetworkDesk.module.css'

export function MoveTrip({ day, trip, airline, close }: {
  day: Operations
  trip: Trip
  airline: Airline
  close: () => void
}) {
  const [tail, setTail] = useState(trip.tail)
  const [start, setStart] = useState(trip.start)
  const booking = day.bookings.find(b => b.number === trip.number)!
  const offer = moveQuote(day, booking, tail, start)
  return <form className={styles.move} onSubmit={e => {
    e.preventDefault()
    if (airline.move(trip.number, tail, start)) close()
  }}>
    <div className={styles.inputs}>
      <label>Aircraft
        <select value={tail} onChange={e => setTail(e.target.value as Tail)}>
          {tails.map(id => <option key={id} value={id}>{id} · {airframes[id].seats} seats</option>)}
        </select>
      </label>
      <label>Depart AXM
        <select value={start} onChange={e => setStart(Number(e.target.value))}>
          {slots.map(time => <option value={time} key={time}>{clockText(time)}</option>)}
        </select>
      </label>
    </div>
    <div>
      {offer.error ? <p>{offer.error}</p> : <>
        <p>Arrive {clockText(offer.trip.arrive)} · Free {clockText(offer.trip.free)} · Tickets kept</p>
        <p>{offer.adjustment > 0 ? 'New lease ' + money(offer.adjustment) : offer.adjustment < 0
          ? 'Lease refund ' + money(-offer.adjustment) : 'No lease change'} · Day profit {signed(offer.net)}</p>
      </>}
    </div>
    <button type="submit" className={styles.sub} disabled={!!offer.error}>Confirm move</button>
  </form>
}
