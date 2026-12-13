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

type MenuPlacement = 'auto' | 'top' | 'bottom'

/** Language popover: one row per readable language. */
export function LanguageMenu(
  props: Readonly<{
    languages: readonly string[]
    language: string
    notice?: string | null
    onPick: (language: string) => void
    onClose: () => void
    placement?: MenuPlacement
  }>
) {
  return (
    <ReaderMenu
      label="Chapter language"
      notice={props.notice}
      onClose={props.onClose}
      placement={props.placement}
      sections={[
        {
          caption: 'Language',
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
  onMode: (mode: Readonly<ReadingMode>) => void
  onDirection: (direction: ReadingDirection) => void
  onClose: () => void
  /** Shows the tap zone help; the row is hidden without it. */
  onTapZones?: () => void
  placement?: 'auto' | 'top' | 'bottom'
}) {
  const isContinuous = props.mode === 'vertical' || props.mode === 'horizontal'
  const directions: ReadingDirection[] = ['rtl', 'ltr', 'vertical']
  return (
    <ReaderMenu
      label="Reading"
      onClose={props.onClose}
      placement={props.placement}
      sections={[
        {
          caption: 'Mode',
          onPick: (id) => props.onMode(id as ReadingMode),
          rows: (Object.keys(MODE_LABELS) as ReadingMode[]).map((id) => ({
            id,
            label: MODE_LABELS[id],
            isOn: id === props.mode,
          })),
        },
        {
          caption: 'Direction',
          onPick: (id) => props.onDirection(id as ReadingDirection),
          rows: directions.map((id) => ({
            id,
            label: DIRECTION_LABELS[id],
            hint: id === 'vertical' ? 'continuous only' : undefined,
            isOn: id === props.direction,
            isDisabled: id === 'vertical' && !isContinuous,
          })),
        },
        ...(props.onTapZones
          ? [
              {
                caption: 'Help',
                onPick: () => props.onTapZones?.(),
                rows: [{ id: 'zones', label: 'Tap zones', isOn: false }],
              },
            ]
          : []),
      ]}
    />
  )
}

/** Fit popover. */
export function FitMenu(props: {
  fit: FitMode
  onPick: (fit: Readonly<FitMode>) => void
  onClose: () => void
  placement?: 'auto' | 'top' | 'bottom'
}) {
  return (
    <ReaderMenu
      label="Fit"
      onClose={props.onClose}
      placement={props.placement}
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
