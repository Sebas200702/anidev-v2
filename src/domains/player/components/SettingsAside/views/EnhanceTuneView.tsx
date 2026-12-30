/**
 * EnhanceTuneView — fine-tuning of the image enhancement, an aside level.
 *
 * @module domains/player/components/SettingsAside/views/EnhanceTuneView
 * @remarks The device status, the on switch, the presets and the upscaler as
 * radio options, the line networks, the strengths as sliders, then output and
 * performance. The sliders always show what is really running: the values of
 * the chosen preset until one of them is moved. Everything is disabled, with the status saying why, while
 * the device cannot run the filters.
 */
import { clientText } from '@shared/i18n/translate/client'
import { PRESET_SETTINGS } from '@player/filters/constants'
import type { FilterCapabilities, FilterSettings } from '@player/filters/types'
import {
  type BannerState,
  type EnhanceTuning,
  MENU_PRESETS,
  PRESET_HINTS,
  PRESET_LABELS,
} from '@player/utils/enhance-menu'
import {
  IconArrowBackUp,
  IconCpu,
  IconGauge,
  IconSparkles,
} from '@tabler/icons-react'
import { BANNER_COPY } from '@player/components/enhance-settings/constants'
import {
  SettingsOption,
  SettingsSwitch,
} from '@player/components/SettingsAside/pieces'
import { OptionGroup } from '@player/components/SettingsAside/trees/OptionGroup'
import { LineGroup } from './EnhanceLineGroup'
import { OutputGroup, StrengthGroup, UpscalerGroup } from './EnhanceTuneGroups'

export interface EnhanceTuneViewProps {
  settings: FilterSettings
  caps: FilterCapabilities | null
  banner: BannerState
  onTune: (change: EnhanceTuning) => void
  onPreset: (preset: (typeof MENU_PRESETS)[number]) => void
  onToggle: (change: Partial<FilterSettings>) => void
  onRecheck: () => void
  onUseOnBattery: () => void
  onReset: () => void
}

export function EnhanceTuneView(props: Readonly<EnhanceTuneViewProps>) {
  const { caps, banner } = props
  const { preset } = props.settings
  const settings =
    preset === 'custom'
      ? props.settings
      : { ...props.settings, ...PRESET_SETTINGS[preset] }
  const copy = BANNER_COPY[banner]
  const isBlocked = banner !== 'ready' && banner !== 'battery'
  return (
    <>
      <OptionGroup
        title={clientText('Device')}
        icon={IconCpu}
        isRadioGroup={false}
      >
        <div
          data-banner={banner}
          className="flex flex-col gap-1 px-2 py-2 text-13"
        >
          <p className="font-semibold text-neutral-50">
            {clientText(copy.title)}
          </p>
          <p className="text-11 text-neutral-400">{clientText(copy.body)}</p>
        </div>
        {banner === 'unsupported' ? (
          <SettingsOption
            label={clientText('Check again')}
            onPick={props.onRecheck}
          />
        ) : null}
        {banner === 'battery' ? (
          <SettingsOption
            label={clientText('Use it on battery')}
            onPick={props.onUseOnBattery}
          />
        ) : null}
      </OptionGroup>
      <OptionGroup
        title={clientText('Enhancement')}
        icon={IconSparkles}
        isRadioGroup={false}
      >
        <SettingsSwitch
          label={clientText('Image enhancement')}
          isOn={settings.enabled}
          isDisabled={isBlocked}
          onToggle={() => props.onToggle({ enabled: !settings.enabled })}
        />
      </OptionGroup>
      <OptionGroup title={clientText('Preset')} icon={IconGauge}>
        {MENU_PRESETS.map((id) => (
          <SettingsOption
            key={id}
            label={clientText(PRESET_LABELS[id])}
            hint={clientText(PRESET_HINTS[id])}
            isChosen={settings.preset === id}
            isDisabled={isBlocked}
            onPick={() => props.onPreset(id)}
          />
        ))}
        <SettingsOption
          label={PRESET_LABELS.custom}
          hint={clientText('Your own mix of the options below.')}
          isChosen={settings.preset === 'custom'}
          isDisabled={isBlocked}
          onPick={() => props.onTune({})}
        />
      </OptionGroup>
      <UpscalerGroup settings={settings} caps={caps} onTune={props.onTune} />
      <LineGroup
        settings={settings}
        isBlocked={isBlocked}
        onTune={props.onTune}
      />
      <StrengthGroup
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
        label={clientText('Reset image settings')}
        icon={IconArrowBackUp}
        onPick={props.onReset}
      />
    </>
  )
}
