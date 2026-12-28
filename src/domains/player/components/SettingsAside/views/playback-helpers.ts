/**
 * Helpers of the playback preferences view.
 *
 * @module domains/player/components/SettingsAside/views/playback-helpers
 */
import type { PlayerPrefs } from '@player/types'

export const pairs = <T extends string>(
  options: readonly T[],
  label: Record<T, string>
) => options.map((option) => [option, label[option]] as const)

export const toggleAutoNext = (current: PlayerPrefs): PlayerPrefs => {
  const { autoNext } = current.queue
  return {
    ...current,
    queue: {
      ...current.queue,
      autoNext: autoNext.includes('episode')
        ? autoNext.filter((kind) => kind !== 'episode')
        : [...autoNext, 'episode'],
    },
  }
}
