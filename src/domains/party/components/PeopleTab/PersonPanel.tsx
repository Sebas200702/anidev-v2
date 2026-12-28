/**
 * PersonPanel — what the host lets one person do.
 *
 * @module domains/party/components/PeopleTab/PersonPanel
 */
import { PartyAvatar } from '@party/components/PartyAvatar'
import { PartySwitch } from '@party/components/PartySwitch'
import { canWrite } from '@party/policies/chat'
import { changedPermissions } from '@party/policies/permissions'
import {
  type PartyMember,
  changeMemberRole,
  handOverRoom,
  resetPermissions,
  setMemberChat,
  takeOutMember,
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
import { clientText } from '@shared/i18n/translate/client'

const FOCUS =
  'focus-visible:outline-focus cursor-pointer focus-visible:outline-2'

const describeChanges = (total: number, role: 'dj' | 'listener'): string => {
  if (total === 0)
    return clientText(
      role === 'dj' ? 'Same as every DJ' : 'Same as every listener'
    )
  return clientText(
    total === 1
      ? '{count} change from the role'
      : '{count} changes from the role',
    { count: total }
  )
}

export function PersonPanel({
  member,
  onBack,
}: Readonly<{ member: PartyMember; onBack: () => void }>) {
  const { userId, name, role, overrides } = member
  const rolePermissions = usePartySession((state) => state.rolePermissions)
  const chatMode = usePartySession((state) => state.chatMode)
  if (role === 'host') return null
  const changed = changedPermissions(role, rolePermissions, overrides)
  return (
    <div className="scrollbar-plain flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto md:-mr-2 md:pr-2">
      <button
        type="button"
        onClick={onBack}
        className={`${FOCUS} border-border font-label flex h-12 shrink-0 items-center gap-2 border-b text-13 font-bold tracking-[0.08em] uppercase max-md:hidden`}
      >
        <IconChevronLeft aria-hidden="true" className="size-4" />
        {clientText('People')}
      </button>
      <div className="flex items-center gap-3 py-1.5">
        <PartyAvatar {...member} size="md" />
        <span className="min-w-0 flex-1">
          <span className="font-heading block truncate text-17 font-bold">
            {name}
          </span>
          <span
            className={`block text-13 ${changed.length > 0 ? 'text-editorial-ink' : 'text-on-surface-muted'}`}
          >
            {describeChanges(changed.length, role)}
          </span>
        </span>
        {changed.length > 0 ? (
          <button
            type="button"
            aria-label={clientText('Undo the changes of {name}', { name })}
            onClick={() => void resetPermissions(userId)}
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
        onChange={(next) => void changeMemberRole(userId, next)}
      />
      <PersonLevels member={member} changed={changed} />
      <div className="border-border/60 -mt-2.5 flex min-h-11 shrink-0 items-center gap-2.5 border-b">
        <IconMessage
          aria-hidden="true"
          className="text-on-surface-muted size-5 shrink-0"
        />
        <span className="flex-1 text-sm">
          {clientText('Write in the chat')}
          {chatMode === 'off' ? (
            <span className="text-on-surface-muted block text-xs">
              {clientText('The chat is off')}
            </span>
          ) : null}
        </span>
        <PartySwitch
          label={clientText('{name} can write in the chat', { name })}
          isOn={canWrite(member, chatMode)}
          isDisabled={chatMode === 'off'}
          onChange={(isOn) => void setMemberChat(userId, isOn)}
        />
      </div>
      <p className="text-on-surface-muted text-13 max-md:hidden">
        {clientText(
          'Pick a role, then fine-tune it. Only {name} is affected.',
          {
            name,
          }
        )}
      </p>
      <div className="flex shrink-0 gap-2.5 md:flex-col">
        <button
          type="button"
          onClick={(event) => void handOverRoom(userId, event.currentTarget)}
          className="button-secondary min-h-11 min-w-0 flex-1 max-md:px-2 md:flex-none"
        >
          <IconCrown aria-hidden="true" className="size-4" />
          {clientText('Make host')}
        </button>
        <button
          type="button"
          onClick={(event) => void takeOutMember(userId, event.currentTarget)}
          className="button-ghost border-danger! text-danger-soft! hover:text-on-surface! min-h-11 min-w-0 flex-1 max-md:px-2 md:flex-none"
        >
          <IconUserX aria-hidden="true" className="size-4" />
          {clientText('Remove from room')}
        </button>
      </div>
    </div>
  )
}
