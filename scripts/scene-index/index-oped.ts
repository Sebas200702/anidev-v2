/**
 * Op/ed handling of one episode (S22): probe each AniSkip interval, decide
 * skip or index per interval, and register the themes this episode adds.
 *
 * @module scripts/scene-index/index-oped
 */
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { ByteCounter } from './hls'
import { decodeRun } from './index-run'
import { readThemes, registerTheme } from './oped-registry'
import { decideTheme, type FrameHash } from './oped-theme'
import type { Playlist } from './playlist'
import {
  type IntervalDecision,
  interiorRange,
  probeIndexes,
  type SkipInterval,
  type TimedSegment,
} from './segment-skip'

export interface OpedContext {
  malId: number
  ep: number
  /** Playlist of the indexed window and its timeline. */
  pl: Playlist
  segs: TimedSegment[]
  intervals: SkipInterval[]
  fps: number
  hw: boolean
  url: string
}

/** Hashes of the probe segments of one interval (empty when decoding fails). */
export const probeHashes = async (
  c: OpedContext,
  range: { from: number; to: number },
  counter: ByteCounter
): Promise<FrameHash[]> => {
  const idx = probeIndexes(range)
  const out: FrameHash[] = []
  const tmp = mkdtempSync(join(tmpdir(), 'scene-probe-'))
  try {
    await decodeRun({
      pl: { ...c.pl, segments: idx.map((i) => c.pl.segments[i]) },
      url: c.url,
      hw: c.hw,
      frameSet: [],
      tmp,
      head: [],
      counter,
      firstStart: c.segs[idx[0]].start,
      fps: c.fps,
      sink: { add: (r) => out.push({ phash: r.phash, dhash: r.dhash }) },
    })
  } catch (e) {
    console.error(`[probe] ${c.malId} ep${c.ep}: ${(e as Error).message}`)
    out.length = 0
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
  return out
}

/**
 * One decision per interval: `plain` when no whole segment fits inside,
 * `skip` when the probe matches a known theme, else `index` (a new theme; also
 * when the probe failed, which is the safe side).
 */
export const decideIntervals = async (
  c: OpedContext,
  probeCounter: ByteCounter
): Promise<IntervalDecision[]> => {
  const themes = readThemes(c.malId)
  const out: IntervalDecision[] = []
  for (const interval of c.intervals) {
    const range = interiorRange(c.segs, interval)
    if (!range) {
      out.push({ interval, range, action: 'plain' })
      continue
    }
    const probe = await probeHashes(c, range, probeCounter)
    const d = decideTheme(probe, themes, interval.type)
    out.push(
      d.kind === 'known'
        ? { interval, range, action: 'skip', theme: d.theme }
        : { interval, range, action: 'index' }
    )
  }
  return out
}

/** Registers the new themes (`index` decisions) with the frames indexed for them. */
export const registerNewThemes = async (
  malId: number,
  ep: number,
  decisions: IntervalDecision[],
  framesOf: (d: IntervalDecision) => FrameHash[]
): Promise<void> => {
  for (const d of decisions) {
    if (d.action !== 'index') continue
    const frames = framesOf(d)
    if (frames.length > 0)
      d.theme = await registerTheme(malId, d.interval.type, frames, ep)
  }
}
