import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'

const TOP_INSET = 10
const MIN_THUMB = 36

// A scroll area inside the phone. The native scrollbar is hidden and a honey pill with an ink
// outline (like the active tab's pad) is drawn over the content instead, iOS-style, so it takes
// no width and the layout stays centred. It only shows position: scrolling is by wheel,
// trackpad or touch, and taps go straight through it. `endInset` keeps its track clear of
// whatever floats over the bottom (the tab bar on screens).
export function PhoneScroll({
  className = '',
  contentClassName = '',
  endInset = 10,
  children,
}: {
  className?: string
  contentClassName?: string
  endInset?: number
  children: ReactNode
}) {
  const scroller = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const [thumb, setThumb] = useState<{ top: number; height: number } | null>(null)

  useLayoutEffect(() => {
    const el = scroller.current!
    const update = () => {
      const { scrollTop, scrollHeight, clientHeight } = el
      const track = clientHeight - TOP_INSET - endInset
      if (scrollHeight <= clientHeight + 1 || track <= MIN_THUMB) return setThumb(null)
      const height = Math.max(MIN_THUMB, (track * clientHeight) / scrollHeight)
      setThumb({ top: TOP_INSET + ((track - height) * scrollTop) / (scrollHeight - clientHeight), height })
    }
    update()
    el.addEventListener('scroll', update, { passive: true })
    if (typeof ResizeObserver === 'undefined') return () => el.removeEventListener('scroll', update)
    const observer = new ResizeObserver(update)
    observer.observe(el)
    observer.observe(content.current!)
    return () => {
      el.removeEventListener('scroll', update)
      observer.disconnect()
    }
  }, [endInset])

  return (
    // A flex column, so the scroller shrinks to the box (min-h-0) whether the box has a set height
    // (a screen) or only a max one (a sheet).
    <div className={`relative flex min-h-0 flex-col ${className}`}>
      <div ref={scroller} className="no-scrollbar min-h-0 overflow-y-auto">
        <div ref={content} className={contentClassName}>
          {children}
        </div>
      </div>
      {thumb && (
        <div
          aria-hidden="true"
          data-testid="scroll-thumb"
          className="pointer-events-none absolute right-[3px] z-10 w-[6px] rounded-full border-[1.5px] border-ink bg-honey"
          style={{ top: thumb.top, height: thumb.height }}
        />
      )}
    </div>
  )
}
