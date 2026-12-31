/**
 * PlaybackView — playback preferences, an aside level.
 *
 * @module domains/player/components/SettingsAside/views/PlaybackView
 * @remarks Next episode, skipping and resume; music crossfade; the mini
 * player. Every change is saved as a player preference.
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  PLACE_LABEL,
  PLACE_OPTIONS,
  RESUME_LABEL,
  RESUME_OPTIONS,
  SKIP_LABEL,
  SKIP_OPTIONS,
} from '@player/components/PrefsPanel/constants'
import { pairs, toggleAutoNext } from './playback-helpers'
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
      <OptionGroup
        title={clientText('Episodes')}
        icon={IconPlayerPlay}
        isRadioGroup={false}
      >
        <SettingsSwitch
          label={clientText('Auto-play next')}
          hint={clientText(
            'Plays the next episode when one ends, and queues it.'
          )}
          isOn={prefs.queue.autoNext.includes('episode')}
          onToggle={() => onChange(toggleAutoNext)}
        />
        <div className="px-2 py-2">
          <SettingsSegmented
            title={clientText('Skip opening / ending')}
            value={prefs.video.skipSegments}
            options={pairs(SKIP_OPTIONS, SKIP_LABEL)}
            onChange={(skipSegments) => setVideo({ skipSegments })}
          />
        </div>
      </OptionGroup>
      <OptionGroup
        title={clientText('When returning to an episode')}
        icon={IconHistory}
      >
        {RESUME_OPTIONS.map((resume) => (
          <SettingsOption
            key={resume}
            label={clientText(RESUME_LABEL[resume])}
            isChosen={prefs.video.resume === resume}
            onPick={() => setVideo({ resume })}
          />
        ))}
      </OptionGroup>
      <OptionGroup
        title={clientText('Music')}
        icon={IconMusic}
        isRadioGroup={false}
      >
        <SettingsSlider
          label={clientText('Crossfade between tracks')}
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
        title={clientText('Mini player')}
        icon={IconPictureInPicture}
        isRadioGroup={false}
      >
        <SettingsSwitch
          label={clientText('Float on scroll')}
          hint={clientText(
            'When you scroll down, the video moves to a mini player.'
          )}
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
            title={clientText('Place')}
            value={prefs.mini.place}
            options={pairs(PLACE_OPTIONS, PLACE_LABEL)}
            onChange={(place) => setMini({ place })}
          />
        </div>
        <SettingsSlider
          label={clientText('Size')}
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
