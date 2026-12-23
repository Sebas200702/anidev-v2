/**
 * ShareRoom — shares the link of the room, or copies it.
 *
 * @module domains/party/components/RoomHeader/ShareRoom
 */
import { shareLink } from '@components/share-button/helpers'
import { IconCheck, IconUpload } from '@tabler/icons-react'
import { useEffect, useState } from 'react'

const SAID_MS = 2000

export interface ShareRoomProps {
  code: string
  name: string
  className: string
}

export function ShareRoom({ code, name, className }: Readonly<ShareRoomProps>) {
  const [isCopied, setIsCopied] = useState(false)
  useEffect(() => {
    if (!isCopied) return
    const timer = setTimeout(() => setIsCopied(false), SAID_MS)
    return () => clearTimeout(timer)
  }, [isCopied])
  const share = async () => {
    const url = `${location.origin}/party/${code}`
    const outcome = await shareLink(
      { title: `${name} - AniParty`, url },
      navigator
    )
    setIsCopied(outcome === 'copied')
  }
  const ShareIcon = isCopied ? IconCheck : IconUpload
  return (
    <button
      type="button"
      onClick={() => void share()}
      aria-label={isCopied ? 'Link copied' : 'Share the room'}
      className={className}
    >
      <ShareIcon aria-hidden="true" className="size-5" />
    </button>
  )
}
