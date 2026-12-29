import { cities, dailyContract, money, shippers } from '../data/network'
import { minute } from '../simulation/network'
import { clockText } from '../simulation/shift'
import styles from './NetworkDesk.module.css'

export function Shipment({ day, active, choose }: { day: number; active?: boolean; choose: () => void }) {
  const offer = shippers[dailyContract(day)]
  return <button className={styles.shipment} onClick={choose} aria-pressed={active}>
    <svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true" shapeRendering="crispEdges">
      <path fill="#102734" d="M1 6h3V4h4V2h8v2h5v2h2v13h-4v2h-5v2h-4v-2H5v-2H1z"/>
      <path fill="#ffca66" d="M4 7h3V5h4V4h4v2h4v2h-4v2H9V9H4z"/>
      <path fill="#d68b36" d="M3 9h3v2h5v9H8v-2H3z"/>
      <path fill="#a85e31" d="M13 12h4v-2h4v7h-4v2h-4z"/>
      <path fill="#fff3cf" d="M7 5h3v1h4v2h4v5h-2V9h-4V7H7zM5 13h4v3H5z"/>
    </svg>
    <span>
      <strong>{offer.name} · {money(offer.payment)}</strong>
      <small>{offer.crates} crates of {offer.item} to {cities[offer.destination].name} by {clockText(offer.deadline * minute)}.</small>
      {active !== undefined && <small>Uses {offer.crates} outbound seats. Late delivery pays $0.</small>}
    </span>
    <b>{active === undefined ? 'Plan delivery ▸' : active ? '✓ Added' : '+ Add'}</b>
  </button>
}
