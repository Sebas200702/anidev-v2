/**
 * StageState — picks what to say when there is no plain picture to show.
 *
 * @module domains/party/components/RoomStage/StageState
 */
import {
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
import { clientText } from '@shared/i18n/translate/client'
import { ENDINGS } from './endings'

const ICON = 'size-10'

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
      title={clientText(
        hasPlayed ? 'Nothing left in the queue' : 'What are we playing?'
      )}
      text={clientText(
        'Add an episode, a song, a trailer or a chapter to keep going.'
      )}
    >
      {canAdd ? (
        <button
          type="button"
          data-quick-search-open
          className="button-primary min-h-11"
        >
          <IconPlus aria-hidden="true" className="size-4" />
          {clientText('Add to queue')}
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
      title={clientText('You could not get in')}
      text={clientText(
        'The room did not answer. Check your connection and try again.'
      )}
    >
      <button
        type="button"
        className="button-tertiary min-h-11"
        onClick={onRetry}
      >
        {clientText('Try again')}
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
      <StageMessage
        icon={<IconDoor className={ICON} />}
        title={clientText(ENDINGS[ending].title)}
        text={clientText(ENDINGS[ending].text)}
      >
        <a href="/party#rooms" className="button-tertiary min-h-11">
          {clientText('See open rooms')}
        </a>
      </StageMessage>
    )
  if (kind === 'reconnecting')
    return (
      <StageMessage
        isVeil
        icon={<IconPlugConnectedX className={ICON} />}
        title={clientText('Getting you back in')}
        text={clientText(
          'The room keeps playing. You land right where everyone else is.'
        )}
      />
    )
  if (kind === 'empty' || kind === 'done')
    return <EmptyQueue hasPlayed={kind === 'done'} />
  if (kind === 'loading')
    return (
      <StageMessage
        isVeil
        icon={<IconUsers className={ICON} />}
        title={clientText('Waiting for everyone')}
        text={clientText(
          'It starts for all of you at once, as soon as it has loaded.'
        )}
      />
    )
  if (kind === 'held')
    return (
      <StageMessage
        isVeil
        icon={<IconVolume className={ICON} />}
        title={clientText('The room is playing')}
        text={clientText(
          'You stopped on this device. Come back to where everyone is.'
        )}
      >
        <button
          type="button"
          className="button-tertiary min-h-11"
          onClick={resumeHere}
        >
          {clientText('Play with the room')}
        </button>
      </StageMessage>
    )
  return null
}
