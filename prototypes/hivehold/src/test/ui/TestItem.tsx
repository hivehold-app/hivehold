import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { isBlocked, useStory, visibleItems, type StoryState } from '@/story/engine'
import type { Item } from '@/story/types'
import { LINE_HEIGHT, NoteLine } from '@/shell/NoteLine'
import type { ItemRenderer } from '@/shell/Shell'
import { QUIZZES } from '../quizzes'
import { StickyQuiz } from './StickyQuiz'

type AttemptListener = (quizId: string, answer: string, correct: boolean) => void
let attemptListener: AttemptListener | null = null

// Where quiz attempts go (the Test session records them). The renderer's
// signature is fixed by the shell, so the listener is set from outside.
export function setAttemptListener(fn: AttemptListener | null): void {
  attemptListener = fn
}

// The quiz in hand: the first open, unblocked quiz on the page. Blocked lines
// are visible but must wait (action items before a quiz don't hold it up).
const activeQuizId = (s: StoryState): string | undefined =>
  s.phase === 'chapter'
    ? visibleItems(s).find((i) => i.kind === 'quiz' && !s.crossed[i.id] && !isBlocked(i, s))?.id
    : undefined

// A small pencil "?" in place of the hex bullet on quiz lines.
function QuizMarker() {
  return (
    <span
      aria-hidden
      data-testid="quiz-marker"
      className="mt-[2px] w-4 shrink-0 text-center font-pencil text-[22px] leading-[30px] text-graphite/80"
    >
      ?
    </span>
  )
}

// Rounds its content's height up to whole notepad lines, so the rules below stay aligned.
function RuledSlot({ children }: { children: ReactNode }) {
  const inner = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState<number>()

  useLayoutEffect(() => {
    const el = inner.current
    if (!el) return
    const update = () => setHeight(Math.ceil(el.offsetHeight / LINE_HEIGHT) * LINE_HEIGHT)
    update()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div style={{ height }}>
      <div ref={inner} className="pb-10 pt-1">
        {children}
      </div>
    </div>
  )
}

function TestLine({ item, crossed, blocked }: { item: Item; crossed?: 'done' | 'skipped'; blocked: boolean }) {
  const active = useStory((s) => activeQuizId(s) === item.id)
  const quiz = item.kind === 'quiz' ? QUIZZES[item.quizId] : undefined

  return (
    <div className={blocked ? 'opacity-60' : undefined}>
      <NoteLine text={item.text} crossed={crossed} marker={item.kind === 'quiz' ? <QuizMarker /> : undefined} />
      {quiz && active && (
        <RuledSlot>
          <StickyQuiz
            quiz={quiz}
            onAttempt={(answer, correct) => attemptListener?.(quiz.id, answer, correct)}
            onCorrect={() => useStory.getState().cross(item.id)}
          />
        </RuledSlot>
      )}
    </div>
  )
}

// Test mode's notepad line: action items as usual; quiz items get a "?" and,
// for the quiz in hand, the sticky note beneath the line. The phone stays usable.
export const TestItem: ItemRenderer = (item, state) => <TestLine item={item} {...state} />
