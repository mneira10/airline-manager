import { clockText, departure, type Shift, type Snapshot } from '../simulation/shift'
import styles from './Airfield.module.css'

export function ShiftResult({ shift, state, close, onRestart }: {
  shift: Shift
  state: Snapshot
  close: () => void
  onRestart: () => void
}) {
  const title = state.done ? 'Ready for departure' : 'Restart morning?'
  const difference = Math.floor(state.elapsed / 60) - departure / 60
  const late = difference > 0
  const minutes = Math.abs(difference)
  const restart = () => {
    shift.restart(matchMedia('(prefers-reduced-motion: reduce)').matches)
    onRestart()
  }
  return (
    <section className={styles.panel} aria-label={title}>
      <header>
        <div>
          <small>AF001 · 6 PASSENGERS</small>
          <h2>{title}</h2>
        </div>
        <button aria-label="Close panel" className={styles.close} onClick={close}>×</button>
      </header>
      {state.done ? <div className={styles.result} role="status">
        <strong>{clockText(state.elapsed)} · {minutes ? minutes + ' min ' + (late ? 'late' : 'early') : 'On time'}</strong>
        <p>All six passengers are on board. The Caravan is ready for Medellín.</p>
        <p>{late ? 'Try running jobs in parallel to make the 08:00 departure.' : 'First shift complete. Even the luggage made it.'}</p>
        <button className={styles.primary} onClick={restart}>Play again</button>
      </div> : <div className={styles.result}>
        <p>Reset all five jobs and return to 06:00?</p>
        <button className={styles.primary} onClick={restart}>Restart shift</button>
        <button className={styles.link} onClick={close}>Keep playing</button>
      </div>}
    </section>
  )
}
