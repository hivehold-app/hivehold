import { CaretRight, Gear, Plus } from '@phosphor-icons/react'
import { ChoreRow, lateLabel } from '../components/ChoreRow'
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

const HOLDING_BACK_MAX = 2

// Why the hive isn't full: every late chore, shown inside the meter card so the
// cause sits next to the number. Shows a calm line when nothing is late.
function HoldingBack({ late, clock }: { late: Chore[]; clock: Clock }) {
  const people = useApp((s) => s.people)
  const shown = late.slice(0, HOLDING_BACK_MAX)
  const extra = late.length - shown.length
  return (
    <section aria-label="Holding the hive back" className="border-t-2 border-dashed border-ink/15 px-3 pb-2.5 pt-2">
      {late.length === 0 ? (
        <p className="py-1 font-body text-[13px] font-semibold text-graphite">Nothing is holding the hive back.</p>
      ) : (
        <>
          <h2 className="pb-0.5 font-body text-[12px] font-bold uppercase tracking-wide text-graphite">Holding the hive back</h2>
          <ul className="flex flex-col">
            {shown.map((c) => (
              <li key={c.id}>
                <Tappable
                  id={`home.late.${c.id}.open`}
                  onTap={() => useApp.getState().push({ id: 'chore', choreId: c.id })}
                  className="-mx-1 flex min-h-11 items-center gap-2 rounded-xl px-1 text-left"
                >
                  <HexAvatar person={people.find((p) => p.id === c.owner)!} size={24} />
                  <span className="min-w-0 flex-1 truncate font-body text-[15px] font-bold text-ink">{c.name}</span>
                  <span className="shrink-0 rounded-full bg-late px-2 py-0.5 font-body text-[12px] font-bold text-white">
                    {lateLabel(c, clock)}
                  </span>
                  <CaretRight size={16} weight="bold" className="shrink-0 text-graphite" aria-hidden="true" />
                </Tappable>
              </li>
            ))}
          </ul>
          {extra > 0 && (
            <Tappable
              id="home.late.more"
              onTap={() => useApp.getState().selectTab('hive')}
              className="-mx-1 flex min-h-11 items-center px-1 font-body text-[13px] font-bold text-graphite"
            >
              {`+${extra} more in the hive`}
            </Tappable>
          )}
        </>
      )}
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
  // Others' first: Maya's own late chores are also in her list below.
  const late = chores
    .filter((c) => choreStatus(c, clock) === 'late')
    .sort((a, b) => Number(a.owner === 'maya') - Number(b.owner === 'maya'))

  return (
    <div className="flex flex-col gap-5 px-5 pb-6 pt-2">
      <header className="grid grid-cols-[1fr_auto_1fr] items-center">
        <Tappable id="home.profile" locked className="flex h-11 w-11 items-center justify-center justify-self-start rounded-full">
          <HexAvatar person={maya} size={38} />
        </Tappable>
        <span className="font-display text-[22px] font-semibold text-ink">Hivehold</span>
        <div className="flex items-center justify-self-end gap-1">
          {/* Hover: light highlight now, a speech-bubble tag after a short delay. */}
          <div className="group relative flex items-center rounded-full px-1.5 py-0.5 transition-colors hover:bg-honey/30">
            <StreakBadge streak={maya.streak} large />
            <div
              role="tooltip"
              className="pointer-events-none absolute right-0 top-full z-20 mt-2.5 whitespace-nowrap rounded-2xl rounded-tr-sm border-2 border-ink bg-white px-3 py-1.5 font-body text-[14px] font-semibold text-ink opacity-0 shadow-[0_3px_0_var(--color-ink)] transition-opacity duration-200 group-hover:opacity-100 group-hover:delay-500"
            >
              <span
                aria-hidden="true"
                className="absolute -top-[7px] right-4 h-3 w-3 rotate-45 border-l-2 border-t-2 border-ink bg-white"
              />
              Great streak, keep it going!
            </div>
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

      <HiveMeter health={health} start={HEALTH_START} id="home.meter" footer={<HoldingBack late={late} clock={clock} />} />

      <div className="flex items-center justify-between">
        <h1 className="font-display text-[24px] font-semibold text-ink">Your chores</h1>
        <ChunkyButton id="home.add" onTap={() => useApp.getState().openSheet('add')} className="flex items-center gap-1 px-3 py-1.5 text-[15px]">
          <Plus size={18} weight="bold" aria-hidden="true" />
          Add chore
        </ChunkyButton>
      </div>

      <ChoreGroup title="Late" chores={inGroup('Late')} />
      <ChoreGroup title="Today" chores={inGroup('Today')} />
      <ChoreGroup title="This week" chores={inGroup('This week')} />
    </div>
  )
}
