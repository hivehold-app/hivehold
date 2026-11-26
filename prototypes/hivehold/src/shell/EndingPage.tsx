import { useEffect, useRef, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { hexConfetti } from '@/app/celebrate'
import { useApp } from '@/app/store'
import { DoodleBee } from './DoodleBee'
import { sound } from './sound'

const ZIP = { duration: 1.6, ease: 'easeInOut' } as const
const TRAIL = 'M0 70 C40 20 70 90 110 55 S170 10 200 50 S260 80 300 30'

// The story's last page: the doodle bee zips across the pad leaving a dotted
// trail, then the celebration. `children` replaces the default words.
export function EndingPage({ children }: { children?: ReactNode }) {
  const celebrated = useRef(false)

  useEffect(() => {
    if (celebrated.current) return
    celebrated.current = true
    sound.bzzz()
    hexConfetti()
    useApp.getState().setQueen('The whole hive pitched in. I could not be prouder!', 'proud')
  }, [])

  return (
    <div className="flex flex-col items-center gap-2 pb-6 text-center font-hand">
      {/* The bee stays inside the page's text column and lands below its "bzzz!". */}
      <div className="relative h-[110px] w-full">
        <motion.svg
          aria-hidden
          viewBox="0 0 300 100"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full text-graphite/60"
          initial={{ clipPath: 'inset(0 100% 0 0)' }}
          animate={{ clipPath: 'inset(0 0% 0 0)' }}
          transition={ZIP}
        >
          <path
            d={TRAIL}
            fill="none"
            stroke="currentColor"
            strokeWidth={2.4}
            strokeDasharray="0 9"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </motion.svg>
        <motion.div
          className="absolute inset-0"
          initial={{ x: '0%', y: 30 }}
          animate={{ x: ['0%', '28%', '52%', '70%'], y: [30, 0, 22, 34] }}
          transition={ZIP}
        >
          <DoodleBee size={52} />
        </motion.div>
        <motion.span
          className="absolute right-0 top-[-8px] font-pencil text-[26px] text-redpencil"
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1.3, type: 'spring', stiffness: 400, damping: 14 }}
        >
          bzzz!
        </motion.span>
      </div>
      {children ?? <p className="text-[44px] leading-[1.1] text-ink">the hive is happy :)</p>}
    </div>
  )
}
