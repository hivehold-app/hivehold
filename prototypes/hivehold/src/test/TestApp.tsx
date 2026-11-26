import { useEffect, useRef } from 'react'
import { useStory } from '@/story/engine'
import { Shell } from '@/shell/Shell'
import { TEST_LAYER_MARKER } from './marker'
import { installAutosave } from './persist'
import { useSession } from './session'
import { FacilitatorStrip } from './ui/FacilitatorStrip'
import { Setup } from './ui/Setup'
import { Survey } from './ui/Survey'
import { TestItem, setAttemptListener } from './ui/TestItem'
import { Thanks } from './ui/Thanks'
import { WrapUp } from './ui/WrapUp'

export const ENDING_HOLD_MS = 2500

// The shell's celebration, then on to the survey.
function TestEnding() {
  useEffect(() => {
    const id = setTimeout(() => useSession.getState().finishStory(), ENDING_HOLD_MS)
    return () => clearTimeout(id)
  }, [])
  return <p className="text-[44px] leading-[1.1] text-ink">the hive is happy :)</p>
}

// Test mode (test.html), the usability study: setup, the story with quizzes and
// the facilitator strip, then the survey, thank-you and facilitator wrap-up.
export function TestApp() {
  // A ref survives StrictMode's second effect run, so init happens once.
  const started = useRef(false)
  useEffect(() => {
    if (started.current) return
    started.current = true
    document.body.dataset.layer = TEST_LAYER_MARKER
    useStory.getState().init('test')
    setAttemptListener((quizId, answer, correct) => useSession.getState().attempt(quizId, answer, correct))
    installAutosave()
  }, [])

  const phase = useSession((s) => s.phase)

  switch (phase) {
    case 'setup':
      return <Setup />
    case 'story':
      return <Shell renderItem={TestItem} overlay={<FacilitatorStrip />} ending={<TestEnding />} />
    case 'survey':
      return <Survey />
    case 'thanks':
      return <Thanks />
    case 'wrapup':
      return <WrapUp />
  }
}
