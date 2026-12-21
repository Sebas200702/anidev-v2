/**
 * Wire format of a lab probe (S28 T41): the frames the browser hashed, with
 * the timing and playback context needed to compare them to ffmpeg frames.
 * Used by the DEV endpoint and the `probe-compare` script, never by the client
 * bundle (types only there).
 *
 * @module domains/search/components/scene-hash-lab/probe-schema
 */
import { z } from 'zod'

export const PROBE_MAX_FRAMES = 16
/** Frame size the worker hashes (indexer size). */
export const PROBE_FRAME = { width: 320, height: 180 }

const hash = z.string().regex(/^[0-9a-f]{16}$/)

/** One probe frame; the PNG travels as a separate multipart file. */
export const probeFrameSchema = z.object({
  /** Timestamp the lab used for index matching (ms). */
  ptsMs: z.number().int(),
  /** `video.currentTime` when the frame was captured (s). */
  currentTime: z.number(),
  /** rVFC `mediaTime` (s); `null` without `requestVideoFrameCallback`. */
  mediaTime: z.number().nullable(),
  phash: hash,
  dhash: hash,
})

export const probeMetaSchema = z.object({
  sourceId: z.string().min(1).max(200),
  malId: z.number().int().positive(),
  episode: z.number().int().nonnegative(),
  captureMode: z.string().max(40),
  maxDistance: z.number().int().optional(),
  /** The lab's `Diagnostics` object (level, decoder size, user agent...). */
  diagnostics: z.record(z.string(), z.unknown()),
  frames: z.array(probeFrameSchema).min(1).max(PROBE_MAX_FRAMES),
})

export type ProbeFrameMeta = z.infer<typeof probeFrameSchema>
export type ProbeMeta = z.infer<typeof probeMetaSchema>

const OS_PATTERNS: readonly [RegExp, string][] = [
  [/android/i, 'android'],
  [/iphone|ipad/i, 'ios'],
  [/windows/i, 'windows'],
  [/mac os x|macintosh/i, 'mac'],
  [/linux|x11/i, 'linux'],
]

const BROWSER_ALIASES: Record<string, string> = {
  version: 'safari',
  edg: 'edge',
}

/** Short, filesystem-safe label of a user agent, e.g. `android-chrome137`. */
export const uaShort = (ua: string): string => {
  const os = OS_PATTERNS.find(([re]) => re.test(ua))?.[1] ?? 'unknown'
  const m =
    /(firefox|edg|chrome|version)\/(\d+)/i.exec(ua) ??
    /(safari)\/(\d+)/i.exec(ua)
  const raw = m?.[1].toLowerCase()
  const name = raw ? (BROWSER_ALIASES[raw] ?? raw) : 'browser'
  return `${os}-${name}${m?.[2] ?? ''}`.replace(/[^a-z0-9-]/g, '')
}
