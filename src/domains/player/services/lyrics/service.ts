/**
 * Fetches and reads the lyrics of a track.
 *
 * @module domains/player/services/lyrics/service
 * @remarks
 * `GET /api/music/:id/lyrics?cut=version:<id>` answers the aligned lines of
 * a cut when they exist, otherwise the raw lyrics plus `cutStatus: 'pending'`.
 */
import type { LyricLine } from '@player/utils/lyric-timing'
import type { LyricsData, LyricsResult } from './types'

interface LyricsBody {
  data?: {
    lyrics?: {
      synced?: boolean
      aligned?: boolean
      lines?: LyricLine[]
      romajiStatus?: NonNullable<LyricsData['romajiStatus']>
      translations?: Record<
        string,
        { label: string; source?: string; lines: (string | null)[] }
      >
      onDemand?: { code: string; label: string }[]
    } | null
    cutStatus?: string
  }
}

/** Merges each translation into its line by index. */
const mergeTranslations = (
  lines: LyricLine[],
  translations: NonNullable<
    NonNullable<LyricsBody['data']>['lyrics']
  >['translations']
): LyricLine[] => {
  const entries = Object.entries(translations ?? {})
  if (entries.length === 0) return lines
  return lines.map((line, index) => {
    const tr: Record<string, string> = {}
    for (const [code, { lines: texts }] of entries) {
      const text = texts[index]
      if (text) tr[code] = text
    }
    return Object.keys(tr).length > 0 ? { ...line, tr } : line
  })
}

/** Reads an API answer; `undefined` when the track has no lyrics. */
export const parseLyricsResponse = (body: unknown): LyricsData | undefined => {
  const { lyrics, cutStatus } = (body as LyricsBody)?.data ?? {}
  const lines = lyrics?.lines
  if (!lyrics || !lines || lines.length === 0) return undefined
  const languages: LyricsData['languages'] = [
    ...Object.entries(lyrics.translations ?? {}).map(
      ([code, { label, source }]) => ({
        code,
        label,
        source,
        state: 'ready' as const,
      })
    ),
    ...(lyrics.onDemand ?? []).map(({ code, label }) => ({
      code,
      label,
      state: 'on-demand' as const,
    })),
  ]
  return {
    lines: mergeTranslations(lines, lyrics.translations),
    romajiStatus: lyrics.romajiStatus,
    languages,
    isAligned: lyrics.aligned === true,
    isSynced:
      lyrics.synced === true &&
      lines.every((line) => typeof line.timeMs === 'number'),
    isPending: cutStatus === 'pending',
  }
}

/** Requests the lyrics of a track (of one version when `versionId` is set); `lang` adds a machine translation. */
export const fetchLyrics = async (
  musicId: number,
  versionId: number | undefined,
  signal?: AbortSignal,
  lang?: string
): Promise<LyricsResult> => {
  try {
    const query = [
      versionId === undefined ? '' : `cut=version:${versionId}`,
      lang ? `lang=${lang}` : '',
    ].filter(Boolean)
    const querySuffix = query.length ? `?${query.join('&')}` : ''
    const response = await fetch(`/api/music/${musicId}/lyrics${querySuffix}`, {
      signal,
    })
    if (!response.ok) return { status: 'error' }
    const data = parseLyricsResponse(await response.json())
    return data ? { status: 'ready', data } : { status: 'empty' }
  } catch {
    return { status: 'error' }
  }
}

/** Adds the translations of `previous` that `next` (a `?lang=` answer) lacks. */
export const mergeLyricsData = (
  previous: LyricsData,
  next: LyricsData
): LyricsData => {
  if (previous.lines.length !== next.lines.length) return next
  const ready = new Map(
    [...previous.languages, ...next.languages]
      .filter((language) => language.state === 'ready')
      .map((language) => [language.code, language])
  )
  return {
    ...next,
    lines: next.lines.map((line, index) => {
      const tr = { ...previous.lines[index].tr, ...line.tr }
      return Object.keys(tr).length > 0 ? { ...line, tr } : line
    }),
    languages: [
      ...ready.values(),
      ...next.languages.filter((language) => !ready.has(language.code)),
    ],
  }
}
