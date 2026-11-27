import { useState, type ReactNode } from 'react'
import { HiveholdApp } from '@/app/HiveholdApp'
import { useApp } from '@/app/store'
import { Desk } from './Desk'
import { NoteLine } from './NoteLine'
import { Notepad, type ItemRenderer } from './Notepad'
import { PhoneFrame } from './phone/PhoneFrame'

export type { ItemRenderer }

// Lines waiting on an earlier one stay on the pad, just a touch fainter.
const defaultRenderItem: ItemRenderer = (item, { crossed, blocked }) => (
  <div className={blocked ? 'opacity-60' : undefined}>
    <NoteLine text={item.text} crossed={crossed} />
  </div>
)

// The page around the phone (spec §10). One tree for every width, so the app
// and the notepad mount once:
// ≥ 1100 px  notepad left of a centred phone, empty desk on the right;
// 800–1099   narrower notepad hanging off the desk edge, phone shifted right;
// < 800      phone only, with the notepad as a slim drawer across the top.
export function Shell({
  renderItem = defaultRenderItem,
  belowPad,
  overlay,
  ending,
}: {
  renderItem?: ItemRenderer
  belowPad?: ReactNode
  overlay?: ReactNode
  ending?: ReactNode
}) {
  const clock = useApp((s) => s.clock)
  const [drawerOpen, setDrawerOpen] = useState(false)

  return (
    <Desk>
      {/* Auto block margins centre each column, but collapse to zero when it is taller than
          the viewport, so the desk scrolls instead of clipping the top. */}
      <div className="flex min-h-full flex-col items-center gap-4 px-4 pb-6 min-[800px]:flex-row min-[800px]:items-stretch min-[800px]:gap-0 min-[800px]:px-0 min-[800px]:py-8">
        <aside className="w-full max-w-[420px] shrink-0 min-[800px]:my-auto min-[800px]:-ml-6 min-[800px]:w-[300px] min-[1100px]:ml-0 min-[1100px]:flex min-[1100px]:w-auto min-[1100px]:max-w-none min-[1100px]:flex-1 min-[1100px]:basis-0 min-[1100px]:justify-end min-[1100px]:pr-[2.5vw]">
          <div className="min-[1100px]:w-[clamp(300px,30vw,360px)]">
            <div
              className={`relative max-[799px]:-mx-1 max-[799px]:pt-1 ${
                drawerOpen ? '' : 'max-[799px]:max-h-[150px] max-[799px]:overflow-hidden'
              }`}
            >
              <Notepad renderItem={renderItem} ending={ending} />
              {!drawerOpen && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-linear-to-t from-paper to-transparent min-[800px]:hidden"
                />
              )}
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen((o) => !o)}
              aria-expanded={drawerOpen}
              className="mx-auto mt-0 block rounded-b-xl bg-paper px-5 pb-1 font-hand text-[22px] text-graphite shadow min-[800px]:hidden"
            >
              {drawerOpen ? 'fold the notes up' : 'read the notes'}
            </button>
            {/* Where the pad hangs off the desk edge, the controls line up with its text instead. */}
            {belowPad && <div className="mt-10 min-[800px]:max-[1099px]:pl-[56px]">{belowPad}</div>}
          </div>
        </aside>
        <main className="flex shrink-0 justify-center min-[800px]:my-auto min-[800px]:flex-1 min-[1100px]:flex-none">
          <PhoneFrame clock={clock}>
            <HiveholdApp />
          </PhoneFrame>
        </main>
        <div aria-hidden className="hidden min-[1100px]:block min-[1100px]:flex-1 min-[1100px]:basis-0" />
      </div>
      {overlay}
    </Desk>
  )
}
