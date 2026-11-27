import { useState, type FormEvent, type ReactNode } from 'react'
import { clearSnapshot, exportedIds, loadSnapshot, resume, type Snapshot } from '../persist'
import { useSession } from '../session'

export const PARTICIPANT_ID = /^P\d{2}$/

const FIELD = 'mt-1 w-full rounded-md border border-ink/20 bg-white px-3 py-2 text-[15px] text-ink placeholder:text-graphite/80 outline-none focus:border-amber'
const LABEL = 'block text-[13px] font-medium text-graphite'
const BUTTON = 'rounded-md bg-ink px-4 py-2 text-[15px] font-semibold text-paper hover:bg-ink/85 disabled:opacity-40'

// Facilitator setup (spec §7.1): plain Inter, no notepad. Offers to resume a
// session the page was refreshed in the middle of.
export function Setup() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(() => loadSnapshot())
  const [participantId, setParticipantId] = useState('')
  const [facilitator, setFacilitator] = useState('')
  const [noteTaker, setNoteTaker] = useState('')
  const [device, setDevice] = useState('Study laptop')
  const [soundOn, setSoundOn] = useState(true)
  const [touched, setTouched] = useState(false)

  const id = participantId.trim()
  const valid = PARTICIPANT_ID.test(id)
  const exported = valid && exportedIds().includes(id)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!valid) return
    clearSnapshot()
    useSession.getState().start({
      participantId: id,
      facilitator: facilitator.trim(),
      noteTaker: noteTaker.trim(),
      device: device.trim(),
      soundOn,
    })
  }

  if (snapshot?.session.meta) {
    const pid = snapshot.session.meta.participantId
    return (
      <SetupPanel>
        <h1 className="text-[22px] font-semibold text-ink">Resume {pid}?</h1>
        <p className="mt-2 text-[15px] text-graphite">
          This browser has an unfinished session for {pid}. Resuming restores the app, the notepad and the log where
          they were.
        </p>
        <div className="mt-6 flex gap-3">
          <button type="button" className={BUTTON} onClick={() => resume(snapshot)}>
            Resume
          </button>
          <button
            type="button"
            className="rounded-md border border-ink/25 px-4 py-2 text-[15px] font-semibold text-ink hover:bg-ink/5"
            onClick={() => {
              clearSnapshot()
              setSnapshot(null)
            }}
          >
            Discard
          </button>
        </div>
      </SetupPanel>
    )
  }

  return (
    <SetupPanel>
      <form onSubmit={submit} noValidate>
        <h1 className="text-[22px] font-semibold text-ink">Hivehold · study session</h1>
        <p className="mt-1 text-[14px] text-graphite">Facilitator only. Use the participant ID, never a name.</p>

        <div className="mt-6 space-y-4">
          <label className={LABEL}>
            Participant ID
            <input
              className={FIELD}
              value={participantId}
              onChange={(e) => setParticipantId(e.target.value)}
              onBlur={() => setTouched(true)}
              placeholder="P03"
              autoComplete="off"
              aria-invalid={touched && !valid}
              aria-describedby="pid-msg"
            />
          </label>
          <div id="pid-msg" aria-live="polite" className="-mt-2 text-[13px]">
            {touched && !valid && <p className="text-late">Use a capital P and two digits, like P03.</p>}
            {exported && <p className="text-amber">{id} was already exported on this browser</p>}
          </div>
          <label className={LABEL}>
            Facilitator
            <input className={FIELD} value={facilitator} onChange={(e) => setFacilitator(e.target.value)} />
          </label>
          <label className={LABEL}>
            Note-taker
            <input className={FIELD} value={noteTaker} onChange={(e) => setNoteTaker(e.target.value)} />
          </label>
          <label className={LABEL}>
            Device
            <input className={FIELD} value={device} onChange={(e) => setDevice(e.target.value)} />
          </label>
          <label className="flex items-center gap-2 text-[15px] text-ink">
            <input type="checkbox" checked={soundOn} onChange={(e) => setSoundOn(e.target.checked)} />
            Sound on
          </label>
        </div>

        <p className="mt-5 text-pretty text-[13px] text-graphite">
          Press Ctrl+Shift+H during the session for the facilitator strip.
        </p>
        <button type="submit" className={`${BUTTON} mt-4`}>
          Start session
        </button>
      </form>
    </SetupPanel>
  )
}

function SetupPanel({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-desk px-4 py-10 font-ui">
      <div className="w-full max-w-[420px] rounded-xl bg-white p-8 shadow-[0_8px_30px_rgba(31,26,20,0.12)]">
        {children}
      </div>
    </div>
  )
}
