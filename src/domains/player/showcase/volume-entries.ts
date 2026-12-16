/**
 * Showcase entry of the volume control.
 *
 * @module domains/player/showcase/volume-entries
 */
import VolumeControlShowcase from '@player/components/VolumeControl/VolumeControlShowcase.astro'
import type { ShowcaseEntry } from '@components/showcase'

/** Mute button with the slider that expands on hover and focus. */
export const volumeShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'volume-control',
    title: 'VolumeControl',
    owner: 'player',
    summary:
      'Mute button with a volume slider that expands on hover or keyboard focus. Touch devices keep Mute only. Used by the docked and fullscreen episode bars, the docked audio bar and the music fullscreen bar.',
    component: VolumeControlShowcase,
    fixture: { isMuted: false, volume: 0.6 },
    controls: [
      { name: 'isMuted', label: 'Muted', kind: 'boolean' },
      { name: 'volume', label: 'Volume', kind: 'number' },
    ],
    stageClass: 'max-w-xs',
  },
]
