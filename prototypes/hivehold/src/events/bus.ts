import type { BusEvent } from './types'

// A single synchronous channel. Listeners run in subscription order; one that
// throws is logged and skipped so it cannot starve the listeners after it.
const listeners = new Set<(e: BusEvent) => void>()

export function emit(e: BusEvent): void {
  for (const fn of [...listeners]) {
    try {
      fn(e)
    } catch (err) {
      console.error('[bus] listener failed on', e.type, err)
    }
  }
}

export function subscribe(fn: (e: BusEvent) => void): () => void {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
