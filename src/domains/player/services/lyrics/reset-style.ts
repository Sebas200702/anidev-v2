/**
 * "Reset" of the lyric style, with its way back.
 *
 * @module domains/player/services/lyrics/reset-style
 */
import { toast } from '@components/toaster'
import { lyricsPrefsStore } from './store'

export const resetLyricsStyle = (): void => {
  const { style, resetStyle } = lyricsPrefsStore.getState()
  resetStyle()
  toast({
    id: 'lyrics-reset',
    kind: 'success',
    title: 'Back to default',
    detail: 'Lyric style',
    action: {
      label: 'Undo',
      run: () => lyricsPrefsStore.getState().setStyle(style),
    },
  })
}
