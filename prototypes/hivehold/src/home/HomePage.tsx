import { DoodleBee } from '@/shell/DoodleBee'
import { PaperCard } from './PaperCard'

const MODES = [
  {
    href: 'test.html',
    title: 'Test mode',
    blurb: 'The usability study: participant setup, quizzes, survey and data export.',
  },
  {
    href: 'present.html',
    title: 'Present mode',
    blurb: 'The booth demo: the story with hints, start over and sound controls.',
  },
] as const

// The landing page (index.html): the facilitator picks Test or Present mode,
// or goes to the saved Test-mode results.
export function HomePage() {
  return (
    <PaperCard>
      <div className="flex flex-col items-center text-center font-hand">
        <DoodleBee size={64} className="-rotate-6" />
        <h1 className="mt-2 text-[56px] leading-none text-ink">Hivehold</h1>
        <p className="mt-2 text-[24px] leading-[32px] text-graphite">Pick a mode to start.</p>
      </div>
      <nav aria-label="Modes" className="mt-8 flex flex-col gap-4">
        {MODES.map((mode) => (
          <a
            key={mode.href}
            href={mode.href}
            className="group block rounded-xl border-2 border-graphite/70 px-5 py-4 transition-colors hover:bg-honey/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber"
          >
            <span className="flex items-baseline justify-between font-hand text-[32px] leading-none text-ink">
              {mode.title}
              <span aria-hidden className="text-graphite transition-transform group-hover:translate-x-1">
                →
              </span>
            </span>
            <span className="mt-2 block font-body text-[15px] leading-snug text-graphite">{mode.blurb}</span>
          </a>
        ))}
      </nav>
      <p className="mt-6 text-center font-body text-[14px] text-graphite">
        Missed a download?{' '}
        <a
          href="results.html"
          className="font-semibold text-ink underline decoration-graphite/50 underline-offset-2 hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber"
        >
          Saved results
        </a>
      </p>
    </PaperCard>
  )
}
