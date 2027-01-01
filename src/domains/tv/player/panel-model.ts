/**
 * Columns of the TV settings panel.
 *
 * @module domains/tv/player/panel-model
 * @remarks
 * Only what is changed while watching: audio, subtitles, quality and speed.
 * The rest of the preferences come from the account or the device.
 */
import type { EpisodeTicketsProps } from '@player/components/EpisodeDockBar/settings-models'
import {
  buildLanguageChoices,
  type MatrixEntry,
} from '@player/engines/episode/matrix'
import { pageLocale } from '@shared/i18n/client'
import { localizeNumber } from '@shared/i18n/format/number'
import { clientText } from '@shared/i18n/translate/client'

export interface PanelOption {
  id: string
  label: string
  isChecked: boolean
  isEnabled: boolean
  /** Why it cannot be picked. */
  reason?: string
  onPick: () => void
}

export interface PanelColumn {
  id: string
  title: string
  options: PanelOption[]
}

/** Speeds offered: fewer than on the site, a remote walks them one by one. */
const TV_RATES = [0.75, 1, 1.25, 1.5, 2]

const buildLanguage = (
  model: EpisodeTicketsProps['language']
): PanelColumn[] => {
  const choices = buildLanguageChoices({
    languages: model.languages,
    offKeys: model.offKeys,
    selectedKey: model.selectedKey,
    isSubtitleOff: model.isSubtitleOff ?? false,
    originalLabel: model.originalLabel ?? clientText('Japanese'),
  })
  const toOption = (entry: MatrixEntry): PanelOption => ({
    id: entry.id,
    label: entry.label,
    isChecked: entry.isChecked,
    isEnabled: entry.isEnabled,
    reason: entry.isEnabled ? undefined : entry.reason,
    onPick: () => {
      if (entry.isOff) model.onSelectSubtitle(null)
      else if (entry.key) model.onSelectLanguage(entry.key)
    },
  })
  return [
    {
      id: 'audio',
      title: clientText('Audio'),
      options: choices.audios.map(toOption),
    },
    {
      id: 'subtitles',
      title: clientText('Subtitles'),
      options: choices.subtitles.map(toOption),
    },
  ]
}

/** An option that can always be picked. */
export const option = (
  id: string,
  label: string,
  isChecked: boolean,
  onPick: () => void
): PanelOption => ({ id, label, isChecked, isEnabled: true, onPick })

/** The panel, left to right. */
export const buildPanel = ({
  language,
  quality,
  rate,
}: Pick<
  EpisodeTicketsProps,
  'language' | 'quality' | 'rate'
>): PanelColumn[] => [
  ...buildLanguage(language),
  {
    id: 'quality',
    title: clientText('Quality'),
    options: [
      option('auto', clientText('Auto'), quality.quality === 'auto', () =>
        quality.onSelect('auto')
      ),
      ...quality.heights
        .toSorted((a, b) => b - a)
        .map((height) =>
          option(String(height), `${height}p`, quality.quality === height, () =>
            quality.onSelect(height)
          )
        ),
    ],
  },
  {
    id: 'speed',
    title: clientText('Speed'),
    options: TV_RATES.map((value) =>
      option(
        String(value),
        value === 1
          ? clientText('1× Normal')
          : localizeNumber(pageLocale(), `${value}×`),
        rate.rate === value,
        () => rate.onSelect(value)
      )
    ),
  },
]
