import type { Person } from '../types'

// A pointy-top hexagon centred on (cx, cy) with circumradius r; each corner is
// softened by a curve that starts `round` of the way along its two edges.
export function roundedHexPath(cx: number, cy: number, r: number, round = 0.2): string {
  const v = Array.from({ length: 6 }, (_, i) => {
    const a = ((60 * i - 90) * Math.PI) / 180
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)]
  })
  const toward = (from: number[], to: number[]) =>
    `${from[0] + (to[0] - from[0]) * round},${from[1] + (to[1] - from[1]) * round}`
  let d = `M${toward(v[0], v[1])}`
  for (let i = 1; i <= 6; i++) {
    const cur = v[i % 6]
    d += ` L${toward(cur, v[i - 1])} Q${cur[0]},${cur[1]} ${toward(cur, v[(i + 1) % 6])}`
  }
  return `${d} Z`
}

// A housemate: their colour plus their initial, never colour alone. With
// antennae it becomes a worker bee.
export function HexAvatar({ person, size = 44, antennae = false }: { person: Person; size?: number; antennae?: boolean }) {
  const top = antennae ? 12 : 0
  return (
    <svg
      width={size}
      height={(size * (100 + top)) / 100}
      viewBox={`0 ${-top} 100 ${100 + top}`}
      role="img"
      aria-label={person.name}
      className="shrink-0 overflow-visible"
    >
      {antennae && (
        <>
          <circle cx="36" cy="-4" r="5" className="fill-ink" />
          <circle cx="64" cy="-4" r="5" className="fill-ink" />
        </>
      )}
      <path d={roundedHexPath(50, 50, 47)} fill={person.color} className="stroke-ink" strokeWidth="5" />
      <text
        x="50"
        y="51"
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-white font-display"
        fontSize="44"
        fontWeight="600"
      >
        {person.initial}
      </text>
    </svg>
  )
}
