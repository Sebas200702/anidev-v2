/**
 * PermissionTable — a level per permission for DJs and for listeners.
 *
 * @module domains/party/components/PermissionTable/PermissionTable
 * @remarks
 * Inside a page's form it renders plain radios named `dj.add`, `listener.add`…
 * On narrow screens each row stacks: the permission, then both pickers.
 */
import { LevelPicker } from '@party/components/LevelPicker'
import type {
  PartyPermission,
  PartyPermissionLevel,
  PartyRolePermissions,
} from '@party/types'
import {
  PERMISSION_COPY,
  PERMISSION_GROUPS,
} from '@party/utils/permission-copy'
import { IconCheck } from '@tabler/icons-react'
import { PERMISSION_ICONS } from './icons'
import { clientText } from '@shared/i18n/translate/client'

type Role = keyof PartyRolePermissions

export interface PermissionTableProps {
  levels: PartyRolePermissions
  onChange?: (
    role: Role,
    permission: PartyPermission,
    level: PartyPermissionLevel
  ) => void
}

const ROLES: readonly { role: Role; label: string }[] = [
  { role: 'dj', label: 'DJ' },
  { role: 'listener', label: 'Listener' },
]
/** A row on a phone: its name on top, a column per role below. */
const STACKED = 'max-sm:grid max-sm:grid-cols-2'
const HEAD = 'font-label pt-4 pb-2 text-11 tracking-[0.14em] uppercase'

export function PermissionTable({
  levels,
  onChange,
}: Readonly<PermissionTableProps>) {
  const cell = (role: Role, label: string, name: PartyPermission) => (
    <td key={role} className="max-sm:pb-3 sm:py-2 sm:pl-3 sm:text-center">
      <LevelPicker
        name={`${role}.${name}`}
        label={`${clientText(PERMISSION_COPY[name].title)}, ${clientText(label)}`}
        {...(onChange
          ? {
              value: levels[role][name],
              onChange: (level) => onChange(role, name, level),
            }
          : { defaultValue: levels[role][name] })}
      />
    </td>
  )
  return (
    <table className="w-full border-collapse text-left">
      {PERMISSION_GROUPS.map((group) => (
        <tbody key={group.title}>
          <tr className={STACKED}>
            <th
              scope="col"
              className={`${HEAD} text-editorial-ink col-span-2 font-bold sm:w-[46%]`}
            >
              {clientText(group.title)}
            </th>
            <th
              scope="col"
              className={`${HEAD} text-on-surface-subtle w-[10%] text-center font-normal max-sm:hidden`}
            >
              {clientText('Host')}
            </th>
            {ROLES.map(({ role, label }) => (
              <th
                key={role}
                scope="col"
                className={`${HEAD} text-on-surface-subtle font-normal max-sm:pt-0 sm:text-center`}
              >
                {clientText(label)}
              </th>
            ))}
          </tr>
          {group.permissions.map((name) => {
            const PermissionIcon = PERMISSION_ICONS[name]
            return (
              <tr key={name} className={`${STACKED} border-border/60 border-t`}>
                <th scope="row" className="col-span-2 py-2 font-normal">
                  <span className="flex items-center gap-3">
                    <PermissionIcon
                      aria-hidden="true"
                      className="text-on-surface-muted size-5 shrink-0 max-sm:hidden"
                    />
                    <span>
                      <span className="block text-sm leading-tight font-bold">
                        {clientText(PERMISSION_COPY[name].title)}
                      </span>
                      <span className="text-on-surface-muted text-xs max-sm:hidden">
                        {clientText(PERMISSION_COPY[name].hint)}
                      </span>
                    </span>
                  </span>
                </th>
                <td
                  title={clientText('Always on for the host')}
                  className="text-editorial-ink max-sm:hidden"
                >
                  <IconCheck
                    role="img"
                    aria-label={clientText('Always on for the host')}
                    className="mx-auto size-5"
                  />
                </td>
                {ROLES.map(({ role, label }) => cell(role, label, name))}
              </tr>
            )
          })}
        </tbody>
      ))}
    </table>
  )
}
