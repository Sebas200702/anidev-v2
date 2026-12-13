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
import { MangaChapterList } from '@player/components/MangaChapterList'
import { useCurrentItem } from '@player/stores/use-player-store'
import { usePlaybackStatus } from '@player/stores/use-player-store'
import { handleReaderKey } from './use-reader-keys'
import { BACKGROUNDS } from './constants'
import { ChapterEndCard } from './ChapterEndCard'
import { DirectionToast } from './DirectionToast'
import { EmptyChapter } from './EmptyChapter'
import { ImmersiveBars } from './ImmersiveBars'
import { PagedView } from './PagedView'
import { ScrollView } from './ScrollView'
import { SettingsSheet } from './SettingsSheet'
import { TapZoneHelp } from './TapZoneHelp'
import { ThumbnailTray } from './ThumbnailTray'
import { ProgressRail } from './ProgressRail'
import { useImmersiveSync } from './immersive'
import { useReducedMotion } from './use-element-size'
import { useFirstZoneHelp } from './use-first-zone-help'
import { useEnhanceToggle } from './use-enhance-toggle'
import { getMangaControls, useMangaSession } from './use-manga-session'

/** Docked reader. */
export function MangaReader() {
  const state = useMangaSession((s) => s)
  const status = usePlaybackStatus()
  const isReduced = useReducedMotion()
  const controls = getMangaControls()
  const enhance = useEnhanceToggle()
  const item = useCurrentItem()
  const currentChapterId = item?.kind === 'manga' ? item.payload.chapterId : ''
  useImmersiveSync()
  const hasPages = state.pages.length > 0
  useFirstZoneHelp(hasPages)
  const isContinuous =
    state.reading.mode === 'vertical' || state.reading.mode === 'horizontal'
  const isBlocked = status === 'loading' || status === 'error'
  const next = state.next
  const isChromeShown = state.isImmersive && state.isChromeVisible
  const pageInset = !isChromeShown
    ? 'inset-y-0'
    : state.isTrayOpen
      ? 'top-[68px] bottom-[190px]'
      : 'top-[68px] bottom-[92px]'
  return (
    <div
      data-manga-reader
      role="application"
      aria-label="Manga reader"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: the reader takes focus for its keys
      tabIndex={0}
      onKeyDown={handleReaderKey}
      className={`focus-visible:outline-focus relative size-full select-none focus-visible:outline-2 focus-visible:-outline-offset-2 ${hasPages ? BACKGROUNDS[state.visual.background] : ''}`}
    >
      {hasPages ? (
        <div className={`absolute inset-x-0 ${pageInset}`}>
          {isContinuous ? <ScrollView /> : <PagedView />}
        </div>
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
      {state.isTrayOpen && hasPages && !state.isImmersive ? (
        <ThumbnailTray
          pages={state.pages}
          position={state.position}
          direction={state.reading.direction}
          onSeek={controls.seek}
        />
      ) : null}
      {state.menu === 'settings' ? (
        <SettingsSheet
          visual={state.visual}
          animation={state.animation}
          isReducedMotion={isReduced}
          onVisual={controls.setVisual}
          onAnimation={controls.setAnimation}
          {...enhance}
          onClose={() => controls.setMenu(null)}
        />
      ) : null}
      {state.menu === 'chapters' ? (
        <MangaChapterList
          chapters={state.chapters}
          currentChapterId={currentChapterId}
          onPick={controls.openChapter}
          onClose={() => controls.setMenu(null)}
        />
      ) : null}
      {state.status === 'ended' && hasPages ? (
        <ChapterEndCard
          chapterNumber={state.chapterNumber}
          total={state.total}
          nextLabel={next ? `Chapter ${next.number}` : undefined}
          onNext={controls.openNext}
          onRestart={() => controls.seek(0)}
          onChapters={() => controls.setMenu('chapters')}
        />
      ) : null}
      {state.menu === 'zones' ? (
        <TapZoneHelp
          direction={state.reading.direction}
          onClose={() => controls.setMenu(null)}
        />
      ) : null}
      <DirectionToast direction={state.reading.direction} />
      {isChromeShown ? <ImmersiveBars /> : null}
    </div>
  )
}
