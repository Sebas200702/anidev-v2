/**
 * The docked manga bar's model, from the reader session.
 *
 * @module domains/player/components/MangaDockBar/use-bar-props
 * @remarks Also read by the immersive bars (counter, track, thumbnails).
 */
import { clientText } from '@shared/i18n/translate/client'
import { toggleImmersive } from '@player/components/MangaReader/immersive'
import {
  getMangaControls,
  useMangaSession,
} from '@player/components/MangaReader/use-manga-session'
import { useSettingsAside } from '@player/services/settings-aside'
import { useCurrentItem } from '@player/stores/use-player-store'
import {
  buildMangaSummary,
  formatPageCounter,
  collapseDouble,
  getSections,
  getVisibleIndices,
} from '@player/utils/manga-view'
import type { MangaDockBarViewProps } from './MangaDockBarView'

export function useMangaBarProps(): MangaDockBarViewProps | null {
  const state = useMangaSession((s) => s)
  const item = useCurrentItem()
  const isSettingsOpen = useSettingsAside((s) => s.isOpen)
  const controls = getMangaControls()
  if (item?.kind !== 'manga') return null

  const { reading, pages } = state
  const mode = collapseDouble(reading.mode, state.isNarrow)
  const visible = getVisibleIndices(state.position, mode, pages)
  const language = state.language || item.payload.language
  return {
    counter: formatPageCounter(visible, state.total),
    sections: getSections(mode, pages),
    position: visible[0] ?? 0,
    total: state.total,
    direction: reading.direction,
    item: clientText('Ch. {number} — {title}', {
      number: state.chapterNumber ?? '—',
      title: item.title,
    }),
    summary: buildMangaSummary({
      language,
      direction: reading.direction,
      mode: reading.mode,
      fit: state.fit,
      zoom: state.zoom,
    }),
    isTrayOpen: state.isTrayOpen,
    isImmersive: state.isImmersive,
    isSettingsOpen,
    onNextPage: controls.next,
    onPreviousPage: controls.previous,
    onSeek: controls.seek,
    onTray: controls.toggleTray,
    onFullscreen: toggleImmersive,
  }
}
