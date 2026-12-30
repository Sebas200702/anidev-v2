/**
 * Turns the create form into what the API takes.
 *
 * @module domains/party/components/create-room/read-form
 */
import {
  DEFAULT_ROLE_PERMISSIONS,
  PARTY_PERMISSIONS,
  ROOM_PASSWORD_MIN_LENGTH,
} from '@party/constants'
import type {
  PartyAccessType,
  PartyChatMode,
  PartyPermissionLevel,
  PartyPermissionLevels,
  PartyRolePermissions,
} from '@party/types'
import { clientText } from '@shared/i18n/translate/client'

export interface NewRoom {
  name: string
  accessType: PartyAccessType
  password?: string
  rolePermissions: PartyRolePermissions
  chatMode: PartyChatMode
}

const text = (form: FormData, name: string): string => {
  const value = form.get(name)
  return typeof value === 'string' ? value : ''
}

/** The levels chosen for one role in the fine-tuning table. */
export const readLevels = (
  form: FormData,
  role: keyof PartyRolePermissions
): PartyPermissionLevels => {
  const levels = { ...DEFAULT_ROLE_PERMISSIONS[role] }
  for (const name of PARTY_PERMISSIONS) {
    const level = text(form, `${role}.${name}`)
    if (level) levels[name] = level as PartyPermissionLevel
  }
  return levels
}

export const readRoomForm = (form: FormData): NewRoom => {
  const accessType = (text(form, 'accessType') || 'public') as PartyAccessType
  return {
    name: text(form, 'name').trim(),
    accessType,
    ...(accessType === 'password' && { password: text(form, 'password') }),
    rolePermissions: {
      dj: readLevels(form, 'dj'),
      listener: readLevels(form, 'listener'),
    },
    chatMode: (text(form, 'chatMode') || 'everyone') as PartyChatMode,
  }
}

/** What is missing, by field. */
export const findProblems = ({
  name,
  accessType,
  password = '',
}: NewRoom): Partial<Record<'name' | 'password', string>> => ({
  ...(!name && { name: clientText('Give the room a name') }),
  ...(accessType === 'password' &&
    password.length < ROOM_PASSWORD_MIN_LENGTH && {
      password: clientText('Use at least {count} characters', {
        count: ROOM_PASSWORD_MIN_LENGTH,
      }),
    }),
})
