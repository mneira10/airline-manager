import { useEffect, useRef, useState, type ReactNode } from 'react'
import { money, type Code, type Tail } from '../data/network'
import type { Company } from '../persistence/company'
import type { Operations } from '../simulation/airline'
import { clockText } from '../simulation/shift'
import { Accounts } from './Accounts'
import { RoutePlanner } from './RoutePlanner'
import { Schedule } from './Schedule'
import styles from './NetworkDesk.module.css'

const tabs = ['Routes', 'Schedule', 'Accounts'] as const
export type Tab = typeof tabs[number]
export type DeskActions = {
  plan: (tail?: Tail, destination?: Code, shipment?: boolean) => void
  crew: () => void
}

export function NetworkDesk({ company, warning, day, initial, controls, close, crew }: {
  company: Company
  warning: string
  day: Operations
  initial: Tab
  controls: ReactNode
  close: () => void
  crew: () => void
}) {
  const { airline } = company
  const [tab, show] = useState(initial)
  const [draft, setDraft] = useState({ tail: 'HK-001' as Tail, destination: day.first.destination, first: !day.operating, shipment: false })
  const dialog = useRef<HTMLDialogElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const [highlight, setHighlight] = useState<number>()
  function plan(tail: Tail = 'HK-001', destination = day.first.destination, shipment = false) {
    setDraft({ tail, destination, first: false, shipment })
    show('Routes')
  }
  function booked(number: number) {
    setDraft({ tail: 'HK-001', destination: airline.getSnapshot().first.destination, first: !day.operating, shipment: false })
    setHighlight(number)
    show('Schedule')
  }
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  useEffect(() => { body.current?.scrollTo(0, 0) }, [tab])
  const wasFinished = useRef(day.finished)
  useEffect(() => {
    if (day.finished && !wasFinished.current) show('Accounts')
    wasFinished.current = day.finished
  }, [day.finished])

  return <dialog className={styles.desk} ref={dialog} aria-label="Routes & fleet" onCancel={close}>
    <header className={styles.head}>
      <div className={styles.title}><small>AIRLINE FOUNDER</small><h2>Routes &amp; fleet</h2></div>
      <div className={styles.clock}>
        <small>DAY {day.day} · AXM</small>
        <time>{clockText(day.elapsed)}</time>
      </div>
      <div className={styles.controls}>{controls}</div>
      <div className={styles.cash}><small>CASH</small>{money(day.ledger.cash)}</div>
      <button className={styles.close} aria-label="Close routes and fleet" onClick={close}>×</button>
    </header>
    <nav className={styles.tabs} aria-label="Operations">
      {tabs.map(name => <button key={name} aria-pressed={tab === name} onClick={() => show(name)}>{name}</button>)}
      <div className={styles.quick}>
        {day.operating ? day.finished
          ? <button onClick={() => show('Accounts')}>Day report</button>
          : <button onClick={() => airline.nextEvent()}>Next event ▸</button>
          : <button onClick={crew}>{day.ready ? 'Dispatch AF001' : 'Crew plan'} ▸</button>}
      </div>
    </nav>
    <div className={styles.body} ref={body}>
      {tab === 'Routes' && <RoutePlanner {...{ day, airline, draft, booked, crew }} />}
      {tab === 'Schedule' && <Schedule {...{ day, airline, plan, highlight, crew }} />}
      {tab === 'Accounts' && <Accounts {...{ day, company, warning, plan, close }} />}
    </div>
  </dialog>
}
