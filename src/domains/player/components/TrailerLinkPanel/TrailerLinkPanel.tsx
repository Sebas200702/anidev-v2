/**
 * TrailerLinkPanel — store-connected link field that plays or queues a trailer.
 *
 * @module domains/player/components/TrailerLinkPanel/TrailerLinkPanel
 */
import { playTrailer } from '@player/commands'
import { getTrailerLinkFeedback } from '@player/utils/trailer-item'
import { useState } from 'react'
import { TrailerLinkPanelView } from './TrailerLinkPanelView'

/** Accepts any YouTube link; the field clears once the trailer is queued. */
export function TrailerLinkPanel() {
  const [value, setValue] = useState('')
  const submit = (isEnqueue: boolean) => {
    if (playTrailer({ link: value }, { isEnqueue })) setValue('')
  }
  return (
    <TrailerLinkPanelView
      value={value}
      feedback={getTrailerLinkFeedback(value)}
      onChange={setValue}
      onPlayNow={() => submit(false)}
      onEnqueue={() => submit(true)}
    />
  )
}
