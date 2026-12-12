/**
 * Pipeline builder: resolved settings -> ordered pass list.
 *
 * @module domains/player/filters/pipeline/service
 */
import { LEVEL_STRENGTH, RESTORING_UPSCALERS } from '../constants'
import type { FilterSettings, OutputSize, Pass } from '../types'

/**
 * Builds passes in the fixed order: cleanup, deband, upscaler, sharpen.
 *
 * @remarks Cleaning happens before scaling because upscalers amplify
 * artifacts. Anime4K Restore replaces the own deblock/denoise (no double
 * filtering). The Anime4K x2 result is resampled to the output size by `fit`. FSR folds sharpening into RCAS and CAS is its own sharpen, so
 * neither gets an extra sharpen pass.
 */
export function buildPasses(settings: FilterSettings): Pass[] {
  if (!settings.enabled) return []
  const passes: Pass[] = []
  const add = (id: Pass['id'], strength: number, scale: Pass['scale']) => {
    passes.push({ id, strength, scale })
  }
  const { upscaler } = settings
  const restores = RESTORING_UPSCALERS.includes(upscaler)
  if (!restores) {
    if (settings.deblock !== 'off') {
      add('deblock', LEVEL_STRENGTH[settings.deblock], 'source')
    }
    if (settings.denoise !== 'off') {
      add('denoise', LEVEL_STRENGTH[settings.denoise], 'source')
    }
  }
  if (settings.deband !== 'off') {
    add('deband', LEVEL_STRENGTH[settings.deband], 'source')
  }
  const sharp = LEVEL_STRENGTH[settings.sharpen]
  if (upscaler === 'cas') {
    add('cas', sharp || LEVEL_STRENGTH.soft, 'output')
  } else if (upscaler === 'fsr1') {
    add('easu', 1, 'output')
    add('rcas', sharp || LEVEL_STRENGTH.soft, 'output')
  } else if (restores) {
    const size = upscaler === 'anime4k-quality' ? 'm' : 's'
    add(`anime4k-restore-${size}`, 1, 'source')
    add(`anime4k-upscale-${size}`, 1, 'double')
    add('fit', 1, 'output')
    if (sharp) add('sharpen', sharp, 'output')
  } else if (sharp) {
    add('sharpen', sharp, 'output')
  }
  return passes
}

/** Stable key of a pass list and size; also part of the still cache key. */
export function passesKey(passes: readonly Pass[], size: OutputSize): string {
  const list = passes.map((p) => `${p.id}:${p.strength}:${p.scale}`).join('>')
  return `${size.width}x${size.height}|${list}`
}
