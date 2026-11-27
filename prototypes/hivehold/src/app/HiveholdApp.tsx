import { useState, type ReactNode } from 'react'
import { AnimatePresence, MotionConfig, motion, type Variants } from 'motion/react'
import { LockedBubble } from './components/LockedBubble'
import { PhoneScroll } from './components/PhoneScroll'
import { TabBar } from './components/TabBar'
import { BannerStack } from './notifications/BannerStack'
import { Buzz } from './screens/Buzz'
import { Calendar } from './screens/Calendar'
import { ChoreDetail } from './screens/ChoreDetail'
import { Hive } from './screens/Hive'
import { Home } from './screens/Home'
import { Logbook } from './screens/Logbook'
import { AddChoreSheet } from './sheets/AddChoreSheet'
import { SwapSheet } from './sheets/SwapSheet'
import { currentScreen, useApp } from './store'
import { DeadTapCatcher } from './track'
import type { Screen } from './types'

// 'none' is the first screen, before any navigation.
type Nav = 'none' | 'push' | 'pop' | 'tab'

// iOS-style: a pushed screen slides in from the right over a parallax-shifted
// parent; pop reverses it. Switching tabs crossfades. The first screen just
// appears. That is done here, not with AnimatePresence initial={false}, which
// would block mount animations (the check-off bounce) inside it for its whole life.
const SLIDE = { type: 'tween', ease: [0.32, 0.72, 0, 1], duration: 0.35 } as const
const VARIANTS: Variants = {
  enter: (nav: Nav) =>
    nav === 'none' ? {} : nav === 'tab' ? { opacity: 0 } : { x: nav === 'push' ? '100%' : '-30%' },
  center: { x: 0, opacity: 1, transition: SLIDE },
  exit: (nav: Nav) =>
    nav === 'tab' ? { opacity: 0, transition: SLIDE } : { x: nav === 'push' ? '-30%' : '100%', transition: SLIDE },
}

function renderScreen(s: Screen): ReactNode {
  switch (s.id) {
    case 'home':
      return <Home />
    case 'hive':
      return <Hive />
    case 'chore':
      return s.choreId === undefined ? null : <ChoreDetail choreId={s.choreId} />
    case 'calendar':
      return <Calendar />
    case 'logbook':
      return <Logbook />
    case 'buzz':
      return <Buzz />
    default:
      return null
  }
}

// Which way the last navigation went, derived from tab and stack depth
// (the "adjust state while rendering" pattern, no refs or effects).
function useNav(tab: string, depth: number): Nav {
  const [prev, setPrev] = useState({ tab, depth, nav: 'none' as Nav })
  if (prev.tab !== tab || prev.depth !== depth) {
    const nav: Nav = prev.tab !== tab ? 'tab' : depth > prev.depth ? 'push' : 'pop'
    setPrev({ tab, depth, nav })
    return nav
  }
  return prev.nav
}

export function HiveholdApp() {
  const tab = useApp((s) => s.tab)
  const depth = useApp((s) => s.stack.length)
  const top = useApp(currentScreen)
  const nav = useNav(tab, depth)
  const sheet = useApp((s) => s.sheet)
  const key = `${tab}/${depth}/${top.id}/${top.choreId ?? ''}`

  return (
    <MotionConfig reducedMotion="user">
      <DeadTapCatcher>
        <div className="relative h-full">
          <div className="relative h-full overflow-hidden">
            <AnimatePresence custom={nav}>
              <motion.div
                key={key}
                custom={nav}
                variants={VARIANTS}
                initial="enter"
                animate="center"
                exit="exit"
                className="absolute inset-0 bg-paper"
                style={{ zIndex: depth }}
              >
                <PhoneScroll className="h-full" contentClassName="pb-[128px]" endInset={120}>
                  {renderScreen(top)}
                </PhoneScroll>
              </motion.div>
            </AnimatePresence>
          </div>
          {/* Paper fade behind the floating tab bar, so content scrolling under it dissolves instead of
              peeking out around it. It stays put across screen transitions and lets taps through. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[128px] bg-linear-to-t from-paper from-50% via-paper/85 via-75% to-transparent"
          />
          <TabBar />
        </div>
        {/* Positioned against the phone screen: sheets cover the status bar and tab bar; banners
            sit just under the Dynamic Island (z-50), which stays drawn over them as they drop in. */}
        <div data-layer="sheets" className="pointer-events-none absolute inset-0 z-40">
          <AnimatePresence>
            {sheet?.id === 'add' && <AddChoreSheet key="add" />}
            {sheet?.id === 'swap' && sheet.choreId !== undefined && (
              <SwapSheet key={`swap/${sheet.choreId}`} choreId={sheet.choreId} />
            )}
          </AnimatePresence>
        </div>
        <div data-layer="banners" className="pointer-events-none absolute inset-x-0 top-[56px] z-[45] px-2">
          <BannerStack />
        </div>
        <LockedBubble />
      </DeadTapCatcher>
    </MotionConfig>
  )
}
