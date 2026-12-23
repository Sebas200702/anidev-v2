/**
 * LeaveRoomView — what happens to the room when its host goes.
 *
 * @module domains/party/components/leave-room/LeaveRoomView
 */
import { IconDoorExit, IconX } from '@tabler/icons-react'

export interface LeaveRoomViewProps {
  /** Who becomes host; nobody when the host is alone. */
  heir?: string
  total: number
  onLeave: () => void
  onClose: () => void
}

export function LeaveRoomView({
  heir,
  total,
  onLeave,
  onClose,
}: Readonly<LeaveRoomViewProps>) {
  return (
    <div className="bg-surface-raised border-border-strong rounded-editorial shadow-hard mr-1 mb-1 flex flex-col gap-2.5 border-2 p-5.5">
      <h2 className="font-heading text-lg font-bold">Leave the room?</h2>
      <p className="text-on-surface-muted mb-2">
        {heir
          ? `${heir} becomes host and the party goes on. Closing ends it for all ${total}.`
          : 'Nobody else is here, so the room closes when you go.'}
      </p>
      <button
        type="button"
        className="button-primary min-h-11"
        onClick={onLeave}
      >
        <IconDoorExit aria-hidden="true" className="size-4" />
        {heir ? `Leave, ${heir} hosts` : 'Leave and close it'}
      </button>
      {heir ? (
        <button
          type="button"
          className="button-destructive min-h-11"
          onClick={onClose}
        >
          <IconX aria-hidden="true" className="size-4" />
          Close for everyone
        </button>
      ) : null}
      <button type="button" data-modal-close className="button-ghost min-h-11">
        Stay
      </button>
    </div>
  )
}
