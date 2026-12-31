/**
 * TrailerClickLayerView — transparent hit area above the playing iframe.
 *
 * @module domains/player/components/TrailerStage/TrailerClickLayerView
 * @remarks
 * The iframe never takes pointer events, so a click on the picture would hit
 * nothing. This layer gives it the episode gesture: one click toggles
 * playback, a double click toggles fullscreen.
 */
import { clientText } from '@shared/i18n/translate/client'
import { useClickGesture } from '@player/components/EpisodeOverlay/use-click-gesture'

/** Props of {@link TrailerClickLayerView}. */
export interface TrailerClickLayerViewProps {
  onToggle: () => void
  onFullscreen: () => void
}

/** Full-frame button that stays invisible. */
export function TrailerClickLayerView({
  onToggle,
  onFullscreen,
}: Readonly<TrailerClickLayerViewProps>) {
  const onClick = useClickGesture(onToggle, onFullscreen)
  return (
    <button
      type="button"
      data-trailer-click-layer
      aria-label={clientText('Play or pause')}
      onClick={onClick}
      className="focus-visible:outline-focus pointer-events-auto absolute inset-0 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4"
    />
  )
}
