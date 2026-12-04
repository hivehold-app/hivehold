import { useState } from 'react'
import { triggerTrashReminder } from '@/app/reminders'
import { useApp } from '@/app/store'
import { chapterAt, useStory } from '@/story/engine'
import { sound } from '@/shell/sound'

const LINK = 'text-graphite underline decoration-graphite/40 underline-offset-4 hover:text-ink'

// Small handwritten controls on the desk under the notepad. On the bins-night
// page they include "send the bins reminder": present mode has no timed
// reminder, so this is how the banner drops (until the trash is logged).
export function PresentControls() {
  const [soundOn, setSoundOn] = useState(sound.enabled)
  const binsNight = useStory((s) => s.phase === 'chapter' && chapterAt(s.index)?.id === 'ch2')
  const trashOut = useApp((s) => !!s.chores.find((c) => c.id === 'trash')?.doneAt)

  const toggleSound = () => {
    sound.setEnabled(!soundOn)
    setSoundOn(!soundOn)
  }

  return (
    <div className="flex flex-col gap-3 font-hand text-[22px] leading-[34px]">
      {binsNight && !trashOut && (
        <button type="button" onClick={triggerTrashReminder} className={`self-start ${LINK}`}>
          🔔 send the bins reminder
        </button>
      )}
      <div className="flex gap-6">
        <button type="button" onClick={() => useStory.getState().restart()} className={LINK}>
          start over
        </button>
        <button type="button" onClick={toggleSound} className={LINK}>
          {soundOn ? 'sound: on' : 'sound: off'}
        </button>
      </div>
    </div>
  )
}
