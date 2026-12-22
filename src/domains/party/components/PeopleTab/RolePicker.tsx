/**
 * RolePicker — DJ or listener.
 *
 * @module domains/party/components/PeopleTab/RolePicker
 */
import { Segmented } from '@party/components/Segmented'

const ROLES = [
  { value: 'dj', label: 'DJ' },
  { value: 'listener', label: 'Listener' },
] as const

type Role = (typeof ROLES)[number]['value']

export function RolePicker({
  name,
  person,
  role,
  onChange,
  isCompact,
}: Readonly<{
  name: string
  person: string
  role: Role
  onChange: (role: Role) => void
  isCompact?: boolean
}>) {
  return (
    <Segmented
      name={name}
      label={`Role of ${person}`}
      options={ROLES}
      value={role}
      onChange={onChange}
      isCompact={isCompact}
    />
  )
}
