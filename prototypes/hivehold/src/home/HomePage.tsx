import { Desk } from '@/shell/Desk'
import { DoodleBee } from '@/shell/DoodleBee'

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

// The landing page (index.html): the facilitator picks Test or Present mode.
export function HomePage() {
  return (
    <Desk>
      <main className="flex min-h-full items-center justify-center px-4 py-12">
        <div className="w-full max-w-[560px] -rotate-[0.6deg] rounded-sm bg-paper px-6 py-10 shadow-[0_2px_0_rgba(31,26,20,0.08),0_18px_40px_-12px_rgba(31,26,20,0.35)] sm:px-10">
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
        </div>
      </main>
    </Desk>
  )
}
