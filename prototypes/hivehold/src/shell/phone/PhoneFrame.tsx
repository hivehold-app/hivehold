import type { ReactNode } from 'react'
import type { Clock } from '@/app/types'
import { StatusBar } from './StatusBar'
import { FRAME_HEIGHT, FRAME_WIDTH, useFitScale } from './useFitScale'

// Side buttons as [side, top, height]: action, volume up, volume down, side button.
const BUTTONS: ['left' | 'right', number, number][] = [
  ['left', 118, 32],
  ['left', 176, 60],
  ['left', 250, 60],
  ['right', 206, 96],
]

// iPhone 16 Pro proportions, straight on. The outer box takes the scaled size
// so the desk lays it out correctly; the frame itself scales from its corner.
export function PhoneFrame({ children, clock }: { children: ReactNode; clock: Clock }) {
  const scale = useFitScale()
  return (
    <div className="relative shrink-0" style={{ width: FRAME_WIDTH * scale, height: FRAME_HEIGHT * scale }}>
      <div
        className="absolute left-0 top-0 rounded-[67px] p-3"
        style={{
          width: FRAME_WIDTH,
          height: FRAME_HEIGHT,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          background: 'linear-gradient(145deg, #3b3936 0%, #1d1c1b 38%, #151413 62%, #34322f 100%)',
          boxShadow:
            'inset 0 0 0 1px rgba(255,255,255,0.16), inset 0 0 0 4px #0d0c0c, 0 24px 48px -16px rgba(31,26,20,0.45)',
        }}
      >
        {BUTTONS.map(([side, top, height]) => (
          <div
            key={`${side}-${top}`}
            className="absolute w-[4px] rounded-sm"
            style={{
              top,
              height,
              [side]: -3,
              background: 'linear-gradient(90deg, #2a2927, #4a4744, #2a2927)',
            }}
          />
        ))}
        <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[55px] bg-paper">
          <div className="absolute left-1/2 top-[11px] z-50 h-[37px] w-[126px] -translate-x-1/2 rounded-full bg-black" />
          <StatusBar clock={clock} />
          {/* Not positioned: the screen is the containing block, so sheets can cover the status bar. */}
          <div className="min-h-0 flex-1">{children}</div>
          <div className="pointer-events-none absolute bottom-2 left-1/2 z-50 h-[5px] w-[134px] -translate-x-1/2 rounded-full bg-ink" />
        </div>
      </div>
    </div>
  )
}
