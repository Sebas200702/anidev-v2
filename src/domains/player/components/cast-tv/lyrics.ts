/**
 * Synced lyrics of the song on the TV; the receiver shares the site's origin,
 * so it asks for them itself.
 *
 * @module domains/player/components/cast-tv/lyrics
 */
import { parseLyricsResponse } from '@player/services/lyrics'
import type { LyricLine } from '@player/utils/lyric-timing'

const AROUND = 3

/** The seven lines around the one being sung; blanks past both ends. */
export const lyricWindow = (lines: readonly LyricLine[], seconds: number) => {
  const after = lines.findIndex((line) => (line.timeMs ?? 0) > seconds * 1000)
  const active = (after < 0 ? lines.length : after) - 1
  return Array.from({ length: AROUND * 2 + 1 }, (_, slot) => ({
    text: lines[active + slot - AROUND]?.text ?? '',
    isActive: slot === AROUND && active >= 0,
  }))
}

/** Fetches once per song; `lines()` is empty until then or without timing. */
export const createLyrics = (fetchImpl: typeof fetch = fetch) => {
  let wanted: string | undefined
  let lines: readonly LyricLine[] = []
  return {
    load(musicId: number | undefined, versionId?: number) {
      const key = `${musicId} ${versionId}`
      if (key === wanted) return
      wanted = key
      lines = []
      if (musicId === undefined) return
      const cut = versionId === undefined ? '' : `?cut=version:${versionId}`
      void fetchImpl(`/api/music/${musicId}/lyrics${cut}`)
        .then((response) => response.json())
        .then((body) => {
          const data = parseLyricsResponse(body)
          if (wanted === key && data?.isSynced) lines = data.lines
        })
        .catch(() => undefined)
    },
    lines: () => lines,
  }
}
