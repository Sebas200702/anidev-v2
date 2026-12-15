/**
 * Enhancement tuning groups — upscaler, pre-cleaning and output.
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
  LEVEL_OPTIONS,
  OUTPUT_OPTIONS,
  UPSCALER_CARDS,
} from '@player/components/EnhanceSettings/constants'
import { SettingsOption, SettingsSegmented, SettingsSwitch } from '../pieces'
import { OptionGroup } from '../trees/OptionGroup'

/** Props shared by the tuning groups. */
export interface TuneGroupProps {
  settings: FilterSettings
  caps: FilterCapabilities | null
  isBlocked: boolean
  onTune: (change: EnhanceTuning) => void
  onToggle: (change: Partial<FilterSettings>) => void
}

type LevelKey = 'deblock' | 'denoise' | 'deband' | 'sharpen'
const LEVELS: ReadonlyArray<readonly [LevelKey, string]> = [
  ['deblock', 'Deblocking'],
  ['denoise', 'Denoising'],
  ['deband', 'Debanding'],
  ['sharpen', 'Sharpness'],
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

/** Pre-cleaning levels as segments plus temporal noise reduction. */
export function PreCleaningGroup({
  settings,
  caps,
  isBlocked,
  onTune,
}: Readonly<Omit<TuneGroupProps, 'onToggle'>>) {
  return (
    <OptionGroup title="Pre-cleaning" icon={IconBrush} isRadioGroup={false}>
      <div className="flex flex-col gap-4 px-3 py-2.5">
        {LEVELS.map(([key, label]) => (
          <SettingsSegmented
            key={key}
            title={label}
            value={settings[key]}
            options={LEVEL_OPTIONS}
            isDisabled={isBlocked}
            onChange={(value) => onTune({ [key]: value })}
          />
        ))}
      </div>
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
      <div className="px-3 py-2.5">
        <SettingsSegmented
          title="Output resolution"
          value={settings.output}
          options={OUTPUT_OPTIONS}
          isDisabled={isBlocked}
          onChange={(output) => onTune({ output })}
        />
      </div>
      <SettingsSwitch
        label="Show performance"
        hint="Smoothness and dropped frames over the video."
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
