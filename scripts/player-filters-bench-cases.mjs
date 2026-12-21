/**
 * Cases of `bench-player-filters.mjs`: the app's own pass lists.
 */
import {
  DEFAULT_FILTER_SETTINGS,
  PRESET_SETTINGS,
  UPSCALER_TUNING,
} from '../src/domains/player/filters/constants'
import { buildPasses } from '../src/domains/player/filters/pipeline'

const passes = (change) =>
  buildPasses({ ...DEFAULT_FILTER_SETTINGS, enabled: true, ...change })

const LISTS = {
  bilinear: [],
  cas: passes({ upscaler: 'cas', ...UPSCALER_TUNING.cas }),
  fsr1: passes({ upscaler: 'fsr1', ...UPSCALER_TUNING.fsr1 }),
  'a4k-light': passes({
    upscaler: 'anime4k-light',
    ...UPSCALER_TUNING['anime4k-light'],
  }),
  'a4k-quality': passes({
    upscaler: 'anime4k-quality',
    ...UPSCALER_TUNING['anime4k-quality'],
  }),
  'preset-performance': passes(PRESET_SETTINGS.performance),
  'preset-medium': passes(PRESET_SETTINGS.medium),
  'preset-high': passes(PRESET_SETTINGS.high),
  'preset-ultra': passes(PRESET_SETTINGS.ultra),
  'preset-ultra-plus': passes(PRESET_SETTINGS['ultra-plus']),
}
const SIZES = {
  '480p>1080p': [854, 480, 1920, 1080],
  '720p>1080p': [1280, 720, 1920, 1080],
  '1080p>1080p': [1920, 1080, 1920, 1080],
  '480p>2160p': [854, 480, 3840, 2160],
  '720p>2160p': [1280, 720, 3840, 2160],
}

const cross = (sizes, lists = LISTS) =>
  Object.fromEntries(
    Object.entries(lists).flatMap(([list, steps]) =>
      sizes.map((size) => {
        const [sw, sh, dw, dh] = SIZES[size.replace(' old', '')]
        const old = size.endsWith(' old')
        return [
          `${list} ${size}`,
          { passes: steps, source: [sw, sh], out: [dw, dh], old },
        ]
      })
    )
  )

/** GPU time cases. */
export const SPEED = cross(Object.keys(SIZES))

/** Quality cases: the output size is the ground truth's. */
export const QUALITY = {
  ...cross(['480p>1080p', '480p>1080p old', '720p>1080p']),
  ...cross(['480p>2160p old', '720p>2160p'], {
    bilinear: LISTS.bilinear,
    'preset-high': LISTS['preset-high'],
    'preset-ultra': LISTS['preset-ultra'],
    'preset-ultra-plus': LISTS['preset-ultra-plus'],
  }),
}
