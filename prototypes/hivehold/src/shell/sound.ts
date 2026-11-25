// Three tiny effects synthesized with Web Audio, so nothing is downloaded and
// nothing needs licensing. Off by default; every call is a silent no-op when
// sound is off or the browser has no AudioContext.

let enabled = false
let ctx: AudioContext | null = null
let noise: AudioBuffer | null = null

function audio(): AudioContext | null {
  if (!enabled) return null
  if (!ctx) {
    const AC = typeof window === 'undefined' ? undefined : window.AudioContext
    if (!AC) return null
    ctx = new AC()
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

// One second of white noise, shared by the scribble and the page turn.
function noiseBuffer(ac: AudioContext): AudioBuffer {
  if (noise) return noise
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return noise
}

function envelope(ac: AudioContext, start: number, peak: number, attack: number, release: number): GainNode {
  const gain = ac.createGain()
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(peak, start + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + attack + release)
  gain.connect(ac.destination)
  return gain
}

function play(effect: (ac: AudioContext) => void): void {
  try {
    const ac = audio()
    if (ac) effect(ac)
  } catch {
    // Sound is decoration: never let it break the page.
  }
}

// Pencil scratch: a few short band-passed noise bursts across ~450 ms.
function scribble(ac: AudioContext): void {
  const t = ac.currentTime
  for (let i = 0; i < 4; i++) {
    const start = t + i * 0.11
    const src = ac.createBufferSource()
    src.buffer = noiseBuffer(ac)
    const band = ac.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 2600 + Math.random() * 1400
    band.Q.value = 1.2
    src.connect(band).connect(envelope(ac, start, 0.18, 0.01, 0.07))
    src.start(start, Math.random() * 0.5, 0.1)
  }
}

// Page turn: one noise swish whose band sweeps upward.
function page(ac: AudioContext): void {
  const t = ac.currentTime
  const src = ac.createBufferSource()
  src.buffer = noiseBuffer(ac)
  const band = ac.createBiquadFilter()
  band.type = 'bandpass'
  band.Q.value = 0.8
  band.frequency.setValueAtTime(700, t)
  band.frequency.exponentialRampToValueAtTime(4200, t + 0.4)
  src.connect(band).connect(envelope(ac, t, 0.25, 0.08, 0.38))
  src.start(t, 0, 0.5)
}

// "bzzz!": a sawtooth around 180 Hz wobbled by a 30 Hz vibrato, 700 ms.
function bzzz(ac: AudioContext): void {
  const t = ac.currentTime
  const osc = ac.createOscillator()
  osc.type = 'sawtooth'
  osc.frequency.value = 180
  const lfo = ac.createOscillator()
  lfo.frequency.value = 30
  const depth = ac.createGain()
  depth.gain.value = 14
  lfo.connect(depth).connect(osc.frequency)
  const soften = ac.createBiquadFilter()
  soften.type = 'lowpass'
  soften.frequency.value = 1400
  osc.connect(soften).connect(envelope(ac, t, 0.12, 0.05, 0.65))
  osc.start(t)
  lfo.start(t)
  osc.stop(t + 0.7)
  lfo.stop(t + 0.7)
}

export const sound = {
  get enabled() {
    return enabled
  },
  setEnabled(v: boolean) {
    enabled = v
  },
  scribble: () => play(scribble),
  page: () => play(page),
  bzzz: () => play(bzzz),
}
