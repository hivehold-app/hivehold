import { useState } from 'react'
import { Download, Trash2 } from 'lucide-react'
import { deleteResult, listResults, type SavedResult } from '@/results/archive'
import { downloadText } from '@/results/download'
import { PaperCard } from './PaperCard'

// Wed, Nov 25, 2:30 p.m., in local time.
const when = (iso: string) =>
  new Date(iso).toLocaleString('en-CA', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })

const SMALL_BUTTON =
  'inline-flex items-center gap-1 rounded-md border border-graphite/50 px-2.5 py-1 font-body text-[13px] font-semibold text-ink hover:bg-honey/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber'

// Saved results (results.html): Test-mode runs the wrap-up page kept in this
// browser, for when a download was missed.
export function ResultsPage() {
  const [results, setResults] = useState(listResults)

  const remove = (r: SavedResult) => {
    if (!window.confirm(`Delete the saved result for ${r.participantId} from this browser? This can't be undone.`)) return
    deleteResult(r.key)
    setResults(listResults())
  }

  return (
    <PaperCard>
      <a
        href="./"
        className="font-body text-[14px] font-semibold text-graphite hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber"
      >
        ← Home
      </a>
      <h1 className="mt-4 font-hand text-[48px] leading-none text-ink">Saved results</h1>
      <p className="mt-2 font-body text-[15px] leading-snug text-graphite">
        Every Test-mode session that reached wrap-up, kept in this browser in case a download was missed. Nothing
        leaves this machine.
      </p>

      {results.length === 0 ? (
        <p className="mt-6 font-body text-[15px] text-graphite">No saved results yet.</p>
      ) : (
        <ul className="mt-6 divide-y divide-graphite/20 border-y border-graphite/20">
          {results.map((r) => (
            <li key={r.key} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
              <span className="min-w-0 flex-1 font-body text-[15px] text-ink">
                <span className="font-semibold">{r.participantId}</span>{' '}
                <span className="text-graphite">· {when(r.startedAt)}</span>
              </span>
              <span className="flex gap-2">
                <button
                  type="button"
                  className={SMALL_BUTTON}
                  aria-label={`Get JSON for ${r.participantId}`}
                  onClick={() => downloadText(r.jsonName, r.json, 'application/json')}
                >
                  <Download size={14} aria-hidden />
                  JSON
                </button>
                <button
                  type="button"
                  className={SMALL_BUTTON}
                  aria-label={`Get CSV for ${r.participantId}`}
                  onClick={() => downloadText(r.csvName, r.csv, 'text/csv')}
                >
                  <Download size={14} aria-hidden />
                  CSV
                </button>
                <button
                  type="button"
                  className={SMALL_BUTTON}
                  aria-label={`Delete saved result for ${r.participantId}`}
                  onClick={() => remove(r)}
                >
                  <Trash2 size={14} aria-hidden />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </PaperCard>
  )
}
