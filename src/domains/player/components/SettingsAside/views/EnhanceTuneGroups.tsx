/**
 * Enhancement tuning groups — upscaler, line redraw, strengths and output.
 *
 * @module domains/player/components/SettingsAside/views/EnhanceTuneGroups
 * @remarks Sections of {@link EnhanceTuneView}; every control is disabled
 * while `isBlocked` (the device cannot run the filters).
 */
import { UNAVAILABLE_COPY } from '@player/filters/constants'
import type { FilterCapabilities, FilterSettings } from '@player/filters/types'
import type { EnhanceTuning } from '@player/utils/enhance-menu'
import { IconBrush, IconMaximize } from '@tabler/icons-react'
import {
  OUTPUT_OPTIONS,
  UPSCALER_CARDS,
} from '@player/components/enhance-settings/constants'
import {
  SettingsOption,
  SettingsSegmented,
  SettingsSlider,
  SettingsSwitch,
} from '@player/components/SettingsAside/pieces'
import { OptionGroup } from '@player/components/SettingsAside/trees/OptionGroup'

/** Props shared by the tuning groups. */
export interface TuneGroupProps {
  settings: FilterSettings
  caps: FilterCapabilities | null
  isBlocked: boolean
  onTune: (change: EnhanceTuning) => void
  onToggle: (change: Partial<FilterSettings>) => void
}

type StrengthKey = 'deblock' | 'denoise' | 'deband' | 'lineSmooth' | 'sharpen'
const STRENGTHS: ReadonlyArray<readonly [StrengthKey, string, string]> = [
  ['denoise', 'Denoising', 'Removes film grain. Too much erases texture.'],
  ['deblock', 'Deblocking', 'Hides compression squares.'],
  ['deband', 'Debanding', 'Smooths the steps in skies and gradients.'],
  ['lineSmooth', 'Edge smoothing', 'Evens out jagged and wavy lines.'],
  ['sharpen', 'Sharpness', 'Crisper picture. Too much adds halos.'],
]

/** Upscaler radio options, unavailable ones disabled with the reason. */
export function UpscalerGroup({
  settings,
  caps,
  onTune,
}: Readonly<Omit<TuneGroupProps, 'isBlocked' | 'onToggle'>>) {
  return (
    <OptionGroup title="Upscaler" icon={IconMaximize}>
      {UPSCALER_CARDS.map((card) => {
        const option = caps?.upscalers[card.id]
        const isOff = card.id !== 'off' && !option?.available
        return (
          <SettingsOption
            key={card.id}
            label={card.name}
            hint={
              isOff
                ? UNAVAILABLE_COPY[option?.reason ?? 'unsupported-device']
                : `${card.hint} · ${card.cost}`
            }
            isChosen={settings.upscaler === card.id}
            isDisabled={isOff}
            onPick={() => onTune({ upscaler: card.id })}
          />
        )
      })}
    </OptionGroup>
  )
}

/** Filter strengths as sliders plus temporal noise reduction. */
export function StrengthGroup({
  settings,
  caps,
  isBlocked,
  onTune,
}: Readonly<Omit<TuneGroupProps, 'onToggle'>>) {
  return (
    <OptionGroup title="Strength" icon={IconBrush} isRadioGroup={false}>
      {STRENGTHS.map(([key, label, hint]) => (
        <SettingsSlider
          key={key}
          label={label}
          hint={hint}
          value={settings[key]}
          min={0}
          max={100}
          step={5}
          unit="%"
          zeroLabel="Off"
          isDisabled={isBlocked}
          onChange={(value) => onTune({ [key]: value })}
        />
      ))}
      <SettingsSwitch
        label="Temporal noise reduction"
        hint="May cause ghosting on fast motion."
        isOn={settings.temporalDenoise}
        isDisabled={isBlocked || !caps?.temporalDenoise.available}
        onToggle={() => onTune({ temporalDenoise: !settings.temporalDenoise })}
      />
    </OptionGroup>
  )
}

/** Output resolution and the performance switches. */
export function OutputGroup({
  settings,
  isBlocked,
  onTune,
  onToggle,
}: Readonly<Omit<TuneGroupProps, 'caps'>>) {
  return (
    <OptionGroup title="Output" icon={IconMaximize} isRadioGroup={false}>
      <div className="px-2 py-2">
        <SettingsSegmented
          title="Max output resolution"
          value={settings.output}
          options={OUTPUT_OPTIONS}
          isDisabled={isBlocked}
          onChange={(output) => onTune({ output })}
        />
      </div>
      <SettingsSwitch
        label="Show performance"
        hint="Live FPS, latency, load and resolution over the video."
        isOn={settings.showFrameTime}
        isDisabled={isBlocked}
        onToggle={() => onToggle({ showFrameTime: !settings.showFrameTime })}
      />
      <SettingsSwitch
        label="Turn off if it drops frames"
        hint="You will see a notice before it turns off."
        isOn={settings.autoDisable}
        isDisabled={isBlocked}
        onToggle={() => onToggle({ autoDisable: !settings.autoDisable })}
      />
    </OptionGroup>
  )
}
