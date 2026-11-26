import confetti from 'canvas-confetti'

// Built on first use: shapeFromPath needs a canvas, which tests don't have.
let hexagon: confetti.Shape | null = null

export function hexConfetti(): void {
  hexagon ??= confetti.shapeFromPath({ path: 'M10 0 L18.66 5 L18.66 15 L10 20 L1.34 15 L1.34 5 Z' })
  void confetti({
    particleCount: 70,
    spread: 75,
    startVelocity: 38,
    origin: { y: 0.6 },
    shapes: [hexagon],
    scalar: 1.3,
    colors: ['#FFC529', '#FF8A1F', '#FFF8EC'],
    disableForReducedMotion: true,
  })
}
