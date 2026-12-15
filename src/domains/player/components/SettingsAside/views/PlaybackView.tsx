/**
 * PlaybackView — playback preferences, an aside level.
 *
 * @module domains/player/components/SettingsAside/views/PlaybackView
 * @remarks Next episode, skipping and resume; music crossfade; the mini
 * player. Every change is saved as a player preference.
 */
import {
  RESUME_LABEL,
  RESUME_OPTIONS,
  SKIP_LABEL,
  SKIP_OPTIONS,
  SNAP_LABEL,
  SNAP_OPTIONS,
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
} from '../pieces'
import { OptionGroup } from '../trees/OptionGroup'

/** Props shared by the views that edit {@link PlayerPrefs}. */
export interface PrefsViewProps {
  prefs: PlayerPrefs
  onChange: (change: (prefs: PlayerPrefs) => PlayerPrefs) => void
}

const pairs = <T extends string>(
  options: readonly T[],
  label: Record<T, string>
) => options.map((option) => [option, label[option]] as const)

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
          isOn={prefs.video.autoEnqueueNext}
          onToggle={() =>
            setVideo({ autoEnqueueNext: !prefs.video.autoEnqueueNext })
          }
        />
        <div className="px-3 py-2.5">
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
        <div className="px-3 py-2.5">
          <SettingsSegmented
            title="Positions"
            value={prefs.mini.snap}
            options={pairs(SNAP_OPTIONS, SNAP_LABEL)}
            onChange={(snap) => setMini({ snap })}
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
