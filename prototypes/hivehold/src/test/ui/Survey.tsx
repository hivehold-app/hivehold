import type { CSSProperties, ReactNode } from 'react'
import { Desk } from '@/shell/Desk'
import { LINE_HEIGHT } from '@/shell/NoteLine'
import type { Rating, Survey as SurveyAnswers } from '../export'
import { useSession } from '../session'

// A fresh notepad sheet on the desk, for the pages after the story.
const RULED: CSSProperties = {
  backgroundImage: `linear-gradient(90deg, transparent 42px, rgba(200,68,47,0.45) 42px, rgba(200,68,47,0.45) 44px, transparent 44px),
    repeating-linear-gradient(180deg, transparent 0, transparent ${LINE_HEIGHT - 1}px, rgba(120,142,168,0.32) ${LINE_HEIGHT - 1}px, rgba(120,142,168,0.32) ${LINE_HEIGHT}px)`,
}

export function PaperPage({ children }: { children: ReactNode }) {
  return (
    <Desk>
      <div className="flex min-h-full items-center justify-center px-4 py-8">
        <div
          className="w-full max-w-[560px] bg-paper pb-10 pl-[60px] pr-6 pt-10 font-hand text-ink shadow-[0_10px_24px_rgba(31,26,20,0.18)] min-[800px]:-rotate-1"
          style={RULED}
        >
          {children}
        </div>
      </div>
    </Desk>
  )
}

type RatingKey = 'findEase' | 'logEase' | 'swapEase'

// Interview Q1, Q5 and Q6 (spec §7.4), so the interview can go straight to "why".
const QUESTIONS: { key: RatingKey; text: string }[] = [
  { key: 'findEase', text: 'How easy was it to tell what you could do in the app?' },
  { key: 'logEase', text: 'How easy was it to log the chore as done?' },
  { key: 'swapEase', text: 'How easy was it to swap the chore with Jordan?' },
]

const HEX = 'M24 2 L44 13.5 L44 36.5 L24 48 L4 36.5 L4 13.5 Z'

function HexButton({ value, picked, onPick, label }: { value: number; picked: boolean; onPick: () => void; label: string }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={picked}
      aria-label={label}
      onClick={onPick}
      className="relative flex h-[52px] w-[50px] shrink-0 items-center justify-center focus-visible:outline-2 focus-visible:outline-amber"
    >
      <svg aria-hidden viewBox="0 0 48 50" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <path
          d={HEX}
          className={picked ? 'fill-honey stroke-ink' : 'fill-paper stroke-graphite/70'}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      </svg>
      <span className="relative font-hand text-[26px] leading-none">{value}</span>
    </button>
  )
}

function Scale({ question, value, onChange }: { question: string; value: Rating; onChange: (r: Rating) => void }) {
  return (
    <fieldset className="mb-6">
      <legend className="mb-2 text-[26px] leading-[34px]">{question}</legend>
      <div role="radiogroup" aria-label={question} className="flex items-center gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <HexButton
            key={n}
            value={n}
            picked={value === n}
            onPick={() => onChange(n as Rating)}
            label={`${n}${n === 1 ? ' (very hard)' : n === 5 ? ' (very easy)' : ''}`}
          />
        ))}
      </div>
      <div className="mt-1 flex w-[282px] justify-between font-ui text-[13px] text-graphite">
        <span>very hard</span>
        <span>very easy</span>
      </div>
    </fieldset>
  )
}

// The tester's one-minute survey (spec §7.4). "done" waits for the three ratings.
export function Survey() {
  const survey = useSession((s) => s.survey)
  const set = (patch: Partial<SurveyAnswers>) => useSession.getState().setSurvey(patch)
  const ready = QUESTIONS.every((q) => survey[q.key] !== null)

  return (
    <PaperPage>
      <h1 className="mb-6 text-[40px] leading-[44px]">a few quick ones</h1>
      {QUESTIONS.map((q) => (
        <Scale key={q.key} question={q.text} value={survey[q.key]} onChange={(r) => set({ [q.key]: r })} />
      ))}
      <label className="block text-[26px] leading-[34px]">
        One word for Hivehold <span className="text-graphite">(optional)</span>
        <input
          type="text"
          value={survey.oneWord}
          onChange={(e) => set({ oneWord: e.target.value })}
          maxLength={40}
          autoComplete="off"
          className="mt-1 block w-[240px] border-b-2 border-graphite/40 bg-transparent font-hand text-[26px] leading-[34px] outline-none focus:border-graphite"
        />
      </label>
      <div className="mt-8 flex justify-end">
        <button
          type="button"
          disabled={!ready}
          onClick={() => useSession.getState().finishSurvey()}
          className="rounded-full border-2 border-ink/70 px-6 text-[28px] leading-[40px] transition-opacity hover:bg-honey/40 disabled:opacity-40"
        >
          done
        </button>
      </div>
    </PaperPage>
  )
}
