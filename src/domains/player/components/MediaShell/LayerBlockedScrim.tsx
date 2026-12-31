/**
 * LayerBlockedScrim — the dark scrim shown over artwork while loading or failing.
 *
 * @module domains/player/components/MediaShell/LayerBlockedScrim
 */
import { clientText } from '@shared/i18n/translate/client'
import { useEpisodeSession } from '@player/engines/episode/session'
import { playbackControls } from '@player/services/coordinator'
import { LoadingSpinner } from './LoadingSpinner'

/** Props of {@link LayerBlockedScrim}. */
export interface LayerBlockedScrimProps {
  /** Blocked playback status. */
  status: 'loading' | 'error'
}

/**
 * Loading spinner or error message with a retry button. An episode that has
 * not aired says so and offers none: retrying cannot change it.
 */
export function LayerBlockedScrim({
  status,
}: Readonly<LayerBlockedScrimProps>) {
  const isNotAired = useEpisodeSession((state) => state.isNotAired)
  const message = isNotAired
    ? clientText('This episode has not aired yet')
    : clientText("Couldn't play")
  return (
    <div className="bg-surface/70 absolute inset-0 grid place-items-center backdrop-blur-sm">
      <div className="flex flex-col items-center gap-3">
        {status === 'loading' ? <LoadingSpinner /> : null}
        <output className="font-label block text-xs tracking-[0.16em] text-neutral-50 uppercase">
          {status === 'loading' ? clientText('Loading…') : message}
        </output>
        {status === 'error' && !isNotAired ? (
          <button
            type="button"
            onClick={playbackControls.retry}
            className="font-label focus-visible:outline-focus rounded-editorial shadow-hard-sm text-surface pointer-events-auto h-9 cursor-pointer border-2 border-neutral-50 bg-neutral-50 px-4 text-xs tracking-[0.16em] uppercase focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {clientText('Retry')}
          </button>
        ) : null}
      </div>
    </div>
  )
}
