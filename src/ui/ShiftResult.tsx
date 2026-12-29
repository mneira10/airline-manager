import { cities, money, signed } from '../data/network'
import type { Airline, Operations } from '../simulation/airline'
import { dayLedger, flightNumber, minute, opening, timetable } from '../simulation/network'
import { clockText, departure } from '../simulation/shift'
import styles from './Airfield.module.css'

export function ShiftResult({ airline, day, close, dismiss }: {
  airline: Airline
  day: Operations
  close: () => void
  dismiss: () => void
}) {
  const { ready, first, release } = day
  const title = ready ? 'Ready for departure' : 'Restart morning?'
  const difference = Math.floor(day.elapsed / minute) - departure / minute
  const minutes = Math.abs(difference)
  const restart = () => {
    airline.shift.restart(matchMedia('(prefers-reduced-motion: reduce)').matches)
    dismiss()
  }
  const depart = (hold: boolean) => {
    if (airline.dispatch(hold)) dismiss()
  }
  const held = timetable([opening(first.destination, true), ...day.bookings.slice(1)], release + 20 * minute)
  const affected = held.slice(1).filter((trip, i) => trip.depart > day.trips[i + 1].depart)
  const missed = held.find(t => t.contract && !t.delivery && day.trips.some(old => old.number === t.number && old.delivery))
  const extra = dayLedger(held, -1, day.openingCash).projected - day.ledger.projected
  return (
    <section className={styles.panel} aria-label={title}>
      <header>
        <div>
          <small>AF001 · {cities[first.destination].name.toUpperCase()} · 6/9</small>
          <h2>{title}</h2>
        </div>
        <button aria-label="Close panel" className={styles.close} onClick={close}>×</button>
      </header>
      {ready ? <div className={styles.result} role="status">
        <strong>{clockText(day.elapsed)} · {minutes ? minutes + ' min ' + (difference > 0 ? 'late' : 'early') : 'On time'}</strong>
        <p>Six aboard. A family of three can make it if you wait 20 minutes. That’s {money(first.price * 3)} in extra fares.</p>
        <p>{affected.length ? affected.map(t => flightNumber(t.number) + ' slips to ' + clockText(t.depart)).join(', ') + '.'
          : 'Hold and the Caravan is free again at ' + clockText(held[0].free) + '.'} {missed && 'You’ll miss the delivery deadline. '}</p>
        <p>Change in day profit <strong data-loss={extra < 0}>{signed(extra)}</strong></p>
        <button className={styles.primary} onClick={() => depart(false)}>Depart at {clockText(release)}</button>
        <button className={styles.primary} onClick={() => depart(true)}>Hold until {clockText(held[0].depart)}</button>
        <button className={styles.link} onClick={restart}>Play again</button>
      </div> : <div className={styles.result}>
        <p>Reset all five jobs and return to 06:00? Your routes and aircraft will stay booked.</p>
        <button className={styles.primary} onClick={restart}>Restart shift</button>
        <button className={styles.link} onClick={close}>Keep playing</button>
      </div>}
    </section>
  )
}
