import { useState } from 'react'
import { ChunkyButton } from '../components/ChunkyButton'
import { HexAvatar } from '../components/HexAvatar'
import { useApp } from '../store'
import { Tappable } from '../track'
import type { Day, Person, PersonId } from '../types'
import { chipClass } from './AddChoreSheet'
import { Sheet } from './Sheet'

// From each housemate's calendar; no entry for the day means they're free.
export function availability(p: Person, day: Day): { text: string; tone: string } {
  const a = p.availability[day] ?? 'free'
  if (a === 'away') return { text: 'Away', tone: 'bg-graphite/15 text-graphite' }
  if (a === 'busy') return { text: `Busy ${day}`, tone: 'bg-late/15 text-late' }
  return { text: `Free ${day}`, tone: 'bg-done/15 text-done' }
}

// choreId comes as a prop so the sheet keeps its chore while sliding out.
export function SwapSheet({ choreId }: { choreId: string }) {
  const chore = useApp((s) => s.chores.find((c) => c.id === choreId))
  const people = useApp((s) => s.people)
  const [to, setTo] = useState<PersonId | null>(null)
  const [offer, setOffer] = useState<'dishes' | null>(null)
  const [tried, setTried] = useState(false)
  if (!chore) return null

  const others = people.filter((p) => p.id !== chore.owner)
  const pick = (id: PersonId) => {
    setTo(id)
    setTried(false)
    if (id !== 'jordan') setOffer(null)
  }
  const send = () => {
    if (to === null) {
      setTried(true)
      return
    }
    const app = useApp.getState()
    app.requestSwap(chore.id, to, offer)
    app.closeSheet()
  }

  return (
    <Sheet id="swap" title="Who can cover?" subtitle={chore.name}>
      <div className="flex flex-col gap-2">
        {others.map((p) => {
          const chip = availability(p, chore.day)
          const on = to === p.id
          return (
            <Tappable
              key={p.id}
              id={`swap.person.${p.id}`}
              onTap={() => pick(p.id)}
              className={`flex items-center gap-3 rounded-2xl border-2 border-ink px-3 py-2.5 text-left ${
                on ? 'bg-honey/40 shadow-[0_3px_0_var(--color-ink)]' : 'bg-white'
              }`}
            >
              <HexAvatar person={p} size={40} antennae />
              <span className="flex-1 font-display text-[19px] font-semibold text-ink">{p.name}</span>
              <span className={`whitespace-nowrap rounded-full px-2.5 py-1 font-body text-[13px] font-bold ${chip.tone}`}>
                {chip.text}
              </span>
            </Tappable>
          )
        })}
      </div>

      {to !== null && (
        <div className="flex flex-col gap-2">
          <span className="font-display text-[15px] font-semibold uppercase tracking-wide text-graphite">Offer in return</span>
          <div className="flex flex-wrap gap-2">
            {to === 'jordan' && (
              <Tappable id="swap.offer.dishes" onTap={() => setOffer('dishes')} className={chipClass(offer === 'dishes')}>
                Jordan's Thu dishes
              </Tappable>
            )}
            <Tappable id="swap.offer.none" onTap={() => setOffer(null)} className={chipClass(offer === null)}>
              Nothing, just a favour
            </Tappable>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        {tried && to === null && (
          <p role="alert" className="font-body text-[13px] font-bold text-late">
            Pick a housemate above first.
          </p>
        )}
        <ChunkyButton id="swap.send" onTap={send} className={to === null ? 'opacity-40' : ''}>
          Send request
        </ChunkyButton>
      </div>
    </Sheet>
  )
}
