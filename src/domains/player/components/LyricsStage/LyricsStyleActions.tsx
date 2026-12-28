/**
 * LyricsStyleActions — Reset and Done buttons of the lyrics style panel.
 *
 * @module domains/player/components/LyricsStage/LyricsStyleActions
 */

import { clientText } from '@shared/i18n/translate/client'

/** Props of {@link LyricsStyleActions}. */
export interface LyricsStyleActionsProps {
  onReset: () => void
  onClose: () => void
}

/** Footer actions of the style panel. */
export function LyricsStyleActions({
  onReset,
  onClose,
}: Readonly<LyricsStyleActionsProps>) {
  return (
    <div className="mt-auto flex gap-2">
      <button
        type="button"
        onClick={onReset}
        className="button-ghost focus-visible:outline-focus h-9 cursor-pointer px-3 text-xs focus-visible:outline-2"
      >
        {clientText('Reset')}
      </button>
      <button
        type="button"
        onClick={onClose}
        className="button-primary focus-visible:outline-focus h-9 flex-1 cursor-pointer text-xs focus-visible:outline-2"
      >
        {clientText('Done')}
      </button>
    </div>
  )
}
