/**
 * PersonPanel — what the host lets one person do.
 *
 * @module domains/party/components/PeopleTab/PersonPanel
 */
import { ConfirmButton } from '@party/components/ConfirmButton'
import { PartyAvatar } from '@party/components/PartyAvatar'
import { PartySwitch } from '@party/components/PartySwitch'
import { canWrite } from '@party/policies/chat'
import { changedPermissions } from '@party/policies/permissions'
import {
  type PartyMember,
  makeHost,
  removeMember,
  resetMemberLevels,
  setMemberChat,
  setMemberRole,
  usePartySession,
} from '@party/session'
import {
  IconChevronLeft,
  IconCrown,
  IconMessage,
  IconRestore,
  IconUserX,
} from '@tabler/icons-react'
import { PersonLevels } from './PersonLevels'
import { RolePicker } from './RolePicker'

const FOCUS =
  'focus-visible:outline-focus cursor-pointer focus-visible:outline-2'

export function PersonPanel({
  member,
  onBack,
}: Readonly<{ member: PartyMember; onBack: () => void }>) {
  const { userId, name, role, overrides } = member
  const rolePermissions = usePartySession((state) => state.rolePermissions)
  const chatMode = usePartySession((state) => state.chatMode)
  if (role === 'host') return null
  const changed = changedPermissions(role, rolePermissions, overrides)
  const roleName = role === 'dj' ? 'DJ' : 'listener'
  return (
    <div className="scrollbar-plain -mr-2 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-2">
      <button
        type="button"
        onClick={onBack}
        className={`${FOCUS} font-label text-on-surface-muted hover:text-on-surface flex min-h-10 w-fit items-center gap-1.5 text-xs font-bold tracking-[0.06em] uppercase`}
      >
        <IconChevronLeft aria-hidden="true" className="size-4" />
        Everyone
      </button>
      <div className="flex items-center gap-3">
        <PartyAvatar {...member} size="md" />
        <span className="min-w-0 flex-1">
          <span className="font-heading block truncate font-bold">{name}</span>
          <span
            className={`block text-13 ${changed.length > 0 ? 'text-editorial-ink' : 'text-on-surface-muted'}`}
          >
            {changed.length === 0
              ? `Same as every ${roleName}`
              : `${changed.length} ${changed.length === 1 ? 'change' : 'changes'} from the role`}
          </span>
        </span>
        {changed.length > 0 ? (
          <button
            type="button"
            aria-label={`Undo the changes of ${name}`}
            onClick={() => void resetMemberLevels(userId)}
            className={`${FOCUS} text-on-surface-muted hover:text-on-surface grid size-11 place-items-center`}
          >
            <IconRestore aria-hidden="true" className="size-5" />
          </button>
        ) : null}
      </div>
      <RolePicker
        name="person-role"
        person={name}
        role={role}
        onChange={(next) => void setMemberRole(userId, next)}
      />
      <PersonLevels member={member} changed={changed} />
      <div className="border-border/60 flex min-h-11 items-center gap-3 border-t pt-2">
        <IconMessage
          aria-hidden="true"
          className="text-on-surface-muted size-5 shrink-0"
        />
        <span className="flex-1 text-sm">
          Write in the chat
          {chatMode === 'off' ? (
            <span className="text-on-surface-muted block text-xs">
              The chat is off
            </span>
          ) : null}
        </span>
        <PartySwitch
          label={`${name} can write in the chat`}
          isOn={canWrite(member, chatMode)}
          isDisabled={chatMode === 'off'}
          onChange={(isOn) => void setMemberChat(userId, isOn)}
        />
      </div>
      <ConfirmButton
        icon={<IconCrown aria-hidden="true" className="size-4" />}
        label="Make host"
        question={`Hand the room to ${name}?`}
        onConfirm={() => void makeHost(userId)}
      />
      <ConfirmButton
        icon={<IconUserX aria-hidden="true" className="size-4" />}
        label="Remove from room"
        question={`Remove ${name} for good?`}
        onConfirm={() => void removeMember(userId)}
      />
    </div>
  )
}
