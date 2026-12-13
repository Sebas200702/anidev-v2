/**
 * MangaDockBar — store-connected docked manga bar.
 *
 * @module domains/player/components/MangaDockBar/MangaDockBar
 */
import { useEnhanceTicket } from '@player/components/EnhanceTicket'
import { toggleImmersive } from '@player/components/MangaReader/immersive'
import {
  getMangaControls,
  useMangaSession,
} from '@player/components/MangaReader/use-manga-session'
import { useCurrentItem } from '@player/stores/use-player-store'
import {
  formatMetaLine,
  formatPageCounter,
  getSections,
  getVisibleIndices,
} from '@player/utils/manga-view'
import { MangaDockBarView } from './MangaDockBarView'

/** Docked control block of the current manga chapter. */
export function MangaDockBar() {
  const state = useMangaSession((s) => s)
  const pages = state.pages
  const item = useCurrentItem()
  const controls = getMangaControls()
  const enhance = useEnhanceTicket(0)
  if (item?.kind !== 'manga') return null

  const { reading } = state
  const visible = getVisibleIndices(state.position, reading.mode, pages)
  const menu = ['language', 'reading', 'fit'].includes(state.menu ?? '')
    ? (state.menu as 'language' | 'reading' | 'fit')
    : null
  return (
    <MangaDockBarView
      counter={formatPageCounter(visible, state.total)}
      sections={getSections(reading.mode, pages)}
      position={visible[0] ?? 0}
      total={state.total}
      direction={reading.direction}
      mode={reading.mode}
      language={state.language || item.payload.language}
      languages={state.languages}
      fit={state.fit}
      zoomLabel={`${Math.round(state.zoom * 100)}%`}
      metaLine={formatMetaLine({
        chapter: state.chapterNumber ?? 0,
        language: state.language || item.payload.language,
        direction: reading.direction,
        mode: reading.mode,
      })}
      hasNextChapter={state.next !== null}
      isTrayOpen={state.isTrayOpen}
      isImmersive={state.isImmersive}
      enhance={enhance}
      openMenu={menu}
      onNextPage={controls.next}
      onSeek={controls.seek}
      onNextChapter={controls.openNext}
      onMenu={controls.setMenu}
      onMode={(mode) => controls.setReading({ mode })}
      onDirection={(direction) => controls.setReading({ direction })}
      onLanguage={(language) => void controls.switchLanguage(language)}
      onFit={(fit) => {
        controls.setFit(fit)
        controls.setMenu(null)
      }}
      onResetZoom={() => controls.setZoom(1)}
      onTray={controls.toggleTray}
      onSettings={() => controls.setMenu('settings')}
      onFullscreen={toggleImmersive}
    />
  )
}
