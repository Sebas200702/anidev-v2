/**
 * TvReader — a manga chapter over the whole screen, read with the remote.
 *
 * @module domains/tv/components/TvReader/TvReader
 * @remarks
 * Same engine, session and page views as the reader of the site; the bars,
 * menus and gestures are replaced by one bar and one panel. Another chapter is
 * another page, and takes the place of this one in the history.
 */
import { PagedView } from '@player/components/MangaReader/PagedView'
import { ScrollView } from '@player/components/MangaReader/ScrollView'
import {
  getMangaControls,
  useMangaSession,
} from '@player/components/MangaReader/use-manga-session'
import { useReadingWakeLock } from '@player/components/MangaReader/use-reading-wake-lock'
import type { MangaChapterInfo } from '@player/manga-sources'
import { playbackControls } from '@player/services/coordinator'
import { usePlaybackStatus } from '@player/stores/use-player-store'
import type { MangaItem } from '@player/types'
import { getLanguageLabel } from '@streaming/languages'
import { TvPanel } from '@tv/components/TvPlayer/TvPanel'
import { TvPromptView } from '@tv/components/TvPlayer/TvPrompt'
import { useLayers } from '@tv/components/TvPlayer/use-layers'
import { leavePlayer, openEpisode } from '@tv/player/navigate'
import { tvChapterHref } from '@tv/utils/tv-href'
import { createPortal } from 'react-dom'
import { buildReaderPanel } from './reader-panel'
import { getReaderPrompt } from './reader-prompt'
import { TvReaderBar } from './TvReaderBar'
import { useReaderRemote } from './use-reader-remote'

export interface TvReaderProps {
  item: MangaItem
  /** Where the engine draws, under the controls. */
  surface: HTMLElement
}

export function TvReader({ item, surface }: Readonly<TvReaderProps>) {
  const session = useMangaSession((state) => state)
  const controls = getMangaControls()
  const playback = usePlaybackStatus()
  const { pages, reading, next, previous } = session
  const open = (chapter: MangaChapterInfo | null) =>
    chapter &&
    openEpisode(tvChapterHref(Number(item.payload.mangaId), chapter.chapterId))
  const onNext = () => open(next)
  const onPrevious = () => open(previous)
  const prompt = getReaderPrompt({
    session,
    playback,
    title: item.title,
    onNext,
    onRestart: () => controls.seek(0),
    onRetry: playbackControls.retry,
    onLeave: leavePlayer,
  })
  const layers = useLayers(true, prompt?.id, {
    // The arrows turn pages from the first press.
    initial: 'video',
    first: 'settings',
  })
  useReaderRemote({ layers, hasPrompt: !!prompt, onNext, onPrevious })
  useReadingWakeLock()

  const isStrip = reading.mode === 'vertical'
  return (
    <>
      {pages.length > 0
        ? createPortal(
            <div className="bg-shade absolute inset-0">
              {isStrip ? <ScrollView /> : <PagedView />}
            </div>,
            surface
          )
        : null}
      <div
        data-tv-player
        data-player-region
        data-layer={layers.layer}
        className="on-media pointer-events-none fixed inset-0 z-20 text-neutral-50 *:data-tv-prompt:pointer-events-auto"
      >
        {layers.layer === 'controls' ? (
          <TvReaderBar
            title={item.title}
            session={session}
            onPrevious={onPrevious}
            onNext={onNext}
            onSettings={layers.openSettings}
          />
        ) : null}
        {prompt && layers.layer !== 'settings' ? (
          <TvPromptView
            prompt={prompt}
            isRaised={layers.layer === 'controls'}
          />
        ) : null}
        {layers.layer === 'settings' ? (
          <TvPanel
            columns={buildReaderPanel(session, controls, getLanguageLabel)}
          />
        ) : null}
      </div>
    </>
  )
}
