/**
 * TvScreenView — what the TV draws over the video.
 *
 * @module domains/player/components/SettingsAside/views/TvScreenView
 */
import { clientText } from '@shared/i18n/translate/client'
import { IconDeviceTv, IconPalette } from '@tabler/icons-react'
import { TV_ACCENTS, type TvUiPrefs } from '@player/cast/tv-ui'
import { OptionGroup } from '@player/components/SettingsAside/trees/OptionGroup'
import {
  SettingsSegmented,
  SettingsSwitch,
} from '@player/components/SettingsAside/pieces'

export interface TvScreenViewProps {
  ui: TvUiPrefs
  onChange: (change: Partial<TvUiPrefs>) => void
}

/** `theme` follows the app; the rest are colours of the TV only. */
const THEME = 'theme'
const ACCENTS = [[THEME, 'Theme'], ...TV_ACCENTS] as const

const SWITCHES = [
  {
    key: 'episodeTitle',
    label: 'Episode title',
    hint: 'Series and episode over the progress bar.',
  },
  {
    key: 'progressBar',
    label: 'Progress bar',
    hint: 'Shown when you pause or seek.',
  },
  {
    key: 'thumbnails',
    label: 'Episode thumbnail',
    hint: 'Next to the title when you raise the bar.',
  },
  { key: 'clock', label: 'Clock', hint: 'Top right corner.' },
  { key: 'upNext', label: 'Up next card', hint: 'Before the episode ends.' },
  {
    key: 'skipTicket',
    label: 'Skip opening ticket',
    hint: 'Over the video, inside the segment.',
  },
  {
    key: 'twoPages',
    label: 'Two manga pages',
    hint: 'Side by side, to use the wide screen.',
  },
] as const

export function TvScreenView({ ui, onChange }: Readonly<TvScreenViewProps>) {
  return (
    <>
      <OptionGroup
        title={clientText('On the TV')}
        icon={IconDeviceTv}
        isRadioGroup={false}
      >
        {SWITCHES.map(({ key, label, hint }) => (
          <SettingsSwitch
            key={key}
            label={clientText(label)}
            hint={clientText(hint)}
            isOn={ui[key]}
            onToggle={() => onChange({ [key]: !ui[key] })}
          />
        ))}
      </OptionGroup>
      <OptionGroup
        title={clientText('Accent · only on this TV')}
        icon={IconPalette}
        isRadioGroup={false}
        caption={clientText(
          'Theme follows your app. Audio, subtitles, quality and skipping come from your preferences.'
        )}
      >
        <div className="p-2">
          <SettingsSegmented<string>
            value={ui.accent ?? THEME}
            options={ACCENTS}
            onChange={(accent) =>
              onChange({ accent: accent === THEME ? undefined : accent })
            }
          />
        </div>
      </OptionGroup>
    </>
  )
}
