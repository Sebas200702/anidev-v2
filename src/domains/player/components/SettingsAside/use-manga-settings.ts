/**
 * The manga settings inputs, from the reader session and its controls.
 *
 * @module domains/player/components/SettingsAside/use-manga-settings
 */
import { useEnhanceTicket } from '@player/components/enhance-ticket'
import {
  getMangaControls,
  useMangaSession,
} from '@player/components/MangaReader/use-manga-session'
import { closeSettings } from '@player/services/settings-aside'
import { useCurrentItem } from '@player/stores/use-player-store'
import type { MangaSettingsInput } from './trees/manga-types'

export const useMangaSettings = (): MangaSettingsInput | null => {
  const state = useMangaSession((s) => s)
  const item = useCurrentItem()
  const enhance = useEnhanceTicket(0)
  if (item?.kind !== 'manga') return null
  const controls = getMangaControls()
  return {
    chapterNumber: state.chapterNumber ?? null,
    language: state.language || item.payload.language,
    languages: state.languages,
    languageNotice: state.languageNotice,
    provider: state.provider,
    providers: state.providers,
    serverNotice: state.serverNotice,
    mode: state.reading.mode,
    direction: state.reading.direction,
    fit: state.fit,
    zoom: state.zoom,
    reader: {
      fit: state.fit,
      animation: state.animation,
      visual: state.visual,
      onFit: controls.setFit,
      onAnimation: controls.setAnimation,
      onVisual: controls.setVisual,
    },
    enhance,
    onLanguage: (language) => void controls.switchLanguage(language),
    onProvider: (provider) => void controls.switchProvider(provider),
    onMode: (mode) => controls.setReading({ mode }),
    onDirection: (direction) => controls.setReading({ direction }),
    onResetZoom: () => controls.setZoom(1),
    onTapZones: () => {
      closeSettings()
      controls.setMenu('zones')
    },
  }
}
