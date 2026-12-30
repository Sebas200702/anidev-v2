/**
 * Copy and option lists of the image settings panel (FIG. 16, 17, 20).
 *
 * @module domains/player/components/enhance-settings/constants
 */
import type {
  NetSize,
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
    hint: 'Cleaner lines and fast upscaling.',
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

/** Sizes of the line-redrawing networks. */
export const NET_OPTIONS: ReadonlyArray<[NetSize, string]> = [
  ['off', 'Off'],
  ['light', 'Light'],
  ['quality', 'Quality'],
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
  battery: {
    title: 'Filters paused to save battery.',
    body: 'Your settings apply when you plug in the charger.',
  },
} as const
