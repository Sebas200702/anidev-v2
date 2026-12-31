/**
 * Filter strengths the tuning view offers: key, label and hint (English; the
 * view translates them).
 *
 * @module domains/player/components/SettingsAside/views/enhance-strengths
 */
export type StrengthKey =
  'deblock' | 'denoise' | 'deband' | 'lineSmooth' | 'sharpen'
export const STRENGTHS: ReadonlyArray<readonly [StrengthKey, string, string]> =
  [
    ['denoise', 'Denoising', 'Removes film grain. Too much erases texture.'],
    ['deblock', 'Deblocking', 'Hides compression squares.'],
    ['deband', 'Debanding', 'Smooths the steps in skies and gradients.'],
    ['lineSmooth', 'Edge smoothing', 'Evens out jagged and wavy lines.'],
    ['sharpen', 'Sharpness', 'Crisper picture. Too much adds halos.'],
  ]
