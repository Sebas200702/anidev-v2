/**
 * LyricsStylePreview — live sample line of the lyrics style panel.
 *
 * @module domains/player/components/LyricsStage/LyricsStylePreview
 * @remarks Drawn with the stage's own classes, so it follows the controls live.
 */

import { clientText } from '@shared/i18n/translate/client'

/** Props of {@link LyricsStylePreview}. */
export interface LyricsStylePreviewProps {
  /** Text of the sample: the sung line. */
  text: string
}

/** Sample line with a translation, styled by the stage classes. */
export function LyricsStylePreview({
  text,
}: Readonly<LyricsStylePreviewProps>) {
  return (
    <div
      aria-hidden="true"
      data-lyrics-style-preview
      className="lyric-line shrink-0 overflow-hidden"
      data-state="plain"
    >
      <span className="lyric-body">
        <span className="lyric-main">{text}</span>
        <em className="lyric-tr">{clientText('Translation sample')}</em>
      </span>
    </div>
  )
}
