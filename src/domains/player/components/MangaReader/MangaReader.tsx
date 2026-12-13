/**
 * MangaReader — the docked reading surface, rendered into the media layer.
 *
 * @module domains/player/components/MangaReader/MangaReader
 * @remarks
 * Portaled by the shell into the engine surface while a manga chapter is
 * docked. Before pages exist it stays transparent so the layer's artwork
 * and loading scrim show through (loading and error keep the cover behind a
 * dark scrim); a chapter with nothing to read says so over the cover and offers
 * a retry or another language. In immersive mode a copy of the bar appears over the pages.
 */
import { MangaDockBar } from '@player/components/MangaDockBar'
import { usePlaybackStatus } from '@player/stores/use-player-store'
import { handleReaderKey } from './use-reader-keys'
import { BACKGROUNDS } from './constants'
import { ChapterEndCard } from './ChapterEndCard'
import { ChapterUnavailable } from './ChapterUnavailable'
import { PagedView } from './PagedView'
import { ScrollView } from './ScrollView'
import { SettingsSheet } from './SettingsSheet'
import { ThumbnailTray } from './ThumbnailTray'
import { useImmersiveSync } from './immersive'
import { useReducedMotion } from './use-element-size'
import { getMangaControls, useMangaSession } from './use-manga-session'

/** Docked reader. */
export function MangaReader() {
  const state = useMangaSession((s) => s)
  const status = usePlaybackStatus()
  const isReduced = useReducedMotion()
  const controls = getMangaControls()
  useImmersiveSync()
  const hasPages = state.pages.length > 0
  const isContinuous =
    state.reading.mode === 'vertical' || state.reading.mode === 'horizontal'
  const isBlocked = status === 'loading' || status === 'error'
  const next = state.next
  return (
    <div
      data-manga-reader
      role="application"
      aria-label="Lector de manga"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: the reader takes focus for its keys
      tabIndex={0}
      onKeyDown={handleReaderKey}
      className={`focus-visible:outline-focus relative size-full select-none focus-visible:outline-2 focus-visible:-outline-offset-2 ${hasPages ? BACKGROUNDS[state.visual.background] : ''}`}
    >
      {hasPages ? isContinuous ? <ScrollView /> : <PagedView /> : null}
      {!hasPages && (!isBlocked || state.isSearching) ? (
        <ChapterUnavailable
          isSearching={state.isSearching}
          languageMiss={state.languageMiss}
          language={state.language}
          languages={state.languages}
          onRetry={() => void controls.retry()}
          onLanguage={(code) => void controls.switchLanguage(code)}
        />
      ) : null}
      {state.isTrayOpen && hasPages ? (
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
          onClose={() => controls.setMenu(null)}
        />
      ) : null}
      {state.status === 'ended' && hasPages ? (
        <ChapterEndCard
          chapterNumber={state.chapterNumber}
          nextLabel={next ? `Siguiente · Cap. ${next.number}` : undefined}
          onNext={controls.openNext}
          onRestart={() => controls.seek(0)}
        />
      ) : null}
      {state.isImmersive ? (
        <div
          data-manga-immersive
          data-visible={state.isChromeVisible}
          className="from-surface absolute inset-x-0 bottom-0 z-10 hidden bg-linear-to-t to-transparent p-4 pt-10 data-[visible=true]:block"
        >
          <MangaDockBar />
        </div>
      ) : null}
    </div>
  )
}
