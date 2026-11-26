import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { saveResult } from '@/results/archive'
import { useStory } from '@/story/engine'
import { buildExport, downloadText, fileName, toCsv, type ExportFile } from '../export'
import { clearSnapshot, markExported } from '../persist'
import { mmss, useSession } from '../session'

// Built from the live stores (hive-trend's key reads live health), so call it before any reset.
function currentExport(): ExportFile | null {
  const s = useSession.getState()
  if (!s.meta || s.startedAtEpoch === null) return null
  return buildExport({
    meta: s.meta,
    startedAtEpoch: s.startedAtEpoch,
    endedAtEpoch: s.endedAtEpoch ?? Date.now(),
    summaries: s.tracker.summaries(),
    attempts: s.attempts,
    notes: s.notes,
    survey: s.survey,
    facilitatorNotes: s.facilitatorNotes,
    events: s.events,
  })
}

type Files = { json: string; csv: string; jsonName: string; csvName: string }

// Both downloads for the live session, or null before it has started.
function currentFiles(): (Files & { participantId: string; startedAt: string }) | null {
  const f = currentExport()
  if (!f) return null
  const { participantId, startedAt } = f.session
  const at = new Date(startedAt)
  return {
    participantId,
    startedAt,
    json: JSON.stringify(f, null, 2),
    csv: toCsv(f),
    jsonName: fileName(participantId, at, 'json'),
    csvName: fileName(participantId, at, 'csv'),
  }
}

// Keeps a copy in this browser so the homepage can download it later.
function archive(files: ReturnType<typeof currentFiles>): void {
  if (!files) return
  saveResult({ key: `${files.participantId}@${files.startedAt}`, savedAt: new Date().toISOString(), ...files })
}

const BUTTON =
  'inline-flex items-center gap-2 rounded-md bg-ink px-4 py-2 text-[14px] font-semibold text-paper hover:bg-ink/85 disabled:opacity-40'

// Facilitator wrap-up (spec §7.6): notes, a read-only summary, the two downloads.
export function WrapUp() {
  const facilitatorNotes = useSession((s) => s.facilitatorNotes)
  const notes = useSession((s) => s.notes)
  const meta = useSession((s) => s.meta)
  const [file] = useState(currentExport)
  const [downloaded, setDownloaded] = useState(false)

  // Saved on arrival (and after a resume), again when the notes lose focus, and on each download.
  useEffect(() => archive(currentFiles()), [])

  const download = (ext: 'json' | 'csv') => {
    const files = currentFiles()
    if (!files) return
    archive(files)
    if (ext === 'json') downloadText(files.jsonName, files.json, 'application/json')
    else downloadText(files.csvName, files.csv, 'text/csv')
    markExported(files.participantId)
    setDownloaded(true)
  }

  const next = () => {
    archive(currentFiles())
    clearSnapshot()
    useSession.getState().resetAll()
    useStory.getState().restart()
  }

  return (
    <div className="min-h-dvh bg-desk px-4 py-10 font-ui text-ink">
      <div className="mx-auto max-w-[860px] rounded-xl bg-white p-8 shadow-[0_8px_30px_rgba(31,26,20,0.12)]">
        <h1 className="text-[22px] font-semibold">Wrap-up · {meta?.participantId}</h1>

        <label className="mt-6 block text-[13px] font-medium text-graphite">
          Facilitator notes
          <textarea
            value={facilitatorNotes}
            onChange={(e) => useSession.getState().setFacilitatorNotes(e.target.value)}
            onBlur={() => archive(currentFiles())}
            rows={5}
            className="mt-1 w-full rounded-md border border-ink/20 px-3 py-2 text-[14px] text-ink outline-none focus:border-amber"
          />
        </label>

        <h2 className="mt-6 text-[13px] font-medium text-graphite">Notes taken during the session</h2>
        {notes.length === 0 ? (
          <p className="mt-1 text-[14px] text-graphite">None.</p>
        ) : (
          <ul className="mt-1 space-y-1 text-[14px]">
            {notes.map((n, i) => (
              <li key={i}>
                <span className="tabular-nums text-graphite">{mmss(n.atMs)}</span>{' '}
                <span className="font-medium">{n.taskId ?? 'session'}</span> · {n.text}
              </li>
            ))}
          </ul>
        )}

        <h2 className="mt-6 text-[13px] font-medium text-graphite">Summary</h2>
        <div className="mt-1 overflow-x-auto">
          <table className="w-full text-left text-[14px] tabular-nums">
            <thead className="border-b border-ink/15 text-[12px] text-graphite">
              <tr>
                <th className="py-1 pr-4 font-medium">Task</th>
                <th className="py-1 pr-4 font-medium">Time</th>
                <th className="py-1 pr-4 font-medium">Optimal</th>
                <th className="py-1 pr-4 font-medium">On-path</th>
                <th className="py-1 pr-4 font-medium">Off-path</th>
                <th className="py-1 pr-4 font-medium">Quiz first try</th>
                <th className="py-1 font-medium">Outcome</th>
              </tr>
            </thead>
            <tbody>
              {file?.tasks.map((t) => (
                <tr key={t.id} className="border-b border-ink/5">
                  <td className="py-1 pr-4 font-medium">{t.id}</td>
                  <td className="py-1 pr-4">{t.timeMs === null ? '—' : mmss(t.timeMs)}</td>
                  <td className="py-1 pr-4">{t.optimalTaps}</td>
                  <td className="py-1 pr-4">{t.onPathTaps}</td>
                  <td className="py-1 pr-4">{t.offPathTaps}</td>
                  <td className="py-1 pr-4">
                    {t.quizzes.length ? `${t.quizzes.filter((q) => q.firstTryCorrect).length}/${t.quizzes.length}` : '—'}
                  </td>
                  <td className="py-1">{t.outcome}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" className={BUTTON} onClick={() => download('json')}>
            <Download size={15} aria-hidden />
            Download JSON
          </button>
          <button type="button" className={BUTTON} onClick={() => download('csv')}>
            <Download size={15} aria-hidden />
            Download CSV
          </button>
          {downloaded && (
            <button
              type="button"
              onClick={next}
              className="ml-auto rounded-md border border-ink/25 px-4 py-2 text-[14px] font-semibold hover:bg-ink/5"
            >
              Start next participant
            </button>
          )}
        </div>
        <p className="mt-3 text-[13px] text-graphite">
          A copy is kept in this browser. You can download it again later from{' '}
          <a href="results.html" className="font-medium text-ink underline underline-offset-2">
            Saved results
          </a>
          .
        </p>
      </div>
    </div>
  )
}
