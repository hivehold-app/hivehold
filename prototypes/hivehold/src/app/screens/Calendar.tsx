import { HexAvatar } from '../components/HexAvatar'
import { formatTime } from '../components/ChoreRow'
import { useApp } from '../store'
import { Tappable } from '../track'
import type { Day } from '../types'

const DAYS: Day[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

// Display only: the week at a glance, a dot (colour + initial) per chore.
export function Calendar() {
  const chores = useApp((s) => s.chores)
  const people = useApp((s) => s.people)
  const today = useApp((s) => s.clock.day)
  const person = (id: string) => people.find((p) => p.id === id)!
  const todays = chores.filter((c) => c.day === today)

  return (
    <div className="flex flex-col gap-5 px-5 pb-6 pt-2">
      <h1 className="font-display text-[28px] font-semibold text-ink">This week</h1>

      <div className="flex justify-between gap-1">
        {DAYS.map((d) => {
          const on = d === today
          return (
            <Tappable
              key={d}
              id={`calendar.day.${d}`}
              locked
              as="div"
              className={`flex min-h-[112px] flex-1 flex-col items-center gap-1.5 rounded-2xl border-2 py-2 ${
                on ? 'border-ink bg-honey shadow-[0_3px_0_var(--color-ink)]' : 'border-ink/20 bg-white'
              }`}
            >
              <span aria-current={on ? 'date' : undefined} className="font-display text-[14px] font-semibold text-ink">
                {d}
              </span>
              {chores
                .filter((c) => c.day === d)
                .map((c) => {
                  const p = person(c.owner)
                  return (
                    <span
                      key={c.id}
                      title={`${p.name}: ${c.name}`}
                      className="flex h-[20px] w-[20px] items-center justify-center rounded-full border border-ink font-display text-[11px] font-semibold text-white"
                      style={{ backgroundColor: p.color }}
                    >
                      {p.initial}
                    </span>
                  )
                })}
            </Tappable>
          )
        })}
      </div>

      <section aria-label="Today" className="flex flex-col gap-2">
        <h2 className="font-display text-[15px] font-semibold uppercase tracking-wide text-graphite">Today</h2>
        <ul className="flex flex-col gap-2">
          {todays.map((c) => {
            const p = person(c.owner)
            return (
              <li key={c.id}>
                <Tappable
                  id={`calendar.chore.${c.id}`}
                  locked
                  className="flex w-full items-center gap-3 rounded-2xl border-2 border-ink bg-white px-3 py-2.5 text-left"
                >
                  <HexAvatar person={p} size={30} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className={`truncate font-body text-[16px] font-bold ${c.doneAt ? 'text-done line-through' : 'text-ink'}`}>
                      {c.name}
                    </span>
                    <span className="font-body text-[13px] text-graphite">
                      {c.dueTime ? `${p.name} · by ${formatTime(c.dueTime)}` : `${p.name} · any time`}
                    </span>
                  </span>
                </Tappable>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
