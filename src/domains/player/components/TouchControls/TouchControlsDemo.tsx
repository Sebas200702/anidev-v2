/**
 * TouchControlsDemo — the touch controls with local state, for `/showcase`.
 *
 * @module domains/player/components/TouchControls/TouchControlsDemo
 */
import { useState } from 'react'
import { TouchControls } from './TouchControls'
import type { TouchControlsProps } from './types'

const noop = () => undefined

/** Serializable props of {@link TouchControlsDemo}. */
export type TouchControlsDemoProps = Pick<
  TouchControlsProps,
  | 'title'
  | 'status'
  | 'position'
  | 'duration'
  | 'sections'
  | 'skippable'
  | 'activeSection'
  | 'isMuted'
  | 'canPrevious'
  | 'canNext'
  | 'hasOwnCenter'
>

export function TouchControlsDemo(props: Readonly<TouchControlsDemoProps>) {
  const [status, setStatus] = useState(props.status)
  const [position, setPosition] = useState(props.position)
  const [isMuted, setIsMuted] = useState(props.isMuted)
  return (
    <TouchControls
      {...props}
      status={status}
      position={position}
      isMuted={isMuted}
      onToggleMute={() => setIsMuted((current) => !current)}
      onToggle={() =>
        setStatus((current) => (current === 'playing' ? 'paused' : 'playing'))
      }
      onSeek={setPosition}
      onPrevious={noop}
      onNext={noop}
      onQueue={noop}
      onExit={noop}
    />
  )
}
