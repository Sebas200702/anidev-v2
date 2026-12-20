/**
 * Wording of a failed mode, version or resolution change.
 *
 * @module domains/player/engines/audio/failure
 * @remarks
 * The element only says "error": a missing file, a rate limit and a dropped
 * connection look the same. A one-byte range request tells them apart, so
 * "no video" is shown only when the proxy really answers that the file does
 * not exist, and anything else is a transient failure the viewer can retry.
 */
import { patchMusicSession, type MusicNotice } from './session'

/** The proxy answers 400 for a file it cannot resolve (no such video). */
export const MISSING = new Set([400, 404, 410])

/** Picks the notice for a change to `mode` that failed to load `url`. */
const classifyFailure = async (
  mode: 'audio' | 'video',
  url: string
): Promise<MusicNotice> => {
  if (mode === 'audio') return 'switch-failed'
  try {
    const { status } = await fetch(url, { headers: { Range: 'bytes=0-0' } })
    return MISSING.has(status) ? 'no-video' : 'video-failed'
  } catch {
    return 'video-failed'
  }
}

/** Aborts when `parent` does or after `ms`, so a stalled load gives up. */
export const createLoadGuard = (parent: AbortSignal, ms: number) => {
  const loading = new AbortController()
  const abort = () => loading.abort()
  parent.addEventListener('abort', abort)
  const timer = setTimeout(abort, ms)
  return {
    signal: loading.signal,
    dispose() {
      clearTimeout(timer)
      parent.removeEventListener('abort', abort)
    },
  }
}

/** Writes the notice of a failed change unless a newer change replaced it. */
export const reportFailure = async (
  signal: AbortSignal,
  mode: 'audio' | 'video',
  url: string,
  patch: (change: { notice: MusicNotice }) => void = patchMusicSession
): Promise<void> => {
  const notice = await classifyFailure(mode, url)
  if (!signal.aborted) patch({ notice })
}
