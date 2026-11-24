import type { Clock } from '@/app/types'

// "18:40" → "6:40": iOS shows 12 h time without am/pm.
function displayTime(time: string): string {
  const [h, m] = time.split(':')
  const hour = Number(h) % 12 === 0 ? 12 : Number(h) % 12
  return `${hour}:${m}`
}

export function StatusBar({ clock }: { clock: Clock }) {
  return (
    <div className="flex h-[54px] shrink-0 items-center justify-between px-8 pt-1 font-ios text-ink">
      <span className="w-[86px] text-center text-[17px] font-semibold tracking-tight">{displayTime(clock.time)}</span>
      <span className="flex w-[86px] items-center justify-center gap-[6px]" aria-hidden="true">
        <svg width="19" height="12" viewBox="0 0 19 12" fill="currentColor">
          <rect x="0" y="8" width="3.2" height="4" rx="1" />
          <rect x="5.2" y="5.5" width="3.2" height="6.5" rx="1" />
          <rect x="10.4" y="3" width="3.2" height="9" rx="1" />
          <rect x="15.6" y="0" width="3.2" height="12" rx="1" />
        </svg>
        <svg width="17" height="12" viewBox="0 0 17 12" fill="currentColor">
          <path d="M8.5 2.3c2.4 0 4.6.9 6.3 2.5l1.2-1.2A10.6 10.6 0 0 0 8.5.6 10.6 10.6 0 0 0 1 3.6l1.2 1.2a8.9 8.9 0 0 1 6.3-2.5Z" />
          <path d="M8.5 5.7c1.5 0 2.9.6 3.9 1.5l1.2-1.2a7.2 7.2 0 0 0-10.2 0l1.2 1.2c1-.9 2.4-1.5 3.9-1.5Z" />
          <path d="M8.5 9.1c.6 0 1.2.2 1.6.6L8.5 11.4 6.9 9.7c.4-.4 1-.6 1.6-.6Z" />
        </svg>
        <svg width="27" height="13" viewBox="0 0 27 13">
          <rect x="0.5" y="0.5" width="23" height="12" rx="3.8" fill="none" stroke="currentColor" strokeOpacity="0.4" />
          <rect x="2" y="2" width="17" height="9" rx="2.4" fill="currentColor" />
          <path d="M25 4.5v4c.8-.3 1.4-1.1 1.4-2s-.6-1.7-1.4-2Z" fill="currentColor" fillOpacity="0.4" />
        </svg>
      </span>
    </div>
  )
}
