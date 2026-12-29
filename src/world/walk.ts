export type Stop = [x: number, y: number, waitSeconds: number]

// Short ambient walks for the art review. Assigned jobs will supply destinations
// when the simulation owns the clock. Use distance so stride stays consistent.
export function walk(stops: Stop[], speed: number) {
  let period = 0
  const legs = stops.map(([x, y, wait], index) => {
    const [tx, ty] = stops[(index + 1) % stops.length]
    const duration = Math.hypot(tx - x, ty - y) / speed
    const start = period + wait
    period = start + duration
    return { x, y, dx: tx - x, dy: ty - y, start, end: period, duration }
  })
  return (time: number) => {
    const t = time % period
    const leg = legs.find(l => t < l.end)!
    const fraction = Math.max(0, (t - leg.start) / leg.duration)
    return {
      x: leg.x + leg.dx * fraction,
      y: leg.y + leg.dy * fraction,
      moving: t > leg.start,
      facing: leg.dx < 0 ? -1 as const : 1 as const,
    }
  }
}
