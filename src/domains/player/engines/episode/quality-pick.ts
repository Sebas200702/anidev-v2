/**
 * Picks a quality: remembers it and changes source when it needs another one.
 *
 * @module domains/player/engines/episode/quality-pick
 */
import type { playerStore } from '@player/stores/use-player-store/store'
import { applyQuality } from './after-load'
import type { EpisodeContext } from './context'
import type { QualityChoice } from './quality'
import type { createSourceSwitch } from './switch'

export const createQualityPick =
  (
    ctx: EpisodeContext,
    store: typeof playerStore,
    switchSource: ReturnType<typeof createSourceSwitch>
  ) =>
  (choice: QualityChoice): void => {
    const { quality } = store.getState().prefs.video
    const next =
      choice === 'auto'
        ? { mode: 'auto' as const, height: quality.height }
        : { mode: 'fixed' as const, height: choice.height }
    const setQuality = (value: typeof quality) =>
      store.setState((state) => ({
        prefs: {
          ...state.prefs,
          video: { ...state.prefs.video, quality: value },
        },
      }))
    setQuality(next)
    const { switchTo } = applyQuality(ctx, choice)
    if (switchTo === undefined) return
    void switchSource({
      label: choice === 'auto' ? 'auto quality' : `${choice.height}p`,
      apply: () => ctx.failover.select(switchTo),
      undo: () => setQuality(quality),
    })
  }
