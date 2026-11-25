// Tap-id lock patterns (spec §6.4): both sides split on '.', same number of
// segments, and '*' matches any one segment.
export function matchesLock(pattern: string, id: string): boolean {
  const p = pattern.split('.')
  const s = id.split('.')
  return p.length === s.length && p.every((seg, i) => seg === '*' || seg === s[i])
}

export function isLockedTarget(locks: string[], id: string): boolean {
  return locks.some((pattern) => matchesLock(pattern, id))
}
