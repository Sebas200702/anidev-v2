/**
 * StageCards — small cards in the corner of the picture about oneself: what
 * was asked for, what is not allowed and becoming the host.
 *
 * @module domains/party/components/RoomStage/StageCards
 */
import { closeStageCards, permissionsOf, usePartySession } from '@party/session'
import { joinNames } from '@party/utils/join-names'
import { PERMISSION_COPY } from '@party/utils/permission-copy'
import { IconBan, IconCrown, IconHandStop } from '@tabler/icons-react'
import { type ReactNode, useMemo } from 'react'
import { NOTE_CARD } from './note'
import { clientText } from '@shared/i18n/translate/client'

function Card({
  icon,
  title,
  text,
  children,
}: Readonly<{
  icon: ReactNode
  title: string
  text: string
  children: ReactNode
}>) {
  return (
    <div aria-live="polite" aria-atomic="true" className={NOTE_CARD}>
      <h2 className="font-heading flex items-center gap-2 text-sm font-bold">
        {icon}
        <span className="min-w-0 truncate">{title}</span>
      </h2>
      <p className="text-on-surface-muted text-13">{text}</p>
      {children}
    </div>
  )
}

/** Drawn when used: the words depend on the page's language. */
const closeButton = () => (
  <button
    type="button"
    onClick={closeStageCards}
    className="button-secondary min-h-11"
  >
    {clientText('Got it')}
  </button>
)

export function StageCards() {
  const state = usePartySession((session) => session)
  const { denied, asked, isNewHost, members } = state
  const able = useMemo(
    () =>
      denied
        ? members
            .filter(
              (member) => permissionsOf(member, state)[denied] === 'allow'
            )
            .map(({ name }) => name)
        : [],
    [denied, members, state]
  )
  const last = asked.at(-1)
  if (isNewHost)
    return (
      <Card
        icon={<IconCrown className="text-editorial-ink size-5 shrink-0" />}
        title={clientText("You're the host now")}
        text={clientText(
          'Playback, the queue and the roles are in your hands.'
        )}
      >
        {closeButton()}
      </Card>
    )
  if (denied)
    return (
      <Card
        icon={<IconBan className="size-5 shrink-0" />}
        title={clientText(PERMISSION_COPY[denied].title)}
        text={clientText(
          '{names} can do this here. Volume, subtitles and quality are always yours.',
          { names: joinNames(able) }
        )}
      >
        {closeButton()}
      </Card>
    )
  if (last)
    return (
      <Card
        icon={<IconHandStop className="size-5 shrink-0" />}
        title={clientText('You asked to {what}', { what: last.what })}
        text={clientText('Whoever runs the room can say yes to this once.')}
      >
        <p className="text-editorial-ink text-13">
          {clientText('Waiting for an answer')}
        </p>
      </Card>
    )
  return null
}
