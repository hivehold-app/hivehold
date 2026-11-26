import { useState } from 'react'
import { ChunkyButton } from '../components/ChunkyButton'
import { HexAvatar } from '../components/HexAvatar'
import { dayIndex } from '../rules'
import { useApp } from '../store'
import { Tappable } from '../track'
import type { Day, PersonId } from '../types'
import { Sheet } from './Sheet'

const DAYS: Day[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const SUGGESTIONS = [
  { slug: 'water-plants', name: 'Water plants' },
  { slug: 'take-out-compost', name: 'Take out compost' },
  { slug: 'clean-oven', name: 'Clean oven' },
]

// Shared by both sheets: an outlined pill that fills with honey when picked.
export function chipClass(on: boolean): string {
  return `rounded-full border-2 border-ink px-3 py-1.5 font-body text-[15px] font-bold text-ink ${
    on ? 'bg-honey shadow-[0_2px_0_var(--color-ink)]' : 'bg-white'
  }`
}

const label = 'font-display text-[15px] font-semibold uppercase tracking-wide text-graphite'

export function AddChoreSheet() {
  const today = useApp((s) => s.clock.day)
  const people = useApp((s) => s.people)
  const [name, setName] = useState('')
  const [day, setDay] = useState<Day | null>(null)
  const [owner, setOwner] = useState<PersonId>('maya')

  // Tomorrow through Sunday. A chore has no week, so a wrapped Mon/Tue would
  // already count as late (rules.isOnTime).
  const week = DAYS.slice(dayIndex(today) + 1)
  const ready = name.trim() !== '' && day !== null

  const save = () => {
    if (!ready || day === null) return
    const app = useApp.getState()
    app.addChore({ name: name.trim(), day, owner })
    app.closeSheet()
    app.setQueen('Added. The hive thanks you.', 'cheerful')
  }

  return (
    <Sheet id="add" title="Add a chore">
      <div className="flex flex-col gap-2">
        <span className={label}>Chore</span>
        <Tappable id="add.name" as="div">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Descale the kettle"
            aria-label="Chore name"
            className="w-full rounded-2xl border-2 border-ink bg-white px-4 py-3 font-body text-[17px] font-semibold text-ink placeholder:text-graphite/60 focus:outline-none focus:ring-2 focus:ring-honey"
          />
        </Tappable>
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => (
            <Tappable key={s.slug} id={`add.suggest.${s.slug}`} onTap={() => setName(s.name)} className={chipClass(name === s.name)}>
              {s.name}
            </Tappable>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className={label}>Day</span>
        <div className="flex justify-between gap-1">
          {week.map((d) => (
            <Tappable
              key={d}
              id={`add.day.${d}`}
              onTap={() => setDay(d)}
              className={`${chipClass(day === d)} flex-1 px-0 text-center text-[14px]`}
            >
              {d}
            </Tappable>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className={label}>Who</span>
        <div className="flex gap-3">
          {people.map((p) => (
            <Tappable
              key={p.id}
              id={`add.owner.${p.id}`}
              onTap={() => setOwner(p.id)}
              className={`flex flex-col items-center gap-1 rounded-2xl p-1.5 ${owner === p.id ? 'bg-honey/50 ring-2 ring-ink' : ''}`}
            >
              <HexAvatar person={p} size={44} />
              <span className="font-body text-[13px] font-bold text-ink">{p.name}</span>
            </Tappable>
          ))}
        </div>
      </div>

      <ChunkyButton id="add.save" onTap={save} className={ready ? '' : 'opacity-40'}>
        Save
      </ChunkyButton>
    </Sheet>
  )
}
