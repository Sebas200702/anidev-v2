/**
 * Copy and option lists of the image settings panel (FIG. 16, 17, 20).
 *
 * @module domains/player/components/EnhanceSettings/constants
 */
import type {
  FilterLevel,
  OutputResolution,
  UpscalerId,
} from '@player/filters/types'

/** Upscaler cards: name, one-line description and cost chip. */
export const UPSCALER_CARDS: ReadonlyArray<{
  id: UpscalerId
  name: string
  hint: string
  cost: string
}> = [
  {
    id: 'off',
    name: 'Off',
    hint: 'Unprocessed. Recommended.',
    cost: 'Default',
  },
  {
    id: 'cas',
    name: 'CAS',
    hint: 'Adaptive sharpening, very light.',
    cost: 'Light',
  },
  {
    id: 'fsr1',
    name: 'FSR 1.0',
    hint: 'Sharpness and fast upscaling. Balanced.',
    cost: 'Medium',
  },
  {
    id: 'anime4k-light',
    name: 'Anime4K · Light',
    hint: 'Cleaner lines at 720p.',
    cost: 'Medium',
  },
  {
    id: 'anime4k-quality',
    name: 'Anime4K · Quality',
    hint: 'Best result, more demanding.',
    cost: 'Heavy',
  },
  {
    id: 'real-cugan',
    name: 'Real-CUGAN',
    hint: 'AI-powered upscaling.',
    cost: 'Experimental',
  },
]

/** Four-step strength choices. */
export const LEVEL_OPTIONS: ReadonlyArray<[FilterLevel, string]> = [
  ['off', 'Off'],
  ['soft', 'Soft'],
  ['medium', 'Medium'],
  ['strong', 'Strong'],
]

/** Output resolution choices. */
export const OUTPUT_OPTIONS: ReadonlyArray<[OutputResolution, string]> = [
  ['auto', 'Auto'],
  [720, '720p'],
  [1080, '1080p'],
  [1440, '1440p'],
  [2160, '4K'],
]

/** Banner copy per device state. */
export const BANNER_COPY = {
  checking: {
    title: 'Checking your device…',
    body: 'One moment: we are checking which filters it can apply.',
  },
  ready: {
    title: 'Image filters available.',
    body: 'Filters use your graphics card and apply live. Off by default. Picture-in-picture shows the original video.',
  },
  unsupported: {
    title: "Your device can't apply image filters.",
    body: "Your browser can't use the graphics card (or hardware acceleration is off). Video plays unprocessed.",
  },
  remote: {
    title: 'Filters paused.',
    body: 'Unavailable while you cast to another screen. They return when you stop.',
  },
} as const
