import type { Icon } from '@phosphor-icons/react'
import { CalendarBlank, ChatCircleDots, Hexagon, House, Notebook } from '@phosphor-icons/react'
import { useApp } from '../store'
import { Tappable } from '../track'
import type { TabId } from '../types'
import { roundedHexPath } from './HexAvatar'

const TABS: { id: TabId; label: string; icon: Icon }[] = [
  { id: 'home', label: 'Home', icon: House },
  { id: 'hive', label: 'Hive', icon: Hexagon },
  { id: 'calendar', label: 'Calendar', icon: CalendarBlank },
  { id: 'logbook', label: 'Logbook', icon: Notebook },
  { id: 'buzz', label: 'Buzz', icon: ChatCircleDots },
]

const PAD = roundedHexPath(22, 22, 21, 0.25)

export function TabBar() {
  const active = useApp((s) => s.tab)
  return (
    // Floats over the screen content, above the home indicator; HiveholdApp pads the scroll area to clear it.
    <nav className="absolute bottom-[26px] left-3 right-3 z-30 flex items-start justify-around rounded-[30px] border-2 border-ink bg-white px-1 py-2 shadow-[0_3px_0_var(--color-ink),0_10px_24px_rgba(31,26,20,0.18)]">
      {TABS.map(({ id, label, icon: TabIcon }) => {
        const on = id === active
        return (
          <Tappable
            key={id}
            id={`tab.${id}`}
            onTap={() => useApp.getState().selectTab(id)}
            className="flex w-[68px] flex-col items-center gap-0.5"
          >
            <span className="relative flex h-[44px] w-[44px] items-center justify-center">
              {on && (
                <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true" className="absolute inset-0">
                  <path d={PAD} className="fill-honey stroke-ink" strokeWidth="2" />
                </svg>
              )}
              <TabIcon size={26} weight={on ? 'fill' : 'regular'} className="relative text-ink" aria-hidden="true" />
            </span>
            <span className={`font-display text-[12px] text-ink ${on ? 'font-semibold' : 'font-medium opacity-70'}`}>
              {label}
            </span>
          </Tappable>
        )
      })}
    </nav>
  )
}
