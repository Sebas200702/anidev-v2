/**
 * Trailer settings tree — what the gear offers on a YouTube trailer.
 *
 * @module domains/player/components/SettingsAside/trees/trailer
 * @remarks YouTube's subtitles (visible and explained when the video has
 * none), the speeds YouTube offers, and the quality, shown for information
 * because YouTube decides it.
 */
import { clientText } from '@shared/i18n/translate/client'
import { ShortcutsSection } from '@player/components/PrefsPanel/OtherSections'
import type { CaptionsState } from '@player/types'
import { IconBadgeCc, IconBrandYoutube, IconGauge } from '@tabler/icons-react'
import { SettingsOption } from '@player/components/SettingsAside/pieces'
import type { SettingsTree } from '@player/components/SettingsAside/types'
import { rateValue, row } from './labels'
import { OptionGroup } from './OptionGroup'
import { RateView } from './episode-views'

export interface TrailerSettingsInput {
  rate: number
  /** Speeds YouTube offers for this video. */
  rates: readonly number[]
  captions?: CaptionsState
  qualityHeight?: number
  onSetRate: (rate: number) => void
  onSetCaptions: (languageCode: string | null) => void
}

/** Height YouTube chose, `—` before it says. */
const qualityLabel = (height?: number) => (height ? `${height}p` : '—')

const subtitlesValue = (captions?: CaptionsState) => {
  if (!captions?.tracks.length) return clientText('None')
  const active = captions.tracks.find(
    ({ languageCode }) => languageCode === captions.active
  )
  return active?.label ?? clientText('Off')
}

function SubtitlesView({ input }: Readonly<{ input: TrailerSettingsInput }>) {
  const tracks = input.captions?.tracks ?? []
  const note = tracks.length
    ? undefined
    : clientText('This video has no subtitles')
  return (
    <OptionGroup
      title={clientText('YouTube subtitles')}
      icon={IconBadgeCc}
      note={note}
      caption={clientText('YouTube controls the subtitle style.')}
    >
      <SettingsOption
        label={clientText('Off')}
        isChosen={!input.captions?.active}
        isDisabled={!tracks.length}
        onPick={() => input.onSetCaptions(null)}
      />
      {tracks.map((track) => (
        <SettingsOption
          key={track.languageCode}
          label={track.label}
          hint={track.isAuto ? clientText('Automatic') : undefined}
          isChosen={input.captions?.active === track.languageCode}
          onPick={() => input.onSetCaptions(track.languageCode)}
        />
      ))}
    </OptionGroup>
  )
}

function QualityInfo({ height }: Readonly<{ height?: number }>) {
  return (
    <OptionGroup
      title={clientText('Quality')}
      icon={IconBrandYoutube}
      caption={clientText(
        'YouTube picks the quality for your connection; it cannot be changed from here.'
      )}
    >
      <SettingsOption
        label={height ? `${height}p` : clientText('Not known yet')}
        isChosen
        onPick={() => undefined}
      />
    </OptionGroup>
  )
}

export const buildTrailerSettingsTree = (
  input: TrailerSettingsInput
): SettingsTree => ({
  crumb: clientText('Trailer'),
  groups: [
    {
      title: clientText('This trailer'),
      rows: [
        row(
          'subtitles',
          IconBadgeCc,
          clientText('Subtitles'),
          subtitlesValue(input.captions)
        ),
        row('rate', IconGauge, clientText('Speed'), rateValue(input.rate)),
        row(
          'quality',
          IconBrandYoutube,
          clientText('Quality'),
          clientText('{quality} · YouTube decides', {
            quality: qualityLabel(input.qualityHeight),
          }),
          { isDashed: true }
        ),
      ],
    },
  ],
  views: {
    subtitles: {
      title: clientText('Subtitles'),
      render: () => <SubtitlesView input={input} />,
    },
    rate: {
      title: clientText('Speed'),
      render: () => (
        <RateView
          rates={input.rates}
          rate={input.rate}
          onSelect={input.onSetRate}
        />
      ),
    },
    quality: {
      title: clientText('Quality'),
      render: () => <QualityInfo height={input.qualityHeight} />,
    },
    shortcuts: {
      title: clientText('Keyboard shortcuts'),
      render: () => <ShortcutsSection />,
    },
  },
})
