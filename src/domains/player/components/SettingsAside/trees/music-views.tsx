/**
 * Detail views of the music settings.
 * @module domains/player/components/SettingsAside/trees/music-views
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  IconBadgeHd,
  IconClock,
  IconMoon,
  IconMovie,
  IconTransitionRight,
  IconVersions,
} from '@tabler/icons-react'
import { CROSSFADE_CHOICES } from '@player/constants'
import { SLEEP_MINUTE_CHOICES } from '@player/utils/sleep-timer'
import {
  SettingsOption,
  SettingsSwitch,
} from '@player/components/SettingsAside/pieces'
import type { MusicSettingsInput } from './music-types'
import { OptionGroup } from './OptionGroup'

type Props = Readonly<{ input: MusicSettingsInput }>

/** Audio or video; Video stays visible, and says why, without one. */
export function ModeView({ input }: Props) {
  const chosen = input.pendingMode ?? input.mode
  return (
    <OptionGroup title={clientText('View as')} icon={IconMovie}>
      <SettingsOption
        label={clientText('Audio')}
        hint={clientText('Cover and lyrics')}
        isChosen={chosen === 'audio'}
        onPick={() => input.onMode('audio')}
      />
      <SettingsOption
        label={clientText('Video')}
        hint={
          input.hasVideo
            ? clientText('The music video')
            : clientText('No video for this song')
        }
        isChosen={chosen === 'video'}
        isDisabled={!input.hasVideo}
        onPick={() => input.onMode('video')}
      />
    </OptionGroup>
  )
}

export function VersionView({ input }: Props) {
  return (
    <OptionGroup title={clientText('Version')} icon={IconVersions}>
      {input.versions.map((version) => (
        <SettingsOption
          key={version}
          label={`v${version}`}
          isChosen={version === input.version}
          onPick={() => input.onVersion(version)}
        />
      ))}
    </OptionGroup>
  )
}

/** Resolutions of the music video. */
export function VideoQualityView({ input }: Props) {
  const current = input.resolution ?? input.resolutions[0]
  return (
    <OptionGroup title={clientText('Video quality')} icon={IconBadgeHd}>
      {input.resolutions.map((resolution) => (
        <SettingsOption
          key={resolution}
          label={resolution}
          isChosen={resolution === current}
          onPick={() => input.onResolution(resolution)}
        />
      ))}
    </OptionGroup>
  )
}

/** Crossfade between tracks and volume levelling. */
export function SoundView({ input }: Props) {
  return (
    <>
      <OptionGroup
        title={clientText('Crossfade between tracks')}
        icon={IconTransitionRight}
      >
        {CROSSFADE_CHOICES.map((seconds) => (
          <SettingsOption
            key={seconds}
            label={seconds > 0 ? `${seconds} s` : clientText('No crossfade')}
            isChosen={seconds === input.crossfadeSeconds}
            onPick={() => input.onCrossfade(seconds)}
          />
        ))}
      </OptionGroup>
      <SettingsSwitch
        label={clientText('Level the volume')}
        hint={clientText('Every track plays about as loud')}
        isOn={input.isNormalized}
        onToggle={input.onToggleNormalize}
      />
    </>
  )
}

const minutesLabel = (minutes: number) =>
  minutes === 60
    ? clientText('1 hour')
    : clientText('{minutes} minutes', { minutes })

/** Pause after a while, or at the end of the track or queue. */
export function SleepView({ input }: Props) {
  const { sleep } = input
  return (
    <>
      <OptionGroup title={clientText('Turn off in')} icon={IconClock}>
        {SLEEP_MINUTE_CHOICES.map((minutes) => (
          <SettingsOption
            key={minutes}
            label={minutesLabel(minutes)}
            onPick={() => input.onSleep({ kind: 'time', minutes })}
          />
        ))}
      </OptionGroup>
      <OptionGroup title={clientText('When it reaches')} icon={IconMoon}>
        <SettingsOption
          label={clientText('End of track')}
          isChosen={sleep?.kind === 'track'}
          onPick={() => input.onSleep({ kind: 'track' })}
        />
        <SettingsOption
          label={clientText('End of queue')}
          isChosen={sleep?.kind === 'queue'}
          onPick={() => input.onSleep({ kind: 'queue' })}
        />
      </OptionGroup>
      {sleep ? (
        <SettingsOption
          label={clientText('Turn the timer off')}
          hint={clientText('Now: {value}', { value: input.sleepLabel })}
          onPick={input.onCancelSleep}
        />
      ) : null}
    </>
  )
}
