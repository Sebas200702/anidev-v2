/**
 * What an action of a player ended in, told by the toaster.
 *
 * @module domains/player/services/notice-toasts/service
 * @remarks
 * The engines and the reader write a notice into their sessions; each new one
 * becomes a toast. What is still going on (loading, the sleep warning) stays
 * on the frame.
 */
import { clientText } from '@shared/i18n/translate/client'
import { toast, type ToastKind } from '@components/toaster'
import type { StoreApi } from 'zustand/vanilla'
import {
  type MusicNotice,
  musicSessionStore,
} from '@player/engines/audio/session'
import { episodeSessionStore } from '@player/engines/episode/session'
import type { MangaSessionState } from '@player/services/manga-session'

const MUSIC: Record<MusicNotice, { kind: ToastKind; title: string }> = {
  'no-video': { kind: 'info', title: 'No video for this song' },
  'video-failed': { kind: 'error', title: 'Could not load video' },
  'switch-failed': { kind: 'error', title: "Couldn't switch" },
}

/**
 * The reader's notice: a chapter that lacks the language asked for. Wired by
 * the session itself, so the shell does not load the reader for it.
 */
export const watchChapterNotice = (
  store: StoreApi<MangaSessionState>
): (() => void) =>
  store.subscribe(({ languageNotice }, previous) => {
    if (!languageNotice || languageNotice === previous.languageNotice) return
    const title = languageNotice.replace(/\.$/, '')
    toast({ id: 'chapter-language', kind: 'info', title })
  })

/** @returns A function that stops listening */
export const startNoticeToasts = (): (() => void) => {
  const stops = [
    episodeSessionStore.subscribe(({ notice }, previous) => {
      if (!notice || notice === previous.notice) return
      const failed = clientText('Could not switch to {name}', { name: '' })
      const kind = notice.startsWith(failed) ? 'error' : 'info'
      toast({ id: 'episode-notice', kind, title: notice })
    }),
    musicSessionStore.subscribe(({ notice }, previous) => {
      if (!notice || notice === previous.notice) return
      const { kind, title } = MUSIC[notice]
      toast({ id: 'music-notice', kind, title: clientText(title) })
    }),
  ]
  return () => {
    for (const stop of stops) stop()
  }
}
