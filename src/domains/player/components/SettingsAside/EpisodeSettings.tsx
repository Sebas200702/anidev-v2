/**
 * EpisodeSettings — the settings aside of the current episode.
 *
 * @module domains/player/components/SettingsAside/EpisodeSettings
 * @remarks Reads the same model as the episode bar and builds the episode
 * tree; mounted by the shell next to the episode overlay, on the dock frame
 * or the fullscreen overlay.
 */
import { useBarModel } from '@player/components/EpisodeDockBar/use-bar-model'
import { usePlayerStore } from '@player/stores/use-player-store'
import { playerStore } from '@player/stores/use-player-store/store'
import type { PlayerPrefs } from '@player/types'
import { useCastDevice, useHasTvScreen, useIsCasting } from '@player/cast/state'
import { SettingsAside } from './SettingsAside'
import { buildEpisodeSettingsTree } from './trees/episode'

const update = (change: (prefs: PlayerPrefs) => PlayerPrefs) =>
  playerStore.setState((state) => ({ prefs: change(state.prefs) }))

export function EpisodeSettings({
  target,
}: Readonly<{ target: HTMLElement | null }>) {
  const model = useBarModel()
  const item = usePlayerStore(
    (state) =>
      state.queue.items[state.queue.playOrder[state.queue.cursor] ?? '']
  )
  const prefs = usePlayerStore((state) => state.prefs)
  const isCasting = useIsCasting()
  const device = useCastDevice()
  const hasTvScreen = useHasTvScreen()
  if (!model) return null
  const tree = buildEpisodeSettingsTree({
    number: item?.kind === 'episode' ? item.payload.number : 0,
    tickets: model.tickets,
    prefsProps: { prefs, onChange: update },
    cast: isCasting ? { device, hasTvScreen } : undefined,
  })
  return <SettingsAside tree={tree} target={target} />
}
