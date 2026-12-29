import { route, walkable, type Point } from './routes'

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
}

export const tasks: Record<Job, Task> = {
  checkIn: {
    name: 'Check in passengers', minutes: 32, station: { x: 207, y: 292 },
    crew: ['founder'],
  },
  inspection: {
    name: 'Preflight check', minutes: 40, station: { x: 444, y: 425 },
    crew: ['pilot'],
  },
  baggage: {
    name: 'Load baggage', minutes: 30, station: { x: 652, y: 419 },
    crew: ['ramp', 'founder'],
  },
  fuel: {
    name: 'Refuel aircraft', minutes: 27, station: { x: 589, y: 434 },
    crew: ['ramp', 'founder'],
  },
  boarding: {
    name: 'Board passengers', minutes: 18, station: { x: 267, y: 347 },
    crew: ['founder', 'pilot'],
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
  queue: Job[]
  walk: Walk | null
  idleSince: number
}
type Work = {
  owner: Role | null
  queuedBy: Role | null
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
  queues: Record<Role, readonly Job[]>
}

export type Forecast = Partial<Record<Job, { start: number; end: number }>>

type SavedWorker = Omit<Worker, 'walk'> & { walk: { start: number; from: Point } | null }
export type ShiftSave = Pick<Snapshot, 'elapsed' | 'paused' | 'done' | 'speed'> & {
  version: 1
  remaining: Record<Job, number>
  workers: Record<Role, SavedWorker>
}

function valid(condition: unknown): asserts condition {
  if (!condition) throw new Error('Invalid or incompatible shift save')
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function within(value: unknown, max: number): value is number {
  return typeof value === 'number' && value >= 0 && value <= max
}

export function locked(job: Job, work: Snapshot['work']) {
  return job === 'boarding' && jobs.some(id => id !== job && work[id].status !== 'done')
}

function freshCrew(): Record<Role, Worker> {
  const available = (): Worker => ({ job: null, queue: [], walk: null, idleSince: 0 })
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

  // The UI snapshot is throttled. Save the live clock and remaining work,
  // plus the original start of each walk so its bends and duration survive.
  save(): ShiftSave {
    const workers = {} as ShiftSave['workers']
    for (const role of roles) {
      const { job, queue, idleSince, walk } = this.workers[role]
      workers[role] = { job, queue: queue.slice(), idleSince, walk: null }
      if (walk) {
        const { x, y } = walk.path.at(0)
        workers[role].walk = { start: walk.start, from: { x, y } }
      }
    }
    return {
      version: 1, elapsed: this.elapsed, paused: this.paused, done: this.done,
      speed: this.speed, remaining: { ...this.remaining }, workers,
    }
  }

  static restore(data: unknown): Shift {
    valid(record(data) && data.version === 1 && within(data.elapsed, Number.MAX_SAFE_INTEGER))
    valid(typeof data.paused === 'boolean' && typeof data.done === 'boolean')
    valid(data.speed === 1 || data.speed === 3 || data.speed === 8)
    valid(record(data.remaining) && record(data.workers))
    const shift = new Shift(data.paused)
    shift.elapsed = data.elapsed
    shift.speed = data.speed
    shift.done = data.done
    for (const job of jobs) {
      const left = data.remaining[job]
      valid(within(left, shift.remaining[job]))
      shift.remaining[job] = left
    }
    valid(shift.done === (shift.remaining.boarding === 0) && (!shift.done || shift.paused))
    valid(shift.remaining.boarding === tasks.boarding.minutes * 60 || shift.canStart('boarding'))

    // Each job can appear just once across all active and future assignments.
    const reserved = new Set<Job>()
    for (const role of roles) {
      const worker = data.workers[role]
      valid(record(worker) && Array.isArray(worker.queue) && worker.queue.length <= jobs.length)
      const reserve = (value: unknown) => {
        const id = jobs.find(job => job === value)
        valid(id && !reserved.has(id) && tasks[id].crew.includes(role) && shift.remaining[id] > 0)
        reserved.add(id)
        return id
      }
      const job = worker.job === null ? null : reserve(worker.job)
      const queue: Job[] = []
      for (const id of worker.queue) {
        valid(queue.at(-1) !== 'boarding')
        queue.push(reserve(id))
      }
      valid(!job || shift.canStart(job))
      valid(job || !queue.length || !shift.canStart(queue[0]))

      const { idleSince, walk } = worker
      if (walk === null) {
        valid(within(idleSince, shift.elapsed))
        shift.workers[role] = { job, queue, idleSince, walk: null }
      } else {
        valid(record(walk) && within(walk.start, shift.elapsed) && record(walk.from))
        const { x, y } = walk.from
        valid(typeof x === 'number' && typeof y === 'number' && walkable({ x, y }))
        const path = route({ x, y }, job ? tasks[job].station : staff[role])
        valid(idleSince === walk.start + path.duration && idleSince > shift.elapsed)
        shift.workers[role] = { job, queue, idleSince, walk: { path, start: walk.start } }
      }
    }
    shift.snapshot = shift.read()
    return shift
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
    const queues = {} as Snapshot['queues']
    for (const role of roles) {
      assigned[role] = this.workers[role].job
      queues[role] = this.workers[role].queue.slice()
    }
    for (const job of jobs) {
      const owner = roles.find(role => assigned[role] === job) ?? null
      const queuedBy = roles.find(role => queues[role].includes(job)) ?? null
      const remaining = this.remaining[job]
      const status = remaining === 0 ? 'done' : !owner ? 'waiting'
        : this.workers[owner].walk ? 'walking' : 'working'
      work[job] = { owner, queuedBy, progress: this.progress(job), remaining, status }
    }
    return { elapsed: this.elapsed, speed: this.speed, paused: this.paused, done: this.done, assigned, queues, work }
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

  private send(role: Role, job: Job | null) {
    const path = route(this.pose(role), job ? tasks[job].station : staff[role])
    const worker = this.workers[role]
    worker.job = job
    worker.walk = path.duration > 0 ? { path, start: this.elapsed } : null
    worker.idleSince = this.elapsed + path.duration
  }

  private canStart(job: Job) {
    return job !== 'boarding' || jobs.every(id => id === job || this.remaining[id] === 0)
  }

  // Recheck everyone when a job finishes. The pilot may have been waiting
  // for the last bag while another employee finished loading it.
  private dispatch() {
    for (const role of roles) {
      const worker = this.workers[role]
      const next = worker.queue[0]
      if (!worker.job && next && this.canStart(next)) {
        worker.queue.shift()
        this.send(role, next)
      }
    }
  }

  private removeReservation(job: Job) {
    const role = this.snapshot.work[job].queuedBy
    if (role) {
      const queue = this.workers[role].queue
      queue.splice(queue.indexOf(job), 1)
    }
  }

  assign(role: Role, job: Job) {
    if (this.done || !tasks[job].crew.includes(role) || !this.remaining[job]
      || !this.canStart(job) || this.workers[role].job === job) return false
    const owner = this.snapshot.work[job].owner
    if (owner) {
      this.send(owner, null)
      // A takeover is urgent. Resume the recipient's interrupted job next.
      const current = this.workers[role].job
      if (current) this.workers[role].queue.unshift(current)
    }
    this.removeReservation(job)
    this.send(role, job)
    this.dispatch()
    this.publish()
    return true
  }

  // Added work starts immediately if it can. Boarding stays last even when
  // the player plans it before check-in or assigns another job later.
  enqueue(role: Role, job: Job) {
    const { owner, queuedBy } = this.snapshot.work[job]
    if (this.done || owner || queuedBy === role || !this.remaining[job] || !tasks[job].crew.includes(role)) return false
    this.removeReservation(job)
    const queue = this.workers[role].queue
    const boarding = queue.indexOf('boarding')
    queue.splice(boarding < 0 ? queue.length : boarding, 0, job)
    this.dispatch()
    this.publish()
    return true
  }

  cancel(job: Job) {
    if (!this.snapshot.work[job].queuedBy) return
    this.removeReservation(job)
    this.publish()
  }

  moveEarlier(job: Job) {
    const role = this.snapshot.work[job].queuedBy
    if (!role || !this.canStart(job)) return
    const { job: current, queue } = this.workers[role]
    const index = queue.indexOf(job)
    if (index > 0) {
      queue.splice(index, 1)
      queue.splice(index - 1, 0, job)
    } else if (current) {
      queue[0] = current
      this.send(role, job)
    }
    this.publish()
  }

  release(role: Role) {
    if (!this.workers[role].job) return
    this.send(role, null)
    this.dispatch()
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
    let changed = Math.floor(this.elapsed / 60) !== Math.floor(end / 60)
    while (!this.done && this.elapsed < end) {
      if (this.step(end)) changed = true
    }
    if (changed) this.publish()
  }

  // Advance every worker to the same event boundary before starting the next
  // tasks. A single fast frame can contain several arrivals and handoffs.
  private step(until: number) {
    let next = until
    for (const role of roles) {
      const { walk, job } = this.workers[role]
      if (walk) next = Math.min(next, walk.start + walk.path.duration)
      else if (job) next = Math.min(next, this.elapsed + this.remaining[job])
    }
    const before = this.elapsed
    this.elapsed = next
    let changed = false
    for (const role of roles) {
      const worker = this.workers[role]
      const { job, walk } = worker
      if (walk) {
        if (walk.start + walk.path.duration <= next) {
          worker.walk = null
          changed = true
        }
      } else if (job) {
        const finish = before + this.remaining[job]
        this.remaining[job] = Math.max(0, finish - next)
        if (finish <= next) {
          this.send(role, null)
          changed = true
          if (job === 'boarding') this.done = this.paused = true
        }
      }
    }
    if (changed) this.dispatch()
    return changed
  }

  // Preview only planned work. Reuse the exact walking and dispatch rules so
  // waiting for other people and partially completed jobs cost the right time.
  forecast(): Forecast {
    const copy = new Shift()
    copy.elapsed = this.elapsed
    copy.remaining = { ...this.remaining }
    for (const role of roles) {
      const worker = this.workers[role]
      copy.workers[role] = { ...worker, queue: worker.queue.slice() }
    }
    const result: Forecast = {}
    while (roles.some(role => copy.workers[role].job)) {
      for (const role of roles) {
        const job = copy.workers[role].job
        if (job) result[job] ??= { start: copy.elapsed, end: 0 }
      }
      copy.step(Infinity)
      for (const job of jobs) {
        const slot = result[job]
        if (slot && !slot.end && !copy.remaining[job]) slot.end = copy.elapsed
      }
    }
    return result
  }
}
