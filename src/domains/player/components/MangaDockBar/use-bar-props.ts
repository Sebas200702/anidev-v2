/**
 * Props of the manga bar views, read from the reader session.
 *
 * @module domains/player/components/MangaDockBar/use-bar-props
 * @remarks
 * Shared by the docked bar and the fullscreen overlay so both show the same
 * state and drive the same controls.
 */
import { useEnhanceTicket } from '@player/components/EnhanceTicket'
import { toggleImmersive } from '@player/components/MangaReader/immersive'
import {
  getMangaControls,
  useMangaSession,
} from '@player/components/MangaReader/use-manga-session'
import { openQueue } from '@player/components/QueueDrawer'
import { useCurrentItem } from '@player/stores/use-player-store'
import {
  formatMetaLine,
  formatPageCounter,
  getSections,
  getVisibleIndices,
} from '@player/utils/manga-view'
import type { MangaDockBarViewProps } from './MangaDockBarView'

/** View props of the current manga chapter, or `null` for another kind. */
export function useMangaBarProps(): MangaDockBarViewProps | null {
  const state = useMangaSession((s) => s)
  const item = useCurrentItem()
  const controls = getMangaControls()
  const enhance = useEnhanceTicket(0)
  if (item?.kind !== 'manga') return null

  const { reading, pages } = state
  const visible = getVisibleIndices(state.position, reading.mode, pages)
  const menu = ['language', 'reading', 'fit'].includes(state.menu ?? '')
    ? (state.menu as 'language' | 'reading' | 'fit')
    : null
  return {
    counter: formatPageCounter(visible, state.total),
    sections: getSections(reading.mode, pages),
    position: visible[0] ?? 0,
    total: state.total,
    direction: reading.direction,
    mode: reading.mode,
    language: state.language || item.payload.language,
    languages: state.languages,
    languageNotice: state.languageNotice,
    fit: state.fit,
    zoomLabel: `${Math.round(state.zoom * 100)}%`,
    metaLine: formatMetaLine({
      chapter: state.chapterNumber ?? 0,
      language: state.language || item.payload.language,
      direction: reading.direction,
      mode: reading.mode,
    }),
    hasNextChapter: state.next !== null,
    isTrayOpen: state.isTrayOpen,
    isChaptersOpen: state.menu === 'chapters',
    hasChapters: state.chapters.length > 0,
    isImmersive: state.isImmersive,
    enhance,
    openMenu: menu,
    onNextPage: controls.next,
    onSeek: controls.seek,
    onNextChapter: controls.openNext,
    onMenu: controls.setMenu,
    onMode: (mode) => controls.setReading({ mode }),
    onDirection: (direction) => controls.setReading({ direction }),
    onLanguage: (language) => void controls.switchLanguage(language),
    onFit: (fit) => {
      controls.setFit(fit)
      controls.setMenu(null)
    },
    onResetZoom: () => controls.setZoom(1),
    onTapZones: () => controls.setMenu('zones'),
    onTray: controls.toggleTray,
    onChapters: () =>
      controls.setMenu(state.menu === 'chapters' ? null : 'chapters'),
    onQueue: openQueue,
    onSettings: () => controls.setMenu('settings'),
    onFullscreen: toggleImmersive,
  }
}
