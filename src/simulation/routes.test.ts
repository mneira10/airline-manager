import { describe, expect, it } from 'vitest'
import { route, type Point } from './routes'
import { jobs, roles, staff, tasks } from './shift'

const { checkIn, boarding, inspection, fuel } = tasks
const stations = jobs.map(job => tasks[job].station)
const starts = roles.flatMap(role => {
  const { x, y, dx, dy } = staff[role]
  return [{ x, y }, { x: x + dx, y: y + dy }]
})

function checkPath(from: Point, to: Point) {
  const path = route(from, to)
  expect(path.at(0)).toEqual(from)
  expect(path.at(path.duration)).toEqual(to)
  for (let t = 0; t < path.duration; t++) {
    const { x, y } = path.at(t)
    if ((x >= 290 && x <= 755 && y <= 410) || // plane, propeller and left cone
        (x >= 370 && x <= 412 && y <= 425) || // nose wheel
        (x >= 480 && x <= 556 && y <= 448) || // bowser
        (x >= 675 && x <= 746 && y <= 430) || // cart
        (x >= 788 && y <= 390)) { // wingtip cones
      throw new Error(`Blocked walk from ${from.x},${from.y} to ${to.x},${to.y} at ${x},${y}`)
    }
  }
  return path
}

describe('crew routes', () => {
  it('walks within a clear lane at constant speed, clamped at both ends', () => {
    const path = route(checkIn.station, boarding.station)
    expect(path.duration).toBeCloseTo(Math.hypot(60, 55) / 1.5)
    expect(path.at(-1)).toEqual(checkIn.station)
    expect(path.at(path.duration / 2)).toEqual({ x: 237, y: 319.5 })
    expect(path.at(path.duration + 1)).toEqual(boarding.station)
  })

  it('takes no time to stay at the same station', () => {
    const path = route(fuel.station, fuel.station)
    expect(path.duration).toBe(0)
    expect(path.at(0)).toEqual(fuel.station)
    expect(path.at(30)).toEqual(fuel.station)
  })

  it('accounts for time spent walking around the fuel bowser', () => {
    const path = route(inspection.station, fuel.station)
    const first = Math.hypot(16, 40)
    expect(path.at((first + 60) / 1.5)).toEqual({ x: 520, y: 465 })
    expect(path.duration).toBeCloseTo((first + 120 + Math.hypot(9, 31)) / 1.5)
  })

  it('avoids obstacles on all walks, including mid-route reassignments', () => {
    for (const start of [...starts, ...stations]) {
      for (const goal of stations) {
        const path = checkPath(start, goal)
        for (const fraction of [0.1, 0.5, 0.9]) {
          const position = path.at(path.duration * fraction)
          for (const next of stations) checkPath(position, next)
        }
      }
    }
  })
})
