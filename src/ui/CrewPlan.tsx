import { useEffect, useRef, useState } from 'react'
import {
  clockText, departure, jobs, locked, roles, staff, tasks,
  type Job, type Role, type Shift, type Snapshot,
} from '../simulation/shift'
import { giveOrder, Glyph, orderDetail, orderLabel, shortNames } from './FlightPanel'
import ui from './Airfield.module.css'
import styles from './CrewPlan.module.css'

export function CrewPlan({ shift, state, portraits, close }: {
  shift: Shift
  state: Snapshot
  portraits: Record<Role, string>
  close: () => void
}) {
  const editor = useRef<HTMLDivElement>(null)
  const [selected, select] = useState<Job | null>(null)
  const { work, assigned, queues, elapsed } = state
  const editing = selected && work[selected].status !== 'done' ? selected : null
  const open = jobs.filter(job => !work[job].owner && !work[job].queuedBy && work[job].status !== 'done')
  const forecast = shift.forecast()
  const ready = forecast.boarding?.end
  const halfHour = 30 * 60
  const start = Math.max(0, Math.floor(elapsed / halfHour) - 2) * halfHour
  const finish = Math.max(start + departure, ...Object.values(forecast).map(slot => slot.end))
  const interval = Math.ceil((finish - start) / (4 * halfHour)) * halfHour
  const scaled = (seconds: number) => seconds / (4 * interval) * 100 + '%'

  useEffect(() => {
    if (editing) editor.current?.scrollIntoView({ block: 'nearest' })
  }, [editing])

  function toggle(job: Job) {
    select(editing === job ? null : job)
  }

  return (
    <div className={styles.frame}>
      <section className={styles.plan} aria-label="Crew plan">
        <header>
          <div>
            <small>AF001 · MEDELLÍN 08:00</small>
            <h2>Crew plan</h2>
          </div>
          <div className={styles.estimate} data-late={ready && ready >= departure + 60}>
            {ready ? <>Est. ready <strong>{clockText(ready)}</strong></> : open.length + (open.length === 1 ? ' job open' : ' jobs open')}
          </div>
          <button className={styles.close} aria-label="Close crew plan" onClick={close}>×</button>
        </header>

        <div className={styles.schedule}>
          <div className={styles.scale}>
            <small>CREW</small>
            <div>{[0, 1, 2, 3, 4].map(i =>
              <small key={i}>{clockText(start + i * interval)}</small>)}</div>
          </div>
          {roles.map(role => {
            const current = assigned[role]
            const plan = current ? [current, ...queues[role]] : queues[role]
            const status = current ? work[current].status === 'walking' ? 'Walking' : 'On duty'
              : plan.length ? 'Waiting' : 'Available'
            return <div key={role} role="group" aria-label={staff[role].name + ' plan'} className={styles.lane}>
              <div className={styles.person}>
                <img src={portraits[role]} alt="" className={ui.face} data-role={role} />
                <span>{staff[role].name}<small>{status}</small></span>
              </div>
              <div className={styles.sequence}>
                <div className={styles.track} aria-hidden="true">
                  <i style={{ left: scaled(elapsed - start) }} />
                </div>
                <div className={styles.steps}>
                  {!plan.length && <small>No jobs planned</small>}
                  {plan.map((job, i) => {
                    const slot = forecast[job]
                    const timing = !slot ? 'After prep' : job === current
                      ? 'Until ' + clockText(slot.end) : clockText(slot.start) + '–' + clockText(slot.end)
                    return <button key={job} data-job={job} aria-pressed={editing === job}
                      aria-label={tasks[job].name + (job === current ? ', now, ' : ', queued, ') + timing}
                      onClick={() => toggle(job)}>
                      {slot && <span className={styles.bar} style={{
                        left: scaled(slot.start - start), width: scaled(slot.end - slot.start),
                      }} />}
                      {i > 0 && <span aria-hidden="true">→</span>}
                      <span><i />{shortNames[job]}<small>{timing}</small></span>
                    </button>
                  })}
                </div>
              </div>
            </div>
          })}
        </div>

        {editing ? <div className={styles.editor} ref={editor}>
          <div className={styles.subtitle}>
            <strong>{tasks[editing].name} · {Math.ceil(work[editing].remaining / 60)} min</strong>
            <button onClick={() => select(null)}>Back</button>
          </div>
          {locked(editing, work) && <small>Waits for {jobs.filter(id => id !== editing && work[id].status !== 'done')
            .map(job => shortNames[job]).join(', ')}.</small>}
          <div className={styles.actions}>
            {work[editing].queuedBy && !locked(editing, work) &&
              <button onClick={() => { shift.moveEarlier(editing); select(null) }}>Move earlier</button>}
            {tasks[editing].crew.map(role => {
              const assignedHere = work[editing].owner === role || work[editing].queuedBy === role
              const moving = !assignedHere && work[editing].queuedBy
              return <button key={role} data-remove={assignedHere} onClick={() => {
                giveOrder(shift, role, editing)
                select(null)
              }}>
                {moving ? 'Move to ' : orderLabel(state, role, editing) + ' · '}{staff[role].name}
                {!assignedHere && <small>{orderDetail(state, role, editing)}</small>}
              </button>
            })}
          </div>
        </div> : <div className={styles.editor}>
          {open.length > 0 ? <>
            <div className={styles.subtitle}>Pick a job to assign</div>
            <div className={styles.actions}>
              {open.map(job => <button key={job} data-job={job} aria-label={tasks[job].name} onClick={() => toggle(job)}>
                <Glyph icon={job} />{shortNames[job]}
              </button>)}
            </div>
          </> : <>
            <div className={styles.subtitle}>All jobs assigned</div>
            <small>Select a job to change the plan. Times include walking.</small>
          </>}
        </div>}
      </section>
    </div>
  )
}
