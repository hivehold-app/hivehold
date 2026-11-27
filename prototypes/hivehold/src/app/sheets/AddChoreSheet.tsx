import { useState } from 'react'
import { ChunkyButton } from '../components/ChunkyButton'
import { HexAvatar } from '../components/HexAvatar'
import { dayIndex } from '../rules'
import { useApp } from '../store'
import { Tappable } from '../track'
import type { Day, PersonId } from '../types'
import { Sheet } from './Sheet'
import { availability } from './SwapSheet'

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
  const [tried, setTried] = useState(false)

  // Tomorrow through Sunday. A chore has no week, so a wrapped Mon/Tue would
  // already count as late (rules.isOnTime). Fall back to Mon–Thu if today is Sun.
  const remaining = DAYS.slice(dayIndex(today) + 1)
  const week = remaining.length > 0 ? remaining : (['Mon', 'Tue', 'Wed', 'Thu'] as Day[])
  const ready = name.trim() !== '' && day !== null

  const save = () => {
    if (!ready || day === null) {
      setTried(true)
      return
    }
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
            onChange={(e) => {
              setName(e.target.value)
              setTried(false)
            }}
            placeholder="e.g. Descale the kettle"
            aria-label="Chore name"
            className="w-full rounded-2xl border-2 border-ink bg-white px-4 py-3 font-body text-[17px] font-semibold text-ink placeholder:text-graphite/75 focus:outline-none focus:ring-2 focus:ring-amber"
          />
        </Tappable>
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => (
            <Tappable
              key={s.slug}
              id={`add.suggest.${s.slug}`}
              onTap={() => {
                setName(s.name)
                setTried(false)
              }}
              className={chipClass(name === s.name)}
            >
              {s.name}
            </Tappable>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className={label}>Day</span>
        <div className="flex justify-between gap-1.5">
          {week.map((d) => (
            <Tappable
              key={d}
              id={`add.day.${d}`}
              onTap={() => {
                setDay(d)
                setTried(false)
              }}
              className={`${chipClass(day === d)} flex-1 px-0 text-center text-[14px]`}
            >
              {d}
            </Tappable>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <span className={label}>Who</span>
          {day === null && <span className="font-body text-[12px] font-semibold text-graphite">Pick a day to see availability</span>}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {people.map((p) => {
            const chip = day ? availability(p, day) : null
            const on = owner === p.id
            return (
              <Tappable
                key={p.id}
                id={`add.owner.${p.id}`}
                onTap={() => setOwner(p.id)}
                className={`flex items-center gap-2.5 rounded-2xl border-2 border-ink px-2.5 py-2 text-left ${
                  on ? 'bg-honey/45 shadow-[0_2px_0_var(--color-ink)]' : 'bg-white'
                }`}
              >
                <HexAvatar person={p} size={36} />
                <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
                  <span className="truncate font-display text-[16px] font-semibold leading-tight text-ink">{p.name}</span>
                  {chip && (
                    <span className={`whitespace-nowrap rounded-full px-2 py-0.5 font-body text-[11px] font-bold leading-tight ${chip.tone}`}>
                      {chip.text}
                    </span>
                  )}
                </span>
              </Tappable>
            )
          })}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        {tried && !ready && (
          <p role="alert" className="font-body text-[13px] font-bold text-late">
            {name.trim() === '' && day === null
              ? 'Name the chore and pick a day to save.'
              : name.trim() === ''
                ? 'Enter a chore name to save.'
                : 'Pick a day to save.'}
          </p>
        )}
        <ChunkyButton id="add.save" onTap={save} className={ready ? '' : 'opacity-40'}>
          Save
        </ChunkyButton>
      </div>
    </Sheet>
  )
}
