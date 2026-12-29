import { Airline } from '../simulation/airline'
import { Shift } from '../simulation/shift'

function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('airline-founder', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('companies')
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('Close other sessions to update the save'))
    request.onsuccess = () => resolve(request.result)
  })
}

function load(db: IDBDatabase) {
  return new Promise<unknown>((resolve, reject) => {
    const request = db.transaction('companies').objectStore('companies').get('current')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

// A navigation can abort a pending IndexedDB transaction, even after the
// player's last click. Keep its small snapshot until the commit completes.
const pending = 'airline-founder.pending'
function journal() {
  try { return localStorage.getItem(pending) } catch { return null }
}
function checkpoint(data: ReturnType<Airline['save']>) {
  try {
    const json = JSON.stringify(data)
    localStorage.setItem(pending, json)
    return json
  } catch { return null }
}

function write(db: IDBDatabase, airline: Airline) {
  const data = airline.save()
  const json = checkpoint(data)
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction('companies', 'readwrite')
    transaction.objectStore('companies').put(data, 'current')
    transaction.oncomplete = () => {
      if (json && journal() === json) localStorage.removeItem(pending)
      resolve()
    }
    transaction.onabort = () => reject(transaction.error)
  })
}

export type Company = {
  airline: Airline
  restored: boolean
  warning: string
  watch: (onError: (message: string) => void) => () => void
  replace: (airline: Airline) => Promise<void>
}

export async function openCompany(): Promise<Company> {
  let db: IDBDatabase | undefined
  let airline: Airline | undefined
  let warning = ''
  try {
    db = await database()
    const saved = await load(db)
    const latest = journal()
    if (latest) {
      airline = Airline.restore(JSON.parse(latest))
      await write(db, airline)
    } else if (saved !== undefined) airline = Airline.restore(saved)
  } catch {
    warning = db ? 'Save could not be read. Import a backup or start a new company.' : 'Local save unavailable. Export a backup before leaving.'
  }
  const restored = !!airline
  const game = airline ?? new Airline(new Shift(matchMedia('(prefers-reduced-motion: reduce)').matches))
  let stopped = !!warning
  return {
    airline: game, restored, warning,
    watch(onError) {
      function save() {
        if (!db || stopped) return
        write(db, game).catch(() => {
          stopped = true
          onError('Autosave stopped. Export a backup before leaving.')
        })
      }
      const unsubscribe = game.subscribe(save)
      window.addEventListener('pagehide', save)
      return () => {
        unsubscribe()
        window.removeEventListener('pagehide', save)
      }
    },
    async replace(next) {
      if (!db) throw new Error('Storage unavailable')
      stopped = true
      try {
        await write(db, next)
      } catch (error) {
        checkpoint(game.save())
        stopped = !!warning
        throw error
      }
      window.location.reload()
    },
  }
}

export function exportCompany(airline: Airline) {
  const file = new Blob([JSON.stringify(airline.save())], { type: 'application/json' })
  const url = URL.createObjectURL(file)
  const download = document.createElement('a')
  download.href = url
  download.download = 'airline-founder-day-' + airline.getSnapshot().day + '.json'
  download.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
