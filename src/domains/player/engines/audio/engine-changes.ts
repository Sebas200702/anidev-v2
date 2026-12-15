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
import type { LoudnessTracker } from './loudness-tracker'

/** Parts of the engine the changes act on. */
export interface EngineChangesDeps {
  graph: AudioGraph
  elements: MusicElements
  loudness: LoudnessTracker
  hub: EventHub
  getItem: () => MusicItem | undefined
  getRate: () => number
}

/** Creates the change controller of one engine. */
export const createEngineChanges = ({
  graph,
  elements,
  loudness,
  hub,
  getItem,
  getRate,
}: EngineChangesDeps) =>
  createMusicChanges({
    graph,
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
    },
    onChange: () => hub.emit({ type: 'infochange' }),
    onSwitching: (isSwitching) => hub.emit({ type: 'switching', isSwitching }),
  })
