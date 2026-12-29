import type { Job, Role, Snapshot } from '../simulation/shift'

const jobIcon = {
  checkIn: 'M2 2h8v2H4v8h6v2H2zm4 3h3v3H6zM5 9h5v2H5zm7-4h2v2h2v2h-2v2h-2V9h-1V7h1z',
  inspection: 'M4 3h2V1h4v2h3v12H2V3zm0 2v8h7V5zm1 3h1v1h1V8h1V7h2v2H9v1H8v1H6v-1H5z',
  baggage: 'M5 2h6v3h4v9H1V5h4zm2 2v1h2V4zM4 7v5h1V7zm7 0v5h1V7z',
  fuel: 'M2 1h8v6h2v4h1V6h-1V4h-1V2h2v2h2v8h-1v1h-2v-1h-1V9h-1v4h1v2H1v-2h1zm2 2v3h4V3z',
  boarding: 'M7 1h2v5l6 3v2l-6-1v3l2 1v1H5v-1l2-1v-3l-6 1V9l6-3z',
}
export function Glyph({ icon }: { icon: Job | 'done' }) {
  return <svg width="22" height="22" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <path fillRule="evenodd" d={icon === 'done' ? 'M1 8h2v2h2v2h2v-2h2V8h2V6h2V4h2v4h-2v2h-2v2H9v2H7v1H5v-1H3v-2H1z' : jobIcon[icon]} />
  </svg>
}

export const shortNames: Record<Job, string> = {
  fuel: 'Refueling', inspection: 'Preflight', checkIn: 'Check-in', boarding: 'Boarding', baggage: 'Baggage',
}

export function duty(state: Snapshot, role: Role) {
  const job = state.assigned[role]
  if (!job) return state.done ? 'Ready' : state.queues[role].length ? 'Awaiting prep' : 'Available'
  return state.work[job].status === 'walking' ? 'Walking' : shortNames[job]
}
