/**
 * Inputs of the manga settings tree: the reader session and its actions.
 *
 * @module domains/player/components/SettingsAside/trees/manga-types
 */
import type { EnhanceTicketProps } from '@player/components/enhance-ticket'
import type { ReaderSectionProps } from '@player/components/PrefsPanel/ReaderSection'
import type { ReadingDirection, ReadingMode } from '@player/engines/manga'
import type { FitMode } from '@player/utils/manga-zoom'

export interface MangaSettingsInput {
  chapterNumber: number | null
  language: string
  languages: readonly string[]
  /** Why the chosen language is not the one shown, when it is not. */
  languageNotice?: string | null
  /** Active provider id serving the current chapter. */
  provider?: string | null
  /** All provider ids available for the current chapter. */
  providers?: readonly string[]
  /** Why the last server switch did nothing, when it failed. */
  serverNotice?: string | null
  mode: ReadingMode
  direction: ReadingDirection
  fit: FitMode
  zoom: number
  /** Fit, page animation, background and image. */
  reader: ReaderSectionProps
  enhance: EnhanceTicketProps
  onLanguage: (language: string) => void
  onProvider?: (provider: string) => void
  onMode: (mode: ReadingMode) => void
  onDirection: (direction: ReadingDirection) => void
  onResetZoom: () => void
  /** Shows where a tap turns the page. */
  onTapZones: () => void
}
