/**
 * MangaMenus — the language, reading and fit popovers of the reader.
 *
 * @module domains/player/components/MangaDockBar/MangaMenus
 */
import type { ReadingDirection, ReadingMode } from '@player/engines/manga'
import type { FitMode } from '@player/utils/manga-zoom'
import {
  DIRECTION_LABELS,
  FIT_LABELS,
  LANGUAGE_NAMES,
  MODE_LABELS,
} from './constants'
import { ReaderMenu } from './ReaderMenu'

/** Language popover: one row per readable language. */
export function LanguageMenu(props: {
  languages: readonly string[]
  language: string
  onPick: (language: string) => void
  onClose: () => void
}) {
  return (
    <ReaderMenu
      label="Idioma del capítulo"
      onClose={props.onClose}
      sections={[
        {
          caption: 'Idioma',
          onPick: props.onPick,
          rows: props.languages.map((code) => ({
            id: code,
            label: LANGUAGE_NAMES[code] ?? code.toUpperCase(),
            hint: code,
            isOn: code === props.language,
          })),
        },
      ]}
    />
  )
}

/** Reading popover: mode plus direction. */
export function ReadingMenu(props: {
  mode: ReadingMode
  direction: ReadingDirection
  onMode: (mode: ReadingMode) => void
  onDirection: (direction: ReadingDirection) => void
  onClose: () => void
}) {
  const isContinuous = props.mode === 'vertical' || props.mode === 'horizontal'
  const directions: ReadingDirection[] = ['rtl', 'ltr', 'vertical']
  return (
    <ReaderMenu
      label="Lectura"
      onClose={props.onClose}
      sections={[
        {
          caption: 'Modo',
          onPick: (id) => props.onMode(id as ReadingMode),
          rows: (Object.keys(MODE_LABELS) as ReadingMode[]).map((id) => ({
            id,
            label: MODE_LABELS[id],
            isOn: id === props.mode,
          })),
        },
        {
          caption: 'Dirección',
          onPick: (id) => props.onDirection(id as ReadingDirection),
          rows: directions.map((id) => ({
            id,
            label: DIRECTION_LABELS[id],
            hint: id === 'vertical' ? 'solo en continuo' : undefined,
            isOn: id === props.direction,
            isDisabled: id === 'vertical' && !isContinuous,
          })),
        },
      ]}
    />
  )
}

/** Fit popover. */
export function FitMenu(props: {
  fit: FitMode
  onPick: (fit: FitMode) => void
  onClose: () => void
}) {
  return (
    <ReaderMenu
      label="Ajuste"
      onClose={props.onClose}
      sections={[
        {
          caption: 'Zoom',
          onPick: (id) => props.onPick(id as FitMode),
          rows: (Object.keys(FIT_LABELS) as FitMode[]).map((id) => ({
            id,
            label: FIT_LABELS[id],
            isOn: id === props.fit,
          })),
        },
      ]}
    />
  )
}
