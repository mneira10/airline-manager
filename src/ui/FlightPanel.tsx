import {
  clockText, departure, jobs, locked, roles, staff, tasks,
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

const shortNames: Record<Job, string> = {
  fuel: 'Refueling', inspection: 'Preflight', checkIn: 'Check-in', boarding: 'Boarding', baggage: 'Baggage',
}

export function duty(state: Snapshot, role: Role) {
  const job = state.assigned[role]
  if (!job) return state.done ? 'Ready' : 'Available'
  return state.work[job].status === 'walking' ? 'Walking' : shortNames[job]
}

function detail(state: Snapshot, job: Job, role?: Role) {
  const { status, owner, progress } = state.work[job]
  if (status === 'done') return 'Complete'
  if (locked(job, state.work)) return 'Finish the other four jobs first'
  if (role && !tasks[job].crew.includes(role)) return tasks[job].requirement
  if (owner) {
    if (role && role !== owner) return 'Take over from ' + staff[owner].name.toLowerCase()
    if (status === 'walking') return staff[owner].name + ' on the way'
    const count = Math.floor(progress * 6)
    const label = job === 'checkIn' || job === 'boarding' ? count + '/6 passengers'
      : job === 'baggage' ? Math.floor(progress * 3) + '/3 bags' : Math.floor(progress * 100) + '%'
    return staff[owner].name + ' · ' + label
  }
  if (progress) return 'Resume · ' + Math.floor(progress * 100) + '% done'
  return role ? 'Assign now' : tasks[job].requirement
}

export function FlightPanel({ shift, state, panel, setPanel, portraits }: {
  portraits: Record<Role, string>
  shift: Shift
  state: Snapshot
  panel: NonNullable<Panel>
  setPanel: (panel: Panel) => void
}) {
  const role = panel.type === 'crew' ? panel.role : undefined
  const task = panel.type === 'task' && state.work[panel.job].status !== 'done' ? panel.job : undefined
  const owner = task && state.work[task].owner
  const active = role ? state.assigned[role] : null
  const title = state.done ? 'Ready for departure' : panel.type === 'restart' ? 'Restart morning?'
    : role ? staff[role].name : task ? tasks[task].name : 'Flight prep'
  const close = () => setPanel(null)
  function assign(person: Role, job: Job) {
    if (shift.assign(person, job)) close()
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
          <small>{role ? (active ? 'ON DUTY' : 'ASSIGN A TASK') : 'AF001 · 6 PASSENGERS'}</small>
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
      </div> : task ? <>
        <div className={styles.rows}>
          {roles.map(person => {
            const eligible = tasks[task].crew.includes(person)
            const current = state.assigned[person]
            const busy = current === task
            return <button key={person} className={styles.row} disabled={!eligible || busy}
              onClick={() => assign(person, task)}>
              <img className={styles.face} src={portraits[person]} alt="" />
              <span>{staff[person].name}
                <small>{!eligible ? tasks[task].requirement : busy ? 'Already assigned'
                  : current ? 'Pause ' + tasks[current].name.toLowerCase() : 'Available'}</small>
              </span>
              {eligible && !busy && <b>{owner ? 'Take over' : 'Assign'}</b>}
            </button>
          })}
        </div>
        {owner && <button className={styles.link} onClick={() => {
          shift.release(owner)
          setPanel({ type: 'flight' })
        }}>Unassign {staff[owner].name}</button>}
        <button className={styles.link} onClick={() => setPanel({ type: 'flight' })}>← Flight prep</button>
      </> : <>
        <div className={styles.rows}>
          {jobs.map(job => {
            const { status, remaining } = state.work[job]
            const complete = status === 'done'
            const blocked = locked(job, state.work) || !!role && !tasks[job].crew.includes(role)
            const current = active === job
            return <button key={job} className={styles.row} disabled={blocked || complete}
              data-state={complete ? 'complete' : current ? 'current' : ''}
              onClick={() => {
                if (!role) setPanel({ type: 'task', job })
                else if (current) shift.release(role)
                else assign(role, job)
              }}>
              <Glyph icon={complete ? 'done' : job} />
              <span>{tasks[job].name}<small>{detail(state, job, role)}</small></span>
              {!complete && <b>{current ? 'Unassign' : Math.ceil(remaining / 60) + ' min'}</b>}
            </button>
          })}
        </div>
        {role ? <p className={styles.note}>{active ? 'Switching jobs keeps your progress.' : 'Times exclude walking.'}</p>
          : <button className={styles.link} onClick={() => setPanel({ type: 'restart' })}>Restart morning</button>}
      </>}
    </section>
  )
}
