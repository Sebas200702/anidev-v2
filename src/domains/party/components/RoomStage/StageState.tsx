/**
 * StageState — picks what to say when there is no plain picture to show.
 *
 * @module domains/party/components/RoomStage/StageState
 */
import {
  type PartyEnding,
  type PartySessionState,
  resumeHere,
  useCan,
  usePartySession,
} from '@party/session'
import { usePlaybackStatus } from '@player/stores/use-player-store'
import {
  IconDoor,
  IconPlaylistAdd,
  IconPlugConnectedX,
  IconPlus,
  IconUsers,
  IconVolume,
} from '@tabler/icons-react'
import { StageMessage } from './StageMessage'
import { visibleKind } from './veil'

const ICON = 'size-10'

const ENDINGS: Record<PartyEnding, { title: string; text: string }> = {
  host: {
    title: 'This room is closed',
    text: 'The host closed it for everyone.',
  },
  empty: {
    title: 'This room is closed',
    text: 'The last person left, so it closed.',
  },
  idle: {
    title: 'This room is closed',
    text: 'Nobody was around for 5 minutes, so it closed on its own.',
  },
  removed: {
    title: 'You are out of the room',
    text: 'The host took you out, so you cannot go back in.',
  },
  left: { title: 'You left the room', text: 'You can go back in any time.' },
}

const readKind = (state: PartySessionState) => {
  if (state.ending) return 'ended'
  if (state.connection === 'reconnecting') return 'reconnecting'
  if (state.connection !== 'live') return 'entering'
  if (!state.playback?.uid) return state.order.length > 0 ? 'done' : 'empty'
  if (state.playback.status === 'loading') return 'loading'
  return state.isHeld ? 'held' : 'playing'
}

function EmptyQueue({ hasPlayed }: Readonly<{ hasPlayed: boolean }>) {
  const canAdd = useCan('add')
  return (
    <StageMessage
      icon={<IconPlaylistAdd className={ICON} />}
      title={hasPlayed ? 'Nothing left in the queue' : 'What are we playing?'}
      text="Add an episode, a song, a trailer or a chapter to keep going."
    >
      {canAdd ? (
        <button
          type="button"
          data-quick-search-open
          className="button-primary min-h-11"
        >
          <IconPlus aria-hidden="true" className="size-4" />
          Add to queue
        </button>
      ) : null}
    </StageMessage>
  )
}

/** The room did not let this device in, or could not be reached. */
export function StageRetry({ onRetry }: Readonly<{ onRetry: () => void }>) {
  return (
    <StageMessage
      icon={<IconPlugConnectedX className={ICON} />}
      title="You could not get in"
      text="The room did not answer. Check your connection and try again."
    >
      <button
        type="button"
        className="button-tertiary min-h-11"
        onClick={onRetry}
      >
        Try again
      </button>
    </StageMessage>
  )
}

export function StageState() {
  const localStatus = usePlaybackStatus()
  const kind = visibleKind(usePartySession(readKind), localStatus)
  const ending = usePartySession((state) => state.ending)
  if (ending)
    return (
      <StageMessage icon={<IconDoor className={ICON} />} {...ENDINGS[ending]}>
        <a href="/party#rooms" className="button-tertiary min-h-11">
          See open rooms
        </a>
      </StageMessage>
    )
  if (kind === 'reconnecting')
    return (
      <StageMessage
        isVeil
        icon={<IconPlugConnectedX className={ICON} />}
        title="Getting you back in"
        text="The room keeps playing. You land right where everyone else is."
      />
    )
  if (kind === 'empty' || kind === 'done')
    return <EmptyQueue hasPlayed={kind === 'done'} />
  if (kind === 'loading')
    return (
      <StageMessage
        isVeil
        icon={<IconUsers className={ICON} />}
        title="Waiting for everyone"
        text="It starts for all of you at once, as soon as it has loaded."
      />
    )
  if (kind === 'held')
    return (
      <StageMessage
        isVeil
        icon={<IconVolume className={ICON} />}
        title="The room is playing"
        text="You stopped on this device. Come back to where everyone is."
      >
        <button
          type="button"
          className="button-tertiary min-h-11"
          onClick={resumeHere}
        >
          Play with the room
        </button>
      </StageMessage>
    )
  return null
}
