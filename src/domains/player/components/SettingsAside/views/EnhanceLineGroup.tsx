/**
 * EnhanceLineGroup — the networks that redraw the lines, in fine-tuning.
 *
 * @module domains/player/components/SettingsAside/views/EnhanceLineGroup
 */
import { clientText } from '@shared/i18n/translate/client'
import { NET_OPTIONS } from '@player/components/enhance-settings/constants'
import { IconPencil } from '@tabler/icons-react'
import {
  SettingsSegmented,
  SettingsSwitch,
} from '@player/components/SettingsAside/pieces'
import { OptionGroup } from '@player/components/SettingsAside/trees/OptionGroup'
import type { TuneGroupProps } from './EnhanceTuneGroups'

/** Networks that redraw the lines, the costly part of the pipeline. */
export function LineGroup({
  settings,
  isBlocked,
  onTune,
}: Readonly<Omit<TuneGroupProps, 'caps' | 'onToggle'>>) {
  const isCnn = settings.upscaler.startsWith('anime4k')
  const hasRedraw =
    settings.lineRestore !== 'off' ||
    (isCnn && settings.secondRestore !== 'off')
  return (
    <OptionGroup
      title={clientText('Line redraw')}
      icon={IconPencil}
      isRadioGroup={false}
    >
      <div className="flex flex-col gap-4 px-2 py-2">
        <SettingsSegmented
          title={clientText('First pass')}
          value={settings.lineRestore}
          options={NET_OPTIONS}
          isDisabled={isBlocked}
          onChange={(lineRestore) => onTune({ lineRestore })}
        />
        <SettingsSegmented
          title={clientText('Second pass, at double size')}
          value={settings.secondRestore}
          options={NET_OPTIONS}
          isDisabled={isBlocked || !isCnn}
          onChange={(secondRestore) => onTune({ secondRestore })}
        />
      </div>
      <SettingsSwitch
        label={clientText('Soft lines')}
        hint={clientText('Almost no halos around lines, but less sharp.')}
        isOn={settings.softLines}
        isDisabled={isBlocked || !hasRedraw}
        onToggle={() => onTune({ softLines: !settings.softLines })}
      />
      <SettingsSwitch
        label={clientText('Second pass on HD video')}
        hint={clientText('Sharper, but may add halos. Off: only up to 576p.')}
        isOn={settings.secondRestoreHd}
        isDisabled={isBlocked || !isCnn || settings.secondRestore === 'off'}
        onToggle={() => onTune({ secondRestoreHd: !settings.secondRestoreHd })}
      />
      <SettingsSwitch
        label={clientText('Upscale twice')}
        hint={clientText('For 1440p and 4K screens with low-resolution video.')}
        isOn={settings.upscaleTwice}
        isDisabled={isBlocked || !isCnn}
        onToggle={() => onTune({ upscaleTwice: !settings.upscaleTwice })}
      />
    </OptionGroup>
  )
}
