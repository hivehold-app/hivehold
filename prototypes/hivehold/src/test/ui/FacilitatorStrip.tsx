import { useEffect, useState, type FormEvent } from 'react'
import { HandHelping, NotebookPen, RotateCcw, SkipForward } from 'lucide-react'
import { AlertDialog } from 'radix-ui'
import { useStory } from '@/story/engine'
import { clearSnapshot } from '../persist'
import { mmss, useSession } from '../session'

const PILL_BUTTON =
  'flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium text-paper hover:bg-paper/15 focus-visible:outline-2 focus-visible:outline-honey'

// Wipes the session and the story, back to setup (spec §7.3 "keeps nothing").
export function restartSession(): void {
  clearSnapshot()
  useSession.getState().resetAll()
  useStory.getState().restart()
}

// The time now, refreshed once a second while `on`, for the elapsed clock.
function useNow(on: boolean): [number, (n: number) => void] {
  const [now, setNow] = useState(() => performance.now())
  useEffect(() => {
    if (!on) return
    const id = setInterval(() => setNow(performance.now()), 1000)
    return () => clearInterval(id)
  }, [on])
  return [now, setNow]
}

// The facilitator's hidden controls (spec §7.3): Ctrl+Shift+H toggles, Esc closes.
// Assisted, Skip and Note act on the tracker's current task, which is shown here.
export function FacilitatorStrip() {
  const [open, setOpen] = useState(false)
  const [noteOpen, setNoteOpen] = useState(false)
  const [note, setNote] = useState('')
  const [flash, setFlash] = useState('')
  const [now, setNow] = useNow(open)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && (e.code === 'KeyH' || e.key.toLowerCase() === 'h')) {
        e.preventDefault()
        setNow(performance.now())
        setOpen((o) => !o)
      } else if (e.key === 'Escape' && !document.querySelector('[role="alertdialog"]')) {
        setOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setNow])

  useSession((s) => s.events.length) // the current task moves with the log
  const t0 = useSession((s) => s.t0)
  const assisted = useSession((s) => s.assisted)
  const task = useSession((s) => s.tracker).currentTask()

  useEffect(() => {
    if (!flash) return
    const id = setTimeout(() => setFlash(''), 1600)
    return () => clearTimeout(id)
  }, [flash])

  if (!open) return null

  const saveNote = (e: FormEvent) => {
    e.preventDefault()
    if (!note.trim()) return
    useSession.getState().addNote(note)
    setNote('')
    setNoteOpen(false)
    setFlash('note saved')
  }

  return (
    <div
      role="region"
      aria-label="Facilitator strip"
      className="fixed bottom-4 right-4 z-50 flex max-w-[calc(100vw-2rem)] flex-col items-end gap-2 font-ui"
    >
      {noteOpen && (
        <form onSubmit={saveNote} className="flex gap-2 rounded-2xl bg-ink/95 p-2 shadow-lg">
          <input
            autoFocus
            value={note}
            onChange={(e) => setNote(e.target.value)}
            aria-label="Note"
            placeholder={task ? `Note on ${task}` : 'Session note'}
            className="w-[240px] rounded-md bg-paper/10 px-2 py-1 text-[13px] text-paper placeholder:text-paper/50 outline-none"
          />
          <button type="submit" className="rounded-md bg-honey px-3 text-[13px] font-semibold text-ink">
            Save
          </button>
        </form>
      )}
      <div className="flex flex-wrap items-center gap-1 rounded-full bg-ink/95 px-2 py-1.5 text-paper shadow-lg">
        <span className="px-2 text-[13px] tabular-nums text-paper/80" data-testid="strip-status">
          {task ?? '—'} · {t0 === null ? '00:00' : mmss(now - t0)}
          {flash && <span className="ml-2 text-honey">{flash}</span>}
        </span>
        <button
          type="button"
          className={PILL_BUTTON}
          disabled={!task}
          onClick={() => {
            useSession.getState().assist()
            setFlash(`${task} assisted`)
          }}
        >
          <HandHelping size={15} aria-hidden />
          {task && assisted.includes(task) ? 'Assisted ✓' : 'Assisted'}
        </button>
        <button
          type="button"
          className={PILL_BUTTON}
          disabled={!task}
          onClick={() => {
            useSession.getState().skip()
            setFlash(`${task} skipped`)
          }}
        >
          <SkipForward size={15} aria-hidden />
          Skip task
        </button>
        <button type="button" className={PILL_BUTTON} onClick={() => setNoteOpen((o) => !o)} aria-expanded={noteOpen}>
          <NotebookPen size={15} aria-hidden />
          Note
        </button>
        <AlertDialog.Root>
          <AlertDialog.Trigger asChild>
            <button type="button" className={PILL_BUTTON}>
              <RotateCcw size={15} aria-hidden />
              Restart session
            </button>
          </AlertDialog.Trigger>
          <AlertDialog.Portal>
            <AlertDialog.Overlay className="fixed inset-0 z-50 bg-ink/40" />
            <AlertDialog.Content className="fixed left-1/2 top-1/2 z-50 w-[min(92vw,380px)] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-white p-6 font-ui shadow-xl">
              <AlertDialog.Title className="text-[17px] font-semibold text-ink">Restart the session?</AlertDialog.Title>
              <AlertDialog.Description className="mt-2 text-[14px] text-graphite">
                Everything logged so far is thrown away and you go back to setup. Nothing is downloaded.
              </AlertDialog.Description>
              <div className="mt-5 flex justify-end gap-2">
                <AlertDialog.Cancel className="rounded-md border border-ink/25 px-3 py-1.5 text-[14px] font-medium text-ink">
                  Cancel
                </AlertDialog.Cancel>
                <AlertDialog.Action
                  className="rounded-md bg-late px-3 py-1.5 text-[14px] font-semibold text-white"
                  onClick={restartSession}
                >
                  Restart
                </AlertDialog.Action>
              </div>
            </AlertDialog.Content>
          </AlertDialog.Portal>
        </AlertDialog.Root>
      </div>
    </div>
  )
}
