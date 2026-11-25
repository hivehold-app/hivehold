import { useEffect, useRef } from 'react'
import { MotionConfig } from 'motion/react'
import { useStory } from '@/story/engine'
import { NoteLine } from '@/shell/NoteLine'
import { Shell, type ItemRenderer } from '@/shell/Shell'
import { PresentControls } from './PresentControls'
import { firstOpenItem, StuckHint } from './StuckHint'
import { useIdleReset } from './useIdleReset'
import { useNudge } from './useNudge'

// Present mode (present.html), the booth demo: the story without quizzes, plus a
// hint link, start over / sound controls, and "play again" plus an idle reset
// on the ending page.
export function PresentApp() {
  // A ref survives StrictMode's second effect run, so init happens once.
  const started = useRef(false)
  useEffect(() => {
    if (started.current) return
    started.current = true
    useStory.getState().init('present')
  }, [])

  useIdleReset()
  const nudge = useNudge()
  const openId = useStory((s) => firstOpenItem(s)?.id)

  // The shell's default line, plus the nudge on the line in hand.
  const renderItem: ItemRenderer = (item, { crossed, blocked }) => (
    <div className={blocked ? 'opacity-60' : undefined}>
      <NoteLine text={item.text} crossed={crossed} nudge={item.id === openId ? nudge : 0} />
    </div>
  )

  return (
    <MotionConfig reducedMotion="user">
      <Shell
        renderItem={renderItem}
        ending={
          <>
            <p className="text-[44px] leading-[1.1] text-ink">the hive is happy :)</p>
            <button
              type="button"
              onClick={() => useStory.getState().restart()}
              className="mt-2 text-[24px] leading-[34px] text-graphite underline decoration-graphite/40 underline-offset-4 hover:text-ink"
            >
              play again
            </button>
          </>
        }
        belowPad={
          <div className="flex flex-col gap-3">
            <StuckHint />
            <PresentControls />
          </div>
        }
      />
    </MotionConfig>
  )
}
