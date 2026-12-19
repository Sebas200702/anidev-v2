/**
 * Trailer settings tree — what the gear offers on a YouTube trailer.
 *
 * @module domains/player/components/SettingsAside/trees/trailer
 * @remarks YouTube's subtitles (visible and explained when the video has
 * none), the speeds YouTube offers, and the quality, shown for information
 * because YouTube decides it.
 */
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
  if (!captions?.tracks.length) return 'None'
  const active = captions.tracks.find(
    ({ languageCode }) => languageCode === captions.active
  )
  return active?.label ?? 'Off'
}

function SubtitlesView({ input }: Readonly<{ input: TrailerSettingsInput }>) {
  const tracks = input.captions?.tracks ?? []
  const note = tracks.length ? undefined : 'This video has no subtitles'
  return (
    <OptionGroup
      title="YouTube subtitles"
      icon={IconBadgeCc}
      note={note}
      caption="YouTube controls the subtitle style."
    >
      <SettingsOption
        label="Off"
        isChosen={!input.captions?.active}
        isDisabled={!tracks.length}
        onPick={() => input.onSetCaptions(null)}
      />
      {tracks.map((track) => (
        <SettingsOption
          key={track.languageCode}
          label={track.label}
          hint={track.isAuto ? 'Automatic' : undefined}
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
      title="Quality"
      icon={IconBrandYoutube}
      caption="YouTube picks the quality for your connection; it cannot be changed from here."
    >
      <SettingsOption
        label={height ? `${height}p` : 'Not known yet'}
        isChosen
        onPick={() => undefined}
      />
    </OptionGroup>
  )
}

export const buildTrailerSettingsTree = (
  input: TrailerSettingsInput
): SettingsTree => ({
  crumb: 'Trailer',
  groups: [
    {
      title: 'This trailer',
      rows: [
        row(
          'subtitles',
          IconBadgeCc,
          'Subtitles',
          subtitlesValue(input.captions)
        ),
        row('rate', IconGauge, 'Speed', rateValue(input.rate)),
        row(
          'quality',
          IconBrandYoutube,
          'Quality',
          `${qualityLabel(input.qualityHeight)} · YouTube decides`,
          { isDashed: true }
        ),
      ],
    },
  ],
  views: {
    subtitles: {
      title: 'Subtitles',
      render: () => <SubtitlesView input={input} />,
    },
    rate: {
      title: 'Speed',
      render: () => (
        <RateView
          rates={input.rates}
          rate={input.rate}
          onSelect={input.onSetRate}
        />
      ),
    },
    quality: {
      title: 'Quality',
      render: () => <QualityInfo height={input.qualityHeight} />,
    },
    shortcuts: {
      title: 'Keyboard shortcuts',
      render: () => <ShortcutsSection />,
    },
  },
})
