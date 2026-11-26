import type { ReactNode } from 'react'

// Classic honeycomb tile: one hexagon plus the stem that links it to the next row.
const HEX_TILE = 'M28 66L0 50L0 16L28 0L56 16L56 50L28 66L28 100'
const TILE_W = 56
const TILE_H = 100

// Warm line colours: a pale-honey highlight over an amber shadow, 1px apart.
const LINE_LIGHT = '#FFF1CF'
const LINE_SHADE = '#B9822A'

// A cell's outline relative to its centre (66 tall, 56 wide).
const cellPath = (cx: number, cy: number) =>
  `M${cx} ${cy - 33}L${cx + 28} ${cy - 17}L${cx + 28} ${cy + 17}L${cx} ${cy + 33}L${cx - 28} ${cy + 17}L${cx - 28} ${cy - 17}Z`

// Cheap deterministic hash, so the same cells are filled on every load.
const hash = (a: number, b: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return s - Math.floor(s)
}

// The tile draws two cell families: the hexagon itself (centred at 28, 33)
// and, between the stems, an offset cell (centred at 56, 83). A few of each
// get a faint honey fill, clustered a little so they read as a comb being
// filled rather than confetti.
const HONEY_CELLS = (() => {
  const cells: { d: string; opacity: number }[] = []
  for (let row = 0; row < 16; row++) {
    for (let col = 0; col < 48; col++) {
      for (const [ox, oy, k] of [
        [28, 33, 0],
        [56, 83, 1],
      ] as const) {
        const cluster = hash(Math.floor(col / 3), Math.floor(row / 2) + k * 0.5)
        const roll = hash(col + k * 0.37, row)
        if (cluster > 0.75 && roll < 0.4) {
          cells.push({
            d: cellPath(col * TILE_W + ox, row * TILE_H + oy),
            opacity: 0.08 + hash(row, col + k) * 0.12,
          })
        }
      }
    }
  }
  return cells
})()

// The page background: desk colour, a fine paper-fibre grain and a honeycomb
// drawn by a slightly unsteady hand in warm honey tones, with a few cells
// filled in. Kept faint enough that it reads as texture, not pattern.
export function Desk({ children }: { children: ReactNode }) {
  return (
    <div className="relative h-dvh w-full overflow-x-hidden overflow-y-auto bg-desk">
      <svg aria-hidden className="pointer-events-none fixed inset-0 h-full w-full">
        <defs>
          <filter id="desk-fibre">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={3} stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          {/* Bends every straight line a few pixels, like a hand-drawn comb. */}
          <filter id="desk-wobble" x="-2%" y="-2%" width="104%" height="104%">
            <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves={2} seed={7} />
            <feDisplacementMap in="SourceGraphic" scale={9}xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <pattern id="desk-hex-light" width={TILE_W} height={TILE_H} patternUnits="userSpaceOnUse">
            <path d={HEX_TILE} fill="none" stroke={LINE_LIGHT} strokeOpacity={0.7} strokeWidth={1.5} />
          </pattern>
          <pattern id="desk-hex-shade" width={TILE_W} height={TILE_H} patternUnits="userSpaceOnUse" x="1" y="1">
            <path d={HEX_TILE} fill="none" stroke={LINE_SHADE} strokeOpacity={0.22} strokeWidth={1.5} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" filter="url(#desk-fibre)" opacity={0.09} style={{ mixBlendMode: 'multiply' }} />
        <g filter="url(#desk-wobble)">
          {HONEY_CELLS.map((c, i) => (
            <path key={i} d={c.d} className="fill-honey" fillOpacity={c.opacity} />
          ))}
          <rect width="100%" height="100%" fill="url(#desk-hex-shade)" />
          <rect width="100%" height="100%" fill="url(#desk-hex-light)" />
        </g>
      </svg>
      <div className="relative h-full">{children}</div>
    </div>
  )
}
