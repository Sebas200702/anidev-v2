/**
 * PlaybackView — playback preferences, an aside level.
 *
 * @module domains/player/components/SettingsAside/views/PlaybackView
 * @remarks Next episode, skipping and resume; music crossfade; the mini
 * player. Every change is saved as a player preference.
 */
import {
  PLACE_LABEL,
  PLACE_OPTIONS,
  RESUME_LABEL,
  RESUME_OPTIONS,
  SKIP_LABEL,
  SKIP_OPTIONS,
} from '@player/components/PrefsPanel/constants'
import {
  CROSSFADE_CHOICES,
  MINI_MAX_WIDTH_PX,
  MINI_MIN_WIDTH_PX,
} from '@player/constants'
import type { PlayerPrefs } from '@player/types'
import {
  IconHistory,
  IconMusic,
  IconPictureInPicture,
  IconPlayerPlay,
} from '@tabler/icons-react'
import {
  SettingsOption,
  SettingsSegmented,
  SettingsSlider,
  SettingsSwitch,
} from '@player/components/SettingsAside/pieces'
import { OptionGroup } from '@player/components/SettingsAside/trees/OptionGroup'

/** Props shared by the views that edit {@link PlayerPrefs}. */
export interface PrefsViewProps {
  prefs: PlayerPrefs
  onChange: (change: (prefs: PlayerPrefs) => PlayerPrefs) => void
}

const pairs = <T extends string>(
  options: readonly T[],
  label: Record<T, string>
) => options.map((option) => [option, label[option]] as const)

const toggleAutoNext = (current: PlayerPrefs): PlayerPrefs => {
  const { autoNext } = current.queue
  return {
    ...current,
    queue: {
      ...current.queue,
      autoNext: autoNext.includes('episode')
        ? autoNext.filter((kind) => kind !== 'episode')
        : [...autoNext, 'episode'],
    },
  }
}

export function PlaybackView({ prefs, onChange }: Readonly<PrefsViewProps>) {
  const setVideo = (change: Partial<PlayerPrefs['video']>) =>
    onChange((current) => ({
      ...current,
      video: { ...current.video, ...change },
    }))
  const setMini = (change: Partial<PlayerPrefs['mini']>) =>
    onChange((current) => ({
      ...current,
      mini: { ...current.mini, ...change },
    }))
  return (
    <>
      <OptionGroup title="Episodes" icon={IconPlayerPlay} isRadioGroup={false}>
        <SettingsSwitch
          label="Auto-play next"
          hint="Plays the next episode when one ends, and queues it."
          isOn={prefs.queue.autoNext.includes('episode')}
          onToggle={() => onChange(toggleAutoNext)}
        />
        <div className="px-2 py-2">
          <SettingsSegmented
            title="Skip opening / ending"
            value={prefs.video.skipSegments}
            options={pairs(SKIP_OPTIONS, SKIP_LABEL)}
            onChange={(skipSegments) => setVideo({ skipSegments })}
          />
        </div>
      </OptionGroup>
      <OptionGroup title="When returning to an episode" icon={IconHistory}>
        {RESUME_OPTIONS.map((resume) => (
          <SettingsOption
            key={resume}
            label={RESUME_LABEL[resume]}
            isChosen={prefs.video.resume === resume}
            onPick={() => setVideo({ resume })}
          />
        ))}
      </OptionGroup>
      <OptionGroup title="Music" icon={IconMusic} isRadioGroup={false}>
        <SettingsSlider
          label="Crossfade between tracks"
          value={prefs.crossfadeSeconds}
          min={0}
          max={Math.max(...CROSSFADE_CHOICES)}
          step={1}
          unit="s"
          onChange={(crossfadeSeconds) =>
            onChange((current) => ({ ...current, crossfadeSeconds }))
          }
        />
      </OptionGroup>
      <OptionGroup
        title="Mini player"
        icon={IconPictureInPicture}
        isRadioGroup={false}
      >
        <SettingsSwitch
          label="Float on scroll"
          hint="When you scroll down, the video moves to a mini player."
          isOn={prefs.floatOnScroll}
          onToggle={() =>
            onChange((current) => ({
              ...current,
              floatOnScroll: !current.floatOnScroll,
            }))
          }
        />
        <div className="px-2 py-2">
          <SettingsSegmented
            title="Place"
            value={prefs.mini.place}
            options={pairs(PLACE_OPTIONS, PLACE_LABEL)}
            onChange={(place) => setMini({ place })}
          />
        </div>
        <SettingsSlider
          label="Size"
          value={prefs.mini.width}
          min={MINI_MIN_WIDTH_PX}
          max={MINI_MAX_WIDTH_PX}
          step={20}
          unit="px"
          onChange={(width) => setMini({ width })}
        />
      </OptionGroup>
    </>
  )
}
