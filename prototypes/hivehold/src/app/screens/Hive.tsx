import { AnimatePresence } from 'motion/react'
import { Plus } from '@phosphor-icons/react'
import { ChoreRow } from '../components/ChoreRow'
import { ChunkyButton } from '../components/ChunkyButton'
import { HexAvatar } from '../components/HexAvatar'
import { HiveMeter } from '../components/HiveMeter'
import { StreakBadge } from '../components/StreakBadge'
import { HEALTH_START } from '../rules'
import { useApp } from '../store'
import { Tappable } from '../track'

// Every bee in seed order (not ranked by streak), each with their undone chores.
export function Hive() {
  const health = useApp((s) => s.health)
  const people = useApp((s) => s.people)
  const chores = useApp((s) => s.chores)

  return (
    <div className="flex flex-col gap-4 px-5 pb-6 pt-2">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-[28px] font-semibold text-ink">The hive</h1>
        <ChunkyButton id="hive.add" onTap={() => useApp.getState().openSheet('add')} className="flex items-center gap-1 px-3 py-1.5 text-[15px]">
          <Plus size={18} weight="bold" aria-hidden="true" />
          Add chore
        </ChunkyButton>
      </div>
      <HiveMeter health={health} start={HEALTH_START} id="hive.meter" />
      {people.map((p) => {
        const theirs = chores.filter((c) => c.owner === p.id && !c.doneAt)
        return (
          <article
            key={p.id}
            aria-label={p.name}
            className="flex flex-col gap-3 rounded-3xl border-2 border-ink bg-white p-4 shadow-[0_3px_0_var(--color-ink)]"
          >
            <Tappable id={`hive.person.${p.id}`} locked className="flex items-center gap-3 text-left">
              <HexAvatar person={p} size={44} antennae />
              <span className="flex-1 font-display text-[20px] font-semibold text-ink">{p.name}</span>
              <StreakBadge streak={p.streak} />
            </Tappable>
            {/* Always mounted so a checked-off row can show its check, then exit. */}
            <ul className="flex flex-col gap-2">
              <AnimatePresence>
                {theirs.map((c) => (
                  <ChoreRow key={c.id} chore={c} prefix="hive" hideOwner />
                ))}
              </AnimatePresence>
            </ul>
            {theirs.length === 0 && <p className="font-body text-[14px] text-graphite">All caught up this week.</p>}
          </article>
        )
      })}
    </div>
  )
}
