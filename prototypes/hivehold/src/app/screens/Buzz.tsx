import { ChunkyButton } from '../components/ChunkyButton'
import { QueenBee } from '../components/QueenBee'
import { Tappable } from '../track'
import type { QueenMood } from '../types'

// Scripted: the Queen's notes to the house this week, newest first.
const NOTES: { id: string; when: string; mood: QueenMood; line: string }[] = [
  { id: 'counters', when: 'Today 7:52 am', mood: 'proud', line: 'Jordan had the kitchen counters wiped before 8. Early bee energy.' },
  {
    id: 'bathroom',
    when: 'Yesterday 9:00 pm',
    mood: 'concerned',
    line: "The bathroom slipped past Tuesday. Sam, if this week's packed, a swap is always an option.",
  },
  { id: 'lightbulb', when: 'Yesterday 7:50 am', mood: 'cheerful', line: 'Sam fixed the hallway lightbulb nobody had on their list. Thank you!' },
  {
    id: 'compost',
    when: 'Mon 9:25 pm',
    mood: 'cheerful',
    line: 'Maya emptied the compost on Priya’s behalf while she’s away. That’s how a hive holds together.',
  },
]

// Display only: the Queen's note feed and a locked way to raise a concern.
export function Buzz() {
  return (
    <div className="flex flex-col gap-4 px-5 pb-6 pt-2">
      <h1 className="font-display text-[28px] font-semibold text-ink">Buzz</h1>
      <ul className="flex flex-col gap-3">
        {NOTES.map((n) => (
          <li key={n.id}>
            <Tappable id={`buzz.note.${n.id}`} locked className="flex w-full items-end gap-2 text-left">
              <QueenBee mood={n.mood} size={40} />
              <span className="flex flex-1 flex-col gap-1 rounded-2xl rounded-bl-sm border-2 border-ink bg-white px-3 py-2">
                <span className="font-body text-[15px] font-semibold leading-snug text-ink">{n.line}</span>
                <span className="font-body text-[12px] text-graphite">{n.when}</span>
              </span>
            </Tappable>
          </li>
        ))}
      </ul>
      <ChunkyButton id="buzz.concern" locked tone="paper" className="border-dashed opacity-75">
        Raise a concern
      </ChunkyButton>
    </div>
  )
}
