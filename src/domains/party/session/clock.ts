/**
 * The server's clock, estimated from a few round trips.
 *
 * @module domains/party/session/clock
 * @remarks
 * Everyone derives the position from the same clock, so a device whose own
 * clock is minutes off still plays the same second. The fastest round trip
 * has the least room for error, so it wins.
 */
const SAMPLES = 4

let offsetMs = 0

export interface ClockSample {
  sentAt: number
  receivedAt: number
  serverTime: number
}

/** Milliseconds to add to this device's clock, from the fastest sample. */
export const pickOffset = (samples: readonly ClockSample[]): number => {
  const [best] = [...samples].sort(
    (a, b) => a.receivedAt - a.sentAt - (b.receivedAt - b.sentAt)
  )
  if (!best) return 0
  return best.serverTime - (best.sentAt + best.receivedAt) / 2
}

const takeSample = async (): Promise<ClockSample | undefined> => {
  const sentAt = Date.now()
  try {
    const response = await fetch('/api/party-rooms/time', { cache: 'no-store' })
    if (!response.ok) return
    const { data } = await response.json()
    return { sentAt, receivedAt: Date.now(), serverTime: data.serverTime }
  } catch {
    // Offline for a moment: the clock keeps its last estimate.
  }
}

/** Measures the server's clock; keeps the last estimate when it cannot. */
export const syncClock = async (): Promise<void> => {
  const samples: ClockSample[] = []
  for (let index = 0; index < SAMPLES; index++) {
    const sample = await takeSample()
    if (sample) samples.push(sample)
  }
  if (samples.length > 0) offsetMs = pickOffset(samples)
}

/** Now, on the server's clock. */
export const serverNow = (): number => Date.now() + offsetMs
