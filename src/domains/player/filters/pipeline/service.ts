/**
 * Pipeline builder: resolved settings -> ordered pass list.
 *
 * @module domains/player/filters/pipeline/service
 */
import type { FilterSettings, NetSize, OutputSize, Pass } from '../types'

const restoreId = (
  size: Exclude<NetSize, 'off'>,
  isSoft: boolean
): Pass['id'] =>
  `anime4k-restore-${isSoft ? 'soft-' : ''}${size === 'quality' ? 'm' : 's'}`

/**
 * Builds passes in the fixed order: cleanup, deband, line restore, upscale,
 * line smoothing, sharpen.
 *
 * @remarks Cleaning happens before scaling because upscalers amplify
 * artifacts. Line smoothing follows the stage that draws the lines and comes
 * before the second restore, which firms them up again. `fit` resamples the
 * Anime4K result to the output size, and RCAS sharpens it (fewer halos than
 * CAS on redrawn lines). CAS is its own sharpen and gets no extra pass.
 */
export function buildPasses(settings: FilterSettings): Pass[] {
  if (!settings.enabled) return []
  const passes: Pass[] = []
  const add = (id: Pass['id'], percent: number, scale: Pass['scale']) => {
    if (percent > 0) passes.push({ id, strength: percent / 100, scale })
  }
  const { upscaler, sharpen, lineSmooth } = settings
  add('deblock', settings.deblock, 'source')
  add('denoise', settings.denoise, 'source')
  add('deband', settings.deband, 'source')
  if (settings.lineRestore !== 'off') {
    add(restoreId(settings.lineRestore, settings.softLines), 100, 'source')
  }
  if (upscaler === 'fsr1') {
    add('easu', 100, 'output')
    add('line-smooth', lineSmooth, 'output')
    add('rcas', sharpen, 'output')
  } else if (upscaler === 'anime4k-light' || upscaler === 'anime4k-quality') {
    const size = upscaler === 'anime4k-quality' ? 'm' : 's'
    add(`anime4k-upscale-${size}`, 100, 'double')
    add('line-smooth', lineSmooth, 'double')
    if (settings.secondRestore !== 'off') {
      const pass: Pass = {
        id: restoreId(settings.secondRestore, settings.softLines),
        strength: 1,
        scale: 'double',
      }
      passes.push(settings.secondRestoreHd ? pass : { ...pass, sdOnly: true })
    }
    if (settings.upscaleTwice) add('anime4k-upscale-s', 100, 'quad')
    add('fit', 100, 'output')
    add('rcas', sharpen, 'output')
  } else {
    add('line-smooth', lineSmooth, 'source')
    if (upscaler === 'cas') {
      passes.push({ id: 'cas', strength: sharpen / 100, scale: 'output' })
    } else {
      add('sharpen', sharpen, 'output')
    }
  }
  return passes
}

/** Stable key of a pass list and size; also part of the still cache key. */
export function passesKey(passes: readonly Pass[], size: OutputSize): string {
  const list = passes.map((p) => `${p.id}:${p.strength}:${p.scale}`).join('>')
  return `${size.width}x${size.height}|${list}`
}
