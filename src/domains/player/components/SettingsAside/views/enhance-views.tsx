/**
 * The image enhancement levels every tree that offers enhancement shares:
 * the quick choice and, one level deeper, fine-tuning.
 *
 * @module domains/player/components/SettingsAside/views/enhance-views
 */
import { clientText } from '@shared/i18n/translate/client'
import type { EnhanceTicketProps } from '@player/components/enhance-ticket'
import { pushSettingsView } from '@player/services/settings-aside'
import type { SettingsViewSpec } from '@player/components/SettingsAside/types'
import { EnhanceTune } from './EnhanceTune'
import { EnhanceView } from './EnhanceView'

export const buildEnhanceViews = (
  enhance: Pick<
    EnhanceTicketProps,
    'menu' | 'notice' | 'onChoose' | 'onUseOnBattery'
  >
): Record<'enhance' | 'enhance-tune', SettingsViewSpec> => ({
  enhance: {
    title: clientText('Image enhancement'),
    render: () => (
      <EnhanceView
        menu={enhance.menu}
        notice={enhance.notice}
        onUseOnBattery={enhance.onUseOnBattery}
        onChoose={enhance.onChoose}
        onTune={() => pushSettingsView('enhance-tune')}
      />
    ),
  },
  'enhance-tune': {
    title: clientText('Fine-tune image'),
    render: () => <EnhanceTune />,
  },
})
