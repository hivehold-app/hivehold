// Every timer the app starts goes through `later` so reset() can cancel them
// all at once; handles live here, never in state.
const timers = new Set<ReturnType<typeof setTimeout>>()

export function later(ms: number, fn: () => void): () => void {
  const handle = setTimeout(() => {
    timers.delete(handle)
    fn()
  }, ms)
  timers.add(handle)
  return () => {
    clearTimeout(handle)
    timers.delete(handle)
  }
}

// Longer-lived routines (the trash reminder) register their stop here so
// clearTimers also tears down their bus subscriptions.
const stops = new Set<() => void>()

export function onClear(stop: () => void): () => void {
  stops.add(stop)
  return () => {
    stops.delete(stop)
  }
}

export function clearTimers(): void {
  const pending = [...stops]
  stops.clear()
  pending.forEach((stop) => stop())
  timers.forEach(clearTimeout)
  timers.clear()
}
