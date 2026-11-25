import { useRef, useState, type FormEvent } from 'react'
import { motion, type Variants } from 'motion/react'
import { RadioGroup } from 'radix-ui'
import { checkAnswer } from '../checkAnswer'
import { RETRY_LINES, type Quiz } from '../quizzes'

const REST = { opacity: 1, scale: 1, rotate: -1.5, x: 0, y: 0 }
const SHAKE = { ...REST, x: [0, -7, 6, -4, 3, 0], transition: { duration: 0.45 } }

// Two identical shakes, so switching between them replays it on every miss.
const VARIANTS: Variants = {
  hidden: { opacity: 0, scale: 1.12, rotate: -5, x: 0, y: 0 },
  rest: { ...REST, transition: { type: 'spring', stiffness: 520, damping: 22 } },
  shakeA: SHAKE,
  shakeB: SHAKE,
  // Lifts from the bottom corner and curls away up and to the right.
  peel: { opacity: 0, scale: 0.92, rotate: 10, x: 44, y: -36, transition: { duration: 0.5, ease: 'easeIn' } },
}

// A pale sticky note over the ruled paper.
const STICKY_BG = 'color-mix(in srgb, var(--color-honey) 50%, white)'

// The quiz sticky (spec §7.2). A miss shakes the note and writes a neutral
// red-pencil line beside it (no hints, unlimited tries); a picked option is
// struck through so it can't be chosen again. The right answer peels the note
// off, then calls onCorrect. Empty answers are not attempts.
export function StickyQuiz({
  quiz,
  onAttempt,
  onCorrect,
}: {
  quiz: Quiz
  onAttempt: (answer: string, correct: boolean) => void
  onCorrect: () => void
}) {
  const [choice, setChoice] = useState('')
  const [text, setText] = useState('')
  const [struck, setStruck] = useState<string[]>([])
  const [misses, setMisses] = useState(0)
  const [peeling, setPeeling] = useState(false)
  const finished = useRef(false)

  const answer = (quiz.kind === 'mc' ? choice : text).trim()

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (peeling) return
    const correct = checkAnswer(quiz, answer)
    if (correct === null) return
    onAttempt(answer, correct)
    if (correct) {
      setPeeling(true)
      return
    }
    setMisses((m) => m + 1)
    if (quiz.kind === 'mc') {
      setStruck((s) => [...s, answer])
      setChoice('')
    }
  }

  return (
    <motion.form
      data-testid="sticky"
      onSubmit={submit}
      className="relative w-[min(100%,260px)] px-4 pb-3 pt-3 shadow-[2px_8px_14px_rgba(31,26,20,0.22)]"
      style={{ background: STICKY_BG, transformOrigin: '0% 0%' }}
      variants={VARIANTS}
      initial="hidden"
      animate={peeling ? 'peel' : misses === 0 ? 'rest' : misses % 2 ? 'shakeA' : 'shakeB'}
      onAnimationComplete={(name) => {
        if (name !== 'peel' || finished.current) return
        finished.current = true
        onCorrect()
      }}
    >
      <p className="font-hand text-[24px] leading-[28px] text-ink">{quiz.question}</p>

      {quiz.kind === 'mc' ? (
        <RadioGroup.Root
          value={choice}
          onValueChange={setChoice}
          aria-label={quiz.question}
          className="mt-2 flex flex-col gap-1"
        >
          {quiz.options.map((option) => {
            const out = struck.includes(option)
            return (
              <RadioGroup.Item
                key={option}
                value={option}
                disabled={out || peeling}
                className="group flex items-center gap-2 text-left font-hand text-[24px] leading-[30px] text-ink outline-none focus-visible:underline disabled:text-ink/45"
              >
                {/* A hand-drawn ring, filled in when picked. */}
                <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4 shrink-0 text-graphite">
                  <path
                    d="M10 2.5 C15 2.2 17.8 5.6 17.5 10.2 C17.2 14.8 13.9 17.7 9.6 17.5 C5.2 17.3 2.3 14 2.5 9.6 C2.7 5.6 5.6 2.7 10.6 2.9"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.6}
                    strokeLinecap="round"
                  />
                  <RadioGroup.Indicator asChild>
                    <circle cx="10" cy="10" r="4.2" className="fill-ink" />
                  </RadioGroup.Indicator>
                </svg>
                <span className={out ? 'line-through decoration-redpencil/60 decoration-2' : undefined}>{option}</span>
              </RadioGroup.Item>
            )
          })}
        </RadioGroup.Root>
      ) : (
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={peeling}
          aria-label={quiz.question}
          autoComplete="off"
          spellCheck={false}
          className="mt-2 w-full border-b-2 border-graphite/40 bg-transparent font-hand text-[24px] leading-[32px] text-ink outline-none focus:border-graphite"
        />
      )}

      {/* The red-pencil note gets its own row above the button, so the two never overlap. */}
      {misses > 0 && !peeling && (
        <motion.p
          key={misses}
          data-testid="retry-note"
          aria-live="polite"
          className="mt-2 rotate-[-2deg] font-pencil text-[22px] leading-[28px] text-redpencil"
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          {RETRY_LINES[(misses - 1) % RETRY_LINES.length]}
        </motion.p>
      )}

      <div className="mt-2 flex justify-end">
        <button
          type="submit"
          disabled={!answer || peeling}
          className="rounded-full border-2 border-ink/70 px-4 font-hand text-[24px] leading-[30px] text-ink transition-opacity disabled:opacity-40"
        >
          that's it
        </button>
      </div>
    </motion.form>
  )
}
