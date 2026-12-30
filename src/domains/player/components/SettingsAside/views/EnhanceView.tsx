/**
 * EnhanceView — the image enhancement level of the settings aside.
 *
 * @module domains/player/components/SettingsAside/views/EnhanceView
 * @remarks Off and the quick presets, then the filters, as the aside's
 * radio options; why the original picture is shown, the low-resolution
 * hint, and a way into fine-tuning (a deeper level, not a dialog).
 */
import { clientText } from '@shared/i18n/translate/client'
import type { UpscalerId } from '@player/filters/types'
import type {
  EnhanceChoice,
  EnhanceMenuModel,
} from '@player/utils/enhance-menu'
import {
  IconAdjustmentsHorizontal,
  IconFilters,
  IconSparkles,
} from '@tabler/icons-react'
import { SettingsOption } from '@player/components/SettingsAside/pieces'
import { OptionGroup } from '@player/components/SettingsAside/trees/OptionGroup'

export interface EnhanceViewProps {
  menu: EnhanceMenuModel
  /** Why the original picture is shown, when it is. */
  notice?: string | null
  /** Set while the filters wait for the charger. */
  onUseOnBattery?: () => void
  onChoose: (choice: EnhanceChoice) => void
  onTune: () => void
}

export function EnhanceView({
  menu,
  notice,
  onUseOnBattery,
  onChoose,
  onTune,
}: Readonly<EnhanceViewProps>) {
  return (
    <>
      <OptionGroup
        title={clientText('Enhancement')}
        icon={IconSparkles}
        note={notice ?? undefined}
      >
        {onUseOnBattery ? (
          <SettingsOption
            label={clientText('Use it on battery')}
            hint={clientText('Filters paused to save battery.')}
            onPick={onUseOnBattery}
          />
        ) : null}
        <SettingsOption
          label={clientText('Off')}
          hint={clientText('The picture as the source sends it.')}
          isChosen={menu.offChecked}
          onPick={() => onChoose({ kind: 'off' })}
        />
        {menu.presets.map((row) => (
          <SettingsOption
            key={row.id}
            label={row.label}
            hint={row.reason}
            isChosen={row.isChecked}
            isDisabled={row.isDisabled}
            onPick={() => onChoose({ kind: 'preset', preset: row.id })}
          />
        ))}
      </OptionGroup>
      <OptionGroup
        title={clientText('Filter')}
        icon={IconFilters}
        caption={menu.hint ?? undefined}
      >
        {menu.filters.map((row) => (
          <SettingsOption
            key={row.id}
            label={row.label}
            hint={row.reason}
            isChosen={row.isChecked}
            isDisabled={row.isDisabled}
            onPick={() =>
              onChoose({ kind: 'filter', upscaler: row.id as UpscalerId })
            }
          />
        ))}
      </OptionGroup>
      <div className="border-t border-border pt-2">
        <SettingsOption
          label={clientText('Fine-tune')}
          hint={clientText('Every quality and performance setting.')}
          icon={IconAdjustmentsHorizontal}
          onPick={onTune}
        />
      </div>
    </>
  )
}
