import { useEffect, useState } from 'react'
import { isBlocked, useStory, visibleItems, type StoryState } from '@/story/engine'
import type { Item } from '@/story/types'

// The line the player is working on: the first one on the page that is neither
// crossed nor waiting on an earlier line. Shared by the hint and the nudge.
export function firstOpenItem(s: StoryState): Item | undefined {
  if (s.phase !== 'chapter') return undefined
  return visibleItems(s).find((item) => !s.crossed[item.id] && !isBlocked(item, s))
}

// A "stuck?" pencil link under the page; tapped, it writes a one-line hint for
// the current line in red pencil. The hint follows along as lines cross, and
// folds away again on a new page or when the story starts over.
export function StuckHint() {
  const hint = useStory((s) => {
    const item = firstOpenItem(s)
    return item?.kind === 'action' ? item.hint : undefined
  })
  const page = useStory((s) => `${s.phase}-${s.index}`)
  const [openOn, setOpenOn] = useState<string | null>(null)
  useEffect(
    () =>
      useStory.subscribe((s) => {
        if (s.phase === 'cover') setOpenOn(null)
      }),
    [],
  )

  if (!hint) return null
  return (
    <div className="font-hand text-[22px] leading-[34px]">
      {openOn === page ? (
        <p className="font-pencil text-[22px] leading-[30px] text-redpencil">{hint}</p>
      ) : (
        <button
          type="button"
          onClick={() => setOpenOn(page)}
          className="text-graphite underline decoration-graphite/40 decoration-wavy underline-offset-4 hover:text-ink"
        >
          stuck?
        </button>
      )}
    </div>
  )
}
