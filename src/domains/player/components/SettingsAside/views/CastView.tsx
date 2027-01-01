/**
 * CastView — where the episode plays and the way back.
 *
 * @module domains/player/components/SettingsAside/views/CastView
 * @remarks The browser owns the list of TVs, so only the current one is
 * named here.
 */
import { clientText } from '@shared/i18n/translate/client'
import { IconCast, IconX } from '@tabler/icons-react'
import { OptionGroup } from '@player/components/SettingsAside/trees/OptionGroup'
import { SettingsOption } from '@player/components/SettingsAside/pieces'

export interface CastViewProps {
  device: string
  onStop: () => void
}

export function CastView({ device, onStop }: Readonly<CastViewProps>) {
  return (
    <OptionGroup
      title={clientText('Playing on')}
      icon={IconCast}
      isRadioGroup={false}
    >
      <SettingsOption
        label={device}
        hint={clientText('Connected')}
        isChosen
        onPick={() => undefined}
      />
      <SettingsOption
        label={clientText('Stop casting')}
        icon={IconX}
        onPick={onStop}
      />
    </OptionGroup>
  )
}
