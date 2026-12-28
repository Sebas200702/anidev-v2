/**
 * Synthetic subtitle cue times for alignment tests.
 *
 * @module domains/player/__tests__/support/cue-lists
 */

/** Small deterministic generator, so a failing case can be replayed. */
const random = (seed: number) => {
  let state = seed
  return () => {
    state = (state * 48271) % 2147483647
    return state / 2147483647
  }
}

/** Cue start times of one episode: a line every 1.2 to 7 seconds. */
export const cueStarts = (seed: number, duration = 1400): number[] => {
  const next = random(seed)
  const starts: number[] = []
  for (let at = 5 + next() * 5; at < duration; at += 1.2 + next() * 5.8)
    starts.push(Math.round(at * 1000) / 1000)
  return starts
}

/** A WebVTT file with one spoken line at each start. */
export const toVtt = (starts: readonly number[]): string => {
  const stamp = (seconds: number) =>
    new Date(Math.round(seconds * 1000)).toISOString().slice(11, 23)
  const blocks = starts.map(
    (at, index) => `${stamp(at)} --> ${stamp(at + 1)}\nLine ${index}`
  )
  return `WEBVTT\n\n${blocks.join('\n\n')}\n`
}
