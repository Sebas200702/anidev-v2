/**
 * ChatTab — who may write, what was said and the box to say something.
 *
 * @module domains/party/components/ChatTab/ChatTab
 */
import {
  canSay,
  selectHost,
  selectMe,
  setChatOpen,
  usePartySession,
} from '@party/session'
import { IconLock, IconMessageOff } from '@tabler/icons-react'
import { useEffect } from 'react'
import { ChatBox } from './ChatBox'
import { ChatMessages } from './ChatMessages'
import { ChatRules } from './ChatRules'

export function ChatTab() {
  const me = usePartySession(selectMe)
  const host = usePartySession(selectHost)
  const mode = usePartySession((state) => state.chatMode)
  const messages = usePartySession((state) => state.messages)
  const members = usePartySession((state) => state.members)
  const moments = usePartySession((state) => state.moments)
  const isAbleToWrite = usePartySession(canSay)
  const isHost = me?.role === 'host'
  useEffect(() => {
    setChatOpen(true)
    return () => setChatOpen(false)
  }, [])
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 md:max-lg:h-[65dvh] max-md:pb-4">
      {isHost ? <ChatRules /> : null}
      {mode === 'off' ? (
        <div className="border-border rounded-editorial m-auto flex flex-col items-center gap-2 border border-dashed p-6 text-center">
          <IconMessageOff
            aria-hidden="true"
            className="text-on-surface-subtle size-8"
          />
          <p className="font-heading font-bold">The chat is off</p>
          <p className="text-on-surface-muted text-13">
            {isHost
              ? 'Nobody can read or write until you switch it back on.'
              : `${host?.name ?? 'The host'} switched it off for everyone.`}
          </p>
        </div>
      ) : (
        <>
          <ChatMessages
            messages={messages}
            moments={moments}
            members={members}
            userId={me?.userId}
          />
          {isAbleToWrite ? (
            <ChatBox />
          ) : (
            <p className="border-border rounded-editorial text-on-surface-muted flex items-center gap-2.5 border border-dashed p-3 text-13">
              <IconLock aria-hidden="true" className="size-4 shrink-0" />
              <span>
                <b className="text-on-surface">
                  {host?.name ?? 'The host'} picks who writes here.
                </b>{' '}
                You can read everything.
              </span>
            </p>
          )}
        </>
      )}
    </div>
  )
}
