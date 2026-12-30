/**
 * "Reset" of the lyric style, with its way back.
 *
 * @module domains/player/services/lyrics/reset-style
 */
import { clientText } from '@shared/i18n/translate/client'
import { toast } from '@components/toaster'
import { lyricsPrefsStore } from './store'

export const resetLyricsStyle = (): void => {
  const { style, resetStyle } = lyricsPrefsStore.getState()
  resetStyle()
  toast({
    id: 'lyrics-reset',
    kind: 'success',
    title: clientText('Back to default'),
    detail: clientText('Lyric style'),
    action: {
      label: clientText('Undo'),
      run: () => lyricsPrefsStore.getState().setStyle(style),
    },
  })
}
