/**
 * Detail views of the episode settings.
 *
 * @module domains/player/components/SettingsAside/trees/episode-views
 */
import { clientText } from '@shared/i18n/translate/client'
import type {
  LanguageMenuProps,
  QualityMenuProps,
} from '@player/components/EpisodeDockBar/settings-models'
import type {
  LanguageChoices,
  MatrixEntry,
} from '@player/engines/episode/matrix'
import { pushSettingsView } from '@player/services/settings-aside'
import {
  IconBadgeCc,
  IconBadgeHd,
  IconGauge,
  IconPalette,
  IconTextCaption,
  IconVolume,
} from '@tabler/icons-react'
import {
  SettingsOption,
  SettingsRow,
} from '@player/components/SettingsAside/pieces'
import { heightLabel } from './labels'
import { OptionGroup } from './OptionGroup'
import { localizeNumber } from '@shared/i18n/format/number'
import { pageLocale } from '@shared/i18n/client'

const choose = (props: LanguageMenuProps, entry: MatrixEntry) => {
  if (entry.isOff) return props.onSelectSubtitle(null)
  if (entry.key) props.onSelectLanguage(entry.key)
}

const entryOptions = (props: LanguageMenuProps, entries: MatrixEntry[]) =>
  entries.map((entry) => (
    <SettingsOption
      key={entry.id}
      label={entry.label}
      hint={entry.isEnabled ? undefined : entry.reason}
      isChosen={entry.isChecked}
      isDisabled={!entry.isEnabled}
      onPick={() => choose(props, entry)}
    />
  ))

/** Audio, then subtitles bound to the source, then the style link. */
export function LanguageView({
  props,
  matrix,
  styleValue,
}: Readonly<{
  props: LanguageMenuProps
  matrix: LanguageChoices
  styleValue: string
}>) {
  const hasSubtitles = matrix.subtitles.some(
    (entry) => entry.isChecked && !entry.isOff
  )
  return (
    <>
      <OptionGroup title={clientText('Audio')} icon={IconVolume}>
        {entryOptions(props, matrix.audios)}
      </OptionGroup>
      <OptionGroup title={clientText('Subtitles')} icon={IconBadgeCc}>
        {entryOptions(props, matrix.subtitles)}
      </OptionGroup>
      {hasSubtitles ? (
        <OptionGroup title={clientText('Appearance')} icon={IconPalette}>
          <SettingsRow
            icon={IconTextCaption}
            label={clientText('Subtitle style')}
            value={styleValue}
            onOpen={() => pushSettingsView('subtitle-style')}
          />
        </OptionGroup>
      ) : null}
    </>
  )
}

/** Auto plus every available height, highest first. */
export function QualityView({
  heights,
  quality,
  onSelect,
}: Readonly<QualityMenuProps>) {
  return (
    <OptionGroup
      title={clientText('Resolution')}
      icon={IconBadgeHd}
      caption={clientText(
        'With Auto the video adapts to your connection so it does not stop.'
      )}
    >
      <SettingsOption
        label={clientText('Auto')}
        hint={clientText('Recommended')}
        isChosen={quality === 'auto'}
        onPick={() => onSelect('auto')}
      />
      {[...heights]
        .toSorted((a, b) => b - a)
        .map((height) => (
          <SettingsOption
            key={height}
            label={heightLabel(height)}
            isChosen={quality === height}
            onPick={() => onSelect(height)}
          />
        ))}
    </OptionGroup>
  )
}

/** Playback rates, Normal at 1×. */
export function RateView({
  rates,
  rate,
  onSelect,
}: Readonly<{
  rates: readonly number[]
  rate: number
  onSelect: (rate: number) => void
}>) {
  return (
    <OptionGroup title={clientText('Speed')} icon={IconGauge}>
      {rates.map((option) => (
        <SettingsOption
          key={option}
          label={
            option === 1
              ? clientText('1× Normal')
              : localizeNumber(pageLocale(), `${option}×`)
          }
          isChosen={rate === option}
          onPick={() => onSelect(option)}
        />
      ))}
    </OptionGroup>
  )
}
