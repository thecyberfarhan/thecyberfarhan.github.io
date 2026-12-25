// The movement of the needle while a song from Spotify plays, from two things that are known: where the song is (milliseconds) and its published tempo.
// Not a measurement of the sound. Always the same for the same moment, so it follows a pause or a jump exactly
export function pulse(ms: number, bpm?: number): number {
  const s = ms / 1000, slow = 0.05 * Math.sin(s * 0.9) * Math.sin(s * 0.37); if (!bpm) return 0.3 + slow; // tempo not known: awake, but no beat that would be made up
  // above 150 the hand would only shiver: it takes every second beat, as a listener's foot does
  const b = (ms / 60000) * (bpm > 150 ? bpm / 2 : bpm), a = b % 1, half = (b * 2) % 1, bar = Math.floor(b) % 4; return Math.min(1, Math.max(0, 0.34 + (bar === 0 ? 0.5 : 0.38) * Math.exp(-5.5 * a) + 0.13 * Math.exp(-8 * half) + slow));
}
