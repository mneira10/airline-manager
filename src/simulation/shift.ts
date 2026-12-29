import { route, type Point } from './routes'

export const roles = ['founder', 'pilot', 'ramp'] as const
export type Role = typeof roles[number]
export const jobs = ['checkIn', 'inspection', 'baggage', 'fuel', 'boarding'] as const
export type Job = typeof jobs[number]
export type Speed = 1 | 3 | 8

export const staff = {
  founder: { name: 'Founder', x: 232, y: 313, dx: 28, dy: 0 },
  pilot: { name: 'Pilot', x: 455, y: 440, dx: -30, dy: 0 },
  ramp: { name: 'Ground crew', x: 772, y: 366, dx: 0, dy: 22 },
}

type Task = {
  name: string
  minutes: number
  station: Point
  crew: Role[]
  requirement: string
}

export const tasks: Record<Job, Task> = {
  checkIn: {
    name: 'Check in passengers', minutes: 32, station: { x: 207, y: 292 },
    crew: ['founder'], requirement: 'Founder only',
  },
  inspection: {
    name: 'Preflight check', minutes: 40, station: { x: 444, y: 425 },
    crew: ['pilot'], requirement: 'Pilot only',
  },
  baggage: {
    name: 'Load baggage', minutes: 30, station: { x: 652, y: 419 },
    crew: ['ramp', 'founder'], requirement: 'Ground crew or founder',
  },
  fuel: {
    name: 'Refuel aircraft', minutes: 27, station: { x: 589, y: 434 },
    crew: ['ramp', 'founder'], requirement: 'Ground crew or founder',
  },
  boarding: {
    name: 'Board passengers', minutes: 18, station: { x: 267, y: 347 },
    crew: ['founder', 'pilot'], requirement: 'Founder or pilot',
  },
}

export const departure = 120 * 60 // seconds since the start of the shift at 06:00
export function clockText(elapsed: number) {
  const minutes = 360 + Math.floor(elapsed / 60)
  return [Math.floor(minutes / 60) % 24, minutes % 60].map(v => String(v).padStart(2, '0')).join(':')
}

type Walk = { path: ReturnType<typeof route>; start: number }
type Worker = {
  job: Job | null
  walk: Walk | null
  idleSince: number
}
type Work = {
  owner: Role | null
  progress: number
  remaining: number
  status: 'waiting' | 'walking' | 'working' | 'done'
}
export type Snapshot = {
  elapsed: number
  speed: Speed
  paused: boolean
  done: boolean
  work: Record<Job, Work>
  assigned: Record<Role, Job | null>
}

export function locked(job: Job, work: Snapshot['work']) {
  return job === 'boarding' && jobs.some(id => id !== job && work[id].status !== 'done')
}

function freshCrew(): Record<Role, Worker> {
  const available = () => ({ job: null, walk: null, idleSince: 0 })
  return { founder: available(), pilot: available(), ramp: available() }
}

// Free staff take a short stroll by their own station. Each route starts
// exactly where the character is when the player gives an order.
function idle(role: Role, elapsed: number) {
  const { x, y, dx, dy } = staff[role]
  const t = (elapsed + { pilot: 0, founder: 34, ramp: 68 }[role]) % 360
  const offset = t <= 75 ? 0 : t < 105 ? (t - 75) / 30 : t <= 255 ? 1 : t < 285 ? (285 - t) / 30 : 0
  return {
    x: x + dx * offset, y: y + dy * offset,
    moving: (t > 75 && t < 105) || (t > 255 && t < 285),
    left: (role !== 'founder') !== (t >= 105 && t < 285),
  }
}

// All times, including walking, use simulation seconds. No browser timers or
// renderer objects belong here. The UI subscribes only to meaningful changes.
export class Shift {
  private workers = freshCrew()
  private remaining = this.freshWork()
  private elapsed = 0
  private speed: Speed = 1
  private paused: boolean
  private done = false
  private listeners = new Set<() => void>()
  private snapshot: Snapshot

  constructor(paused = false) {
    this.paused = paused
    this.snapshot = this.read()
  }

  private freshWork() {
    return Object.fromEntries(jobs.map(job => [job, tasks[job].minutes * 60])) as Record<Job, number>
  }

  getSnapshot = () => this.snapshot
  subscribe = (callback: () => void) => {
    this.listeners.add(callback)
    return () => { this.listeners.delete(callback) }
  }

  private read(): Snapshot {
    const work = {} as Snapshot['work']
    const assigned = {} as Snapshot['assigned']
    for (const role of roles) assigned[role] = this.workers[role].job
    for (const job of jobs) {
      const owner = roles.find(role => assigned[role] === job) ?? null
      const remaining = this.remaining[job]
      const status = remaining === 0 ? 'done' : !owner ? 'waiting'
        : this.workers[owner].walk ? 'walking' : 'working'
      work[job] = { owner, progress: this.progress(job), remaining, status }
    }
    return { elapsed: this.elapsed, speed: this.speed, paused: this.paused, done: this.done, assigned, work }
  }

  private publish() {
    this.snapshot = this.read()
    this.listeners.forEach(notify => notify())
  }

  progress(job: Job) {
    return 1 - this.remaining[job] / (tasks[job].minutes * 60)
  }

  pose(role: Role) {
    const { walk, job, idleSince } = this.workers[role]
    if (walk) {
      const t = this.elapsed - walk.start
      const here = walk.path.at(t)
      return { ...here, moving: !this.paused, left: walk.path.at(t + 1).x <= here.x }
    }
    if (!job) {
      const pose = idle(role, this.elapsed - idleSince)
      return { ...pose, moving: !this.paused && pose.moving }
    }
    return { ...tasks[job].station, moving: false, left: job !== 'baggage' }
  }

  private send(role: Role, job: Job | null, start: number, from: Point) {
    const path = route(from, job ? tasks[job].station : staff[role])
    this.workers[role] = {
      job,
      walk: path.duration > 0 ? { path, start } : null,
      idleSince: start + path.duration,
    }
  }

  assign(role: Role, job: Job) {
    if (this.done || !tasks[job].crew.includes(role) || !this.remaining[job]
      || locked(job, this.snapshot.work) || this.workers[role].job === job) return false
    const owner = this.snapshot.work[job].owner
    if (owner) this.send(owner, null, this.elapsed, this.pose(owner))
    this.send(role, job, this.elapsed, this.pose(role))
    this.publish()
    return true
  }

  release(role: Role) {
    if (!this.workers[role].job) return
    this.send(role, null, this.elapsed, this.pose(role))
    this.publish()
  }

  setPaused(paused: boolean) {
    if (this.done || this.paused === paused) return
    this.paused = paused
    this.publish()
  }

  setSpeed(speed: Speed) {
    if (this.done) return
    this.speed = speed
    this.publish()
  }

  restart(paused = false) {
    this.workers = freshCrew()
    this.remaining = this.freshWork()
    this.elapsed = 0
    this.speed = 1
    this.done = false
    this.paused = paused
    this.publish()
  }

  advance(realSeconds: number) {
    if (this.paused || realSeconds <= 0 || !Number.isFinite(realSeconds)) return
    let end = this.elapsed + realSeconds * 30 * this.speed
    // Fractional frames can land a few ULPs before a whole clock second.
    if (Math.abs(end - Math.round(end)) < 1e-8) end = Math.round(end)
    const boarder = this.snapshot.work.boarding.owner
    // Boarding is the last job. Stop exactly when it finishes, even at 8×.
    if (boarder) {
      const walk = this.workers[boarder].walk
      const start = walk ? walk.start + walk.path.duration : this.elapsed
      end = Math.min(end, start + this.remaining.boarding)
    }
    let changed = Math.floor(this.elapsed / 60) !== Math.floor(end / 60)
    for (const role of roles) {
      const worker = this.workers[role]
      let start = this.elapsed
      if (worker.walk) {
        start = worker.walk.start + worker.walk.path.duration
        if (start > end) continue
        worker.walk = null
        changed = true
      }
      const job = worker.job
      if (!job) continue
      const finish = start + this.remaining[job]
      this.remaining[job] = Math.max(0, finish - end)
      if (finish <= end) {
        this.send(role, null, finish, tasks[job].station)
        const returning = this.workers[role].walk
        if (returning && finish + returning.path.duration <= end) this.workers[role].walk = null
        changed = true
        if (job === 'boarding') this.done = this.paused = true
      }
    }
    this.elapsed = end
    if (changed) this.publish()
  }
}
