/**
 * Detail views of the music settings.
 *
 * @module domains/player/components/SettingsAside/trees/music-views
 */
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
    <OptionGroup title="View as" icon={IconMovie}>
      <SettingsOption
        label="Audio"
        hint="Cover and lyrics"
        isChosen={chosen === 'audio'}
        onPick={() => input.onMode('audio')}
      />
      <SettingsOption
        label="Video"
        hint={input.hasVideo ? 'The music video' : 'No video for this song'}
        isChosen={chosen === 'video'}
        isDisabled={!input.hasVideo}
        onPick={() => input.onMode('video')}
      />
    </OptionGroup>
  )
}

/** The recordings of this song. */
export function VersionView({ input }: Props) {
  return (
    <OptionGroup title="Version" icon={IconVersions}>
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
    <OptionGroup title="Video quality" icon={IconBadgeHd}>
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
      <OptionGroup title="Crossfade between tracks" icon={IconTransitionRight}>
        {CROSSFADE_CHOICES.map((seconds) => (
          <SettingsOption
            key={seconds}
            label={seconds > 0 ? `${seconds} s` : 'No crossfade'}
            isChosen={seconds === input.crossfadeSeconds}
            onPick={() => input.onCrossfade(seconds)}
          />
        ))}
      </OptionGroup>
      <SettingsSwitch
        label="Level the volume"
        hint="Every track plays about as loud"
        isOn={input.isNormalized}
        onToggle={input.onToggleNormalize}
      />
    </>
  )
}

const minutesLabel = (minutes: number) =>
  minutes === 60 ? '1 hour' : `${minutes} minutes`

/** Pause after a while, or at the end of the track or queue. */
export function SleepView({ input }: Props) {
  const { sleep } = input
  return (
    <>
      <OptionGroup title="Turn off in" icon={IconClock}>
        {SLEEP_MINUTE_CHOICES.map((minutes) => (
          <SettingsOption
            key={minutes}
            label={minutesLabel(minutes)}
            onPick={() => input.onSleep({ kind: 'time', minutes })}
          />
        ))}
      </OptionGroup>
      <OptionGroup title="When it reaches" icon={IconMoon}>
        <SettingsOption
          label="End of track"
          isChosen={sleep?.kind === 'track'}
          onPick={() => input.onSleep({ kind: 'track' })}
        />
        <SettingsOption
          label="End of queue"
          isChosen={sleep?.kind === 'queue'}
          onPick={() => input.onSleep({ kind: 'queue' })}
        />
      </OptionGroup>
      {sleep ? (
        <SettingsOption
          label="Turn the timer off"
          hint={`Now: ${input.sleepLabel}`}
          onPick={input.onCancelSleep}
        />
      ) : null}
    </>
  )
}
