/**
 * PhoneRules — on a phone, what listeners may do, above the people.
 *
 * @module domains/party/components/PeopleTab/PhoneRules
 */
import { RulesButton } from '@party/components/RulesButton'
import { type LISTENER_PRESETS, matchPreset } from '@party/policies/presets'
import { usePartySession } from '@party/session'
import { IconAdjustmentsHorizontal } from '@tabler/icons-react'
import { clientText } from '@shared/i18n/translate/client'

const SAYS = {
  watch: 'Listeners just watch',
  ask: 'Listeners ask first',
  bring: 'Listeners can add content',
  open: 'Listeners control everything',
} satisfies Record<(typeof LISTENER_PRESETS)[number]['id'], string>

export function PhoneRules() {
  const listener = usePartySession((state) => state.rolePermissions.listener)
  const preset = matchPreset(listener)
  return (
    <RulesButton className="border-border-strong rounded-editorial focus-visible:outline-focus flex min-h-11 shrink-0 cursor-pointer items-center gap-2.5 border px-3 text-sm focus-visible:outline-2 md:hidden">
      <IconAdjustmentsHorizontal aria-hidden="true" className="size-5" />
      <span className="flex-1 text-left font-bold">
        {clientText(preset ? SAYS[preset] : 'Listeners have your own mix')}
      </span>
      <span className="text-editorial-ink">{clientText('Change')}</span>
    </RulesButton>
  )
}
