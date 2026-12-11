/**
 * A short two-note chime for the end of rest while the app is open. iOS only lets a page play
 * sound after a tap, so `unlockAudio` runs on the first set you check off.
 * (Alerts while the phone is locked need push notifications: phase 4.)
 */
let context: AudioContext | undefined

export function unlockAudio(): void {
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') void context.resume()
  } catch {
    // No audio available; the timer still shows on screen.
  }
}

export function chime(): void {
  if (!context || context.state !== 'running' || document.visibilityState !== 'visible') return
  const start = context.currentTime
  ;[880, 1320].forEach((frequency, i) => {
    const osc = context!.createOscillator()
    const gain = context!.createGain()
    osc.frequency.value = frequency
    gain.gain.setValueAtTime(0.0001, start + i * 0.18)
    gain.gain.exponentialRampToValueAtTime(0.25, start + i * 0.18 + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + i * 0.18 + 0.35)
    osc.connect(gain).connect(context!.destination)
    osc.start(start + i * 0.18)
    osc.stop(start + i * 0.18 + 0.4)
  })
}
