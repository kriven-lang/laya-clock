// One octave from the lower B to the upper B. E and F are adjacent.
export const kattai = ['½','1','1½','2','2½','3','4','4½','5','5½','6','6½','7']
const notes = ['B','C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B']
export const naturalStep = 8
export const validPitch = p => Number.isInteger(p) && p >= 0 && p < kattai.length
export function pitchLabel(p) {
  return validPitch(p) ? kattai[p]+' kattai · '+notes[p] : 'Original · ≈ G'
}
// Measured sustained Nam peak in strokes.mjs. The fallback Nam uses 475 Hz.
export function pitchRate(p, recorded = true) {
  if (!validPitch(p)) return 1
  return 440 * 2 ** ((p - 10) / 12) / (recorded ? 382.75 : 475)
}

// Resample only the voice, never the pattern or the metronome.
// Use the same Web Audio sampler for the WAV as for live playback.
export async function tuneBuffer(buffer, rate) {
  if (rate === 1) return buffer.getChannelData(0)
  const ctx = new OfflineAudioContext(1, Math.ceil(buffer.length / rate), buffer.sampleRate)
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.playbackRate.value = rate
  source.connect(ctx.destination)
  source.start()
  return (await ctx.startRendering()).getChannelData(0)
}
