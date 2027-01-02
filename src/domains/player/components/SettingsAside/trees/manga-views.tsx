/**
 * Detail views of the manga settings.
 *
 * @module domains/player/components/SettingsAside/trees/manga-views
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  IconArrowsHorizontal,
  IconBook,
  IconHandFinger,
  IconLanguage,
  IconServer,
  IconZoomReset,
} from '@tabler/icons-react'
import {
  DIRECTION_LABELS,
  MODE_LABELS,
} from '@player/components/MangaDockBar/constants'
import { ReaderSection } from '@player/components/PrefsPanel/ReaderSection'
import type { ReadingDirection, ReadingMode } from '@player/engines/manga'
import { SettingsOption } from '@player/components/SettingsAside/pieces'
import { getLanguageLabel } from '@streaming/languages'
import type { MangaSettingsInput } from './manga-types'
import { OptionGroup } from './OptionGroup'

type Props = Readonly<{ input: MangaSettingsInput }>

/** A language named in itself; the code when nobody knows it. */
export const languageName = (code: string) => {
  const name = getLanguageLabel(code)
  return name === code ? code.toUpperCase() : name
}

/** Available servers for the current chapter, kept opaque (`Server 1`, …). */
export function MangaServerView({ input }: Props) {
  const providers = input.providers ?? []
  return (
    <OptionGroup
      title={clientText('Server')}
      icon={IconServer}
      note={
        input.serverNotice ??
        clientText(
          'Change it only if the chapter does not load. We normally pick the best one for you.'
        )
      }
    >
      {providers.map((id, index) => (
        <SettingsOption
          key={id}
          label={clientText('Server {number}', { number: index + 1 })}
          isChosen={id === input.provider}
          onPick={() => input.onProvider?.(id)}
        />
      ))}
    </OptionGroup>
  )
}

/** Languages this chapter exists in. */
export function LanguageView({ input }: Props) {
  const isLocked = input.languages.length < 2
  return (
    <OptionGroup
      title={clientText('Chapter language')}
      icon={IconLanguage}
      note={input.languageNotice ?? undefined}
      caption={
        isLocked ? clientText('Only language of this chapter.') : undefined
      }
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
      <OptionGroup title={clientText('Mode')} icon={IconBook}>
        {(Object.keys(MODE_LABELS) as ReadingMode[]).map((mode) => (
          <SettingsOption
            key={mode}
            label={clientText(MODE_LABELS[mode])}
            hint={
              mode === 'double'
                ? clientText('Single page on narrow screens')
                : undefined
            }
            isChosen={mode === input.mode}
            onPick={() => input.onMode(mode)}
          />
        ))}
      </OptionGroup>
      <OptionGroup title={clientText('Direction')} icon={IconArrowsHorizontal}>
        {DIRECTIONS.map((direction) => {
          const isDisabled = direction === 'vertical' && !isContinuous
          return (
            <SettingsOption
              key={direction}
              label={clientText(DIRECTION_LABELS[direction])}
              hint={isDisabled ? clientText('Continuous only') : undefined}
              isChosen={direction === input.direction}
              isDisabled={isDisabled}
              onPick={() => input.onDirection(direction)}
            />
          )
        })}
      </OptionGroup>
      <SettingsOption
        label={clientText('Tap zones')}
        icon={IconHandFinger}
        hint={clientText('Where a tap turns the page')}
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
          label={clientText('Reset zoom to 100%')}
          icon={IconZoomReset}
          hint={clientText('Now {percent}%', {
            percent: Math.round(input.zoom * 100),
          })}
          onPick={input.onResetZoom}
        />
      )}
      <ReaderSection {...input.reader} />
    </>
  )
}
