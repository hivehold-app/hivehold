// Saved Test-mode results, kept in this browser's localStorage so a facilitator
// who forgot to download at wrap-up can still get the files from the homepage.
// Holds the finished JSON and CSV text, so the homepage never needs the test layer.

const ARCHIVE_KEY = 'hivehold.results'

export type SavedResult = {
  key: string // participantId@startedAt: one entry per run, even if an ID is reused
  participantId: string
  startedAt: string // ISO
  savedAt: string // ISO, the last time wrap-up saved it
  json: string
  csv: string
  jsonName: string
  csvName: string
}

// Storage can be missing (private windows); the archive must never break a session.
function storage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

const isResult = (r: unknown): r is SavedResult => {
  if (!r || typeof r !== 'object') return false
  const o = r as Record<string, unknown>
  return ['key', 'participantId', 'startedAt', 'savedAt', 'json', 'csv', 'jsonName', 'csvName'].every(
    (k) => typeof o[k] === 'string',
  )
}

// Newest run first.
export function listResults(): SavedResult[] {
  try {
    const raw = storage()?.getItem(ARCHIVE_KEY)
    const list: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(list)
      ? list.filter(isResult).sort((a, b) => b.startedAt.localeCompare(a.startedAt))
      : []
  } catch {
    return []
  }
}

function write(list: SavedResult[]): boolean {
  try {
    storage()?.setItem(ARCHIVE_KEY, JSON.stringify(list))
    return true
  } catch {
    return false
  }
}

// Adds or replaces the run. When storage is full, the oldest other runs make
// room; returns false only if even this run alone does not fit.
export function saveResult(result: SavedResult): boolean {
  const others = listResults().filter((r) => r.key !== result.key)
  while (true) {
    if (write([result, ...others])) return true
    if (others.length === 0) return false
    others.pop() // newest first, so this drops the oldest
  }
}

export function deleteResult(key: string): void {
  write(listResults().filter((r) => r.key !== key))
}
