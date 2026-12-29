import { memo, useEffect, useRef } from 'react'
import { cities, type Code } from '../data/network'
import { chart, paintTerrain } from './mapTerrain'
import styles from './RouteMap.module.css'

type Point = { x: number; y: number }
type Pin = Point & { side: 'left' | 'right' }
type Destination = Pin & { code: Code; control: Point }
type FlightMarker = {
  id: string
  destination: string
  progress: number
  returning: boolean
  color: string
}

const hub: Pin = { x: 123, y: 118, side: 'left' }
const destinations: Destination[] = [
  { code: 'CTG', x: 116, y: 28, side: 'left', control: { x: 162, y: 63 } },
  { code: 'BGA', x: 173, y: 62, side: 'right', control: { x: 152, y: 67 } },
  { code: 'EOH', x: 129, y: 79, side: 'left', control: { x: 118, y: 96 } },
  { code: 'BOG', x: 162, y: 107, side: 'right', control: { x: 143, y: 100 } },
  { code: 'CLO', x: 99, y: 148, side: 'left', control: { x: 117, y: 136 } },
  { code: 'PSO', x: 76, y: 177, side: 'right', control: { x: 126, y: 162 } },
]

const Terrain = memo(function Terrain() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => { paintTerrain(canvas.current!) }, [])
  return <canvas ref={canvas} width={chart.width} height={chart.height} aria-hidden="true" />
})

function routePath({ x, y, control }: Destination) {
  return `M${hub.x} ${hub.y} Q${control.x} ${control.y} ${x} ${y}`
}

// Evaluate the same quadratic as the drawn route. Direction follows the
// tangent, with the sign inverted on the homebound leg.
function Aircraft({ flight, to }: { flight: FlightMarker; to: Destination }) {
  const t = Math.max(0, Math.min(1, flight.returning ? 1 - flight.progress : flight.progress))
  const a = 1 - t
  const c = to.control
  const x = a * a * hub.x + 2 * a * t * c.x + t * t * to.x
  const y = a * a * hub.y + 2 * a * t * c.y + t * t * to.y
  const angle = Math.atan2(a * (c.y - hub.y) + t * (to.y - c.y), a * (c.x - hub.x) + t * (to.x - c.x))
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle * 180 / Math.PI + (flight.returning ? 180 : 0)})`}>
      <title>{flight.id} · {flight.returning ? to.code + ' → AXM' : 'AXM → ' + to.code}</title>
      <path fill="#fff9df" stroke="#102734" strokeWidth="1.3" strokeLinejoin="round"
        d="M8 0L6 1.5H3L0 8H-2L-1 1.5H-5L-6 4H-8L-7 0L-8 -4H-6L-5 -1.5H-1L-2 -8H0L3 -1.5H6Z" />
      <path fill={flight.color} d="M-6 -1H4V1H-6ZM-1 -7H0L1 -5H-1ZM-1 7H0L1 5H-1Z" />
    </g>
  )
}

export function RouteMap({ selected, onSelect, flights }: {
  selected: string
  onSelect: (code: Code) => void
  flights: readonly FlightMarker[]
}) {
  const active = destinations.find(city => city.code === selected)
  // Separate simultaneous services on the same corridor by bending the
  // curves sideways. Both the colored lines and the aircraft use these paths.
  const flying = destinations.flatMap(city => {
    const services = flights.filter(flight => city.code === flight.destination)
    return services.map((flight, index) => {
      const offset = (index - (services.length - 1) / 2) * 24
      const dx = city.x - hub.x, dy = city.y - hub.y
      const scale = offset / Math.hypot(dx, dy)
      const control = { x: city.control.x - dy * scale, y: city.control.y + dx * scale }
      return { flight, to: { ...city, control } }
    })
  })

  function pin(city: Pin | Destination) {
    const code = 'code' in city ? city.code : null
    const name = code ? cities[code].name : 'Armenia'
    const position = { left: city.x / chart.width * 100 + '%', top: city.y / chart.height * 100 + '%' }
    const content = <>
      <span className={styles.dot} aria-hidden="true" />
      <span className={styles.sign}>{name}<span>{code ?? 'AXM'}</span></span>
    </>
    return !code
      ? <div className={styles.pin} data-side={city.side} data-hub style={position}
          aria-label="Home base · Armenia · AXM" role="img">{content}</div>
      : <button key={code} type="button" className={styles.pin} data-side={city.side} style={position}
          aria-pressed={code === selected} aria-label={name + ' · ' + code}
          onClick={() => onSelect(code)}>{content}</button>
  }

  return (
    <div className={styles.map} role="group" aria-label="Routes from Armenia">
      <Terrain />
      <svg className={styles.routes} viewBox={`0 0 ${chart.width} ${chart.height}`} fill="none" aria-hidden="true">
        {active && !flying.some(({ to }) => to.code === selected) && <g>
          <path d={routePath(active)} stroke="#143b43" strokeWidth="3.2" strokeOpacity=".86" />
          <path d={routePath(active)} stroke="#ffda57" strokeWidth="1.9" strokeDasharray="4 2" />
        </g>}
        {flying.map(({ to, flight }) => <g key={flight.id}>
          <path d={routePath(to)} stroke="#163846" strokeWidth="3.4" />
          <path d={routePath(to)} stroke={flight.color} strokeWidth="1.9" />
        </g>)}
      </svg>
      {pin(hub)}
      {destinations.map(pin)}
      <svg className={styles.aircraft} viewBox={`0 0 ${chart.width} ${chart.height}`} aria-hidden="true">
        {flying.map(({ to, flight }) => <Aircraft key={flight.id} flight={flight} to={to} />)}
      </svg>
      <svg className={styles.compass} viewBox="0 0 24 32" fill="#183b46" aria-hidden="true">
        <path d="M9 0h2v1h1v2h1v1h1V0h2v7h-2V6h-1V5h-1V4h-1v3H9Z" />
        <path d="M12 9L15 17L24 20L15 23L12 32L9 23L0 20L9 17Z" />
        <path d="M12 11L14 19L21 20H12Z" fill="#ffcb51" />
        <path d="M12 29L10 21L3 20H12Z" fill="#fff4ce" />
      </svg>
    </div>
  )
}
