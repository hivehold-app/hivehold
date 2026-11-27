import { HexAvatar } from '../components/HexAvatar'
import { useApp } from '../store'
import { Tappable } from '../track'
import type { LogbookRow, Person } from '../types'

// R9: `what` is shown as written; a cover gets its "on X's behalf" note unless
// the text already says so.
function describe(row: LogbookRow, people: Person[]): string {
  if (!row.onBehalfOf || row.what.includes('behalf')) return row.what
  return `${row.what} · on ${people.find((p) => p.id === row.onBehalfOf)!.name}'s behalf`
}

// Display only: the house's history, newest first, this session's rows on top.
export function Logbook() {
  const logbook = useApp((s) => s.logbook)
  const people = useApp((s) => s.people)

  return (
    <div className="flex flex-col gap-4 px-5 pb-6 pt-2">
      <h1 className="font-display text-[28px] font-semibold text-ink">Logbook</h1>
      <ul className="flex flex-col gap-2">
        {logbook.map((row) => {
          const who = people.find((p) => p.id === row.who)!
          return (
            <li key={row.id}>
              <Tappable
                id={`logbook.row.${row.id}`}
                locked
                className="flex w-full items-center gap-3 rounded-2xl border-2 border-ink/20 bg-white/85 px-3 py-2.5 text-left"
              >
                <HexAvatar person={who} size={32} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-body text-[16px] font-bold leading-snug text-ink">{describe(row, people)}</span>
                  <span className="font-body text-[13px] text-graphite">{`${who.name} · ${row.when}`}</span>
                </span>
              </Tappable>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
