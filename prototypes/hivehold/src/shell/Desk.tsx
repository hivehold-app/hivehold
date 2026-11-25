import type { ReactNode } from 'react'

// Classic honeycomb tile: one hexagon plus the stem that links it to the next row.
const HEX_TILE = 'M28 66L0 50L0 16L28 0L56 16L56 50L28 66L28 100'

// The page background: desk colour, a fine paper-fibre grain and a honeycomb
// pressed so faintly into it that it reads as texture, not pattern.
export function Desk({ children }: { children: ReactNode }) {
  return (
    <div className="relative h-dvh w-full overflow-x-hidden overflow-y-auto bg-desk min-[800px]:overflow-hidden">
      <svg aria-hidden className="pointer-events-none fixed inset-0 h-full w-full">
        <defs>
          <filter id="desk-fibre">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={3} stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <pattern id="desk-hex-light" width="56" height="100" patternUnits="userSpaceOnUse">
            <path d={HEX_TILE} fill="none" stroke="#fff" strokeOpacity={0.45} strokeWidth={1.5} />
          </pattern>
          <pattern id="desk-hex-shade" width="56" height="100" patternUnits="userSpaceOnUse" x="1" y="1">
            <path d={HEX_TILE} fill="none" className="stroke-ink" strokeOpacity={0.05} strokeWidth={1.5} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" filter="url(#desk-fibre)" opacity={0.09} style={{ mixBlendMode: 'multiply' }} />
        <rect width="100%" height="100%" fill="url(#desk-hex-shade)" />
        <rect width="100%" height="100%" fill="url(#desk-hex-light)" />
      </svg>
      <div className="relative h-full">{children}</div>
    </div>
  )
}
