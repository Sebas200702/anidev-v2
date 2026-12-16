/**
 * EnhanceTuneView — fine-tuning of the image enhancement, an aside level.
 *
 * @module domains/player/components/SettingsAside/views/EnhanceTuneView
 * @remarks The device status, the on switch and the preset, the upscaler as
 * radio options, pre-cleaning levels as segments, then output and
 * performance. Everything is disabled, with the status saying why, while
 * the device cannot run the filters.
 */
import type { FilterCapabilities, FilterSettings } from '@player/filters/types'
import {
  type BannerState,
  type EnhanceTuning,
  PRESET_LABELS,
} from '@player/utils/enhance-menu'
import { IconArrowBackUp, IconCpu, IconSparkles } from '@tabler/icons-react'
import { BANNER_COPY } from '@player/components/EnhanceSettings/constants'
import { SettingsOption, SettingsSegmented, SettingsSwitch } from '../pieces'
import { OptionGroup } from '../trees/OptionGroup'
import {
  OutputGroup,
  PreCleaningGroup,
  UpscalerGroup,
} from './EnhanceTuneGroups'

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

export function EnhanceTuneView(props: Readonly<EnhanceTuneViewProps>) {
  const { settings, caps, banner } = props
  const copy = BANNER_COPY[banner]
  const isBlocked = banner !== 'ready'
  return (
    <>
      <OptionGroup title="Device" icon={IconCpu} isRadioGroup={false}>
        <div
          data-banner={banner}
          className="flex flex-col gap-1 px-2 py-2 text-[13px]"
        >
          <p className="font-semibold text-neutral-50">{copy.title}</p>
          <p className="text-[11px] text-neutral-400">{copy.body}</p>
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
        <div className="px-2 pb-2">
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
      <UpscalerGroup settings={settings} caps={caps} onTune={props.onTune} />
      <PreCleaningGroup
        settings={settings}
        caps={caps}
        isBlocked={isBlocked}
        onTune={props.onTune}
      />
      <OutputGroup
        settings={settings}
        isBlocked={isBlocked}
        onTune={props.onTune}
        onToggle={props.onToggle}
      />
      <SettingsOption
        label="Reset image settings"
        icon={IconArrowBackUp}
        onPick={props.onReset}
      />
    </>
  )
}
