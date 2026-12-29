export type Point = { x: number; y: number }

const speed = 1.5 // world units per game second
const walkway = 465

// Clear approaches to the front walkway, measured at the crew member's feet.
const lanes = [
  [190, 276], // check-in and boarding, left of the propeller cone
  [425, 460], // between the nose wheel and fuel bowser
  [580, 654], // fuel and baggage, left of the cart
  [765, 774], // between the cart and the wingtip cones
] as const

function approach(point: Point) {
  return lanes.find(([left, right]) => point.x >= left && point.x <= right)
}

// An interrupted walk can restart anywhere in a lane or on the front walkway.
export function walkable(point: Point) {
  if (point.y === walkway) return point.x >= lanes[0][0] && point.x <= lanes[lanes.length - 1][1]
  return point.y >= 0 && point.y < walkway && !!approach(point)
}

// Enter the walkway on the side closest to the destination. A reassigned
// walker already on it can simply turn around, even between two approaches.
function entrance(point: Point, toward: Point) {
  if (point.y === walkway) return point
  const [left, right] = approach(point) ?? [point.x, point.x]
  return { x: Math.max(left, Math.min(right, toward.x)), y: walkway }
}

export function route(from: Point, to: Point) {
  const origin = approach(from)
  const points = origin && origin === approach(to)
    ? [from, to]
    : [from, entrance(from, to), entrance(to, from), to]

  let duration = 0
  const legs = points.slice(1).map((point, i) => {
    const { x, y } = points[i]
    const dx = point.x - x
    const dy = point.y - y
    const start = duration
    duration += Math.hypot(dx, dy) / speed
    return { x, y, dx, dy, start, end: duration }
  })

  function at(elapsed: number): Point {
    if (elapsed <= 0) return from
    if (elapsed >= duration) return to
    const leg = legs.find(({ end }) => elapsed < end)!
    const t = (elapsed - leg.start) / (leg.end - leg.start)
    return { x: leg.x + t * leg.dx, y: leg.y + t * leg.dy }
  }

  return { duration, at }
}
