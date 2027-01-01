/**
 * The preferences that matter on a TV, taken from the ones of the site.
 *
 * @module domains/tv/settings/catalog
 * @remarks
 * Same place, same values: what is chosen here is chosen everywhere. Ranges
 * become a few steps, because a slider takes too many presses.
 */
import {
  type Setting,
  SETTINGS_CATEGORIES,
  type SettingOption,
} from '@settings/catalog'

export interface TvSetting {
  path: string
  label: string
  hint?: string
  fallback: Setting['fallback']
  options: readonly SettingOption[]
}

const SIZES = [75, 100, 125, 150, 200]

const ALL = new Map(
  SETTINGS_CATEGORIES.flatMap(({ pages }) => pages)
    .flatMap(({ blocks }) => blocks)
    .flatMap(({ settings }) => settings)
    .map((setting) => [setting.path, setting])
)

/** @throws When the site no longer has that preference */
const pick = (path: string, steps: number[] = []): TvSetting => {
  const setting = ALL.get(path)
  if (!setting) throw new Error(`No setting at ${path}`)
  const { label, hint, fallback, control } = setting
  const options =
    'options' in control
      ? control.options
      : steps.map((value) => ({ value, label: `${value}%` }))
  return { path, label, hint, fallback, options }
}

export const TV_SETTINGS_GROUPS: { title: string; settings: TvSetting[] }[] = [
  {
    title: 'Language',
    settings: [
      pick('player.language.preferred'),
      pick('player.language.audio'),
      pick('site.language.titles'),
    ],
  },
  {
    title: 'Subtitles',
    settings: [
      pick('player.subtitles.size', SIZES),
      pick('player.subtitles.color'),
      pick('player.subtitles.outline'),
    ],
  },
  {
    title: 'Episodes',
    settings: [
      pick('player.video.skipSegments'),
      pick('player.video.skipEndings'),
      pick('player.video.skipRecaps'),
      pick('player.video.resume'),
    ],
  },
]
