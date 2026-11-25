// The pencil-sketch bee from the notepad: a striped circle, two looped wings
// and a stinger dot. Abstract on purpose (no realistic bee imagery).
export function DoodleBee({ size = 56, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 64 56"
      width={size}
      height={(size * 56) / 64}
      className={`text-graphite ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M26 24 C14 4 2 12 10 22 C14 27 22 26 26 24 Z" />
      <path d="M34 22 C40 2 56 6 50 18 C47 24 39 25 34 22 Z" />
      <circle cx="31" cy="35" r="14" className="fill-honey/55" />
      <path d="M24 23.5 C22 30 22 40 25 47" />
      <path d="M32 21 C30 28 30 42 33 49" />
      <circle cx="41" cy="31" r="1.6" fill="currentColor" />
      <path d="M45 35 C47 36 49 35 50 34" />
      <circle cx="16" cy="38" r="1.2" fill="currentColor" />
    </svg>
  )
}
