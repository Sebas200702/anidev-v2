/**
 * LyricsView — the lyrics level of the music settings: languages, word
 * sync and offset. The lyric view itself stays clean (S7 of
 * `odd/tasks/player-music.md`).
 *
 * @module domains/player/components/SettingsAside/trees/LyricsView
 */
import { MAX_OFFSET_MS } from '@player/services/lyrics/constants'
import { IconLanguage } from '@tabler/icons-react'
import {
  SettingsSlider,
  SettingsSwitch,
} from '@player/components/SettingsAside/pieces'
import type { LyricsSettingsInput } from './music-types'
import { OptionGroup } from './OptionGroup'

/** Languages as switches, then word sync and the offset slider. */
export function LyricsView({
  lyrics,
}: Readonly<{ lyrics: LyricsSettingsInput }>) {
  return (
    <>
      <OptionGroup title="Languages" icon={IconLanguage}>
        {lyrics.options.map((option) => (
          <SettingsSwitch
            key={option.layer}
            label={option.label}
            hint={option.hint}
            isOn={lyrics.layers.includes(option.layer)}
            isDisabled={!option.isEnabled}
            onToggle={() => lyrics.onToggleLayer(option.layer)}
          />
        ))}
      </OptionGroup>
      <SettingsSwitch
        label="Word-by-word"
        hint="Fills each word as it is sung, when the timing allows it."
        isOn={lyrics.sync === 'auto'}
        isDisabled={!lyrics.isSynced}
        onToggle={() => lyrics.onSync(lyrics.sync === 'auto' ? 'line' : 'auto')}
      />
      <SettingsSlider
        label="Offset"
        hint="Moves the lyrics earlier or later. Remembered per song. [ and ] keys."
        value={lyrics.offsetMs / 1000}
        min={-MAX_OFFSET_MS / 1000}
        max={MAX_OFFSET_MS / 1000}
        step={0.1}
        unit="s"
        onChange={(seconds) => lyrics.onOffset(Math.round(seconds * 1000))}
      />
    </>
  )
}
