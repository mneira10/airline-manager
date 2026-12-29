import { useState } from 'react'
import { airframes, cities, money, signed, tails } from '../data/network'
import type { Airline, Operations } from '../simulation/airline'
import { closeOfDay, flightNumber, flightStatus, phase, type Trip } from '../simulation/network'
import { clockText } from '../simulation/shift'
import type { DeskActions } from './NetworkDesk'
import styles from './NetworkDesk.module.css'

function Timeline({ day }: { day: Operations }) {
  const end = Math.max(closeOfDay, ...day.trips.map(t => t.free))
  const scaled = (time: number) => (time / end * 100) + '%'
  const times = Array.from({ length: 8 }, (_, i) => i * 7200)
  return <div className={styles.timeline} aria-label="Fleet timeline" role="img">
    <div><small>AXM</small><div>{times.map(t =>
      <small key={t} style={{ left: scaled(t) }}>{clockText(t).slice(0, 2)}</small>)}</div></div>
    {tails.map(tail => {
      const list = day.trips.filter(t => t.tail === tail)
      return <div key={tail} style={{ color: airframes[tail].color }}>
        <span>{tail}</span>
        <div className={styles.track}>
          {times.map(t => <i key={t} style={{ left: scaled(t) }} />)}
          {!list.length && <small>Available to lease</small>}
          {list.map(t => <div key={t.number} style={{ left: scaled(t.depart), width: scaled(t.free - t.depart) }}
            title={flightNumber(t.number) + ' · ' + clockText(t.depart) + '–' + clockText(t.free)}>
            <div style={{ width: scaledTurn(t) }} /><div style={{ width: scaledTurn(t), right: "50%" }} />
            <b>{t.destination}</b>
          </div>)}
          <em style={{ left: scaled(day.elapsed) }} />
        </div>
      </div>
    })}
    <small>Striped · 30 min on the ground</small>
  </div>
}

function scaledTurn(t: Trip) {
  return 100 * (t.free - t.land) / (t.free - t.depart) + '%'
}

export function Schedule({ day, airline, plan, highlight, crew }: {
  day: Operations
  airline: Airline
  highlight?: number
} & Pick<DeskActions, 'plan' | 'crew'>) {
  const [cancel, confirm] = useState<number>()
  const now = day.operating ? day.elapsed : -1
  const list = [...day.trips].sort((a, b) => a.depart - b.depart || a.number - b.number)
  return <div className={styles.page}>
    <div className={styles.summary}>
      <div><small>DAY {day.day} · {list.length} ROUND {list.length === 1 ? 'TRIP' : 'TRIPS'}</small>
        <h3>Fleet schedule</h3></div>
      <div><small>DAY FORECAST</small><strong data-loss={day.ledger.projected < 0}>{signed(day.ledger.projected)}</strong></div>
      <button className={styles.action} onClick={() => plan()}>+ Round trip</button>
    </div>
    <Timeline day={day} />
    <div className={styles.manifest}>
      {list.map(t => {
        const state = phase(t, now)
        const refund = day.trips.filter(other => other.tail === t.tail).length === 1 ? airframes[t.tail].lease : 0
        return <section key={t.number} data-highlight={t.number === highlight} aria-label={flightNumber(t.number) + ' to ' + cities[t.destination].name}>
          <div>
            <small>{flightNumber(t.number)} / {flightNumber(t.number + 1)} · {t.tail}</small>
            <h4>{cities[t.destination].name}</h4>
            <small>{t.out} out · {t.back} back</small>
          </div>
          <div>
            <span>AXM → {t.destination} &nbsp;{clockText(t.depart)}–{clockText(t.arrive)}</span>
            <span>{t.destination} → AXM &nbsp;{clockText(t.inbound)}–{clockText(t.land)}</span>
            <small>Free {clockText(t.free)}{t.delay > 0 && <b className={styles.late}> · +{t.delay} min</b>}</small>
          </div>
          <div>
            <small>{state === 'scheduled' ? 'Scheduled' : flightStatus(t, now)}</small>
            <strong data-loss={t.profit < 0}>{signed(t.profit)}</strong>
          </div>
          <div>
            {state !== 'scheduled' ? <button className={styles.sub} onClick={() => plan(t.tail, t.destination)}>Fly again</button>
              : t.number === 1 ? <button className={styles.sub} onClick={crew}>{day.ready ? 'Dispatch' : 'Prep crew'}</button>
              : cancel !== t.number ? <button className={styles.sub} onClick={() => confirm(t.number)}>Cancel</button>
              : <><button className={styles.sub} onClick={() => { airline.cancel(t.number); confirm(undefined) }}>
                {refund ? 'Refund ' + money(refund) : 'Cancel trip'}</button>
                <button className={styles.sub} onClick={() => confirm(undefined)}>Keep</button></>}
          </div>
        </section>
      })}
    </div>
    <p>Trip profit excludes day leases and overhead. Your team handles AF001. Contract crews handle later flights automatically.</p>
  </div>
}
