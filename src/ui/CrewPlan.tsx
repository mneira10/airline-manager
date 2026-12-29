import { useRef } from 'react'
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
  const board = useRef<HTMLTableElement>(null)
  const { work, assigned, queues, elapsed } = state
  const open = jobs.filter(job => !work[job].owner && !work[job].queuedBy && work[job].status !== 'done')
  const forecast = shift.forecast()
  const ready = forecast.boarding?.end
  const halfHour = 30 * 60
  const start = Math.max(0, Math.floor(elapsed / halfHour) - 2) * halfHour
  const finish = Math.max(start + departure, ...Object.values(forecast).map(slot => slot.end))
  const interval = Math.ceil((finish - start) / (4 * halfHour)) * halfHour
  const scaled = (seconds: number) => seconds / (4 * interval) * 100 + '%'

  function showAssignment(job: Job) {
    const cell = board.current?.querySelector<HTMLButtonElement>(
      '[data-job="' + job + '"] [aria-pressed="true"]',
    )
    cell?.focus({ preventScroll: true })
    cell?.scrollIntoView({ block: 'nearest' })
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

        <div className={styles.body}>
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
                    {!plan.length && <small className={styles.skills}>
                      <b>Skills</b> {jobs.filter(job => tasks[job].crew.includes(role)).map(job => shortNames[job]).join(' · ')}
                    </small>}
                    {plan.map((job, i) => {
                      const slot = forecast[job]
                      const timing = !slot ? 'After prep' : job === current
                        ? 'Until ' + clockText(slot.end) : clockText(slot.start) + '–' + clockText(slot.end)
                      const earlier = i > 0 && !locked(job, work)
                      return <div key={job} className={styles.step} data-job={job}>
                        {i > 0 && <span aria-hidden="true">→</span>}
                        <button className={styles.job} onClick={() => showAssignment(job)}
                          title={'Show ' + shortNames[job] + ' assignment'}
                          aria-label={tasks[job].name + (job === current ? ', now, ' : ', queued, ') + timing}>
                          {slot && <span className={styles.bar} style={{
                            left: scaled(slot.start - start), width: scaled(slot.end - slot.start),
                          }} />}
                          <span><i />{shortNames[job]}<small>{timing}</small></span>
                        </button>
                        {earlier && <button className={styles.earlier}
                          title={'Move ' + shortNames[job] + ' earlier'}
                          aria-label={'Move ' + shortNames[job] + ' earlier for ' + staff[role].name}
                          onClick={() => shift.moveEarlier(job)}>↑<span> Earlier</span></button>}
                      </div>
                    })}
                  </div>
                </div>
              </div>
            })}
          </div>

          <div className={styles.board}>
            <table ref={board} aria-label="Crew assignments">
              <thead>
                <tr>
                  <th scope="col">Jobs</th>
                  {roles.map(role => <th key={role} scope="col">
                    <span className={styles.role}>
                      <img src={portraits[role]} alt="" className={ui.face} data-role={role} />
                      {staff[role].name}
                    </span>
                  </th>)}
                </tr>
              </thead>
              <tbody>
                {jobs.map(job => {
                  const { owner, queuedBy, status, remaining } = work[job]
                  const done = status === 'done'
                  return <tr key={job} data-job={job} data-complete={done}>
                    <th scope="row">
                      <span className={styles.task}>
                        <Glyph icon={done ? 'done' : job} />
                        <span>{shortNames[job]}</span>
                        <small>{done ? 'Done' : Math.ceil(remaining / 60) + ' min'}</small>
                      </span>
                    </th>
                    {roles.map(role => {
                      if (!tasks[job].crew.includes(role)) {
                        return <td key={role} className={styles.unavailable} aria-label="Not qualified">—</td>
                      }
                      if (done) return <td key={role} className={styles.finished}>Done</td>
                      const here = role === owner || role === queuedBy
                      const action = orderLabel(state, role, job)
                      const label = action + ' · ' + shortNames[job] + ' · ' + staff[role].name
                      const hint = here ? label : label + ' · ' + orderDetail(state, role, job)
                      return <td key={role}>
                        <button aria-pressed={here}
                          data-state={role === owner ? 'current' : role === queuedBy ? 'queued' : ''}
                          aria-label={label} title={hint} onClick={() => giveOrder(shift, role, job)}>
                          {here ? <>{owner ? 'Now' : 'Queued'} <span aria-hidden="true">×</span></> : action}
                        </button>
                      </td>
                    })}
                  </tr>
                })}
              </tbody>
            </table>
            <div className={styles.key}>
              <small>— Not qualified</small>
              {locked('boarding', work) && <small>Boarding waits for prep</small>}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
