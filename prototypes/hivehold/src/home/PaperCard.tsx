import type { ReactNode } from 'react'
import { Desk } from '@/shell/Desk'

// A sheet of paper on the honeycomb desk, shared by the facilitator pages.
export function PaperCard({ children }: { children: ReactNode }) {
  return (
    <Desk>
      <main className="flex min-h-full items-center justify-center px-4 py-12">
        <div className="w-full max-w-[560px] -rotate-[0.6deg] rounded-sm bg-paper px-6 py-10 shadow-[0_2px_0_rgba(31,26,20,0.08),0_18px_40px_-12px_rgba(31,26,20,0.35)] sm:px-10">
          {children}
        </div>
      </main>
    </Desk>
  )
}
