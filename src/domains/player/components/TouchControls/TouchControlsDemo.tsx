/**
 * TouchControlsDemo — the touch controls with local state, for `/showcase`.
 *
 * @module domains/player/components/TouchControls/TouchControlsDemo
 */
import { MusicModeButton } from '@player/components/music-mode-toggle/MusicModeButton'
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
  | 'isBusy'
> & {
  /** Shows the audio/video toggle among the top actions. */
  hasModeToggle?: boolean
}

export function TouchControlsDemo({
  hasModeToggle,
  ...props
}: Readonly<TouchControlsDemoProps>) {
  const [status, setStatus] = useState(props.status)
  const [position, setPosition] = useState(props.position)
  const [isMuted, setIsMuted] = useState(props.isMuted)
  const [isVideo, setIsVideo] = useState(true)
  return (
    <TouchControls
      {...props}
      status={status}
      position={position}
      isMuted={isMuted}
      actions={
        hasModeToggle ? (
          <MusicModeButton
            variant="touch"
            isVideo={isVideo}
            hasVideo
            isSwitching={false}
            onToggle={() => setIsVideo((current) => !current)}
          />
        ) : undefined
      }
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
