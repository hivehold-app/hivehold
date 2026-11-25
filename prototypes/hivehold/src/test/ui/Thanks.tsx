import { useEffect, useRef } from 'react'
import { hexConfetti } from '@/app/celebrate'
import { DoodleBee } from '@/shell/DoodleBee'
import { sound } from '@/shell/sound'
import { useSession } from '../session'
import { PaperPage } from './Survey'

// The tester's last page (spec §7.5): their ID, never a name. The interview
// happens while it is up; the facilitator moves on from the small link.
export function Thanks() {
  const id = useSession((s) => s.meta?.participantId ?? '')
  const celebrated = useRef(false)

  useEffect(() => {
    if (celebrated.current) return
    celebrated.current = true
    sound.bzzz()
    hexConfetti()
  }, [])

  return (
    <PaperPage>
      <div className="flex flex-col items-center gap-4 py-10 text-center">
        <DoodleBee size={96} className="-rotate-6" />
        <p className="text-[44px] leading-[1.15]">thank you, {id} — you were a great bee.</p>
        <button
          type="button"
          onClick={() => useSession.getState().openWrapUp()}
          className="mt-16 font-ui text-[12px] text-graphite/70 underline underline-offset-2 hover:text-ink"
        >
          continue (facilitator)
        </button>
      </div>
    </PaperPage>
  )
}
