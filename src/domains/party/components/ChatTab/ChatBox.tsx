/**
 * ChatBox — says something to the room.
 *
 * @module domains/party/components/ChatTab/ChatBox
 */
import { CHAT_TEXT_MAX_LENGTH } from '@party/constants'
import { sayInRoom } from '@party/session'
import { IconSend } from '@tabler/icons-react'
import { type SubmitEvent, useState } from 'react'
import { clientText } from '@shared/i18n/translate/client'

export function ChatBox() {
  const [text, setText] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [problem, setProblem] = useState('')
  const onSubmit = async (event: SubmitEvent) => {
    event.preventDefault()
    const said = text.trim()
    if (!said || isSending) return
    setIsSending(true)
    const { isOk, status } = await sayInRoom(said)
    setIsSending(false)
    if (isOk) setText('')
    if (isOk) setProblem('')
    else
      setProblem(
        status === 429
          ? clientText('Slow down a little.')
          : clientText('That was not sent. Try again.')
      )
  }
  return (
    <form onSubmit={onSubmit} className="shrink-0">
      <div className="border-border-strong focus-within:border-focus rounded-editorial bg-surface flex items-center border-2 pl-3">
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={CHAT_TEXT_MAX_LENGTH}
          aria-label={clientText('Say something to the room')}
          placeholder={clientText('Say something to the room')}
          autoComplete="off"
          enterKeyHint="send"
          className="placeholder:text-on-surface-subtle h-11 min-w-0 flex-1 bg-transparent text-base focus-visible:outline-none lg:text-sm"
        />
        <button
          type="submit"
          aria-label={clientText('Send')}
          disabled={!text.trim()}
          className="text-editorial-ink focus-visible:outline-focus disabled:text-on-surface-subtle grid size-11 cursor-pointer place-items-center focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:cursor-default"
        >
          <IconSend aria-hidden="true" className="size-5" />
        </button>
      </div>
      <p
        role="alert"
        className="text-on-surface-muted text-13 not-empty:pt-1.5"
      >
        {problem}
      </p>
    </form>
  )
}
