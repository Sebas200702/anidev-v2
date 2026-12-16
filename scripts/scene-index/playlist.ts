/**
 * HLS media playlist parsing and windowing.
 *
 * @module scripts/scene-index/playlist
 */
export interface Segment {
  url: string
  dur: number
}

export interface Playlist {
  init: string | null
  segments: Segment[]
  encrypted: boolean
  durationSec: number
}

/** Parses a media playlist; relative URIs are resolved against `base`. */
export const parsePlaylist = (text: string, base: string): Playlist => {
  const segments: Segment[] = []
  let init: string | null = null
  let dur = 0
  let encrypted = false
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (line.startsWith('#EXT-X-MAP:')) {
      const m = line.match(/URI="([^"]+)"/)
      if (m) init = new URL(m[1], base).href
    } else if (
      line.startsWith('#EXT-X-KEY:') &&
      !line.includes('METHOD=NONE')
    ) {
      encrypted = true
    } else if (line.startsWith('#EXTINF:')) {
      dur = Number.parseFloat(line.slice(8))
    } else if (line && !line.startsWith('#')) {
      segments.push({ url: new URL(line, base).href, dur })
    }
  }
  const durationSec = segments.reduce((s, x) => s + x.dur, 0)
  return { init, segments, encrypted, durationSec }
}

/** Index of the segment containing `t` seconds and its start time. */
export const segmentAt = (
  pl: Playlist,
  t: number
): { index: number; start: number } => {
  let start = 0
  for (const [index, s] of pl.segments.entries()) {
    if (t < start + s.dur || index === pl.segments.length - 1)
      return { index, start }
    start += s.dur
  }
  return { index: 0, start: 0 }
}

/** Playlist restricted to the segments overlapping `[start, start + len]`. */
export const windowOf = (
  pl: Playlist,
  start: number,
  len: number
): { pl: Playlist; firstStart: number; spanSec: number } => {
  let at = 0
  let firstStart = 0
  let spanSec = 0
  const segments: Segment[] = []
  for (const s of pl.segments) {
    if (at + s.dur > start && at < start + len) {
      if (segments.length === 0) firstStart = at
      segments.push(s)
      spanSec += s.dur
    }
    at += s.dur
  }
  return { pl: { ...pl, segments }, firstStart, spanSec }
}

/**
 * Cheapest variant of an HLS master: lowest bitrate (frames are scaled to
 * 320x180, and bandwidth is limited); `height` is reported for the record.
 */
export const pickVariant = (
  master: string,
  base: string
): { url: string; height: number; bandwidth: number } | null => {
  const lines = master.split('\n')
  const variants: { url: string; height: number; bandwidth: number }[] = []
  lines.forEach((line, i) => {
    const res = line.match(/^#EXT-X-STREAM-INF:.*RESOLUTION=\d+x(\d+)/)
    const avg = line.match(/AVERAGE-BANDWIDTH=(\d+)/)
    const peak = line.match(/[:,]BANDWIDTH=(\d+)/)
    const next = lines[i + 1]?.trim()
    if (res && next)
      variants.push({
        url: new URL(next, base).href,
        height: +res[1],
        bandwidth: Number((avg ?? peak)?.[1] ?? 0) || Number.MAX_SAFE_INTEGER,
      })
  })
  variants.sort((a, b) => a.bandwidth - b.bandwidth || a.height - b.height)
  return variants[0] ?? null
}
