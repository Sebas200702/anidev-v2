/**
 * Detail views of the manga settings.
 *
 * @module domains/player/components/SettingsAside/trees/manga-views
 */
import {
  IconArrowsHorizontal,
  IconBook,
  IconHandFinger,
  IconLanguage,
  IconZoomReset,
} from '@tabler/icons-react'
import {
  DIRECTION_LABELS,
  LANGUAGE_NAMES,
  MODE_LABELS,
} from '@player/components/MangaDockBar/constants'
import { ReaderSection } from '@player/components/PrefsPanel/ReaderSection'
import type { ReadingDirection, ReadingMode } from '@player/engines/manga'
import { SettingsOption } from '@player/components/SettingsAside/pieces'
import type { MangaSettingsInput } from './manga-types'
import { OptionGroup } from './OptionGroup'

type Props = Readonly<{ input: MangaSettingsInput }>

/** English name of a language code; the code itself when nobody knows it. */
export const languageName = (code: string) => {
  if (LANGUAGE_NAMES[code]) return LANGUAGE_NAMES[code]
  try {
    const name = new Intl.DisplayNames(['en'], { type: 'language' }).of(code)
    return name && name !== code ? name : code.toUpperCase()
  } catch {
    return code.toUpperCase()
  }
}

/** Languages this chapter exists in. */
export function LanguageView({ input }: Props) {
  const isLocked = input.languages.length < 2
  return (
    <OptionGroup
      title="Chapter language"
      icon={IconLanguage}
      note={input.languageNotice ?? undefined}
      caption={isLocked ? 'Only language of this chapter.' : undefined}
    >
      {(input.languages.length ? input.languages : [input.language]).map(
        (code) => (
          <SettingsOption
            key={code}
            label={languageName(code)}
            code={code.toUpperCase()}
            isChosen={code === input.language}
            onPick={() => input.onLanguage(code)}
          />
        )
      )}
    </OptionGroup>
  )
}

const DIRECTIONS: ReadingDirection[] = ['rtl', 'ltr', 'vertical']

/** Reading mode and direction; vertical only for continuous modes. */
export function ReadingView({ input }: Props) {
  const isContinuous = input.mode === 'vertical' || input.mode === 'horizontal'
  return (
    <>
      <OptionGroup title="Mode" icon={IconBook}>
        {(Object.keys(MODE_LABELS) as ReadingMode[]).map((mode) => (
          <SettingsOption
            key={mode}
            label={MODE_LABELS[mode]}
            hint={
              mode === 'double' ? 'Single page on narrow screens' : undefined
            }
            isChosen={mode === input.mode}
            onPick={() => input.onMode(mode)}
          />
        ))}
      </OptionGroup>
      <OptionGroup title="Direction" icon={IconArrowsHorizontal}>
        {DIRECTIONS.map((direction) => {
          const isDisabled = direction === 'vertical' && !isContinuous
          return (
            <SettingsOption
              key={direction}
              label={DIRECTION_LABELS[direction]}
              hint={isDisabled ? 'Continuous only' : undefined}
              isChosen={direction === input.direction}
              isDisabled={isDisabled}
              onPick={() => input.onDirection(direction)}
            />
          )
        })}
      </OptionGroup>
      <SettingsOption
        label="Tap zones"
        icon={IconHandFinger}
        hint="Where a tap turns the page"
        onPick={input.onTapZones}
      />
    </>
  )
}

/** Fit, page animation, background and image; zoom back to 100%. */
export function DisplayView({ input }: Props) {
  return (
    <>
      {input.zoom === 1 ? null : (
        <SettingsOption
          label="Reset zoom to 100%"
          icon={IconZoomReset}
          hint={`Now ${Math.round(input.zoom * 100)}%`}
          onPick={input.onResetZoom}
        />
      )}
      <ReaderSection {...input.reader} />
    </>
  )
}
