/**
 * ChatRules — the host's choice of who may write, person by person if picked.
 *
 * @module domains/party/components/ChatTab/ChatRules
 */
import { PartyAvatar } from '@party/components/PartyAvatar'
import { PartySwitch } from '@party/components/PartySwitch'
import { Segmented } from '@party/components/Segmented'
import { canWrite } from '@party/policies/chat'
import { setChatMode, setMemberChat, usePartySession } from '@party/session'
import { clientText } from '@shared/i18n/translate/client'

const MODES = [
  { value: 'everyone', label: 'Everyone' },
  { value: 'picked', label: 'Who I pick' },
  { value: 'off', label: 'Off' },
] as const

export function ChatRules() {
  const mode = usePartySession((state) => state.chatMode)
  const members = usePartySession((state) => state.members)
  const others = members.filter(({ role }) => role !== 'host')
  return (
    <div className="flex shrink-0 flex-col gap-2">
      <p aria-hidden="true" className="plate-label">
        {clientText('Who can write')}
      </p>
      <Segmented
        name="chat-mode"
        label={clientText('Who can write')}
        options={MODES.map(({ value, label }) => ({
          value,
          label: clientText(label),
        }))}
        value={mode}
        onChange={(next) => void setChatMode(next)}
      />
      {mode === 'picked' ? (
        <>
          <p className="text-on-surface-muted text-13">
            {others.length > 0
              ? clientText('You always can. Everyone else reads along.')
              : clientText(
                  'You always can. Whoever comes in reads along until you pick them.'
                )}
          </p>
          <ul className="scrollbar-plain divide-border/60 max-h-48 divide-y overflow-y-auto">
            {others.map((member) => (
              <li
                key={member.userId}
                className="flex min-h-11 items-center gap-3 pr-1"
              >
                <PartyAvatar {...member} />
                <span className="min-w-0 flex-1 truncate text-sm font-bold">
                  {member.name}
                </span>
                <PartySwitch
                  label={clientText('{name} can write', { name: member.name })}
                  isOn={canWrite(member, mode)}
                  onChange={(isOn) => void setMemberChat(member.userId, isOn)}
                />
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  )
}
