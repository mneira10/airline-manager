import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { clockText, departure, jobs, roles, staff, type Job, type Role } from '../simulation/shift'
import { airframes, cities, signed, tails } from '../data/network'
import type { Company } from '../persistence/company'
import type { Airline, Operations } from '../simulation/airline'
import { flightStatus } from '../simulation/network'
import { NetworkDesk, type Tab } from './NetworkDesk'
import { duty, Glyph } from './Job'
import { ShiftResult } from './ShiftResult'
import { CrewPlan } from './CrewPlan'
import type { Field } from '../world/airfield'
import styles from './Airfield.module.css'

function Sunrise() {
  return (
    <svg viewBox="0 0 28 24" width="56" height="48" aria-hidden="true" shapeRendering="crispEdges">
      <path fill="#ffb54e" d="M0 0h28v24H0z"/>
      <path fill="#ffdb73" d="M0 6h28v12H0z"/>
      <path fill="#fff1b3" d="M0 11h28v7H0z"/>
      <path fill="#fffce3" d="M11 4h6v1h2v2h1v6H8V7h1V5h2zM1 8h4V7h2v2H1zm22-5h4v1h-4z"/>
      <path fill="#58ad92" d="M0 14h2v-2h2v-2h3v2h2v2h2v1h6v-2h2v-2h2V9h3v2h2v2h2v9H0z"/>
      <path fill="#267275" d="M0 15h3v2h5v-2h2v-2h2v-2h3v2h2v2h2v2h5v-2h4v9H0z"/>
      <path fill="#12343e" d="M0 17h3v2h5v1h12v-2h4v-1h4v7H0z"/>
      <path fill="#f3d98a" d="M13 19h2v1h-2zm-1 2h4v1h-4zm-1 2h6v1h-6z"/>
    </svg>
  )
}

const icons = {
  zoomIn: 'M7 2h2v5h5v2H9v5H7V9H2V7h5z',
  zoomOut: 'M2 7h12v2H2z',
  reset: 'M1 1h5v2H3v3H1zm9 0h5v5h-2V3h-3zM1 10h2v3h3v2H1zm12 0h2v5h-5v-2h3zM6 6h4v4H6z',
  pause: 'M3 2h4v12H3zm6 0h4v12H9z',
  play: 'M3 1h2v1h2v2h3v2h3v1h1v2h-1v1h-3v2H7v2H5v1H3z',
}

function Tool({ name, icon, action, disabled }: {
  name: string
  icon: keyof typeof icons
  action: () => void
  disabled?: boolean
}) {
  return (
    <button type="button" aria-label={name} title={name} onClick={action} disabled={disabled}>
      <svg width="22" height="22" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <path d={icons[icon]} />
      </svg>
    </button>
  )
}

function TimeControls({ airline, day }: { airline: Airline; day: Operations }) {
  const { paused, speed, ready, finished } = day
  return <div className={styles.speed}>
    <Tool name={paused ? 'Resume simulation' : 'Pause simulation'} icon={paused ? 'play' : 'pause'}
      action={() => airline.setPaused(!paused)} disabled={ready || finished} />
    {([1, 3, 8] as const).map(value =>
      <button type="button" key={value} aria-pressed={value === speed} disabled={ready || finished}
        onClick={() => airline.setSpeed(value)}>{value}×</button>)}
  </div>
}

type Panel =
  | { type: 'desk'; tab: Tab }
  | { type: 'plan' | 'restart'; role?: Role; job?: Job }
  | { type: 'result' }
  | null

export function Airfield({ company }: { company: Company }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [field, setField] = useState<Field>()
  const [zoom, setZoom] = useState(1)
  const { airline } = company
  const { shift } = airline
  const day = useSyncExternalStore(airline.subscribe, airline.getSnapshot)
  const state = shift.getSnapshot()
  const [warning, setWarning] = useState(company.warning)
  const destination = cities[day.first.destination].name
  const [panel, setPanel] = useState<Panel>(null)
  const [failed, setFailed] = useState(false)
  const planning = panel?.type === 'plan'
  const selected = planning ? panel.role ?? null : null
  const showFlight = planning || panel?.type === 'result'
  const queued = roles.reduce((count, role) => count + state.queues[role].length, 0)
  const { paused, elapsed, operating, ready, finished } = day
  const { done } = state
  const desk = (tab: Tab) => setPanel({ type: 'desk', tab })
  const controls = <TimeControls airline={airline} day={day} />
  const completed = jobs.filter(job => state.work[job].status === 'done').length
  const working = jobs.some(job => state.work[job].owner)
  const flight = done ? 'Dispatch'
    : state.work.boarding.owner ? 'Boarding'
    : completed === 4 ? 'Board now'
    : elapsed >= departure ? 'Delayed'
    : working ? 'In progress' : 'Assign crew'

  function focusRole(role: Role) {
    setPanel({ type: 'plan', role: selected === role ? undefined : role })
  }
  function closePanel() {
    setPanel(current => current?.type === 'restart' ? { ...current, type: 'plan' } : null)
  }

  useEffect(() => {
    let disposed = false
    let scene: Field | undefined
    async function load() {
      const { mountAirfield } = await import('../world/airfield')
      if (disposed) return
      const result = await mountAirfield(canvas.current!, shift, setZoom, target => {
        if (!target) setPanel(null)
        else if (airline.getSnapshot().operating) desk('Schedule')
        else if (shift.getSnapshot().done) setPanel({ type: 'result' })
        else if (target === 'aircraft') setPanel({ type: 'plan' })
        else if (typeof target === 'object') setPanel({ type: 'plan', job: target.job })
        else setPanel({ type: 'plan', role: target })
      }, airline)
      if (disposed) return result.destroy()
      scene = result
      setField(result)
    }
    load().catch(error => {
      console.error('Could not open the airfield', error)
      if (!disposed) setFailed(true)
    })
    return () => {
      disposed = true
      scene?.destroy()
    }
  }, [shift, airline])

  useEffect(() => {
    field?.select(selected)
  }, [field, selected])

  useEffect(() => company.watch(setWarning), [company])

  useEffect(() => {
    if (ready) setPanel(previous => previous?.type === 'desk' ? previous : { type: 'result' })
    if (finished) setPanel(previous => previous?.type === 'desk' ? previous : { type: 'desk', tab: 'Accounts' })
  }, [ready, finished])

  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (e.key === 'Escape') closePanel()
      if (e.code === 'Space' && !e.repeat && !(e.target instanceof HTMLElement && e.target.closest('button, input, select'))) {
        e.preventDefault()
        airline.setPaused(!airline.getSnapshot().paused)
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [airline])

  return (
    <main className={styles.airfield}>
      <canvas ref={canvas} aria-label="El Edén Airport. Select crew, the aircraft or equipment to open Crew plan. Drag or use arrow keys to pan, scroll or use plus and minus to zoom, press 0 to reset." />
      {!field && <div className={styles.message} role="status">
        {failed ? <>Unable to load the airfield. <a href="/play">Try again</a></> : 'Arriving in Armenia…'}
      </div>}
      {field && <>
        <section className={styles.clock} aria-label="Simulation time" title="El Edén · Armenia, Colombia">
          <header>
            <Sunrise />
            <div>
              <time>{clockText(elapsed)}</time>
              <h1>{finished ? 'HOME' : ready ? 'READY' : paused ? 'PAUSED' : 'DAY ' + day.day + ' · AXM'}</h1>
            </div>
          </header>
          {controls}
        </section>

        <div className={styles.tickets}>
          {operating ? <button className={styles.flight} onClick={() => desk(finished ? 'Accounts' : 'Schedule')}>
            <span className={styles.route}><Glyph icon="boarding" />{finished ? 'Day report' : 'Schedule'} <b>{day.ledger.completed}/{day.trips.length}</b></span>
            <span className={styles.departure}>{finished ? 'Day profit' : 'Forecast'} · {signed(day.ledger.projected)}</span>
          </button> : <button type="button" className={styles.flight} aria-expanded={showFlight}
            aria-label={'AF001 to ' + destination + ' at 08:00 · ' + completed + ' of 5 complete'}
            title={ready ? 'Dispatch AF001' : 'Crew plan for AF001'}
            onClick={() => setPanel(showFlight ? null : ready ? { type: 'result' } : { type: 'plan' })}>
            <span className={styles.route}><Glyph icon="boarding" />{destination} <b>08:00</b></span>
            <span className={styles.departure} data-late={elapsed >= departure && !done}>
              <span>{flight}</span>
              <span className={styles.blocks}>{jobs.map((job, index) => <i key={job} data-done={index < completed} />)}</span>
              {completed}/5
            </span>
          </button>}
          <button className={styles.network} onClick={() => desk('Routes')}>
            <svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path fillRule="evenodd" d="M0 3l5-2 6 2 5-2v12l-5 2-6-2-5 2zm2 1v8l2-1V3zm5 0v8l3 1V5zm5 1v8l2-1V4z" />
            </svg>
            Routes &amp; fleet
          </button>
          {warning && <button className={styles.warning} onClick={() => desk('Accounts')}>{warning}</button>}
        </div>

        {!done && <button className={styles.planToggle} aria-label="Crew plan" aria-expanded={planning}
          title={queued ? queued + (queued === 1 ? ' job queued' : ' jobs queued') : 'Plan work for the whole crew'}
          onClick={() => setPanel(planning ? null : { type: 'plan' })}>
          <svg width="21" height="21" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d="M1 2h3v3H1zm5 0h9v3H6zM1 7h3v3H1zm5 0h6v3H6zM1 12h3v3H1zm5 0h8v3H6z" />
          </svg>
          Crew plan{queued > 0 && <b>{queued}</b>}
        </button>}

        {operating && !finished && <button className={styles.planToggle} onClick={() => airline.nextEvent()}>
          Next event ▸
        </button>}
        {operating ? <div className={styles.roster} role="group" aria-label="Fleet">
          {tails.map(tail => {
            const flights = day.trips.filter(t => t.tail === tail)
            if (!flights.length) return null
            const current = flights.find(t => t.free > elapsed) ?? flights[flights.length - 1]
            return <button key={tail} onClick={() => desk('Schedule')}>
              <span style={{ color: airframes[tail].color }}>{tail}
                <small>{flightStatus(current, elapsed)}</small>
              </span>
            </button>
          })}
        </div> : <div className={styles.roster} role="group" aria-label="Crew">
          {roles.map(role => {
            const job = state.assigned[role]
            const percent = job && Math.floor(state.work[job].progress * 100)
            return <button key={role} type="button" disabled={done} aria-pressed={selected === role}
              title={staff[role].name + ' in Crew plan'}
              onClick={() => focusRole(role)}>
              <img className={styles.face} data-role={role} alt="" src={field.portraits[role]} />
              <span>{staff[role].name}
                <small data-busy={!!job}>{duty(state, role)}{job && state.work[job].status === 'working' && ' ' + percent + '%'}</small>
              </span>
            </button>
          })}
        </div>}

        <div className={styles.camera} role="group" aria-label="Camera">
          <Tool name="Zoom out" icon="zoomOut" action={() => field.camera.zoomBy(0.8)} disabled={zoom <= 1} />
          <Tool name="Reset view" icon="reset" action={field.camera.reset} />
          <Tool name="Zoom in" icon="zoomIn" action={() => field.camera.zoomBy(1.25)} disabled={zoom >= 3} />
        </div>

        {panel?.type === 'desk' ? <NetworkDesk company={company} warning={warning} day={day} initial={panel.tab}
          controls={controls} close={closePanel} crew={() => setPanel(ready ? { type: 'result' } : { type: 'plan' })} />
          : planning ? <CrewPlan fill={day.day > 1 ? () => airline.fillCrewPlan() : undefined} destination={destination} portraits={field.portraits} state={state} shift={shift}
          selectedRole={panel.role} selectedJob={panel.job} focusRole={focusRole}
          restart={() => setPanel({ ...panel, type: 'restart' })} close={closePanel} />
          : panel && <ShiftResult airline={airline} day={day} close={closePanel} dismiss={() => setPanel(null)} />}
      </>}
    </main>
  )
}
