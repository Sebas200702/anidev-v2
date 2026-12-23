/**
 * CopyInvite — copies the link of the room.
 *
 * @module domains/party/components/PeopleTab/CopyInvite
 */
import { usePartySession } from '@party/session'
import { IconCopy } from '@tabler/icons-react'
import { useEffect, useState } from 'react'

const SAID_MS = 2000

export function CopyInvite() {
  const code = usePartySession((state) => state.code)
  const [said, setSaid] = useState('')
  useEffect(() => {
    if (!said) return
    const timer = setTimeout(() => setSaid(''), SAID_MS)
    return () => clearTimeout(timer)
  }, [said])
  const copy = () =>
    navigator.clipboard
      .writeText(`${location.origin}/party/${code}`)
      .then(() => setSaid('Copied'))
      .catch(() => setSaid('Not copied'))
  return (
    <button
      type="button"
      onClick={() => void copy()}
      className="button-ghost min-h-11 shrink-0"
    >
      <IconCopy aria-hidden="true" className="size-4" />
      <span aria-live="polite">{said || 'Copy invite link'}</span>
    </button>
  )
}
