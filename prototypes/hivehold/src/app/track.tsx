import { useCallback, type PointerEvent, type ReactNode } from 'react'
import { motion, useAnimationControls } from 'motion/react'
import { emit } from '@/events/bus'
import { isLockedTarget } from './locks'
import { currentScreen, useApp } from './store'

// Reads the screen at tap time, so a tap is attributed to where it happened.
export function useTrack(): (target: string) => void {
  return useCallback((target: string) => {
    emit({ type: 'ui.tap', target, screen: currentScreen(useApp.getState()).id })
  }, [])
}

const WIGGLE = { x: [0, -5, 5, -3, 3, 0], transition: { duration: 0.35 } }

export function Tappable({
  id,
  locked: lockedProp = false,
  onTap,
  className,
  children,
  as = 'button',
}: {
  id: string
  locked?: boolean
  onTap?: () => void
  className?: string
  children: ReactNode
  as?: 'button' | 'div'
}) {
  const track = useTrack()
  const controls = useAnimationControls()
  const lockedByPattern = useApp((s) => isLockedTarget(s.locks, id))
  const isLocked = lockedProp || lockedByPattern

  const handleClick = () => {
    track(id)
    if (isLocked) {
      useApp.getState().tapLocked(id, lockedProp ? 'unbuilt' : 'story')
      void controls.start(WIGGLE)
      return
    }
    onTap?.()
  }

  const focusClass = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-1'

  if (as === 'div') {
    return (
      <motion.div data-tap={id} aria-disabled={isLocked || undefined} className={className} animate={controls} onClick={handleClick}>
        {children}
      </motion.div>
    )
  }
  return (
    <motion.button
      type="button"
      data-tap={id}
      aria-disabled={isLocked || undefined}
      className={className ? `${focusClass} ${className}` : focusClass}
      animate={controls}
      onClick={handleClick}
    >
      {children}
    </motion.button>
  )
}

// One listener on the screen root: any press that lands outside a Tappable is
// a dead tap, located relative to the catcher's own box.
export function DeadTapCatcher({ children }: { children: ReactNode }) {
  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.target instanceof Element && e.target.closest('[data-tap]')) return
    const rect = e.currentTarget.getBoundingClientRect()
    emit({
      type: 'ui.deadTap',
      screen: currentScreen(useApp.getState()).id,
      x: Math.round(e.clientX - rect.left),
      y: Math.round(e.clientY - rect.top),
    })
  }

  return (
    <div className="h-full w-full" onPointerDown={handlePointerDown}>
      {children}
    </div>
  )
}
