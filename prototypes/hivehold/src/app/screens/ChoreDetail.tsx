import { motion } from 'motion/react'
import { CaretLeft } from '@phosphor-icons/react'
import { ChunkyButton } from '../components/ChunkyButton'
import { formatTime, lateLabel } from '../components/ChoreRow'
import { HexAvatar, roundedHexPath } from '../components/HexAvatar'
import { choreStatus } from '../rules'
import { useApp } from '../store'
import { Tappable } from '../track'
import type { Day } from '../types'

const DAY_NAMES: Record<Day, string> = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
  Sun: 'Sunday',
}

const STATUS_STYLE = {
  done: 'bg-done text-white',
  late: 'bg-late text-white',
  today: 'bg-honey text-ink',
  upcoming: 'bg-paper text-ink',
}

const PULSE_HEX = roundedHexPath(20, 20, 18, 0.22)

function WaitingFor({ name }: { name: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border-2 border-ink bg-white px-4 py-3">
      <motion.svg
        width="40"
        height="40"
        viewBox="0 0 40 40"
        aria-hidden="true"
        animate={{ scale: [1, 1.12, 1], opacity: [1, 0.55, 1] }}
        transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
      >
        <path d={PULSE_HEX} className="fill-honey stroke-ink" strokeWidth="2.5" />
      </motion.svg>
      <span className="font-body text-[16px] font-bold text-ink">{`Waiting for ${name}…`}</span>
    </div>
  )
}

// choreId comes as a prop so the screen keeps its chore while sliding out on pop.
export function ChoreDetail({ choreId }: { choreId: string }) {
  const chore = useApp((s) => s.chores.find((c) => c.id === choreId))
  const people = useApp((s) => s.people)
  const clock = useApp((s) => s.clock)
  const pendingSwap = useApp((s) => s.pendingSwap)
  if (!chore) return null

  const owner = people.find((p) => p.id === chore.owner)!
  const status = choreStatus(chore, clock)
  const statusText = {
    done: 'Done',
    late: lateLabel(chore, clock),
    today: 'Due today',
    upcoming: 'Coming up',
  }[status]
  const waiting = pendingSwap?.choreId === chore.id && pendingSwap.status === 'waiting'
  const canAct = chore.owner === 'maya' && status !== 'done'

  return (
    <div className="flex flex-col gap-5 px-5 pb-6 pt-2">
      <Tappable
        id="chore.back"
        onTap={() => useApp.getState().pop()}
        className="-ml-2 -my-1 flex min-h-[44px] items-center gap-0.5 self-start rounded-xl px-2 py-2 font-display text-[17px] font-medium text-ink"
      >
        <CaretLeft size={22} weight="bold" aria-hidden="true" />
        Back
      </Tappable>

      <div className="flex flex-col gap-3 rounded-3xl border-2 border-ink bg-white p-5 shadow-[0_3px_0_var(--color-ink)]">
        <h1 className="font-display text-[26px] font-semibold leading-tight text-ink">{chore.name}</h1>
        <div className="flex items-center gap-2">
          <HexAvatar person={owner} size={32} />
          <span className="font-body text-[16px] font-bold text-ink">{owner.name}</span>
        </div>
        <p className="font-body text-[16px] text-graphite">
          {chore.dueTime
            ? `${DAY_NAMES[chore.day]} · by ${formatTime(chore.dueTime)}`
            : `${DAY_NAMES[chore.day]} · any time`}
        </p>
        <span className={`self-start rounded-full px-3 py-1 font-body text-[14px] font-bold ${STATUS_STYLE[status]}`}>
          {statusText}
        </span>
      </div>

      {canAct && (
        <div className="flex flex-col gap-3">
          <ChunkyButton
            id={`chore.${chore.id}.log`}
            onTap={() => {
              useApp.getState().logChore(chore.id, 'detail')
              useApp.getState().pop()
            }}
          >
            Log done
          </ChunkyButton>
          {waiting ? (
            <WaitingFor name={people.find((p) => p.id === pendingSwap.to)!.name} />
          ) : (
            <ChunkyButton id={`chore.${chore.id}.swap`} tone="paper" onTap={() => useApp.getState().openSheet('swap', chore.id)}>
              Swap
            </ChunkyButton>
          )}
        </div>
      )}
    </div>
  )
}
