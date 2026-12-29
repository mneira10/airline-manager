import { useEffect, useRef, useState } from 'react'
import { mountAirfield, type Field } from '../world/airfield'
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

export function Airfield() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [field, setField] = useState<Field>()
  const [zoom, setZoom] = useState(1)
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let disposed = false
    let scene: Field | undefined
    mountAirfield(canvas.current!, setZoom).then(result => {
      if (disposed) return result.destroy()
      scene = result
      setField(result)
    }).catch(error => {
      console.error('Could not open the airfield', error)
      if (!disposed) setFailed(true)
    })
    return () => {
      disposed = true
      scene?.destroy()
    }
  }, [])

  useEffect(() => {
    field?.pause(paused)
  }, [field, paused])

  return (
    <main className={styles.airfield}>
      <canvas ref={canvas} aria-label="El Edén Airport. Drag or use arrow keys to pan, scroll or use plus and minus to zoom, press 0 to reset." />
      <header className={styles.location}>
        <Sunrise />
        <div>
          <h1>El Edén <span>AXM</span></h1>
          <p>Armenia, Colombia</p>
        </div>
      </header>
      {!field && <div className={styles.message} role="status">
        {failed ? <>Unable to load the airfield. <a href="/play">Try again</a></> : 'Arriving in Armenia…'}
      </div>}
      {field && <div className={styles.controls} role="group" aria-label="Airfield controls">
        <Tool name={paused ? 'Resume animation' : 'Pause animation'} icon={paused ? 'play' : 'pause'} action={() => setPaused(!paused)} />
        <div className={styles.camera}>
          <Tool name="Zoom out" icon="zoomOut" action={() => field.camera.zoomBy(0.8)} disabled={zoom <= 1} />
          <Tool name="Reset view" icon="reset" action={field.camera.reset} />
          <Tool name="Zoom in" icon="zoomIn" action={() => field.camera.zoomBy(1.25)} disabled={zoom >= 3} />
        </div>
      </div>}
    </main>
  )
}
