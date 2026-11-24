import { useEffect } from 'react'
import { AnimatePresence } from 'motion/react'
import { subscribe } from '@/events/bus'
import { hexConfetti } from '../celebrate'
import { useApp } from '../store'
import { Banner } from './Banner'

// Notifications drop in from the top, newest last, and celebrate an accepted swap.
export function BannerStack() {
  const notifications = useApp((s) => s.notifications)

  useEffect(
    () =>
      subscribe((e) => {
        if (e.type === 'swap.accepted') hexConfetti()
      }),
    [],
  )

  return (
    <div className="flex flex-col gap-2">
      <AnimatePresence>
        {notifications.map((n) => (
          <Banner key={n.id} n={n} />
        ))}
      </AnimatePresence>
    </div>
  )
}
