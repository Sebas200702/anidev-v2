/**
 * RoomStage — goes into the room and shows, over its picture, what is
 * going on.
 *
 * @module domains/party/components/RoomStage/RoomStage
 * @remarks
 * Lives inside the room's dock, above the media layer and its notices (z-30); only its cards take
 * presses, so the player underneath keeps working.
 */
import '@party/components/room-surfaces'
import { dismissEnding, joinParty, usePartySession } from '@party/session'
import { navigateTo } from '@player/components/MediaShell/browser'
import { useCallback, useEffect, useRef, useState } from 'react'
import { StageFeed } from './StageFeed'
import { StageRetry, StageState } from './StageState'

/** The frame takes the shape of what plays: a reader is taller than a video. */
const useDockShape = () => {
  const ref = useRef<HTMLDivElement>(null)
  const kind = usePartySession(
    ({ items, playback }) => items[playback?.uid ?? '']?.kind
  )
  useEffect(() => {
    const dock = ref.current?.closest<HTMLElement>('[data-player-dock]')
    if (dock) dock.dataset.kind = kind ?? ''
  }, [kind])
  return ref
}

export function RoomStage({ code }: Readonly<{ code: string }>) {
  const ref = useDockShape()
  const [hasFailed, setHasFailed] = useState(false)
  const enter = useCallback(async () => {
    setHasFailed(false)
    const { isOk, stayedIn } = await joinParty(code)
    if (stayedIn) return void navigateTo(`/party/${stayedIn}`)
    setHasFailed(!isOk)
  }, [code])
  useEffect(() => {
    void enter()
    return dismissEnding
  }, [enter])
  return (
    <div ref={ref} className="pointer-events-none absolute inset-0 z-[31]">
      {hasFailed ? <StageRetry onRetry={enter} /> : <StageState />}
      <StageFeed />
    </div>
  )
}
