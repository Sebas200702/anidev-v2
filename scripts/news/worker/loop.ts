/**
 * Round and wait loop of the news worker; its dependencies are injected.
 *
 * @module scripts/news/worker/loop
 */
import type { ComposeRun } from '@news/services/composer/types'

const MAX_WAIT_MS = 2 * 60 * 60_000
const DRAIN_MS = 60_000

export type Locked<T> = { ran: false } | { ran: true; value: T }

export interface WorkerDeps {
  compose: (options: { limit: number }) => Promise<ComposeRun>
  withLock: <T>(work: () => Promise<T>) => Promise<Locked<T>>
  log: (line: string) => void
  signal: AbortSignal
  once: boolean
  intervalMs: number
  limit: number
}

/** Name and code only: a message may quote article or source text. */
export const describeError = (error: unknown): string => {
  const { name, code } = (error ?? {}) as { name?: string; code?: string }
  return [name ?? 'unknown', code].filter(Boolean).join(' ')
}

const round = async ({ compose, withLock, log, limit }: WorkerDeps) => {
  try {
    const locked = await withLock(() => compose({ limit }))
    if (!locked.ran) {
      log('news-worker round=skipped reason=locked')
      return true
    }
    const { results, rechecks, stopped } = locked.value
    const stored = results.filter((r) => r.status === 'stored')
    const published =
      stored.filter((r) => r.isPublished).length + (rechecks?.published ?? 0)
    log(
      `news-worker round=done stored=${stored.length} seen=${results.length}` +
        ` rechecked=${rechecks?.checked ?? 0} published=${published}` +
        (stopped ? ` stopped=${stopped}` : '')
    )
    return true
  } catch (error) {
    log(`news-worker round=failed error=${describeError(error)}`)
    return false
  }
}

/** `null` when the round is still running 60 s after the stop signal. */
const drain = (running: Promise<boolean>, signal: AbortSignal) =>
  new Promise<boolean | null>((resolve) => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const onStop = () => {
      timer = setTimeout(() => resolve(null), DRAIN_MS)
    }
    signal.addEventListener('abort', onStop, { once: true })
    const settle = (ok: boolean) => {
      clearTimeout(timer)
      signal.removeEventListener('abort', onStop)
      resolve(ok)
    }
    running.then(settle, () => settle(false))
  })

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    if (signal.aborted) return resolve()
    const wake = () => {
      clearTimeout(timer)
      signal.removeEventListener('abort', wake)
      resolve()
    }
    const timer = setTimeout(wake, ms)
    signal.addEventListener('abort', wake, { once: true })
  })

/** @returns The process exit code. */
export const runWorker = async (deps: WorkerDeps): Promise<number> => {
  const { signal, once, intervalMs } = deps
  const cap = Math.max(MAX_WAIT_MS, intervalMs)
  let failures = 0
  while (!signal.aborted) {
    const ok = await drain(round(deps), signal)
    if (ok === null) return 1
    if (once) return ok ? 0 : 1
    failures = ok ? 0 : failures + 1
    await sleep(Math.min(cap, intervalMs * 2 ** failures), signal)
  }
  return 0
}
