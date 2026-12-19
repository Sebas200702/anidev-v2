/**
 * Resolves where the timeline previews of the playing source come from.
 *
 * @module domains/player/engines/episode/previews/load
 * @remarks
 * A source may carry a WebVTT storyboard (`thumbnailsUrl`). Without one (or
 * when it fails) the same source can feed a hidden low-quality video, unless
 * the browser asked to save data; with save-data on, neither the VTT, the
 * sprite nor the video is requested. Nothing is fetched until the source is
 * open, and never more than the small `.vtt` file.
 */
import type { EpisodePlaybackSource } from '@player/engines/episode/types'
import type { PreviewSource } from './types'
import { choosePreviewSource, parseStoryboardVtt } from './util'

/** Collaborators of {@link loadPreviewSource}, replaced in tests. */
export interface PreviewLoadDeps {
  fetchImpl?: typeof fetch
  isDataSaver?: boolean
}

type SaveDataConnection = EventTarget & { saveData?: boolean }

const connectionOf = (): SaveDataConnection | undefined =>
  typeof navigator === 'undefined'
    ? undefined
    : (navigator as Navigator & { connection?: SaveDataConnection }).connection

/** Whether the browser asks pages to save data. */
export const isDataSaverOn = (): boolean => connectionOf()?.saveData === true

/** Calls `onChange` when the connection changes; returns the unsubscribe. */
export const watchDataSaver = (onChange: () => void): (() => void) => {
  const connection = connectionOf()
  connection?.addEventListener?.('change', onChange)
  return () => connection?.removeEventListener?.('change', onChange)
}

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
  const cues =
    source.thumbnailsUrl && !isDataSaver
      ? await readStoryboard(source.thumbnailsUrl, fetchImpl, signal)
      : []
  return choosePreviewSource({
    cues,
    video: { url: source.url, format: source.format },
    isDataSaver,
  })
}
