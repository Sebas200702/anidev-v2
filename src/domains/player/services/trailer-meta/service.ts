/**
 * Title lookup for pasted YouTube links.
 *
 * @module domains/player/services/trailer-meta/service
 * @remarks
 * A pasted link only gives us an id, so its title would stay "Vídeo de
 * YouTube". The lookup uses YouTube's public oEmbed answer and runs only
 * after the user pressed play, when the embed is already talking to YouTube:
 * pasting, queuing or docking a link never contacts it. No thumbnail comes
 * from here; posters come from `i.ytimg.com` after the same press.
 */
import { OEMBED_URL, WATCH_URL } from './constants'
import type { TrailerMeta } from './types'

/** The browser's `fetch`, injectable for tests. */
export type MetaFetcher = (url: string) => Promise<Response>

/** oEmbed URL of a video. */
export const buildOEmbedUrl = (youtubeId: string): string => {
  const url = new URL(OEMBED_URL)
  url.searchParams.set('url', `${WATCH_URL}?v=${encodeURIComponent(youtubeId)}`)
  url.searchParams.set('format', 'json')
  return url.toString()
}

/** Reads an oEmbed answer; `undefined` when it has no usable title. */
export const parseOEmbed = (body: unknown): TrailerMeta | undefined => {
  const { title, author_name: author } = (body ?? {}) as Record<string, unknown>
  if (typeof title !== 'string' || title.trim() === '') return undefined
  return {
    title: title.trim(),
    author: typeof author === 'string' ? author.trim() : undefined,
  }
}

/** Looks a video up; `undefined` when the lookup fails or is refused. */
export const fetchTrailerMeta = async (
  youtubeId: string,
  fetcher: MetaFetcher = (url) => fetch(url)
): Promise<TrailerMeta | undefined> => {
  try {
    const response = await fetcher(buildOEmbedUrl(youtubeId))
    return response.ok ? parseOEmbed(await response.json()) : undefined
  } catch {
    return undefined
  }
}
