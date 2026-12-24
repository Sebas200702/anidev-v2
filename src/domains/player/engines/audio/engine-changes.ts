/**
 * Wires the music engine's mode/version/resolution changes to its parts.
 *
 * @module domains/player/engines/audio/engine-changes
 */
import type { MusicItem } from '@player/types'
import { createMusicChanges } from './changes'
import type { MusicElements } from './elements'
import type { EventHub } from './events'
import type { AudioGraph } from './graph'
import type { LoudnessTracker } from '@player/engines/audio-chain/loudness-tracker'

/** Parts of the engine the changes act on. */
export interface EngineChangesDeps {
  graph: AudioGraph
  signal?: AbortSignal
  elements: MusicElements
  loudness: LoudnessTracker
  hub: EventHub
  getItem: () => MusicItem | undefined
  getRate: () => number
}

/** Creates the change controller of one engine. */
export const createEngineChanges = ({
  graph,
  signal,
  elements,
  loudness,
  hub,
  getItem,
  getRate,
}: EngineChangesDeps) =>
  createMusicChanges({
    graph,
    signal,
    getItem,
    getRate,
    getActive: elements.getActive,
    getElement: elements.get,
    swap(element) {
      elements.activate(element)
      loudness.attach(element)
    },
    freeze: (isFrozen) => {
      elements.isFrozen = isFrozen
      // Lifting the freeze replays what it swallowed: an end of track, or a
      // pause/play the viewer made while the other element loaded.
      if (!isFrozen)
        hub.emit({
          type: elements.getActive().ended ? 'ended' : 'statuschange',
        })
    },
    onChange: () => hub.emit({ type: 'infochange' }),
    onSwitching: (isSwitching) => hub.emit({ type: 'switching', isSwitching }),
  })
