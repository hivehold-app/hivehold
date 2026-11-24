import { useEffect, useState } from 'react'

// Outer frame size: the 393 × 852 screen plus a 12 px bezel on each side.
export const FRAME_WIDTH = 417
export const FRAME_HEIGHT = 876

const fit = () => Math.min(1, (0.88 * window.innerHeight) / FRAME_HEIGHT)

// The phone renders at native pt size and is scaled to ≤ 88% of the viewport height.
export function useFitScale(): number {
  const [scale, setScale] = useState(fit)
  useEffect(() => {
    const onResize = () => setScale(fit())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return scale
}
