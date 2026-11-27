import { motion } from 'motion/react'
import { choreStatus, dayIndex, lateDays } from '../rules'
import { useApp } from '../store'
import { Tappable } from '../track'
import type { Chore, Clock } from '../types'
import { HexAvatar, roundedHexPath } from './HexAvatar'

const HEX = roundedHexPath(16, 16, 14, 0.22)

// lateDays counts a chore late on its own day as 1, so that case reads "Late".
export function lateLabel(c: Chore, now: Clock): string {
  if (dayIndex(now.day) <= dayIndex(c.day)) return 'Late'
  const n = lateDays(c, now)
  return `${n} day${n === 1 ? '' : 's'} late`
}

// "21:00" → "9:00 pm".
export function formatTime(time: string): string {
  const [h, m] = time.split(':').map(Number)
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`
}

function HexCheck({ done }: { done: boolean }) {
  return (
    <motion.svg
      width="32"
      height="32"
      viewBox="0 0 32 32"
      aria-hidden="true"
      animate={done ? { scale: [1, 1.3, 0.92, 1] } : { scale: 1 }}
      transition={{ duration: 0.4 }}
    >
      <path d={HEX} strokeWidth="2.5" className={done ? 'fill-done stroke-ink' : 'fill-white stroke-ink'} />
      {done && (
        <motion.path
          d="M10 16.5 L14.5 21 L22 12"
          fill="none"
          stroke="white"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.25, delay: 0.1 }}
        />
      )}
    </motion.svg>
  )
}

// One chore: a hex checkbox for Maya's undone chores, then the row body that
// opens the chore detail. The owner's avatar is always shown. It reads the live
// chore so a row exiting under AnimatePresence (Hive) still shows the check-off;
// on removal it lingers a moment, then slides out.
export function ChoreRow({ chore: given, prefix, hideOwner = false }: { chore: Chore; prefix: 'home' | 'hive'; hideOwner?: boolean }) {
  const chore = useApp((s) => s.chores.find((c) => c.id === given.id)) ?? given
  const clock = useApp((s) => s.clock)
  const owner = useApp((s) => s.people.find((p) => p.id === chore.owner)!)
  const status = choreStatus(chore, clock)
  const done = status === 'done'
  const checkable = chore.owner === 'maya' && !done
  const when = chore.dueTime ? `${chore.day} · by ${formatTime(chore.dueTime)}` : chore.day

  return (
    <motion.li
      layout
      exit={{ opacity: 0, x: 24, transition: { delay: 0.5, duration: 0.25 } }}
      className="flex items-center gap-1.5"
    >
      {checkable ? (
        <Tappable
          id={`${prefix}.chore.${chore.id}.check`}
          onTap={() => useApp.getState().logChore(chore.id, prefix)}
          className="-mx-1.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
        >
          <span className="sr-only">{`Mark ${chore.name} done`}</span>
          <HexCheck done={false} />
        </Tappable>
      ) : (
        done &&
        chore.owner === 'maya' && (
          <span className="-mx-1.5 flex h-11 w-11 shrink-0 items-center justify-center">
            <HexCheck done />
          </span>
        )
      )}
      <Tappable
        id={`${prefix}.chore.${chore.id}.open`}
        onTap={() => useApp.getState().push({ id: 'chore', choreId: chore.id })}
        className={`flex min-w-0 flex-1 items-center gap-3 rounded-2xl border-2 px-3 py-2.5 text-left ${
          done ? 'border-done bg-done/10' : status === 'late' ? 'border-late bg-white' : 'border-ink bg-white'
        }`}
      >
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span
            className={`truncate font-body text-[16px] font-bold ${done ? 'text-done line-through' : 'text-ink'}`}
          >
            {chore.name}
          </span>
          <span className="flex items-center gap-2 font-body text-[13px] text-graphite">
            {when}
            {status === 'late' && (
              <span className="rounded-full bg-late px-2 py-0.5 text-[12px] font-bold text-white">
                {lateLabel(chore, clock)}
              </span>
            )}
          </span>
        </span>
        {!hideOwner && <HexAvatar person={owner} size={30} />}
      </Tappable>
    </motion.li>
  )
}
