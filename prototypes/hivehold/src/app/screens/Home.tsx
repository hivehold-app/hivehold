import { Gear, Plus } from '@phosphor-icons/react'
import { ChoreRow } from '../components/ChoreRow'
import { ChunkyButton } from '../components/ChunkyButton'
import { HexAvatar } from '../components/HexAvatar'
import { HiveMeter } from '../components/HiveMeter'
import { QueenBee } from '../components/QueenBee'
import { StreakBadge } from '../components/StreakBadge'
import { choreStatus, dayIndex, HEALTH_START } from '../rules'
import { useApp } from '../store'
import { Tappable } from '../track'
import type { Chore, Clock } from '../types'

type Group = 'Late' | 'Today' | 'This week'

// A checked-off chore stays in Today (or This week if done early) so the
// check-off animates in place, or moves up from Late.
function groupOf(c: Chore, now: Clock): Group {
  const status = choreStatus(c, now)
  if (status === 'late') return 'Late'
  if (status === 'upcoming') return 'This week'
  if (status === 'done' && dayIndex(c.day) > dayIndex(now.day)) return 'This week'
  return 'Today'
}

function ChoreGroup({ title, chores }: { title: string; chores: Chore[] }) {
  if (chores.length === 0) return null
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h2 className="font-display text-[15px] font-semibold uppercase tracking-wide text-graphite">{title}</h2>
      <ul className="flex flex-col gap-2">
        {chores.map((c) => (
          <ChoreRow key={c.id} chore={c} prefix="home" />
        ))}
      </ul>
    </section>
  )
}

export function Home() {
  const queen = useApp((s) => s.queen)
  const health = useApp((s) => s.health)
  const clock = useApp((s) => s.clock)
  const chores = useApp((s) => s.chores)
  const maya = useApp((s) => s.people.find((p) => p.id === 'maya')!)

  const mine = chores.filter((c) => c.owner === 'maya')
  const inGroup = (g: Group) => mine.filter((c) => groupOf(c, clock) === g)
  const houseLate = chores.filter((c) => c.owner !== 'maya' && choreStatus(c, clock) === 'late')

  return (
    <div className="flex flex-col gap-5 px-5 pb-6 pt-2">
      <header className="grid grid-cols-[1fr_auto_1fr] items-center">
        <Tappable id="home.profile" locked className="flex h-11 w-11 items-center justify-center justify-self-start rounded-full">
          <HexAvatar person={maya} size={38} />
        </Tappable>
        <span className="font-display text-[22px] font-semibold text-ink">Hivehold</span>
        <div className="flex items-center justify-self-end gap-1">
          <div
            title="Your streak"
            className="flex items-center rounded-full border-2 border-ink bg-white px-2.5 py-1 shadow-[0_2px_0_var(--color-ink)]"
          >
            <StreakBadge streak={maya.streak} />
          </div>
          <Tappable id="home.settings" locked className="flex h-11 w-11 items-center justify-center rounded-full">
            <span className="sr-only">Settings</span>
            <Gear size={24} className="text-ink" aria-hidden="true" />
          </Tappable>
        </div>
      </header>

      <div className="flex items-end gap-2">
        <QueenBee mood={queen.mood} size={52} />
        <p className="rounded-2xl rounded-bl-sm border-2 border-ink bg-white px-3 py-2 font-body text-[15px] font-semibold leading-snug text-ink shadow-[0_3px_0_var(--color-ink)]">
          {queen.line}
        </p>
      </div>

      <HiveMeter health={health} start={HEALTH_START} id="home.meter" />

      <div className="flex items-center justify-between">
        <h1 className="font-display text-[24px] font-semibold text-ink">Your chores</h1>
        <ChunkyButton id="home.add" onTap={() => useApp.getState().openSheet('add')} className="flex items-center gap-1 px-3 py-1.5 text-[15px]">
          <Plus size={18} weight="bold" aria-hidden="true" />
          Add
        </ChunkyButton>
      </div>

      <ChoreGroup title="Late" chores={inGroup('Late')} />
      <ChoreGroup title="Today" chores={inGroup('Today')} />
      <ChoreGroup title="This week" chores={inGroup('This week')} />
      {houseLate.length > 0 && (
        <div className="border-t-2 border-dashed border-ink/15 pt-4">
          <ChoreGroup title="Running late in the house" chores={houseLate} />
        </div>
      )}
    </div>
  )
}
