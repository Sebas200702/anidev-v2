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
    <div
      aria-live="polite"
      aria-atomic="true"
      className="bg-surface-raised border-border-strong rounded-editorial shadow-hard text-on-surface pointer-events-auto flex w-76 max-w-full flex-col gap-2 border-2 p-4"
    >
      <h2 className="font-heading flex items-center gap-2 text-15 font-bold">
        {icon}
        <span className="min-w-0 truncate">{title}</span>
      </h2>
      <p className="text-on-surface-muted text-13">{text}</p>
      {children}
    </div>
  )
}

const CLOSE = (
  <button
    type="button"
    onClick={closeStageCards}
    className="button-secondary mt-1 min-h-11"
  >
    Got it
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
        title="You're the host now"
        text="Playback, the queue and the roles are in your hands."
      >
        {CLOSE}
      </Card>
    )
  if (denied)
    return (
      <Card
        icon={<IconBan className="size-5 shrink-0" />}
        title={PERMISSION_COPY[denied].title}
        text={`${joinNames(able)} can do this here. Volume, subtitles and quality are always yours.`}
      >
        {CLOSE}
      </Card>
    )
  if (last)
    return (
      <Card
        icon={<IconHandStop className="size-5 shrink-0" />}
        title={`You asked to ${last.what}`}
        text="Whoever runs the room can say yes to this once."
      >
        <p className="text-editorial-ink flex items-center gap-2 text-13">
          <span aria-hidden="true" className="eq-pulse" />
          <span>Waiting for an answer</span>
        </p>
      </Card>
    )
  return null
}
