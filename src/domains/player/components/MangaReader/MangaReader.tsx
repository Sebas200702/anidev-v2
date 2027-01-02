/**
 * MangaReader — the docked reading surface, rendered into the media layer.
 *
 * @module domains/player/components/MangaReader/MangaReader
 * @remarks
 * Portaled by the shell into the engine surface while a manga chapter is
 * docked. Before pages exist it stays transparent so the layer's artwork
 * and loading scrim show through (loading and error keep the cover behind a
 * dark scrim); a chapter with nothing to read says so quietly over the
 * cover. In immersive mode a copy of the bar appears over the pages.
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  useCurrentItem,
  usePlaybackStatus,
} from '@player/stores/use-player-store'
import { useRef } from 'react'
import { useElementKeys } from '@player/components/QueueDrawer/use-element-keys'
import { handleReaderKey, useReaderPageKeys } from './use-reader-keys'
import { BACKGROUNDS } from './constants'
import { DirectionToast } from './DirectionToast'
import { EmptyChapter } from './EmptyChapter'
import { ImmersiveBars } from './ImmersiveBars'
import { PagedView } from './PagedView'
import { ScrollView } from './ScrollView'
import { TextReaderView } from './TextReaderView'
import { ThumbnailTray } from './ThumbnailTray'
import { ProgressRail } from './ProgressRail'
import { ReaderOverlays } from './ReaderOverlays'
import { QueueEndNotice } from '@player/components/QueueEndNotice'
import { useImmersiveSync } from './immersive'
import { useFirstZoneHelp } from './use-first-zone-help'
import { useMangaQueueEnd } from './use-queue-end'
import { useNarrowScreen } from './use-narrow-screen'
import { useReadingWakeLock } from './use-reading-wake-lock'
import { getMangaControls, useMangaSession } from './use-manga-session'

const getPageInset = (isChromeShown: boolean, isTrayOpen: boolean) => {
  if (!isChromeShown) return 'inset-y-0'
  return isTrayOpen ? 'top-[68px] bottom-[190px]' : 'top-[68px] bottom-[92px]'
}

/** Docked reader. */
export function MangaReader() {
  const state = useMangaSession((s) => s)
  const status = usePlaybackStatus()
  const controls = getMangaControls()
  const item = useCurrentItem()
  const itemChapterId = item?.kind === 'manga' ? item.payload.chapterId : ''
  // A numbered item (`n12`) is listed under the stored chapter it resolved to.
  const currentChapterId =
    state.chapters.find(({ number }) => number === state.chapterNumber)
      ?.chapterId ?? itemChapterId
  const readerRef = useRef<HTMLDivElement>(null)
  // The reader takes focus for its keys, so the listener also makes it a tab stop.
  useElementKeys(readerRef, handleReaderKey, { isTabStop: true })
  useReaderPageKeys()
  useImmersiveSync()
  useReadingWakeLock()
  useNarrowScreen()
  useMangaQueueEnd(state.next !== null, status)
  const hasPages = state.pages.length > 0
  const isTextChapter = state.pages.some(
    (page) => typeof page.text === 'string' && page.text.length > 0
  )
  useFirstZoneHelp(hasPages && !isTextChapter)
  const isContinuous =
    state.reading.mode === 'vertical' || state.reading.mode === 'horizontal'
  const isBlocked = status === 'loading' || status === 'error'
  const isChromeShown = state.isImmersive && state.isChromeVisible
  const pageInset = getPageInset(isChromeShown, state.isTrayOpen)
  let surfaceView = <PagedView />
  if (isTextChapter) {
    surfaceView = <TextReaderView />
  } else if (isContinuous) {
    surfaceView = <ScrollView />
  }
  return (
    <div
      data-manga-reader
      ref={readerRef}
      role="application"
      aria-label={clientText('Manga reader')}
      className={`focus-visible:outline-focus relative size-full ${isTextChapter ? 'select-text' : 'select-none'} focus-visible:outline-2 focus-visible:-outline-offset-2 ${hasPages ? BACKGROUNDS[state.visual.background] : ''}`}
    >
      {hasPages ? (
        <div className={`absolute inset-x-0 ${pageInset}`}>{surfaceView}</div>
      ) : null}
      {!hasPages && !isBlocked ? (
        <EmptyChapter
          hasPrevious={state.previous !== null}
          hasNext={state.next !== null}
          onPrevious={controls.openPrevious}
          onNext={controls.openNext}
        />
      ) : null}
      {state.isImmersive && !state.isChromeVisible && hasPages ? (
        <ProgressRail
          position={state.position}
          total={state.total}
          direction={state.reading.direction}
          isContinuous={isContinuous}
        />
      ) : null}
      {state.isTrayOpen && hasPages && !state.isImmersive && !isTextChapter ? (
        <ThumbnailTray
          pages={state.pages}
          position={state.position}
          direction={state.reading.direction}
          onSeek={controls.seek}
        />
      ) : null}
      <ReaderOverlays
        state={state}
        controls={controls}
        currentChapterId={currentChapterId}
        hasPages={hasPages}
      />
      <DirectionToast direction={state.reading.direction} />
      <div className="pointer-events-none absolute right-4 bottom-4 z-20 flex justify-end max-sm:right-2 max-sm:left-2">
        <QueueEndNotice kind="manga" />
      </div>
      {isChromeShown ? <ImmersiveBars /> : null}
    </div>
  )
}
