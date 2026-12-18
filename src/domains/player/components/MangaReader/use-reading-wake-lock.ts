/**
 * Keeps the screen awake while a chapter is on the reader.
 *
 * @module domains/player/components/MangaReader/use-reading-wake-lock
 * @remarks
 * A page can stay open for minutes without a touch, so the screen would go
 * dark mid-page. The viewer can let it sleep ("Let the screen sleep while I
 * read").
 */
import { usePlayerStore } from '@player/stores/use-player-store'
import { createWakeLock } from '@player/utils/wake-lock'
import { useEffect } from 'react'

export const useReadingWakeLock = (): void => {
  const isSleepAllowed = usePlayerStore(
    (state) => state.prefs.saving.isSleepAllowed
  )
  useEffect(() => {
    if (isSleepAllowed) return
    const lock = createWakeLock()
    lock.hold()
    return lock.release
  }, [isSleepAllowed])
}
