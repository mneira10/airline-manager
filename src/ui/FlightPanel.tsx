import { useEffect, useRef } from 'react'
import {
  clockText, departure, jobs, locked, staff, tasks,
  type Job, type Role, type Shift, type Snapshot,
} from '../simulation/shift'
import styles from './Airfield.module.css'

export type Panel =
  | { type: 'crew'; role: Role }
  | { type: 'flight' | 'restart' }
  | { type: 'task'; job: Job }
  | null

const jobIcon = {
  checkIn: 'M2 2h8v2H4v8h6v2H2zm4 3h3v3H6zM5 9h5v2H5zm7-4h2v2h2v2h-2v2h-2V9h-1V7h1z',
  inspection: 'M4 3h2V1h4v2h3v12H2V3zm0 2v8h7V5zm1 3h1v1h1V8h1V7h2v2H9v1H8v1H6v-1H5z',
  baggage: 'M5 2h6v3h4v9H1V5h4zm2 2v1h2V4zM4 7v5h1V7zm7 0v5h1V7z',
  fuel: 'M2 1h8v6h2v4h1V6h-1V4h-1V2h2v2h2v8h-1v1h-2v-1h-1V9h-1v4h1v2H1v-2h1zm2 2v3h4V3z',
  boarding: 'M7 1h2v5l6 3v2l-6-1v3l2 1v1H5v-1l2-1v-3l-6 1V9l6-3z',
}
export function Glyph({ icon }: { icon: Job | 'done' }) {
  return <svg width="22" height="22" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <path fillRule="evenodd" d={icon === 'done' ? 'M1 8h2v2h2v2h2v-2h2V8h2V6h2V4h2v4h-2v2h-2v2H9v2H7v1H5v-1H3v-2H1z' : jobIcon[icon]} />
  </svg>
}

export const shortNames: Record<Job, string> = {
  fuel: 'Refueling', inspection: 'Preflight', checkIn: 'Check-in', boarding: 'Boarding', baggage: 'Baggage',
}

export function duty(state: Snapshot, role: Role) {
  const job = state.assigned[role]
  if (!job) return state.done ? 'Ready' : state.queues[role].length ? 'Awaiting prep' : 'Available'
  return state.work[job].status === 'walking' ? 'Walking' : shortNames[job]
}

export function orderLabel(state: Snapshot, role: Role, job: Job) {
  const { owner, queuedBy } = state.work[job]
  if (owner === role) return 'Unassign'
  if (queuedBy === role) return 'Remove'
  if (owner) return 'Take over'
  if (queuedBy) return 'Move here'
  return state.assigned[role] || locked(job, state.work) ? 'Queue' : 'Assign'
}

export function orderDetail(state: Snapshot, role: Role, job: Job) {
  const current = state.assigned[role]
  if (state.work[job].owner) return current ? 'Resume ' + shortNames[current] + ' after' : 'Start now'
  if (locked(job, state.work)) return 'After all prep'
  const previous = state.queues[role].filter(id => id !== 'boarding').at(-1) ?? current
  return previous ? 'After ' + shortNames[previous] : 'Start now'
}

export function giveOrder(shift: Shift, role: Role, job: Job) {
  const { owner, queuedBy } = shift.getSnapshot().work[job]
  if (owner === role) shift.release(role)
  else if (queuedBy === role) shift.cancel(job)
  else if (owner) shift.assign(role, job)
  else shift.enqueue(role, job)
}

function detail(state: Snapshot, job: Job, role?: Role) {
  const { status, owner, queuedBy, progress } = state.work[job]
  if (status === 'done') return 'Complete'
  if (queuedBy) {
    if (role && role !== queuedBy) return 'Move from ' + staff[queuedBy].name
    const index = state.queues[queuedBy].indexOf(job)
    const after = index ? state.queues[queuedBy][index - 1] : state.assigned[queuedBy]
    const when = !after || locked(job, state.work) ? 'after prep' : 'after ' + shortNames[after]
    return (role ? 'Queued' : staff[queuedBy].name) + ' · ' + when
  }
  if (locked(job, state.work)) return role ? 'Waits for all four jobs' : tasks[job].requirement + ' · After prep'
  if (owner) {
    if (role && role !== owner) return 'Take over from ' + staff[owner].name.toLowerCase()
    if (status === 'walking') return staff[owner].name + ' on the way'
    const count = Math.floor(progress * 6)
    const label = job === 'checkIn' || job === 'boarding' ? count + '/6 passengers'
      : job === 'baggage' ? Math.floor(progress * 3) + '/3 bags' : Math.floor(progress * 100) + '%'
    return staff[owner].name + ' · ' + label
  }
  if (role && state.assigned[role]) return orderDetail(state, role, job)
  if (progress) return 'Resume · ' + Math.floor(progress * 100) + '% done'
  return role ? 'Assign now' : tasks[job].requirement
}

export function FlightPanel({ shift, state, panel, setPanel, portraits, openPlan }: {
  openPlan: () => void
  portraits: Record<Role, string>
  shift: Shift
  state: Snapshot
  panel: NonNullable<Panel>
  setPanel: (panel: Panel) => void
}) {
  const role = panel.type === 'crew' ? panel.role : undefined
  const task = panel.type === 'task' && state.work[panel.job].status !== 'done' ? panel.job : undefined
  const list = role ? jobs.filter(job => tasks[job].crew.includes(role)) : jobs
  const expanded = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (task) expanded.current?.scrollIntoView({ block: 'nearest' })
  }, [task])
  const active = role ? state.assigned[role] : null
  const title = state.done ? 'Ready for departure' : panel.type === 'restart' ? 'Restart morning?'
    : role ? staff[role].name : 'Flight prep'
  const close = () => setPanel(null)
  function assign(person: Role, job: Job) {
    giveOrder(shift, person, job)
    close()
  }
  const difference = Math.floor(state.elapsed / 60) - departure / 60
  const late = difference > 0
  const minutes = Math.abs(difference)
  const restart = () => {
    shift.restart(matchMedia('(prefers-reduced-motion: reduce)').matches)
    close()
  }
  return (
    <section className={styles.panel} aria-label={title}>
      <header>
        <div>
          <small>{role ? (active ? 'ON DUTY' : 'QUALIFIED JOBS') : 'AF001 · 6 PASSENGERS'}</small>
          <h2>{title}</h2>
        </div>
        <button aria-label="Close panel" className={styles.close} onClick={close}>×</button>
      </header>
      {state.done ? <div className={styles.result} role="status">
        <strong>{clockText(state.elapsed)} · {minutes ? minutes + ' min ' + (late ? 'late' : 'early') : 'On time'}</strong>
        <p>All six passengers are on board. The Caravan is ready for Medellín.</p>
        <p>{late ? 'Try running jobs in parallel to make the 08:00 departure.' : 'First shift complete. Even the luggage made it.'}</p>
        <button className={styles.primary} onClick={restart}>Play again</button>
      </div> : panel.type === 'restart' ? <div className={styles.result}>
        <p>Reset all five jobs and return to 06:00?</p>
        <button className={styles.primary} onClick={restart}>Restart shift</button>
        <button className={styles.link} onClick={() => setPanel({ type: 'flight' })}>Keep playing</button>
      </div> : <>
        <div className={styles.rows}>
          {list.map(job => {
            const { status, remaining, owner, queuedBy } = state.work[job]
            const complete = status === 'done'
            const current = active === job
            const queued = role && queuedBy === role
            const opened = task === job
            const action = role && (active || queuedBy || locked(job, state.work))
              ? orderLabel(state, role, job) : null
            return <div key={job} ref={opened ? expanded : null}>
              <button className={styles.row} disabled={complete}
                aria-expanded={!role && !complete ? opened : undefined}
                data-state={complete ? 'complete' : current ? 'current' : queued ? 'queued' : ''}
                onClick={() => {
                  if (!role) setPanel(opened ? { type: 'flight' } : { type: 'task', job })
                  else if (current || queued) giveOrder(shift, role, job)
                  else assign(role, job)
                }}>
                <Glyph icon={complete ? 'done' : job} />
                <span>{tasks[job].name}<small>{detail(state, job, role)}</small></span>
                {!complete && <b>{action ?? Math.ceil(remaining / 60) + ' min'}</b>}
                {!role && !complete && <span className={styles.disclosure} aria-hidden="true">{opened ? '−' : '+'}</span>}
              </button>
              {opened && <section className={styles.choices} aria-label={tasks[job].name}>
                {tasks[job].crew.map(person => {
                  const here = person === owner || person === queuedBy
                  return <button key={person} className={styles.row} data-here={here}
                    aria-label={here ? orderLabel(state, person, job) + ' ' + staff[person].name : undefined}
                    onClick={() => {
                      if (!here) return assign(person, job)
                      giveOrder(shift, person, job)
                      setPanel({ type: 'flight' })
                    }}>
                    <img className={styles.face} data-role={person} src={portraits[person]} alt="" />
                    <span>{staff[person].name}
                      <small>{here ? owner ? 'On duty' : 'Queued' : orderDetail(state, person, job)}</small>
                    </span>
                    <b>{orderLabel(state, person, job)}</b>
                  </button>
                })}
              </section>}
            </div>
          })}
        </div>
        {role ? <button className={styles.link} onClick={openPlan}>
          Compare everyone in Crew plan
        </button>
          : <button className={styles.link} onClick={() => setPanel({ type: 'restart' })}>Restart morning</button>}
      </>}
    </section>
  )
}
