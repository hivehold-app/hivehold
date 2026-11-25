import { useState } from 'react'
import { useStory } from '@/story/engine'
import { sound } from '@/shell/sound'

const LINK = 'text-graphite underline decoration-graphite/40 underline-offset-4 hover:text-ink'

// Small handwritten controls on the desk under the notepad.
export function PresentControls() {
  const [soundOn, setSoundOn] = useState(sound.enabled)

  const toggleSound = () => {
    sound.setEnabled(!soundOn)
    setSoundOn(!soundOn)
  }

  return (
    <div className="flex gap-6 font-hand text-[22px] leading-[34px]">
      <button type="button" onClick={() => useStory.getState().restart()} className={LINK}>
        start over
      </button>
      <button type="button" onClick={toggleSound} className={LINK}>
        {soundOn ? 'sound: on' : 'sound: off'}
      </button>
    </div>
  )
}
