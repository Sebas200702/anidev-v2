/**
 * TouchControls — fullscreen controls for fingers, shared by every video.
 *
 * @module domains/player/components/TouchControls/TouchControls
 * @remarks
 * Replaces the one-row pointer bar on touch screens. The controls are spread
 * by how often they are used: transport at the center, the timeline alone at
 * the bottom, and the way out, title and panels at the top. A tap on the
 * picture only shows or hides them — pausing is the center button — and a
 * double tap on a side seeks 10 s.
 *
 * The parts are siblings (no wrapper stacking context) so the skip ticket and
 * the next-episode card (`z-20`) stay above the scrim and the transport, and
 * below the two bars.
 */
import { clientText } from '@shared/i18n/translate/client'
import { Timeline } from '@player/components/Timeline'
import { formatClock, formatDuration } from '@player/utils/format-time'
import { SeekFlash } from './SeekFlash'
import { FADE } from './styles'
import { TouchTopBar } from './TouchTopBar'
import { TouchTransport } from './TouchTransport'
import type { TouchControlsProps } from './types'
import { useTapGesture } from './use-tap-gesture'
import { useTouchVisibility } from './use-touch-visibility'

const TIME = 'font-label shrink-0 text-xs text-neutral-50 tabular-nums'

/** Controls over the fullscreen picture; render inside the overlay slot. */
export function TouchControls(props: Readonly<TouchControlsProps>) {
  const { position, duration, hasOwnCenter, isQueueOpen } = props
  const isHeld = props.isHeld || isQueueOpen
  const visibility = useTouchVisibility(props.status === 'playing' && !isHeld)
  const { toggle, wake } = visibility
  const isVisible = visibility.isVisible || isHeld === true
  const seekBy = (seconds: number) => {
    if (duration <= 0) return
    props.onSeek(Math.min(Math.max(position + seconds, 0), duration))
  }
  const { onClick, flash } = useTapGesture(toggle, seekBy)
  const part = {
    'data-player-region': true,
    'data-hidden': !isVisible,
    onPointerDown: wake,
    onPointerMove: wake,
  }
  return (
    <>
      {hasOwnCenter ? null : (
        <>
          <div
            aria-hidden="true"
            data-hidden={!isVisible}
            className={`bg-surface/50 pointer-events-none absolute inset-0 z-10 ${FADE}`}
          />
          <button
            type="button"
            data-touch-surface
            data-player-region
            aria-label={
              isVisible
                ? clientText('Hide controls')
                : clientText('Show controls')
            }
            onClick={onClick}
            className="focus-visible:outline-focus pointer-events-auto absolute inset-0 z-10 touch-manipulation focus-visible:outline-2 focus-visible:-outline-offset-4"
          />
          <div
            {...part}
            data-touch-center
            className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center gap-3 *:pointer-events-auto data-[hidden=true]:*:pointer-events-none landscape:gap-5 ${FADE}`}
          >
            <TouchTransport {...props} onSeekBy={seekBy} />
          </div>
          {flash ? <SeekFlash {...flash} /> : null}
        </>
      )}
      <div
        {...part}
        data-touch-top
        className={`from-surface/85 pointer-events-auto absolute inset-x-0 top-0 z-30 flex items-center bg-linear-to-b to-transparent pt-[max(0.5rem,env(safe-area-inset-top))] pr-[max(0.5rem,env(safe-area-inset-right))] pb-4 pl-[max(0.5rem,env(safe-area-inset-left))] *:[button]:size-12! ${FADE}`}
      >
        <TouchTopBar {...props} />
      </div>
      <div
        {...part}
        data-touch-bottom
        className={`from-surface/85 pointer-events-auto absolute inset-x-0 bottom-0 z-30 flex items-center gap-4 bg-linear-to-t to-transparent pt-4 pr-[max(1.25rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(1.25rem,env(safe-area-inset-left))] *:[[role=slider]]:h-12 ${FADE}`}
      >
        <span className={TIME}>{formatClock(position)}</span>
        <Timeline
          position={position}
          duration={duration}
          sections={props.sections}
          skippable={props.skippable}
          activeSection={props.activeSection}
          renderPreview={props.renderPreview}
          onSeek={props.onSeek}
        />
        <span className={TIME}>{formatDuration(duration)}</span>
      </div>
      {props.queuePanel}
    </>
  )
}
