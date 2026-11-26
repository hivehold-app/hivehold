import { useEffect, useState } from 'react'

// Outer frame size: the 393 × 852 screen plus a 12 px bezel on each side.
export const FRAME_WIDTH = 417
export const FRAME_HEIGHT = 876

const GUTTER = 16 // px kept clear on each side on narrow screens

const fit = () =>
  Math.min(1, (0.88 * window.innerHeight) / FRAME_HEIGHT, (window.innerWidth - 2 * GUTTER) / FRAME_WIDTH)

// The phone renders at native pt size and is scaled to ≤ 88% of the viewport
// height, and narrow enough to fit the viewport width with a gutter.
export function useFitScale(): number {
  const [scale, setScale] = useState(fit)
  useEffect(() => {
    const onResize = () => setScale(fit())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return scale
}
