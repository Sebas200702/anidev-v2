/**
 * EnhanceTuneView — fine-tuning of the image enhancement, an aside level.
 *
 * @module domains/player/components/SettingsAside/views/EnhanceTuneView
 * @remarks The device status, the on switch and the preset, the upscaler as
 * radio options, pre-cleaning levels as segments, then output and
 * performance. Everything is disabled, with the status saying why, while
 * the device cannot run the filters.
 */
import { UNAVAILABLE_COPY } from '@player/filters/constants'
import type { FilterCapabilities, FilterSettings } from '@player/filters/types'
import {
  type BannerState,
  type EnhanceTuning,
  PRESET_LABELS,
} from '@player/utils/enhance-menu'
import {
  IconArrowBackUp,
  IconBrush,
  IconCpu,
  IconMaximize,
  IconSparkles,
} from '@tabler/icons-react'
import {
  BANNER_COPY,
  LEVEL_OPTIONS,
  OUTPUT_OPTIONS,
  UPSCALER_CARDS,
} from '@player/components/EnhanceSettings/constants'
import { SettingsOption, SettingsSegmented, SettingsSwitch } from '../pieces'
import { OptionGroup } from '../trees/OptionGroup'

export interface EnhanceTuneViewProps {
  settings: FilterSettings
  caps: FilterCapabilities | null
  banner: BannerState
  onTune: (change: EnhanceTuning) => void
  onPreset: (preset: 'saver' | 'balanced' | 'max') => void
  onToggle: (change: Partial<FilterSettings>) => void
  onRecheck: () => void
  onReset: () => void
}

const PRESETS = ['saver', 'balanced', 'max', 'custom'] as const
const PRESET_OPTIONS = PRESETS.map((id) => [id, PRESET_LABELS[id]] as const)
type LevelKey = 'deblock' | 'denoise' | 'deband' | 'sharpen'
const LEVELS: ReadonlyArray<readonly [LevelKey, string]> = [
  ['deblock', 'Deblocking'],
  ['denoise', 'Denoising'],
  ['deband', 'Debanding'],
  ['sharpen', 'Sharpness'],
]

export function EnhanceTuneView(props: Readonly<EnhanceTuneViewProps>) {
  const { settings, caps, banner } = props
  const copy = BANNER_COPY[banner]
  const isBlocked = banner !== 'ready'
  return (
    <>
      <OptionGroup title="Device" icon={IconCpu} isRadioGroup={false}>
        <div
          data-banner={banner}
          className="flex flex-col gap-1 px-3 py-2.5 text-sm"
        >
          <p className="font-semibold text-neutral-50">{copy.title}</p>
          <p className="text-xs text-neutral-400">{copy.body}</p>
        </div>
        {banner === 'unsupported' ? (
          <SettingsOption label="Check again" onPick={props.onRecheck} />
        ) : null}
      </OptionGroup>
      <OptionGroup title="Enhancement" icon={IconSparkles} isRadioGroup={false}>
        <SettingsSwitch
          label="Image enhancement"
          isOn={settings.enabled}
          isDisabled={isBlocked}
          onToggle={() => props.onToggle({ enabled: !settings.enabled })}
        />
        <div className="px-3 pb-2">
          <SettingsSegmented
            title="Preset"
            value={settings.preset}
            options={PRESET_OPTIONS}
            isDisabled={isBlocked}
            onChange={(id) =>
              id === 'custom'
                ? props.onToggle({ preset: 'custom' })
                : props.onPreset(id)
            }
          />
        </div>
      </OptionGroup>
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
              onPick={() => props.onTune({ upscaler: card.id })}
            />
          )
        })}
      </OptionGroup>
      <OptionGroup title="Pre-cleaning" icon={IconBrush} isRadioGroup={false}>
        <div className="flex flex-col gap-4 px-3 py-2.5">
          {LEVELS.map(([key, label]) => (
            <SettingsSegmented
              key={key}
              title={label}
              value={settings[key]}
              options={LEVEL_OPTIONS}
              isDisabled={isBlocked}
              onChange={(value) => props.onTune({ [key]: value })}
            />
          ))}
        </div>
        <SettingsSwitch
          label="Temporal noise reduction"
          hint="May cause ghosting on fast motion."
          isOn={settings.temporalDenoise}
          isDisabled={isBlocked || !caps?.temporalDenoise.available}
          onToggle={() =>
            props.onTune({ temporalDenoise: !settings.temporalDenoise })
          }
        />
      </OptionGroup>
      <OptionGroup title="Output" icon={IconMaximize} isRadioGroup={false}>
        <div className="px-3 py-2.5">
          <SettingsSegmented
            title="Output resolution"
            value={settings.output}
            options={OUTPUT_OPTIONS}
            isDisabled={isBlocked}
            onChange={(output) => props.onTune({ output })}
          />
        </div>
        <SettingsSwitch
          label="Show performance"
          hint="Smoothness and dropped frames over the video."
          isOn={settings.showFrameTime}
          isDisabled={isBlocked}
          onToggle={() =>
            props.onToggle({ showFrameTime: !settings.showFrameTime })
          }
        />
        <SettingsSwitch
          label="Turn off if it drops frames"
          hint="You will see a notice before it turns off."
          isOn={settings.autoDisable}
          isDisabled={isBlocked}
          onToggle={() =>
            props.onToggle({ autoDisable: !settings.autoDisable })
          }
        />
      </OptionGroup>
      <SettingsOption
        label="Reset image settings"
        icon={IconArrowBackUp}
        onPick={props.onReset}
      />
    </>
  )
}
