/**
 * Resolves where the timeline previews of the playing source come from.
 *
 * @module domains/player/engines/episode/previews/load
 * @remarks
 * A source may carry a WebVTT storyboard (`thumbnailsUrl`). Without one (or
 * when it fails) the same source can feed a hidden low-quality video, unless
 * the browser asked to save data. Nothing is fetched until the source is
 * open, and never more than the small `.vtt` file.
 */
import type { EpisodePlaybackSource } from '../types'
import type { PreviewSource } from './types'
import { choosePreviewSource, parseStoryboardVtt } from './util'

/** Collaborators of {@link loadPreviewSource}, replaced in tests. */
export interface PreviewLoadDeps {
  fetchImpl?: typeof fetch
  isDataSaver?: boolean
}

/** Whether the browser asks pages to save data. */
export const isDataSaverOn = (): boolean =>
  typeof navigator !== 'undefined' &&
  (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    ?.saveData === true

const readStoryboard = async (
  url: string,
  fetchImpl: typeof fetch,
  signal: AbortSignal
) => {
  try {
    const response = await fetchImpl(url, { signal })
    if (!response.ok) return []
    return parseStoryboardVtt(
      await response.text(),
      new URL(url, globalThis.location?.href).href
    )
  } catch {
    return []
  }
}

/**
 * @param source - The source playing now
 * @returns The preview source to use for it
 */
export const loadPreviewSource = async (
  source: EpisodePlaybackSource | undefined,
  signal: AbortSignal,
  { fetchImpl = fetch, isDataSaver = false }: PreviewLoadDeps = {}
): Promise<PreviewSource> => {
  if (!source) return { kind: 'none' }
  const cues = source.thumbnailsUrl
    ? await readStoryboard(source.thumbnailsUrl, fetchImpl, signal)
    : []
  return choosePreviewSource({
    cues,
    video: { url: source.url, format: source.format },
    isDataSaver,
  })
}
