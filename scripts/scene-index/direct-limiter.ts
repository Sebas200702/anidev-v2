/**
 * Per-host concurrency limiter for direct downloads: halves on errors,
 * recovers slowly, and logs a summary line per host every 60 s.
 *
 * @module scripts/scene-index/direct-limiter
 */

/** Max requests in flight per host (per process). */
export const HOST_MAX = 32
const HALVE_COOLDOWN_MS = 2000
const RECOVER_AFTER = 40
const REPORT_MS = 60_000

interface Host {
  limit: number
  inflight: number
  waiters: (() => void)[]
  reqs: number
  bytes: number
  errors: number
  okRun: number
  lastHalved: number
}

const hosts = new Map<string, Host>()
let reportedAt = Date.now()
let timer: ReturnType<typeof setInterval> | null = null

const stateOf = (host: string): Host => {
  let h = hosts.get(host)
  if (!h) {
    h = {
      limit: HOST_MAX,
      inflight: 0,
      waiters: [],
      reqs: 0,
      bytes: 0,
      errors: 0,
      okRun: 0,
      lastHalved: 0,
    }
    hosts.set(host, h)
    timer ??= setInterval(report, REPORT_MS)
    timer.unref()
  }
  return h
}

const pump = (h: Host) => {
  while (h.waiters.length > 0 && h.inflight < h.limit) {
    h.inflight++
    ;(h.waiters.shift() as () => void)()
  }
}

/** Waits for a slot on `host`; pair with {@link release}. */
export const acquire = (host: string): Promise<void> => {
  const h = stateOf(host)
  if (h.inflight < h.limit) {
    h.inflight++
    return Promise.resolve()
  }
  return new Promise((resolve) => h.waiters.push(resolve))
}

/** Frees the slot and records the outcome (`bytes` on success, else an error). */
export const release = (host: string, outcome: { bytes: number } | 'error') => {
  const h = stateOf(host)
  h.inflight--
  h.reqs++
  if (outcome === 'error') {
    h.errors++
    h.okRun = 0
    if (Date.now() - h.lastHalved > HALVE_COOLDOWN_MS) {
      h.limit = Math.max(1, Math.floor(h.limit / 2))
      h.lastHalved = Date.now()
    }
  } else {
    h.bytes += outcome.bytes
    if (++h.okRun >= RECOVER_AFTER && h.limit < HOST_MAX) {
      h.limit++
      h.okRun = 0
    }
  }
  pump(h)
}

/** One summary line per active host since the last report. */
export const report = (): void => {
  const secs = Math.max(1, (Date.now() - reportedAt) / 1000)
  reportedAt = Date.now()
  for (const [host, h] of hosts) {
    if (h.reqs === 0 && h.inflight === 0) continue
    console.error(
      `[direct] ${host} ${(h.bytes / 1048576 / secs).toFixed(2)} MB/s ${(h.reqs / secs).toFixed(1)} req/s errors ${h.errors} concurrency ${h.limit}/${HOST_MAX} inflight ${h.inflight}`
    )
    h.reqs = 0
    h.bytes = 0
    h.errors = 0
  }
}
