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

export function clearTimers(): void {
  timers.forEach(clearTimeout)
  timers.clear()
}
