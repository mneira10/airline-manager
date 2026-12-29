import { useRef, useState } from 'react'
import { cities, dailyCosts, debt, money, overhead, signed } from '../data/network'
import { exportCompany, type Company } from '../persistence/company'
import { Airline, type Operations } from '../simulation/airline'
import { flightNumber } from '../simulation/network'
import { Shift } from '../simulation/shift'
import type { DeskActions } from './NetworkDesk'
import styles from './NetworkDesk.module.css'

function SaveTools({ company, warning }: { company: Company; warning: string }) {
  const file = useRef<HTMLInputElement>(null)
  const [replace, setReplace] = useState<{ game: Airline; label: string }>()
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  async function read(backup: File) {
    setError('')
    setReplace(undefined)
    try {
      if (backup.size > 1_000_000) throw new Error()
      const game = Airline.restore(JSON.parse(await backup.text()))
      setReplace({ game, label: 'Load backup from day ' + game.getSnapshot().day })
    } catch {
      setError('This file is not a valid Airline Founder save. Your current game is safe.')
    }
  }
  return <section className={styles.saves}>
    <h4>Company save</h4>
    <p>{warning || 'Autosaved in this browser. Export a copy to play on another device.'}</p>
    {error && <p role="alert" className={styles.alert}>{error}</p>}
    {replace ? <>
      <p>{replace.label}? This replaces your local save.</p>
      <div>
        <button className={styles.sub} disabled={saving} onClick={async () => {
          setSaving(true)
          try { await company.replace(replace.game) }
          catch { setError('Could not write to this browser.'); setSaving(false) }
        }}>Replace save</button>
        <button className={styles.sub} disabled={saving} onClick={() => setReplace(undefined)}>Keep playing</button>
      </div>
    </> : <div>
      <button className={styles.sub} onClick={() => exportCompany(company.airline)}>Export save</button>
      <button className={styles.sub} onClick={() => file.current?.click()}>Import save</button>
      <input ref={file} type="file" accept=".json" hidden aria-label="Backup file" onChange={e => {
        const selected = e.target.files?.[0]
        if (selected) void read(selected)
        e.target.value = ''
      }} />
      <button className={styles.sub} onClick={() => {
        setError('')
        setReplace({ game: new Airline(new Shift(true)), label: 'Start a new company' })
      }}>New company</button>
    </div>}
  </section>
}

export function Accounts({ day, company, warning, plan, close }: {
  day: Operations
  company: Company
  warning: string
  close: () => void
} & Pick<DeskActions, 'plan'>) {
  const { ledger, finished } = day
  const completed = day.trips.filter(t => day.operating && day.elapsed >= t.land)
  const deliveries = completed.reduce((n, t) => n + t.delivery, 0)
  const expenses = (key: 'fuel' | 'airports' | 'service' | 'penalty') => completed.reduce((n, t) => n + t[key], 0)
  const best = finished ? Math.max(day.bestDay ?? ledger.profit, ledger.profit) : day.bestDay
  return <div className={styles.page}>
    <div className={styles.summary}>
      <div><small>DAY {day.day} · {finished ? 'ALL AIRCRAFT HOME' : 'IN PROGRESS'}</small>
        <h3>{finished ? 'Day report' : 'Accounts'}</h3></div>
      <div><small>{finished ? 'DAY PROFIT' : 'DAY FORECAST'}</small><strong data-loss={ledger.projected < 0}>{signed(ledger.projected)}</strong></div>
      {finished && <button className={styles.action} onClick={() => { if (company.airline.nextDay()) close() }}>Start day {day.day + 1} ▸</button>}
    </div>
    {finished && <div className={styles.notice}>
      {day.day === 1 && <h4>Technically an Airline!</h4>}
      <p>Tomorrow you can fill open jobs in Crew plan with one click. {day.trips.length > 1 && 'Use Schedule to repeat today’s passenger trips with fresh demand and prices.'}</p>
    </div>}
    <div className={styles.accounts}>
      <section>
        <h4>Cash flow</h4>
        <div className={styles.breakdown}>
          <div><span>Opening balance</span>{money(day.openingCash)}</div>
          <div><span>Tickets · {ledger.passengers} passengers</span>{money(ledger.revenue - deliveries)}</div>
          {completed.some(t => t.contract) && <div><span>Deliveries</span>{money(deliveries)}</div>}
          <div><span>Fuel</span>{money(-expenses('fuel'))}</div>
          <div><span>Airport fees</span>{money(-expenses('airports'))}</div>
          <div><span>Handling</span>{money(-expenses('service'))}</div>
          <div><span>Delay costs</span>{money(-expenses('penalty'))}</div>
          <div><span>Day leases</span>{money(-ledger.leases)}</div>
          <div><span>Payroll, rent &amp; interest</span>{money(-overhead)}</div>
          <div className={styles.total}><span>Net income</span><strong data-loss={ledger.profit < 0}>{signed(ledger.profit)}</strong></div>
          <div className={styles.total}><span>Cash</span>{money(ledger.cash)}</div>
        </div>
        <p>Loan balance {money(debt)} · {money(dailyCosts.interest)} daily interest</p>
      </section>
      <section>
        <h4>Round trips · {completed.length}/{day.trips.length} home</h4>
        <div className={styles.breakdown}>
          {day.trips.map(t => <div key={t.number}>
            <span>{flightNumber(t.number)} · {cities[t.destination].name} {completed.includes(t) ? '' : '(est.)'}</span>
            <strong data-loss={t.profit < 0}>{signed(t.profit)}</strong>
          </div>)}
        </div>
        <p>Trips settle on return to Armenia. Leases and fixed costs apply once per day.</p>
        {finished && <button className={styles.sub} onClick={() => plan()}>+ Another trip today</button>}
        <h4>Since founding</h4>
        <div className={styles.breakdown}>
          <div><span>Round trips</span>{day.totalTrips + ledger.completed}</div>
          <div><span>Passengers flown</span>{day.totalPassengers + ledger.passengers}</div>
          <div><span>Best day</span>{best === null ? '—' : signed(best)}</div>
        </div>
      </section>
    </div>
    <SaveTools company={company} warning={warning} />
  </div>
}
